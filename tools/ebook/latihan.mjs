// v10.0 Memilih ayat latihan tiap huruf dari teks Mushaf Standar Indonesia (aset_quran/arab.json) → src/ebook_latihan.js.
// Ayat pendek (3–8 kata) yang paling banyak memuat huruf itu; diutamakan yang memuatnya dalam keadaan sukun/bertasydid, surah berbeda, juz akhir dulu.
// Jalankan: node tools/ebook/latihan.mjs
import { readFileSync, writeFileSync } from "fs";
const arab = JSON.parse(readFileSync(new URL("../../aset_quran/arab.json", import.meta.url), "utf8")).a;
const HURUF = { hamzah: "ءأإؤئٔ", ba: "ب", ta: "ت", tsa: "ث", jim: "ج", ha: "ح", kha: "خ", dal: "د", dzal: "ذ", ra: "ر", zay: "ز", sin: "س", syin: "ش", shad: "ص", dhad: "ض",
  tha: "ط", zha: "ظ", ain: "ع", ghain: "غ", fa: "ف", qaf: "ق", kaf: "ك", lam: "ل", mim: "م", nun: "ن", waw: "و", haa: "ه", ya: "ي" };
const MATI = "\u0652\u06E1\u0651", TANDA = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;
const pilih = nilai => {
  const calon = [];
  arab.forEach((ay, si) => ay.forEach((t, ai) => {
    const kata = t.split(/\s+/).filter(k => /[\u0621-\u064A]/.test(k)).length;
    if (kata < 3 || kata > 8 || (ai === 0 && !/[\u064E-\u0650]/.test(t)) || t.length > 90) return;
    const n = nilai(t); if (n) calon.push([n.skor / Math.sqrt(kata) + (si >= 77 ? 0.45 : si >= 49 ? 0.15 : 0), si + 1, ai + 1, n.mati]);
  }));
  calon.sort((a, b) => b[0] - a[0]);
  const hasil = [], surah = new Set();
  const ambil = syarat => { const c = calon.find(x => !surah.has(x[1]) && syarat(x)); if (c) { hasil.push([c[1], c[2]]); surah.add(c[1]); } };
  ambil(x => x[3]); ambil(() => true); ambil(() => true);
  return hasil;
};
const LATIH = {};
for (const [id, h] of Object.entries(HURUF)) LATIH[id] = pilih(t => {
  let n = 0, mati = false; const c = [...t];
  c.forEach((x, i) => { if (!h.includes(x)) return; let j = i + 1, m = false; while (c[j] && TANDA.test(c[j])) { if (MATI.includes(c[j])) m = true; j++; }
    if ((id === "waw" || id === "ya") && /[\u064F\u0650]/.test(c[i - 1] || "")) return; // waw/ya mad bukan sasaran
    n++; if (m) mati = true; });
  return n >= 2 || (n && "ظغثذضخ".includes(h)) ? { skor: n, mati } : null;
});
LATIH.mad = pilih(t => { const a = (t.match(/\u064E[\u0627]|\u0670/g) || []).length, w = (t.match(/\u064F\u0648\u0652/g) || []).length, y = (t.match(/\u0650\u064A\u0652/g) || []).length; return a && w && y ? { skor: a + w + y, mati: true } : null; });
writeFileSync(new URL("../../src/ebook_latihan.js", import.meta.url), "// dibuat oleh tools/ebook/latihan.mjs — jangan disunting tangan. [surah, ayat] latihan tiap huruf\nexport const LATIH = " + JSON.stringify(LATIH) + ";\n");
for (const [k, v] of Object.entries(LATIH)) console.log(k, v.map(([s, a]) => `${s}:${a} ${arab[s - 1][a - 1]}`).join(" | "));
