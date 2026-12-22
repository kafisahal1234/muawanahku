// v8.61 — Bank tanya jawab: jawaban singkat, langkah, contoh, dan dasar kitabnya (isi di src/bank/*, ikut paket "kitab").
// Teks Arab & terjemah TIDAK ditulis di bank; `dasarBank` mengambilnya langsung dari kitab lewat potongan terjemah.
import { paragraf } from "./paragraf.js";
import { halamanDari } from "./maktabah_isi.js";
import { kitabById } from "./maktabah_data.js";

export const KITAB_BANK = { as: "abisyuja", sf: "safinah", fq: "fathulqarib", bm: "bulugh", ar: "arbain", rs: "riyadh", tb: "tibyan", tm: "talim", ks: "kasyifah", ih: "ihya", jz: "jazariyah" };
export const kitabMasalah = m => [...new Set((m.src || []).map(s => (kitabById(KITAB_BANK[s[0]]) || {}).judul).filter(Boolean))];

// satu penunjuk [kode, n halaman, potongan terjemah] → {k, n, b (indeks blok), judul, bab, ar, tr}; null bila tidak ketemu
export function dasarBank([kode, n, potongan], halaman) {
  const h = halaman.find(x => x.n === n), cari = potongan.toLowerCase();
  if (!h) return null;
  const ada = t => (t || "").toLowerCase().includes(cari);
  const b = h.blok.findIndex(x => ada(x.tr));
  if (b < 0) return null;
  const x = h.blok[b], p = x.bait ? null : paragraf(x.ar, x.tr, 24).find(q => ada(q.tr)), no = /^(\d+)\. /.exec(x.tr);
  return { k: KITAB_BANK[kode], n, b, bab: h.bab, judul: h.judul + (no ? `, hadits ${no[1]}` : ""), sumber: h.sumber || "", ...(x.bait ? { ar: x.bait.join(" * "), tr: x.tr } : p || { ar: x.ar, tr: x.tr }) };
}
// semua dasar satu pertanyaan. isi = {kitab: paket kitab, dzikir}; halaman kitab dihitung sekali
const _hal = new Map();
const halaman = (k, isi) => { if (_hal.has(k)) return _hal.get(k); const m = kitabById(k), d = m && (m.src === "arbain" ? isi.dzikir : (isi.kitab || {})[k]); if (!d) return null; const h = halamanDari(m, d); _hal.set(k, h); return h; };
export const dasarMasalah = (m, isi) => (m.src || []).map(s => { const h = halaman(KITAB_BANK[s[0]], isi); return h && dasarBank(s, h); }).filter(Boolean);
