// Merakit soal kuis per bab kitab: tools/kuis/kitab.mjs → src/soal_kitab.js. Tiap soal wajib punya kutipan dasar yang tertulis di fasalnya.
// node tools/kuis/rakit_kitab.mjs  → harus "GALAT 0"
import { writeFileSync } from "node:fs";
import * as SOAL from "./kitab.mjs";
const akar = new URL("../../src/", import.meta.url), galat = [], keluar = {}; let n = 0;
const { SAFINAH } = await import(new URL("kitab_safinah.js", akar)), { JAZARIYAH } = await import(new URL("kitab_jazariyah.js", akar)), { TUHFAH } = await import(new URL("kitab_tuhfah.js", akar));
const rata = t => (t || "").toLowerCase().replace(/[‘’`ʼ]/g, "'").replace(/\s+/g, " ");
const teks = f => rata(JSON.stringify([f.tr, f.jelas, f.poin, f.ingat, (f.bait || []).map(b => [b.t, b.j])]));
for (const [k, d, l] of [["safinah", SAFINAH, SOAL.SAFINAH], ["jazariyah", JAZARIYAH, SOAL.JAZARIYAH], ["tuhfah", TUHFAH, SOAL.TUHFAH]]) {
  const ada = new Set();
  keluar[k] = l.map(([f, t, benar, salah, j, dasar]) => {
    const x = d.fasal.find(y => y.n === f), o = [benar, ...salah]; n++;
    if (!x) galat.push(`${k} ${f}: fasal tidak ada`); else if (!dasar || !teks(x).includes(rata(dasar))) galat.push(`${k} ${f}: dasar tidak tertulis di fasalnya "${dasar}"`);
    if (o.length !== 4 || new Set(o.map(rata)).size !== 4) galat.push(`${k} ${f}: pilihan harus 4 dan berbeda "${t}"`);
    if (!j) galat.push(`${k} ${f}: tanpa penjelasan "${t}"`);
    if (ada.has(t)) galat.push(`${k} ${f}: soal ganda "${t}"`); ada.add(t);
    return [f, t, o, j];
  });
  const kosong = d.fasal.filter(f => !l.some(s => s[0] === f.n)).map(f => f.n); if (kosong.length) console.log(`catatan: ${k} belum ada soal di fasal ${kosong.join(", ")}`);
}
if (!galat.length) writeFileSync(new URL("soal_kitab.js", akar), `// DIBUAT OTOMATIS oleh tools/kuis/rakit_kitab.mjs dari tools/kuis/kitab.mjs, jangan diubah langsung. {kitab: [[n, soal, [benar, salah, salah, salah], penjelasan]]}\nexport const SOAL_KITAB = ${JSON.stringify(keluar)};\n`);
galat.forEach(g => console.log("GALAT", g)); console.log(`soal ${n} | GALAT ${galat.length}`);
