// Rakit Fathul Qarib (bab Thaharah) → src/kitab_fathulqarib.js
// node rakit.mjs   (cek huruf demi huruf dengan src.json = teks OpenITI Shamela 35120; beda yang tersisa = perbaikan salah ketik)
import fs from "fs";
const src = JSON.parse(fs.readFileSync("src.json", "utf8"));
const baris = [];
for (let i = 1; fs.existsSync(`f${i}.js`); i++) baris.push(...eval(fs.readFileSync(`f${i}.js`, "utf8")));
const peta = new Map(baris.map(r => [r[0], r]));
const bare = t => t.replace(/[٠-٩]/g, c => "0123456789"["٠١٢٣٤٥٦٧٨٩".indexOf(c)]).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/[^\u0621-\u064A0-9]/g, "");
let beda = 0, belum = 0;
const KOREKSI = new Set((fs.existsSync("koreksi.txt") ? fs.readFileSync("koreksi.txt", "utf8") : "").split("\n").map(x => x.trim()).filter(Boolean));
src.forEach((s, i) => s.p.forEach((p, j) => {
  const id = `${i}.${j}`, r = peta.get(id);
  if (!r) { belum++; return; }
  const a = bare(p), b = bare(r[1]);
  if (a !== b && !KOREKSI.has(id)) {
    beda++; let k = 0; while (k < a.length && a[k] === b[k]) k++;
    console.log("BEDA", id, "\n  sumber:", a.slice(Math.max(0, k - 15), k + 25), "\n  tulis :", b.slice(Math.max(0, k - 15), k + 25));
  }
}));
console.log("baris", baris.length, "beda", beda, "belum", belum);
const JUDUL = [
 ["Muqaddimah", "مُقَدِّمَةٌ"], ["Kitab Thaharah · Air untuk bersuci", "كِتَابُ أَحْكَامِ الطَّهَارَةِ"], null,
 ["Pembagian air", "أَقْسَامُ الْمِيَاهِ"], ["Menyucikan kulit bangkai", "فَصْلٌ فِيْ تَطْهِيْرِ جُلُوْدِ الْمَيْتَةِ"], ["Memakai bejana", "فَصْلٌ فِي اسْتِعْمَالِ الْأَوَانِيْ"],
 ["Siwak", "فَصْلٌ فِي السِّوَاكِ"], ["Fardhu wudhu", "فَصْلٌ فِيْ فُرُوْضِ الْوُضُوْءِ"], ["Sunnah wudhu", "فَصْلٌ فِيْ سُنَنِ الْوُضُوْءِ"],
 ["Istinja'", "فَصْلٌ فِي الْاِسْتِنْجَاءِ"], ["Pembatal wudhu", "فَصْلٌ فِيْ نَوَاقِضِ الْوُضُوْءِ"], ["Sebab wajib mandi", "فَصْلٌ فِيْ مُوْجِبَاتِ الْغُسْلِ"],
 ["Fardhu mandi", "فَصْلٌ فِيْ فَرَائِضِ الْغُسْلِ"], ["Sunnah mandi", "سُنَنُ الْغُسْلِ"], ["Mandi-mandi sunnah", "فَصْلٌ فِي الْاِغْتِسَالَاتِ الْمَسْنُوْنَةِ"],
 ["Mengusap khuf", "فَصْلٌ فِي الْمَسْحِ عَلَى الْخُفَّيْنِ"], ["Masa mengusap khuf", "مُدَّةُ الْمَسْحِ"], ["Pembatal mengusap khuf", "مُبْطِلَاتُ الْمَسْحِ"],
 ["Syarat tayammum", "فَصْلٌ فِيْ شُرُوْطِ التَّيَمُّمِ"], ["Fardhu tayammum", "فَرَائِضُ التَّيَمُّمِ"], ["Sunnah tayammum", "سُنَنُ التَّيَمُّمِ"],
 ["Pembatal tayammum", "مُبْطِلَاتُ التَّيَمُّمِ"], ["Mengusap jabirah (pembalut luka)", "الْمَسْحُ عَلَى الْجَبِيْرَةِ"], ["Najis dan cara menghilangkannya", "فَصْلٌ فِيْ بَيَانِ النَّجَاسَاتِ وَإِزَالَتِهَا"],
 ["Menyucikan bejana dari najis anjing", "تَطْهِيْرُ الْإِنَاءِ"], ["Khamr yang menjadi cuka", "تَخَلُّلُ الْخَمْرِ"], ["Haid, nifas, dan istihadhah", "فَصْلٌ فِي الْحَيْضِ وَالنِّفَاسِ وَالْاِسْتِحَاضَةِ"],
 ["Larangan karena haid dan nifas", "مَا يَحْرُمُ بِالْحَيْضِ وَالنِّفَاسِ"], ["Larangan bagi orang junub", "مَا يَحْرُمُ عَلَى الْجُنُبِ"], ["Larangan bagi orang berhadats", "مَا يَحْرُمُ عَلَى الْمُحْدِثِ"],
];
const HAL = JSON.parse(fs.existsSync("hal.json") ? fs.readFileSync("hal.json", "utf8") : "{}");
const ke = t => t.replace(/\{([^{}]*)\}/g, "«$1»");
const fasal = [];
src.forEach((s, i) => {
  const isi = s.p.map((p, j) => peta.get(`${i}.${j}`)).filter(Boolean).map(r => ({ ar: ke(r[1]), tr: r[2] }));
  if (!isi.length) return;
  if (i === 2) { fasal[fasal.length - 1].isi.push(...isi); return; }
  const [j, ar] = JUDUL[i];
  fasal.push({ n: fasal.length, j, ar, kp: i === 1 ? 1 : undefined, ks: HAL[i] || undefined, isi });
});
const d = { id: "fathulqarib", judul: "Fathul Qarib Al-Mujib", ar: "فَتْحُ الْقَرِيْبِ الْمُجِيْبِ", satuan: "Fasal", satuanJamak: "fasal",
  bagian: [{ id: "muq", j: "Muqaddimah", ar: "مُقَدِّمَةٌ", fasal: [0] }, { id: "thaharah", j: "Kitab Thaharah", ar: "كِتَابُ أَحْكَامِ الطَّهَارَةِ", fasal: fasal.slice(1).map(f => f.n) }],
  kitab: "fq-fathulqarib", fasal };
const head = `// Fathul Qarib Al-Mujib fi Syarhi Alfazh At-Taqrib — Ibnu Qasim Al-Ghazzi (w. 918 H), syarah Matan Abi Syuja'.
// Teks: korpus OpenITI (0918IbnQasimShamsDinGhazzi.FathQarib.Shamela0035120-ara1). Matan ditulis dalam kurung ( ).
// Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz. Dibangun: node tools/kitab/fathulqarib/rakit.mjs
export const FATHULQARIB = `;
fs.writeFileSync("../../../src/kitab_fathulqarib.js", head + JSON.stringify(d) + ";\n");
console.log("fasal", fasal.length, "ukuran", (fs.statSync("../../../src/kitab_fathulqarib.js").size / 1024).toFixed(0) + " KB");
