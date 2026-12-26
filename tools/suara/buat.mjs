// v9.49 Membuat rekaman suara orang untuk kuis lewat Google Cloud Text-to-Speech → aset_suara/kata/<id>.mp3 + aset_suara/kata.json.
// Berjalan di alur suara.yml (TOKEN dari Workload Identity). Yang sudah ada dan teksnya tidak berubah dilewati.
import { execFileSync, execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdirSync, writeFileSync, readFileSync, existsSync, unlinkSync, readdirSync } from "node:fs";
import { daftar } from "./kata.mjs";
import { TOKOH } from "../../src/gi_isi.js";
const T = process.env.TOKEN, NOMOR = "520791575014", H = { authorization: `Bearer ${T}`, "x-goog-user-project": "muawanahku-15687", "content-type": "application/json" }, DIR = "aset_suara/kata";
const jalankan = promisify(execFile), tidur = ms => new Promise(r => setTimeout(r, ms));
async function nyalakan(api) {
  const u = `https://serviceusage.googleapis.com/v1/projects/${NOMOR}/services/${api}`, j = await (await fetch(u, { headers: H })).json(); console.log(api, j.state || JSON.stringify(j.error || j).slice(0, 300));
  if (j.state === "ENABLED") return; const e = await fetch(u + ":enable", { method: "POST", headers: H }); console.log("menyalakan", api, e.status, e.ok ? "" : (await e.text()).slice(0, 300)); if (e.ok) await tidur(45e3);
}
async function minta(isi) {
  for (let k = 0; k < 5; k++) { const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", { method: "POST", headers: H, body: JSON.stringify(isi) }); if (r.ok) return Buffer.from((await r.json()).audioContent, "base64"); const g = await r.text(); if (r.status !== 429 && r.status < 500) throw new Error(`${r.status} ${g.slice(0, 400)}`); await tidur(4000 * (k + 1)); }
  throw new Error("terlalu sering");
}
await nyalakan("texttospeech.googleapis.com");
mkdirSync(DIR, { recursive: true }); const lama = existsSync("aset_suara/kata.json") ? JSON.parse(readFileSync("aset_suara/kata.json", "utf8")) : { l: {} }, l = {}, semua = daftar(); let baru = 0, gagal = 0;
async function satu(x) {
  const [nama, lagak, geser, laju] = TOKOH[x.s] || TOKOH.cerita1, ucap = (x.t + (x.tanya || "")).replace(/MasyaAllah/g, "Masya Allah"), sidik = [ucap, nama, lagak, geser, laju, x.en || 0, 2].join("|"), f = `${DIR}/${x.id}.mp3`;
  if (lama.l[x.id] && lama.l[x.id].s === sidik && existsSync(f)) { l[x.id] = lama.l[x.id]; return; }
  try {
    const b = await minta({ input: { text: ucap }, voice: x.en ? { languageCode: "en-US", name: `en-US-Chirp3-HD-${nama}` } : { languageCode: "id-ID", name: `id-ID-Chirp3-HD-${nama}` }, audioConfig: { audioEncoding: "LINEAR16", speakingRate: x.en ? 0.9 : laju } });
    const w = `/tmp/${x.id}.wav`; writeFileSync(w + ".asli.wav", b); await jalankan("python3", ["tools/suara/lagak.py", w + ".asli.wav", w, String(lagak), String(geser)]); unlinkSync(w + ".asli.wav");
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", w, "-af", "silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse,highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=4,equalizer=f=3200:t=q:w=1:g=2,loudnorm=I=-15:TP=-1.5:LRA=7,apad=pad_dur=0.06", "-ar", "24000", "-ac", "1", "-b:a", "48k", f]);
    unlinkSync(w); const d = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString()); l[x.id] = { s: sidik, d: Math.round(d * 100) / 100, k: x.k || undefined }; baru++;
  } catch (e) { gagal++; if (gagal < 8) console.log("GAGAL", x.id, e.message); }
}
const antre = [...semua]; await Promise.all([...Array(6)].map(async () => { while (antre.length) await satu(antre.shift()); }));
for (const f of readdirSync(DIR)) if (!l[f.replace(".mp3", "")]) unlinkSync(`${DIR}/${f}`);
writeFileSync("aset_suara/kata.json", JSON.stringify({ l }, null, 0)); console.log(`semua ${semua.length}, baru ${baru}, gagal ${gagal}`); if (!Object.keys(l).length) process.exit(1);
