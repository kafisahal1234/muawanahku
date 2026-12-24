// v9.49 Membuat rekaman suara orang untuk kuis lewat Google Cloud Text-to-Speech → aset_suara/kata/<id>.mp3 + aset_suara/kata.json.
// Berjalan di alur suara.yml (TOKEN dari Workload Identity). Yang sudah ada dan teksnya tidak berubah dilewati.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, existsSync, unlinkSync, readdirSync } from "node:fs";
import { daftar } from "./kata.mjs";
const T = process.env.TOKEN, NOMOR = "520791575014", H = { authorization: `Bearer ${T}`, "x-goog-user-project": "muawanahku-15687", "content-type": "application/json" }, DIR = "aset_suara/kata";
const tidur = ms => new Promise(r => setTimeout(r, ms));
async function nyalakan(api) {
  const u = `https://serviceusage.googleapis.com/v1/projects/${NOMOR}/services/${api}`, j = await (await fetch(u, { headers: H })).json(); console.log(api, j.state || JSON.stringify(j.error || j).slice(0, 300));
  if (j.state === "ENABLED") return; const e = await fetch(u + ":enable", { method: "POST", headers: H }); console.log("menyalakan", api, e.status, e.ok ? "" : (await e.text()).slice(0, 300)); if (e.ok) await tidur(45e3);
}
async function minta(isi) {
  for (let k = 0; k < 5; k++) { const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", { method: "POST", headers: H, body: JSON.stringify(isi) }); if (r.ok) return Buffer.from((await r.json()).audioContent, "base64"); const g = await r.text(); if (r.status !== 429 && r.status < 500) throw new Error(`${r.status} ${g.slice(0, 400)}`); await tidur(4000 * (k + 1)); }
  throw new Error("terlalu sering");
}
await nyalakan("texttospeech.googleapis.com"); await nyalakan("aiplatform.googleapis.com");
let ekspresif = "gemini-2.5-flash-tts"; const SUARA = ["Laomedeia", "Puck"]; // v11.1 sorakan lebih riang (dulu Leda)
try { const b = await minta({ input: { text: "Hebat!", prompt: "Bicara dengan riang:" }, voice: { languageCode: "id-ID", name: "Leda", modelName: ekspresif }, audioConfig: { audioEncoding: "LINEAR16" } }); console.log("suara ekspresif bisa", b.length); } catch (e) { console.log("suara ekspresif tidak bisa:", e.message); ekspresif = ""; }
mkdirSync(DIR, { recursive: true }); const lama = existsSync("aset_suara/kata.json") ? JSON.parse(readFileSync("aset_suara/kata.json", "utf8")) : { l: {} }, l = {}, semua = daftar(); let baru = 0, gagal = 0;
async function satu(x, n) {
  const nama = x.v || (x.g && x.k && n % 2 ? SUARA[1] : SUARA[0]), ucap = (x.t + (x.tanya || "")).replace(/MasyaAllah/g, "Masya Allah"), baru2 = !!(x.v || x.k), sidik = [ucap, nama, x.g ? ekspresif : "c", baru2 ? 2 : 1].join("|"), f = `${DIR}/${x.id}.mp3`;
  if (lama.l[x.id] && lama.l[x.id].s === sidik && existsSync(f)) { l[x.id] = lama.l[x.id]; return; }
  try {
    // v11.1 laju bicara lebih wajar (dulu 1,12 terdengar terburu-buru) dan suara cadangan bila suara tokoh tidak tersedia
    const laju = x.laju || (x.en ? 0.92 : x.k ? 1.08 : 1.04), chirp = v => minta({ input: { text: ucap }, voice: x.en ? { languageCode: "en-US", name: `en-US-Chirp3-HD-${v}` } : { languageCode: "id-ID", name: `id-ID-Chirp3-HD-${v}` }, audioConfig: { audioEncoding: "LINEAR16", speakingRate: laju } });
    const b = x.g && ekspresif ? await minta({ input: { text: ucap, prompt: x.g }, voice: { languageCode: "id-ID", name: nama, modelName: ekspresif }, audioConfig: { audioEncoding: "LINEAR16" } })
      : await chirp(nama).catch(e => { if (!x.v) throw e; console.log("suara", nama, "gagal, pakai cadangan:", e.message.slice(0, 120)); return chirp(x.cadang || "Leda"); });
    const w = `/tmp/${x.id}.wav`; writeFileSync(w, b);
    // v11.1 olahan lebih ringan supaya suara tetap hidup (kompresi keras dan penajaman 3,2 kHz membuatnya terdengar datar)
    const af = baru2 ? "highpass=f=80,acompressor=threshold=-18dB:ratio=2:attack=12:release=140:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=9,apad=pad_dur=0.08" : "highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=4,equalizer=f=3200:t=q:w=1:g=2,loudnorm=I=-15:TP=-1.5:LRA=7,apad=pad_dur=0.06";
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", w, "-af", "silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse," + af, "-ar", "24000", "-ac", "1", "-b:a", "48k", f]);
    unlinkSync(w); const d = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString()); l[x.id] = { s: sidik, d: Math.round(d * 100) / 100, k: x.k || undefined }; baru++;
    if (x.g) console.log(d.toFixed(2), x.id, ucap);
  } catch (e) { gagal++; if (gagal < 8) console.log("GAGAL", x.id, e.message); }
}
const antre = semua.map((x, i) => [x, i]); await Promise.all([...Array(ekspresif ? 4 : 6)].map(async () => { while (antre.length) await satu(...antre.shift()); }));
for (const f of readdirSync(DIR)) if (!l[f.replace(".mp3", "")]) unlinkSync(`${DIR}/${f}`);
writeFileSync("aset_suara/kata.json", JSON.stringify({ l }, null, 0)); console.log(`semua ${semua.length}, baru ${baru}, gagal ${gagal}`); if (!Object.keys(l).length) process.exit(1);
