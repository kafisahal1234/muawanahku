// Soal kuis tambahan yang disusun otomatis dari bank tanya jawab bersumber kitab (src/bank) → src/kuis_bank.js.
// node tools/kuis/rakit_bank.mjs  → harus "GALAT 0". Jawaban dan penjelasan = kalimat bank apa adanya; tidak ada isi yang dikarang.
// Tiga bentuk saja, yang jawabannya pasti: hukum (ya/tidak, sah/tidak sah, …), pengertian (Apa itu …), dan angka atau nama (Berapa, Siapa, Surat apa, …).
// Pertanyaan yang jawabannya bisa lebih dari satu (keutamaan, adab, cara, hikmah) sengaja tidak dipakai.
import { writeFileSync, rmSync } from "node:fs";
import { build } from "esbuild";
const akar = new URL("../../src/", import.meta.url), semen = "/tmp/mq-bank-" + process.pid + ".mjs";
await build({ entryPoints: [new URL("bank/semua.js", akar).pathname], bundle: true, format: "esm", outfile: semen, logLevel: "error" });
const { BANK } = await import(semen); rmSync(semen);
const { KITAB } = await import(new URL("maktabah_data.js", akar));
import { readFileSync } from "node:fs";
const KODE_KITAB = Object.fromEntries([.../(\w\w): "([\w-]+)"/g[Symbol.matchAll](readFileSync(new URL("bank_tanya.js", akar), "utf8").split("\n").slice(0, 14).join("\n"))].map(x => [x[1], x[2]]));
import { PETA, BUANG, JUGA, ANAK } from "./peta_bank.mjs";
const judul = k => { const id = KODE_KITAB[k] || k, m = KITAB.find(x => x.k === id); return m && m.judul; };
// yang tidak pantas dijadikan soal kuis, dan yang ulama berbeda pendapat
const TAHAN = /dubur|senggama|bersetubuh|\bjima|hubungan (suami|badan|intim)|berhubungan|\bmani\b|kemaluan|onani|zina|homo|sodomi|perkosa|syahwat|bercumbu|mencumbu|telanjang|budak|hamba sahaya|murtad|dibunuh|membunuh|rajam|cambuk|qishash|diyat|bunuh diri|perang(?! (badar|uhud|khandaq|tabuk|hunain|khaibar|mu'tah))|jihad|kafir|yahudi|nasrani|khilaf|berbeda pendapat|menurut (sebagian|imam)|sebagian ulama|kripto|bitcoin|politik|pemilu|syiah|wahabi|ahmadiyah/i;
const PASANG = [["Ya", "Tidak"], ["Boleh", "Tidak boleh"], ["Bisa", "Tidak bisa"], ["Sah", "Tidak sah"], ["Batal", "Tidak batal"], ["Wajib", "Tidak wajib"], ["Najis", "Tidak najis"], ["Halal", "Tidak halal"], ["Cukup", "Tidak cukup"], ["Perlu", "Tidak perlu"], ["Pernah", "Tidak pernah"], ["Ada", "Tidak ada"]];
const hukum = (t, r) => { const a = r.split(/(?=[.,;:])/)[0].trim(), sisa = r.slice(a.length); if (!PASANG.some(p => p.includes(a))) return -1; if (!/^\.|^,/.test(sisa) && sisa) return -1; if (/^,?\s*(asalkan|kecuali|bila|jika|kalau|tetapi|tapi|selama|dengan syarat|namun|hanya|sebaiknya)/i.test(sisa) || /^\. (Kecuali|Tetapi|Namun|Asalkan|Hanya)/.test(sisa)) return -1;
  const w = (/^(\S+?)(kah)\b/i.exec(t) || /\b(boleh|bisa|sah|batal|wajib|najis|halal|cukup|perlu|pernah|ada)kah\b/i.exec(t) || [])[1]; if (w && !/^(apa|bagaimana|siapa)$/i.test(w) && a !== "Ya" && a !== "Tidak" && !a.toLowerCase().includes(w.toLowerCase())) return -1;
  if (/ atau (?!tidak)/.test(t) && !/kah|Apakah/.test(t)) return -1; return PASANG.findIndex(p => p.includes(a)) * 2 + (PASANG.find(p => p.includes(a))[1] === a ? 1 : 0); };
const kal1 = r => { const m = /^(.*?[^\s.]{2,}[.?!])(\s|$)/.exec(r); return (m ? m[1] : r).trim(); };
const soal = [], keluar = {}, galat = [], hitung = {}, kb = [], noKb = n => { let i = kb.indexOf(n); if (i < 0) i = kb.push(n) - 1; return i; }, lihat = new Set();
for (const e of BANK) {
  const kc = e.bab + ">" + e.sub, ke = [PETA[kc] || PETA[e.bab + ">*"], ...JUGA.filter(x => x[0] === kc || x[0] === e.bab + ">*").map(x => x.slice(1)), ...Object.entries(ANAK).flatMap(([t, l]) => l.flatMap((x, i) => (x.split(" ").includes(e.id) ? [[t, i + 1]] : [])))].filter(Boolean); if (!ke.length || lihat.has(e.t) || BUANG.has(e.id)) continue; lihat.add(e.t);
  const r = (e.ringkas || "").trim(), t = e.t.trim(); if (!r || r.length > 320 || t.length > 110 || TAHAN.test(t + " " + r) || e.beda || !(e.src || []).length) continue;
  const s = [...new Set(e.src.map(x => judul(x[0])))]; if (s.some(x => !x)) { galat.push(`${e.id}: kitab ${e.src.map(x => x[0])} tidak dikenal`); continue; }
  const h = hukum(t, r), a1 = kal1(r).replace(/\.$/, ""); let isi = null;
  if (h >= 0) isi = ["h", t, h, r];
  else if (/^Apa itu [^?]{2,46}\?$/.test(t) && a1.length >= 14 && a1.length <= 120 && !/ dan | atau /.test(t)) isi = ["d", t.slice(8, -1), a1, r === a1 + "." ? "" : r];
  else if (/^(Berapa|Siapa (?!saja|yang (boleh|wajib|berhak|harus|sunnah|perlu))|Kapan (?!waktu)|Surat apa|Surah apa|Pada tahun|Di mana|Apa arti|Apa nama)/.test(t) && a1.length <= 84 && a1.length >= 2 && !/\b(saja|contoh)\b/.test(t)) isi = ["f", t, a1, r === a1 + "." ? "" : r];
  if (!isi) continue;
  if (isi[0] === "d") { const kepala = isi[1].replace(/\s*\(.*/, "").split(" ").pop().replace(/[^\p{L}]/gu, "").toLowerCase(), x = /^(.{2,46}?) (?:adalah|ialah|artinya|berarti|terjadi ketika) (.+)$/.exec(isi[2]); if (x && x[1].toLowerCase().replace(/[^\p{L} ]/gu, "").includes(kepala)) { const b = x[2].trim(); isi[2] = (/terjadi ketika/.test(isi[2].slice(0, 60)) ? "Terjadi ketika " + b : b[0].toUpperCase() + b.slice(1)); if (!isi[3]) isi[3] = r; } }
  const no = soal.push([...isi, noKb(s.slice(0, 2).join(", ")), e.id]) - 1; ke.forEach(([tm, l]) => (keluar[tm] = keluar[tm] || [[], [], [], [], []])[l - 1].push(no)); hitung[isi[0]] = (hitung[isi[0]] || 0) + 1;
}
if (process.argv.includes("--lihat")) for (const [t, lv] of Object.entries(keluar)) lv.forEach((l, i) => { console.log(`\n# ${t} ${i + 1}`); l.map(n => soal[n]).forEach(x => console.log(x[5] + "|" + x[0] + "|" + x[1] + "|" + (x[0] === "h" ? PASANG[x[2] >> 1][x[2] & 1] : x[2]))); });
if (!galat.length) writeFileSync(new URL("kuis_bank.js", akar), `// DIBUAT OTOMATIS oleh tools/kuis/rakit_bank.mjs dari src/bank — jangan diubah langsung.\n// [macam h/d/f, soal atau istilah, jawaban (h = nomor pasangan), penjelasan, nomor kitab, id bank]\nexport const PASANG = ${JSON.stringify(PASANG)};\nexport const KB = ${JSON.stringify(kb)};\nexport const SOAL = [\n${soal.map(x => JSON.stringify(x)).join(",\n")}\n];\n/** tema → lima level → nomor soal di SOAL */\nexport const BANK_KUIS = ${JSON.stringify(keluar)};\n`);
galat.slice(0, 12).forEach(g => console.log("GALAT", g)); for (const [t, lv] of Object.entries(keluar)) console.log(t, lv.map(x => x.length).join("/")); console.log(hitung, "GALAT", galat.length);
