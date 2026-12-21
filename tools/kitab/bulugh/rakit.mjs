// Rakit Bulughul Maram (Kitab Thaharah) → src/kitab_bulugh.js   — node rakit.mjs
import fs from "fs";
const src = JSON.parse(fs.readFileSync("src.json", "utf8"));
const baris = [];
for (let i = 1; fs.existsSync(`b${i}.js`); i++) baris.push(...eval(fs.readFileSync(`b${i}.js`, "utf8")));
const peta = new Map(baris.map(r => [r[0], r]));
const bare = t => t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/[^\u0621-\u064A]/g, "");
const KOREKSI = new Set((fs.existsSync("koreksi.txt") ? fs.readFileSync("koreksi.txt", "utf8") : "").split("\n").map(x => +x.trim()).filter(Boolean));
let beda = 0, belum = 0;
src.forEach(b => b.hadits.forEach(h => {
  const r = peta.get(h.no); if (!r) { belum++; return; }
  const a = bare(h.ar), c = bare(r[1]);
  if (a !== c && !KOREKSI.has(h.no)) { beda++; let k = 0; while (k < a.length && a[k] === c[k]) k++;
    console.log("BEDA", h.no, "\n  sumber:", a.slice(Math.max(0, k - 15), k + 25), "\n  tulis :", c.slice(Math.max(0, k - 15), k + 25)); }
}));
console.log("hadits", baris.length, "beda", beda, "belum", belum);
const JUDUL = { "باب المياه": ["Bab air", "بَابُ الْمِيَاهِ"], "باب الآنية": ["Bab bejana", "بَابُ الْآنِيَةِ"], "باب إزالة النجاسة وبيانها": ["Bab najis dan cara menghilangkannya", "بَابُ إِزَالَةِ النَّجَاسَةِ وَبَيَانِهَا"],
  "باب الوضوء": ["Bab wudhu", "بَابُ الْوُضُوْءِ"], "باب المسح على الخفين": ["Bab mengusap khuf", "بَابُ الْمَسْحِ عَلَى الْخُفَّيْنِ"], "باب نواقض الوضوء": ["Bab pembatal wudhu", "بَابُ نَوَاقِضِ الْوُضُوْءِ"],
  "باب قضاء الحاجة": ["Bab buang hajat", "بَابُ قَضَاءِ الْحَاجَةِ"], "باب الغسل وحكم الجنب": ["Bab mandi dan hukum orang junub", "بَابُ الْغُسْلِ وَحُكْمِ الْجُنُبِ"], "باب التيمم": ["Bab tayammum", "بَابُ التَّيَمُّمِ"], "باب الحيض": ["Bab haid", "بَابُ الْحَيْضِ"] };
const fasal = src.map((b, i) => ({ n: i, j: JUDUL[b.h][0], ar: JUDUL[b.h][1], hadits: b.hadits.map(h => peta.get(h.no)).filter(Boolean).map(r => ({ no: r[0], ar: r[1], tr: r[2] })) })).filter(f => f.hadits.length);
const d = { id: "bulugh", judul: "Bulughul Maram", ar: "بُلُوْغُ الْمَرَامِ", satuan: "Bab", satuanJamak: "bab",
  bagian: [{ id: "thaharah", j: "Kitab Thaharah", ar: "كِتَابُ الطَّهَارَةِ", fasal: fasal.map(f => f.n) }], fasal };
const head = `// Bulughul Maram min Adillatil Ahkam — Al-Hafizh Ibnu Hajar Al-'Asqalani (w. 852 H). Kitab Thaharah, hadits 1–150 (penomoran cetakan Dar Al-Falaq).
// Teks: korpus OpenITI (0852IbnHajarCasqalani.BulughMaram.Sham19Y0017757-ara3), catatan kaki penyunting dibuang.
// Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz. Dibangun: cd tools/kitab/bulugh && node rakit.mjs
export const BULUGH = `;
fs.writeFileSync("../../../src/kitab_bulugh.js", head + JSON.stringify(d) + ";\n");
console.log("bab", fasal.length, "ukuran", (fs.statSync("../../../src/kitab_bulugh.js").size / 1024).toFixed(0) + " KB");
