// Rakit Bulughul Maram → src/kitab_bulugh.js   — node rakit.mjs
// Isi: jadi.json dari `KITAB_DIR=tools/kitab/bulugh python3 ../riyadh/alat.py susun <draf.json>` (terjemah & koreksi harakat di bab_*.txt).
// n halaman = nomor bab − 1 (bab air = 0, dipakai bank tanya jawab & topik Fiqih); muqaddimah = n terakhir tetapi tampil paling awal.
import fs from "fs";
const src = JSON.parse(fs.readFileSync("src.json", "utf8")), J = JSON.parse(fs.readFileSync("jadi.json", "utf8"));
let belum = 0;
const pakai = id => { const jd = J.jadi[id]; if (!jd) { belum++; return null; } return { ar: jd[0].replace(/(\d) ?- ?(\d)/g, "$1\u2060-\u2060$2"), tr: jd[1] }; };
const KITAB = { "": ["Muqaddimah", "مُقَدِّمَةُ الْمُؤَلِّفِ"], "كتاب الطهارة": ["Kitab Thaharah", "كِتَابُ الطَّهَارَةِ"], "كتاب الصلاة": ["Kitab Shalat", "كِتَابُ الصَّلَاةِ"], "كتاب الجنائز": ["Kitab Jenazah", "كِتَابُ الْجَنَائِزِ"], "كتاب الزكاة": ["Kitab Zakat", "كِتَابُ الزَّكَاةِ"],
  "كتاب الصيام": ["Kitab Puasa", "كِتَابُ الصِّيَامِ"], "كتاب الحج": ["Kitab Haji", "كِتَابُ الْحَجِّ"], "كتاب البيوع": ["Kitab Jual Beli", "كِتَابُ الْبُيُوْعِ"], "كتاب النكاح": ["Kitab Nikah", "كِتَابُ النِّكَاحِ"], "كتاب الطلاق": ["Kitab Talak", "كِتَابُ الطَّلَاقِ"],
  "كتاب الجنايات": ["Kitab Jinayat", "كِتَابُ الْجِنَايَاتِ"], "كتاب الحدود": ["Kitab Hudud", "كِتَابُ الْحُدُوْدِ"], "كتاب الجهاد": ["Kitab Jihad", "كِتَابُ الْجِهَادِ"], "كتاب الأطعمة": ["Kitab Makanan", "كِتَابُ الْأَطْعِمَةِ"], "كتاب الأيمان والنذور": ["Kitab Sumpah dan Nadzar", "كِتَابُ الْأَيْمَانِ وَالنُّذُوْرِ"],
  "كتاب القضاء": ["Kitab Peradilan", "كِتَابُ الْقَضَاءِ"], "كتاب العتق": ["Kitab Memerdekakan Budak", "كِتَابُ الْعِتْقِ"], "كتاب الجامع": ["Kitab Adab dan Akhlak (Al-Jami')", "كِتَابُ الْجَامِعِ"] };
const bagian = [], fasal = [];
for (const b of src) {
  const jdl = J.judul[b.no]; if (!jdl) { console.log("judul belum", b.no); continue; }
  const intro = b.intro.p.map((_, j) => pakai(`b${b.no}.i${j}`)).filter(Boolean);
  const hadits = b.hadits.map(h => { const isi = h.p.map((_, j) => pakai(`h${h.no}.${j}`)).filter(Boolean), o = { no: h.asli || h.no }; if (h.lbl) o.lb = h.lbl; return !isi.length ? null : isi.length > 1 ? { ...o, isi } : { ...o, ...isi[0] }; }).filter(Boolean);
  const f = { n: b.no ? b.no - 1 : src.length - 1, j: jdl[0], ar: jdl[1], ...(intro.length ? { intro } : {}), hadits };
  let g = bagian.find(x => x.k === b.k); if (!g) { if (!KITAB[b.k]) throw new Error("kitab? " + b.k); bagian.push(g = { id: b.k === "كتاب الطهارة" ? "thaharah" : "k" + bagian.length, k: b.k, j: KITAB[b.k][0], ar: KITAB[b.k][1], fasal: [] }); }
  g.fasal.push(f.n); fasal.push(f);
}
bagian.forEach(b => delete b.k);
const n = fasal.reduce((a, f) => a + f.hadits.length, 0), d = { id: "bulugh", judul: "Bulughul Maram", ar: "بُلُوْغُ الْمَرَامِ", satuan: "Bab", satuanJamak: "bab", bagian, fasal };
const head = `// Bulughul Maram min Adillatil Ahkam — Al-Hafizh Ibnu Hajar Al-'Asqalani (w. 852 H). Lengkap: muqaddimah, ${fasal.length - 1} bab, hadits 1–1568 (penomoran cetakan Dar Al-Falaq).
// Teks: korpus OpenITI (0852IbnHajarCasqalani.BulughMaram.Sham19Y0017757-ara3), catatan kaki penyunting dibuang; ayat dari Mushaf Standar Indonesia (Kemenag).
// Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz. Dibangun: cd tools/kitab/bulugh && node rakit.mjs
export const BULUGH = `;
fs.writeFileSync("../../../src/kitab_bulugh.js", head + JSON.stringify(d) + ";\n");
console.log("bab", fasal.length, "hadits", n, "belum", belum, "bagian", bagian.map(b => b.j + " " + b.fasal.length).join(" · "), "ukuran", (fs.statSync("../../../src/kitab_bulugh.js").size / 1024).toFixed(0) + " KB");
