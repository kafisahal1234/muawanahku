// Rakit Riyadhus Shalihin (bab awal) → src/kitab_riyadh.js   — node rakit.mjs
// Kutipan ayat {…} di sumber ditulis {1}, {2}, … di r*.js lalu diganti teks Mushaf Standar Indonesia (ayat.json, dicocokkan ayat.py) dalam kurung.
import fs from "fs";
const src = JSON.parse(fs.readFileSync("src.json", "utf8")), AY = JSON.parse(fs.readFileSync("ayat.json", "utf8"));
const baris = [];
for (let i = 1; fs.existsSync(`r${i}.js`); i++) baris.push(...eval(fs.readFileSync(`r${i}.js`, "utf8")));
const peta = new Map(baris.map(r => [r[0], r]));
const bare = t => t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ؤ/g, "و").replace(/[ئى]/g, "ي").replace(/ء/g, "").replace(/ة/g, "ه")
  .replace(/رحمان/g, "رحمن").replace(/[^\u0621-\u064A0-9]/g, "");
const KOREKSI = new Set((fs.existsSync("koreksi.txt") ? fs.readFileSync("koreksi.txt", "utf8") : "").split("\n").map(x => x.trim()).filter(Boolean));
let beda = 0, belum = 0, ayatGagal = 0;
const pakai = (id, p) => {
  const r = peta.get(id); if (!r) { belum++; return null; }
  const fr = [...p.matchAll(/\{([^{}]+)\}/g)].map(m => m[1].trim());
  const a = bare(p.replace(/\{[^{}]+\}/g, "")), c = bare(r[1].replace(/\{\d+\}/g, ""));
  if (a !== c && !KOREKSI.has(id)) { beda++; let k = 0; while (k < a.length && a[k] === c[k]) k++;
    console.log("BEDA", id, "\n  sumber:", a.slice(Math.max(0, k - 15), k + 25), "\n  tulis :", c.slice(Math.max(0, k - 15), k + 25)); }
  const ar = r[1].replace(/\{(\d+)\}/g, (_, n) => { const f = fr[+n - 1], q = f && AY[f]; if (!q) { ayatGagal++; console.log("AYAT?", id, n); return "{?}"; } return "(" + q[2] + ")"; });
  return { ar, tr: r[2] };
};
const JUDUL = { 1: ["Ikhlas dan menghadirkan niat", "بَابُ الْإِخْلَاصِ وَإِحْضَارِ النِّيَّةِ"], 2: ["Taubat", "بَابُ التَّوْبَةِ"], 3: ["Sabar", "بَابُ الصَّبْرِ"], 4: ["Jujur", "بَابُ الصِّدْقِ"], 5: ["Muraqabah (merasa diawasi Allah)", "بَابُ الْمُرَاقَبَةِ"], 6: ["Takwa", "بَابٌ فِي التَّقْوٰى"] };
const fasal = src.map(b => {
  const intro = b.intro.p.map((p, j) => pakai(`b${b.no}.i${j}`, p)).filter(Boolean);
  const hadits = b.hadits.map(h => ({ no: h.no, isi: h.p.map((p, j) => pakai(`h${h.no}.${j}`, p)).filter(Boolean) })).filter(h => h.isi.length);
  return { n: b.no, j: JUDUL[b.no][0], ar: JUDUL[b.no][1], sub: b.h, intro, hadits };
}).filter(f => f.intro.length || f.hadits.length);
console.log("baris", baris.length, "beda", beda, "belum", belum, "ayat gagal", ayatGagal);
const d = { id: "riyadh", judul: "Riyadhus Shalihin", ar: "رِيَاضُ الصَّالِحِيْنَ", satuan: "Bab", satuanJamak: "bab", bagian: [{ id: "awal", j: "Bab-bab awal", ar: "", fasal: fasal.map(f => f.n) }], fasal };
const head = `// Riyadhus Shalihin min Kalami Sayyidil Mursalin — Imam An-Nawawi (w. 676 H). Bab 1–6 (hadits 1–73).
// Teks: korpus OpenITI (0676Nawawi.RiyadSalihin.Shamela0002348-ara5), nomor catatan kaki penyunting dibuang; ayat dari Mushaf Standar Indonesia (Kemenag).
// Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz. Dibangun: cd tools/kitab/riyadh && node rakit.mjs
export const RIYADH = `;
fs.writeFileSync("../../../src/kitab_riyadh.js", head + JSON.stringify(d) + ";\n");
console.log("bab", fasal.length, "ukuran", (fs.statSync("../../../src/kitab_riyadh.js").size / 1024).toFixed(0) + " KB");
