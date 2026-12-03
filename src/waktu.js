// Waktu pondok: satu jam dan satu kalender untuk semua akun.
// - Jam: diselaraskan dengan jam server (tanggal "Date" dari hosting), bukan jam HP, lalu dibaca dalam WIB (UTC+7).
// - Hijriah: dihitung sendiri dari tabel Ummul Qura (1440–1469 H) yang tertanam di aplikasi, jadi hasilnya sama
//   di semua HP/browser. Awal bulan bisa dikoreksi Admin/pimpinan sesuai keputusan sidang isbat Kemenag
//   (Kalender → Tanggal Hijriah), disimpan di kalender/setelan.hijriAwal = { "1448-7": "2026-12-11", ... }.
import { S } from "./store.js";

const WIB = 7 * 3600e3;
let selisih = 0; // ms: jam server dikurangi jam HP
try { const v = Number(localStorage.getItem("mk_selisihJam")); if (Number.isFinite(v)) selisih = v; } catch (e) { }

export const kini = () => Date.now() + selisih;
// Bagian tanggal & jam WIB (Indonesia tanpa jam musim panas, jadi cukup geser 7 jam dari UTC)
export function wib(ms = kini()) {
  const d = new Date(ms + WIB);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), j: d.getUTCHours(), mn: d.getUTCMinutes(), hr: d.getUTCDay() };
}
const p2 = n => String(n).padStart(2, "0");
export const ymdWib = (ms = kini()) => { const w = wib(ms); return `${w.y}-${p2(w.m)}-${p2(w.d)}`; };
// Objek Date yang jam/tanggal lokalnya = jam dinding WIB saat ini (pengganti `new Date()` untuk kode lama yang memakai getHours/getDate)
export const sekarangWib = () => { const n = kini(); return new Date(n + WIB + new Date(n).getTimezoneOffset() * 60e3); };

// Selaraskan dengan jam server. Permintaan HEAD tidak ditahan service worker dan tidak memakai cache.
let terakhir = 0;
export async function selaraskanJam() {
  if (typeof fetch !== "function" || !/^https?:$/.test(location.protocol) || Date.now() - terakhir < 10 * 60e3) return;
  terakhir = Date.now();
  try {
    const t0 = Date.now(), r = await fetch(location.pathname.replace(/[^/]*$/, "") + "manifest.webmanifest?jam=" + t0, { method: "HEAD", cache: "no-store" }), t1 = Date.now();
    const tgl = Date.parse(r.headers.get("date") || "");
    if (!Number.isFinite(tgl) || t1 - t0 > 8000) return;
    const beda = tgl + 500 - (t0 + t1) / 2; // header Date dibulatkan ke detik → tambah setengah detik
    selisih = Math.abs(beda) > 60e3 ? Math.round(beda) : 0; // jam HP yang meleset < 1 menit dibiarkan
    try { localStorage.setItem("mk_selisihJam", String(selisih)); } catch (e) { }
  } catch (e) { terakhir = 0; }
}
export const jamHpMeleset = () => Math.abs(selisih) > 60e3 ? selisih : 0;

// ---------------- Hijriah ----------------
export const BULAN_H = ["Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir", "Jumadil Awal", "Jumadil Akhir", "Rajab", "Sya'ban", "Ramadhan", "Syawal", "Dzulqa'dah", "Dzulhijjah"];
// Tabel Ummul Qura: 1 Muharram 1440 H = hari ke-17785 sejak 1 Jan 1970; tiap angka = panjang bulan (1 = 30 hari, 0 = 29 hari)
const H0 = { y: 1440, hari: 17785 }, PANJANG = "010111010100101011011010010101011010101010101011010110010101011101001001011101100100101110101010010110110101001010110110101001010110111001001101101100100101101101010010101101101010010110101101001010101110100100101111010010010111011001001011011010100101011010101100101011010110010101011101010010011101101001001101110100010110110110010101010110101010010110110101";
const DASAR = (() => { const o = []; let h = H0.hari; for (let i = 0; i <= PANJANG.length; i++) { o.push({ y: H0.y + Math.floor(i / 12), m: (i % 12) + 1, hari: h }); h += PANJANG[i] === "1" ? 30 : 29; } return o; })();
const hariKe = ymd => { const [y, m, d] = String(ymd).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const dariHari = n => new Date(n * 864e5).toISOString().slice(0, 10);
export const koreksiHijri = () => (((S.data.kalender || {}).setelan || {}).hijriAwal) || {};
let _cache = { k: null, l: DASAR };
function daftarAwal() {
  const kor = koreksiHijri(); if (_cache.k === kor) return _cache.l;
  const l = DASAR.map(b => { const v = kor[b.y + "-" + b.m]; return /^\d{4}-\d{2}-\d{2}$/.test(v || "") && Math.abs(hariKe(v) - b.hari) <= 3 ? { ...b, hari: hariKe(v), koreksi: true } : b; });
  _cache = { k: kor, l }; return l;
}
// Tanggal Hijriah untuk tanggal Masehi (YYYY-MM-DD). Hari Hijriah berganti tengah malam WIB, bersamaan dengan tanggal Masehi.
export function hijriah(ymd = ymdWib()) {
  const n = hariKe(ymd), l = daftarAwal();
  if (!(n >= l[0].hari && n < l[l.length - 1].hari)) return null;
  let a = 0, b = l.length - 1; while (b - a > 1) { const t = (a + b) >> 1; if (l[t].hari <= n) a = t; else b = t; }
  const bl = l[a];
  return { d: n - bl.hari + 1, m: bl.m, y: bl.y, nama: BULAN_H[bl.m - 1], koreksi: !!bl.koreksi, panjang: l[a + 1].hari - bl.hari };
}
export const fmtHijriah = (ymd = ymdWib()) => { const h = hijriah(ymd); return h ? `${h.d} ${h.nama} ${h.y} H` : ""; };
// Awal bulan Hijriah (tanggal Masehi) menurut tabel + koreksi — dipakai layar pengaturan
export function awalBulanHijri(y, m) { const b = daftarAwal().find(x => x.y === y && x.m === m); return b ? { tgl: dariHari(b.hari), koreksi: !!b.koreksi, dasar: dariHari((DASAR.find(x => x.y === y && x.m === m) || b).hari) } : null; }

// Masehi panjang, mis. "Kamis, 3 Desember 2026"
export const HARI = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const BULAN_M = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const fmtMasehi = (ymd = ymdWib()) => { const [y, m, d] = ymd.split("-").map(Number); return `${HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${BULAN_M[m - 1]} ${y}`; };
