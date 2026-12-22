// Merakit soal kuis bertingkat: tools/kuis/soal.mjs → src/kuis_soal.js. Tiap soal wajib menunjuk entri bank yang punya dasar kitab.
// node tools/kuis/rakit.mjs  → harus "GALAT 0"
import { readdirSync, writeFileSync } from "node:fs";
import * as SOAL from "./soal.mjs";
const akar = new URL("../../src/", import.meta.url), bank = new Map(), galat = [];
for (const f of readdirSync(new URL("bank/", akar)).filter(f => f !== "semua.js")) for (const l of Object.values(await import(new URL("bank/" + f, akar)))) if (Array.isArray(l)) l.forEach(x => bank.set(x.id, x));
const { KITAB } = await import(new URL("maktabah_data.js", akar));
const KODE = { as: "abisyuja", sf: "safinah", fq: "fathulqarib", bm: "bulugh", ar: "arbain", rs: "riyadh", tb: "tibyan", tm: "talim", jz: "jazariyah" };
const judul = k => (KITAB.find(x => x.k === KODE[k]) || {}).judul, keluar = {}; let n = 0;
for (const [nama, l] of Object.entries({ fiqih: SOAL.FIQIH, tajwid: SOAL.TAJWID, adab: SOAL.ADAB })) {
  const lv = [[], [], [], [], []], teks = new Set();
  l.forEach(q => {
    const m = bank.get(q.id), sb = m ? [...new Set((m.src || []).map(s => judul(s[0])))] : [];
    if (!m) galat.push(`${nama}: id ${q.id} tidak ada di bank`); else if (!sb.length || sb.some(x => !x)) galat.push(`${nama}: ${q.id} tanpa kitab`);
    if (teks.has(q.t)) galat.push(`${nama}: soal ganda "${q.t}"`); teks.add(q.t);
    if (!q.j) galat.push(`${nama}: tanpa penjelasan "${q.t}"`);
    if (q.k === "p" && (new Set(q.o).size !== q.o.length || q.o.length < 3)) galat.push(`${nama}: pilihan kembar/kurang "${q.t}"`);
    if (q.k === "m" && (new Set(q.o.map(x => x[1])).size !== q.o.length || q.o.length < 3)) galat.push(`${nama}: pasangan kembar "${q.t}"`);
    const { l: tingkat, ...isi } = q; lv[tingkat - 1].push({ ...isi, s: sb.join(", ") }); n++;
  });
  lv.forEach((x, i) => { if (x.length < 8) galat.push(`${nama} level ${i + 1}: baru ${x.length} soal`); if (!x.some(q => "um".includes(q.k)) && i !== 1) console.log(`catatan: ${nama} level ${i + 1} tanpa soal urut/pasang`); });
  keluar[nama] = lv;
}
if (!galat.length) writeFileSync(new URL("kuis_soal.js", akar), `// DIBUAT OTOMATIS oleh tools/kuis/rakit.mjs dari tools/kuis/soal.mjs — jangan diubah langsung.\nexport const KUIS = ${JSON.stringify(keluar)};\n`);
galat.forEach(g => console.log("GALAT", g)); console.log(`soal ${n} | GALAT ${galat.length}`);
