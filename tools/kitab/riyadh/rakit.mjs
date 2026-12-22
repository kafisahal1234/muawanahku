// Rakit Riyadhus Shalihin → src/kitab_riyadh.js   — node rakit.mjs
// Bab 7 dst. dan muqaddimah: jadi.json dari `python3 alat.py susun <draf.json>` (terjemah di bab_*.txt, harakat dibantu harakat.py).
// Kutipan ayat {…} di sumber ditulis {1}, {2}, … di r*.js lalu diganti teks Mushaf Standar Indonesia (ayat.json, dicocokkan ayat.py) dalam kurung.
import fs from "fs";
const src = JSON.parse(fs.readFileSync("src.json", "utf8")), AY = JSON.parse(fs.readFileSync("ayat.json", "utf8"));
const baris = [];
for (let i = 1; fs.existsSync(`r${i}.js`); i++) baris.push(...eval(fs.readFileSync(`r${i}.js`, "utf8")));
const peta = new Map(baris.map(r => [r[0], r]));
const rentang = t => t.replace(/(\d) ?- ?(\d)/g, "$1\u2060-\u2060$2");   // rentang ayat "56-57" tidak terpotong di ujung baris
const bare = t => t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ؤ/g, "و").replace(/[ئى]/g, "ي").replace(/ء/g, "").replace(/ة/g, "ه")
  .replace(/رحمان/g, "رحمن").replace(/[^\u0621-\u064A0-9]/g, "");
const KOREKSI = new Set((fs.existsSync("koreksi.txt") ? fs.readFileSync("koreksi.txt", "utf8") : "").split("\n").map(x => x.trim()).filter(Boolean));
const J = fs.existsSync("jadi.json") ? JSON.parse(fs.readFileSync("jadi.json", "utf8")) : { judul: {}, jadi: {} };
let beda = 0, belum = 0, ayatGagal = 0;
const pakai = (id, p) => {
  const jd = J.jadi[id]; if (jd) return { ar: rentang(jd[0]), tr: jd[1] };
  const r = peta.get(id); if (!r) { belum++; return null; }
  const fr = [...p.matchAll(/\{([^{}]+)\}/g)].map(m => m[1].trim());
  const a = bare(p.replace(/\{[^{}]+\}/g, "")), c = bare(r[1].replace(/\{\d+\}/g, ""));
  if (a !== c && !KOREKSI.has(id)) { beda++; let k = 0; while (k < a.length && a[k] === c[k]) k++;
    console.log("BEDA", id, "\n  sumber:", a.slice(Math.max(0, k - 15), k + 25), "\n  tulis :", c.slice(Math.max(0, k - 15), k + 25)); }
  const ar = r[1].replace(/\{(\d+)\}/g, (_, n) => { const f = fr[+n - 1], q = f && AY[f]; if (!q) { ayatGagal++; console.log("AYAT?", id, n); return "{?}"; } return "(" + q[2] + ")"; });
  return { ar: rentang(ar), tr: r[2] };
};
const JUDUL = { 1: ["Ikhlas dan menghadirkan niat", "بَابُ الْإِخْلَاصِ وَإِحْضَارِ النِّيَّةِ"], 2: ["Taubat", "بَابُ التَّوْبَةِ"], 3: ["Sabar", "بَابُ الصَّبْرِ"], 4: ["Jujur", "بَابُ الصِّدْقِ"], 5: ["Muraqabah (merasa diawasi Allah)", "بَابُ الْمُرَاقَبَةِ"], 6: ["Takwa", "بَابٌ فِي التَّقْوٰى"] };
const fasal = src.map(b => {
  const jdl = JUDUL[b.no] || J.judul[b.no]; if (!jdl) return null;
  const intro = b.intro.p.map((p, j) => pakai(`b${b.no}.i${j}`, p)).filter(Boolean);
  const hadits = b.hadits.map(h => ({ no: h.no, isi: h.p.map((p, j) => pakai(`h${h.no}.${j}`, p)).filter(Boolean) })).filter(h => h.isi.length);
  return { n: b.no, j: jdl[0], ar: jdl[1], kt: b.kitab, intro, hadits };
}).filter(f => f && (f.intro.length || f.hadits.length));
console.log("baris", baris.length, "beda", beda, "belum", belum, "ayat gagal", ayatGagal);
// 19 kitab di dalam Riyadhus Shalihin (bab 1–83 tanpa judul kitab)
const KITAB = { "": ["Akhlak & pembersihan hati", "كِتَابُ الْأَخْلَاقِ وَالْمَقَاصِدِ"], "كتاب الأدب": ["Adab", "كِتَابُ الْأَدَبِ"], "كتاب أدب الطعام": ["Adab makan", "كِتَابُ أَدَبِ الطَّعَامِ"], "كتاب اللباس": ["Pakaian", "كِتَابُ اللِّبَاسِ"],
  "كتاب آداب النوم": ["Adab tidur, duduk, dan majelis", "كِتَابُ آدَابِ النَّوْمِ"], "كتاب السلام": ["Salam", "كِتَابُ السَّلَامِ"], "كتاب عيادة المريض": ["Menjenguk orang sakit & jenazah", "كِتَابُ عِيَادَةِ الْمَرِيْضِ"], "كتاب آداب السفر": ["Adab safar", "كِتَابُ آدَابِ السَّفَرِ"],
  "كتاب الفضائل": ["Keutamaan amal", "كِتَابُ الْفَضَائِلِ"], "كتاب الاعتكاف": ["I'tikaf", "كِتَابُ الِاعْتِكَافِ"], "كتاب الحج": ["Haji", "كِتَابُ الْحَجِّ"], "كتاب الجهاد": ["Jihad", "كِتَابُ الْجِهَادِ"], "كتاب العلم": ["Ilmu", "كِتَابُ الْعِلْمِ"],
  "كتاب حمد الله": ["Memuji & bersyukur kepada Allah", "كِتَابُ حَمْدِ اللهِ تَعَالٰى وَشُكْرِهِ"], "كتاب الصلاة على": ["Shalawat kepada Nabi ﷺ", "كِتَابُ الصَّلَاةِ عَلٰى رَسُوْلِ اللهِ"], "كتاب الأذكار": ["Zikir", "كِتَابُ الْأَذْكَارِ"], "كتاب الدعوات": ["Doa", "كِتَابُ الدَّعَوَاتِ"],
  "كتاب الأمور المنهي": ["Hal-hal yang dilarang", "كِتَابُ الْأُمُوْرِ الْمَنْهِيِّ عَنْهَا"], "كتاب المنثورات": ["Hadits-hadits pilihan", "كِتَابُ الْمَنْثُوْرَاتِ وَالْمُلَحِ"], "كتاب الاستغفار": ["Istighfar", "كِتَابُ الِاسْتِغْفَارِ"] };
const kunciKitab = k => Object.keys(KITAB).filter(x => x && k.startsWith(x)).sort((a, b) => b.length - a.length)[0] || "";
const bagian = [];
for (const f of fasal) { const k = f.n === 0 ? "awal" : kunciKitab(f.kt || ""); let b = bagian.find(x => x.k === k);
  if (!b) bagian.push(b = { id: "k" + bagian.length, k, j: k === "awal" ? "Muqaddimah" : KITAB[k][0], ar: k === "awal" ? "مُقَدِّمَةُ الْمُؤَلِّفِ" : KITAB[k][1], fasal: [] }); b.fasal.push(f.n); delete f.kt; }
bagian.forEach(b => delete b.k);
const nos = fasal.flatMap(f => f.hadits.map(h => h.no)), nBab = fasal.filter(f => f.n).length;
const d = { id: "riyadh", judul: "Riyadhus Shalihin", ar: "رِيَاضُ الصَّالِحِيْنَ", satuan: "Bab", satuanJamak: "bab", bagian, fasal };
const head = `// Riyadhus Shalihin min Kalami Sayyidil Mursalin — Imam An-Nawawi (w. 676 H). ${nBab} bab, ${nos.length} hadits (${nos[0]}–${nos[nos.length - 1]}).
// Teks: korpus OpenITI (0676Nawawi.RiyadSalihin.Shamela0002348-ara5), nomor catatan kaki penyunting dibuang; ayat dari Mushaf Standar Indonesia (Kemenag).
// Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz. Dibangun: cd tools/kitab/riyadh && node rakit.mjs
export const RIYADH = `;
fs.writeFileSync("../../../src/kitab_riyadh.js", head + JSON.stringify(d) + ";\n");
console.log("bab", nBab, "hadits", nos.length, "bagian", bagian.map(b => b.j + " " + b.fasal.length).join(" · "), "ukuran", (fs.statSync("../../../src/kitab_riyadh.js").size / 1024).toFixed(0) + " KB");
