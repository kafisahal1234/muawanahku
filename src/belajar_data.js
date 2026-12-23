// v9.23 Belajar kitab tiap hari (saran nomor 29 yang disetujui pengguna): target baca per hari dan kuis tiap bab.
// Hitungannya saja, tanpa tampilan. Disimpan di HP lalu ikut akun bersama coretan kitab (coret_akun.js, bidang "belajar"):
//   mq:mk-belajar:<kitab>@<pelaku> = { t: target halaman per hari (tidak ada = tidak sedang dipelajari), m: n halaman tempat mulai,
//     b<n>: waktu halaman n selesai dibaca, k<n>: nilai kuis terbaik (persen) bagian yang halaman pertamanya n }
import { LS } from "./maktabah_coret.js";
import { kunciCoret, coretBerubah } from "./coret_akun.js";
import { kini, ymdWib, HARI } from "./waktu.js";

export const TARGET = [1, 2, 3, 5], LULUS = 60;
const kunci = k => kunciCoret("belajar", k);
export const isiBelajar = k => LS.baca(kunci(k), {});
function ubah(k, fn) { const o = { ...isiBelajar(k) }; fn(o); LS.tulis(kunci(k), o); coretBerubah(k); }

export const sedangBelajar = k => !!isiBelajar(k).t;
// mulai: halaman yang sudah pernah dibaca lewat layar Penjelasan (Safinah & Jazariyah) langsung terhitung
export const mulaiBelajar = (k, t, m) => ubah(k, o => { o.t = t; o.m = m; Object.entries(LS.baca("mq:kb-baca:" + k, {})).forEach(([n, ts]) => { if (!o["b" + n]) o["b" + n] = ts; }); });
export const gantiTarget = (k, t) => ubah(k, o => { o.t = t; });
export const berhentiBelajar = k => ubah(k, o => { delete o.t; }); // halaman yang sudah dibaca dan nilai kuis tetap ada
export const tandaiSelesai = (k, n, ya = true) => ubah(k, o => { if (ya) o["b" + n] = o["b" + n] || kini(); else delete o["b" + n]; });
export const simpanNilai = (k, id, pct) => ubah(k, o => { o["k" + id] = Math.max(o["k" + id] || 0, pct); });

// keadaan belajar satu kitab: hari ini, halaman berikutnya, dan tujuh hari terakhir
export function ringkasBelajar(k, hal, o = isiBelajar(k)) {
  const ini = ymdWib(), i0 = Math.max(0, hal.findIndex(h => h.n === o.m)), perHari = {}, hariIni = [];
  let sudah = 0;
  hal.forEach(h => { const ts = o["b" + h.n]; if (!ts) return; const d = ymdWib(ts); sudah++; perHari[d] = (perHari[d] || 0) + 1; if (d === ini) hariIni.push([ts, h]); });
  const berikut = [...hal.slice(i0), ...hal.slice(0, i0)].filter(h => !o["b" + h.n]);
  const pekan = [6, 5, 4, 3, 2, 1, 0].map(x => { const ms = kini() - x * 864e5, d = ymdWib(ms); return { d, n: perHari[d] || 0, hari: HARI[new Date(d + "T00:00:00Z").getUTCDay()], ini: x === 0 }; });
  return { t: o.t || 0, sudah, hariIni: hariIni.sort((a, b) => a[0] - b[0]).map(x => x[1]), berikut, tamat: !berikut.length, pekan, sampai: !!o.t && (hariIni.length >= o.t || !berikut.length) };
}
export const bacaanBagian = (bg, o) => bg.hal.filter(h => o["b" + h.n]).length;
// kitab yang sedang dipelajari di HP ini, yang terakhir dibaca di depan
export const daftarBelajar = l => l.map(m => ({ m, o: isiBelajar(m.k) })).filter(x => x.o.t)
  .map(x => ({ m: x.m, ts: Object.entries(x.o).reduce((a, [kk, v]) => (kk[0] === "b" && v > a ? v : a), 0) })).sort((a, b) => b.ts - a.ts).map(x => x.m);
