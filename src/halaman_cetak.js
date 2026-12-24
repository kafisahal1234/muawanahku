// v16.10 Halaman mengikuti cetakan (permintaan pemilik 24 Des 2026). Hanya dipakai PEMBACA kitab: bank soal, kuis, Tanya Kitab, dan
// daftar isi tetap memakai satuan asli (fasal/bab) dari halamanDari(), jadi nomor n mereka tidak bergeser. Murni data.
// Titik potong dibuat tools/kitab/cetak/rakit.py → halaman_cetak_isi.js. Teks Arab & terjemah tidak diubah, hanya dipotong.
import { CETAKAN } from "./halaman_cetak_isi.js";

export const cetakan = k => CETAKAN[k] || null;
const kataAr = b => (b.bait ? b.bait.join(" ") : b.ar).trim().split(/\s+/);

export function halamanCetak(k, satuan) {
  const c = CETAKAN[k]; if (!c || !satuan) return satuan;
  const rata = []; satuan.forEach((u, s) => u.blok.forEach((b, j) => rata.push([s, j, b])));
  const letak = (s, j) => rata.findIndex(x => x[0] === s && x[1] === j);
  return c.hal.map(([hlm, s, j, w, ct], x) => {
    const [, s2, j2, w2, ct2] = c.hal[x + 1] || [0, satuan.length, 0, 0, 0];
    const blok = [], mulai = [], selesai = [], di = [];
    for (let p = letak(s, j); p >= 0 && p < rata.length; p++) {
      const [us, uj, b] = rata[p], ujung = us === s2 && uj === j2;
      if (ujung && !w2) break;
      const dari = us === s && uj === j ? w : 0, kata = b.bait ? null : kataAr(b), ke = ujung ? w2 : kata && kata.length;
      const utuh = !dari && !ujung;
      const bb = utuh || b.bait ? { ...b } : { ...b, ar: kata.slice(dari, ke).join(" "), tr: (b.tr || "").slice(dari ? ct : 0, ujung ? ct2 : undefined).trim() };
      if (dari) { delete bb.kj; delete bb.tutup; }
      bb.asal = [us, uj, dari];
      if (!di.includes(us)) di.push(us);
      if (!uj && !dari) { mulai.push(satuan[us].n); if (blok.length) bb.kpl = satuan[us]; }
      if (uj === satuan[us].blok.length - 1 && !ujung) selesai.push(satuan[us].n);
      blok.push(bb);
      if (ujung) break;
    }
    const u = satuan[s], awal = !j && !w;
    return { n: mulai.length ? mulai[0] : 1000 + hlm, hlm, sat: s, di: di.map(i => satuan[i]), mulai, selesai, ke: awal ? 0 : 1, blok,
      bab: u.bab, babAr: u.babAr, kepala: u.kepala, judul: u.judul, judulAr: u.judulAr, awalBab: awal && u.awalBab, jns: u.jns,
      pengantar: awal ? u.pengantar : undefined, sumber: `Halaman ${hlm} cetakan` };
  });
}
// halaman dan paragraf untuk tujuan "satuan bernomor n, paragraf ke-blok" (dari daftar isi, kuis, Tanya Kitab, riwayat baca)
export function cariHalaman(hal, satuan, n, blok) {
  let i = hal.findIndex(h => (h.mulai || []).includes(n));
  if (i < 0) i = hal.findIndex(h => h.n === n);
  const s = satuan.findIndex(u => u.n === n);
  if (blok != null && s >= 0) for (let x = 0; x < hal.length; x++) {
    const b = hal[x].blok.findIndex(y => y.asal && y.asal[0] === s && y.asal[1] === +blok);
    if (b >= 0) return { i: x, blok: b };
  }
  return { i: Math.max(0, i), blok };
}
