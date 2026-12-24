import { TEPAT } from "./judul_tepat.js";
// v13.1 Judul Kitab/Bab/Fasal yang tertulis di awal paragraf naskah: ditampilkan terpisah dengan tanda judul. Teks tidak diubah, hanya jumlah kata judulnya yang dicatat.
// Bukan judul (daftar isi di mukadimah, kalimat biasa atau sambungan halaman yang kebetulan diawali kata itu):
const BUKAN = {
  talim: ["0.2"], adabdunya: ["0.3", "0.4", "0.5", "0.6", "0.7"],
  ihya: ["23.1", "568.8", "593.7", "649.6", "825.20", "849.16", "461.7", "491.4", "953.1", "1026.10"],
  "r-bajuri": ["22.0"], "r-ianah": ["265.1", "420.1"],
  // v13.4 Bidayah: rincian daftar isi di dalam pembahasan, dicocokkan dengan edisi digital lain
  "r-bidayah": "2.2 44.0 44.1 44.2 44.3 54.2 76.0 98.2 114.2 122.4 170.1 276.4 278.1 279.1 284.0 284.1 290.0 290.1 299.1 299.2 299.3 299.4 324.0 324.1 324.2 371.7 372.1 372.2 383.1 383.2 383.3 383.5 383.6 391.1 394.3 414.0 480.1 543.1".split(" "),
};
// v13.4 judul yang oleh mesin baca menyatu di tengah paragraf: [kata pertama judul, jumlah kata]
const TENGAH = { "r-bajuri": { "717.0": ["فصل", 4] }, "r-ianah": { "724.0": ["باب", 2], "1163.0": ["فصل", 3] },
  kasyifah: { "91.4": ["خاتمة", 1], "96.10": ["خاتمة", 1], "104.10": ["خاتمة", 1] } };
const polos = w => w.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\(\)\[\]«»﴿﴾.,،:؛;*]/g, "");
const samakan = w => polos(w).replace(/[أإآٱ]/g, "ا").replace(/["“”؟]/g, "").replace(/^[-–؟]+$/, "");
// Judul yang batasnya disalin dari naskah (judul_tepat.js). Hasil: jumlah kata judul termasuk nomor di depannya.
const SIAP = {};
function judulTepat(k, w) {
  const d = SIAP[k] || (SIAP[k] = (TEPAT[k] || []).map(t => { const utuh = t[0] === "=", a = t.replace(/^=/, "").split(" / "), pj = a[0].split(" ").length;
    return { utuh, pj, kata: a.join(" ").split(" ").map(samakan) }; }).sort((x, y) => y.kata.length - x.kata.length));
  if (!d.length) return 0;
  const isi = []; w.forEach((x, i) => { const y = samakan(x); if (y && !(isi.length === 0 && /^[\d٠-٩]+$/.test(y))) isi.push([y, i]); });
  const c = d.find(x => (x.utuh ? isi.length === x.kata.length : isi.length >= x.kata.length) && x.kata.every((y, i) => isi[i][0] === y));
  return !c ? 0 : c.utuh ? w.length : isi[c.pj - 1][1] + 1;
}
// Baris yang isinya hanya nomor bagian ("المسألة الأولى:") atau "القول في …" pada Bidayatul Mujtahid dan Al-Iqna'
const URUT = /^(المسألة|الجملة|الركن|القسم|الجنس|الموضع) (الأولى?|الثانية?|الثالثة?|الرابعة?|الخامسة?|السادسة?|السابعة?|الثامنة?|التاسعة?|العاشرة?|الحادية عشرة)( من (الأحكام|الشروط|هذا الباب))?$/;
// kata yang menandai judulnya sudah selesai dan penjelasannya mulai
const LANJUT = /^(أي|هي|هو|هما|وهو|وهي|لما|هذا|وهذا|شروع|معناه|الباب|قوله|كما|أو|لغة|بالمد|بتشديد|وأما|فأما|أما|فمن|اتفق|اتفقوا|واتفقوا|اختلفوا|ينحصر|إن|أخره|والاولى|والأولى|وفي|والكلام|والقول|والنظر|والأصل|ولأن)$/;
export function panjangJudul(k, n, j, ar) {
  if (k === "jalalain" || (BUKAN[k] || []).includes(n + "." + j)) return 0;
  const w = ar.trim().split(/\s+/), p = w.map(polos);
  const tg = (TENGAH[k] || {})[n + "." + j]; if (tg) { const i = p.indexOf(tg[0]); if (i > 0) return [i, tg[1]]; }
  let s = 0; while (s < w.length && (p[s] === "" || /^[\d٠-٩-]+$/.test(p[s]))) s++;
  const tp = judulTepat(k, w); if (tp) return tp;
  if (/^خاتم[ةه]$/.test(p[s] || "")) return s + 1; // penutup bab yang ditulis pengarang di awal paragraf
  if (/^r-(bidayah|iqna)$/.test(k) && w.length <= 9 && (URUT.test(p.slice(s).filter(Boolean).join(" ")) || (p[s] === "القول" && p[s + 1] === "في"))) return w.length;
  if (k === "lubb" && p[s] === "الكتاب" && /^\(/.test(w[s])) { const i = w.findIndex(x => /\)/.test(x)); if (i > 0 && i < 12) return i + 1; }
  if (!/^(كتاب|باب|فصل|الباب|الفصل)$/.test(p[s] || "")) return 0;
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
