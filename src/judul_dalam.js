// v12.10 Judul Kitab/Bab/Fasal yang tertulis di awal paragraf naskah: ditampilkan terpisah dengan tanda judul. Teks tidak diubah, hanya jumlah kata judulnya yang dicatat.
// Bukan judul (daftar isi di mukadimah, kalimat biasa atau sambungan halaman yang kebetulan diawali kata itu):
const BUKAN = {
  talim: ["0.2"], adabdunya: ["0.3", "0.4", "0.5", "0.6", "0.7"],
  ihya: ["23.1", "568.8", "593.7", "649.6", "825.20", "849.16", "953.1", "1026.10"],
  "r-bajuri": ["22.0"], "r-ianah": ["265.1", "420.1"],
};
const polos = w => w.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\(\)\[\]«»﴿﴾.,،:؛;*]/g, "");
// kata yang menandai judulnya sudah selesai dan penjelasannya mulai
const LANJUT = /^(أي|هي|هو|هما|وهو|وهي|لما|هذا|وهذا|شروع|معناه|الباب|قوله|كما|أو|لغة|بالمد|بتشديد|وأما|فأما|أما|فمن|اتفق|اتفقوا|واتفقوا|اختلفوا|ينحصر|إن|أخره|والاولى|والأولى|وفي|والكلام|والقول|والنظر|والأصل|ولأن)$/;
export function panjangJudul(k, n, j, ar) {
  if (k === "jalalain" || (BUKAN[k] || []).includes(n + "." + j)) return 0;
  const w = ar.trim().split(/\s+/), p = w.map(polos);
  let s = 0; while (s < w.length && (p[s] === "" || /^[\d٠-٩-]+$/.test(p[s]))) s++;
  const lubb = k === "lubb" && p[s] === "خاتمة";
  if (!lubb && !/^(كتاب|باب|فصل|الباب|الفصل)$/.test(p[s] || "")) return 0;
  if (lubb) return s + 1;
  const bab = /^(باب|كتاب)$/.test(p[s]), batas = Math.min(w.length, s + 11);
  const tanda = k === "ihya" && p[s] === "كتاب" ? /[.:،](\)|\])?$/ : /[.:](\)|\])?$/;
  const kurung = /^\(/.test(w[s + 1] || "") || /^\(/.test(w[s]); // "فصل (في …)" atau "(فصل في …)"
  for (let i = s + 1; i < batas; i++) {
    if (LANJUT.test(p[i]) && !(p[i] === "الباب" && i === s)) return i;
    if (kurung && /\)[.:]?$/.test(w[i]) && i > s) return i + 1;
    if (tanda.test(w[i - 1])) return i;
  }
  if (w.length <= batas) return w.length;
  return s + (p[s] === "فصل" ? 1 : bab && p[s + 1] === "في" ? 3 : 2);
}
