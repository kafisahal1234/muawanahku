// Pembuat soal dari data Al-Qur'an di aplikasi (lanjutan ayat dan data surah, mushaf Kemenag), dipakai kuis bertingkat dan permainan Games Islami.
// Kuis lima soal "Kuis Islami" (v7.8: kartu di Beranda, papan pekanan, koleksi mk_kuis) dihapus 1 Jan 2027 atas permintaan pemilik; data lamanya tidak disentuh.
import { SURAH, JUZ } from "./quran_meta.js";
import { acak, namaSurah } from "./hariini.js";
const MUSHAF = "Mushaf Al-Qur'an Standar Indonesia (Kemenag RI)";
import { ambil, susun } from "./acak.js";
export { ambil, susun };
// kata dasar kasar (buang awalan/akhiran) agar arti yang mirip ("Berkuasa"–"Kuasa", "Pengampun"–"Ampun") tidak jadi pengecoh
const AWAL = ["meng", "mem", "men", "me", "peng", "pem", "pen", "pe", "ber", "ter", "ke", "di", "se"], AKHIR = ["kan", "nya", "an", "i"];
const dasar = w => { for (const p of AWAL) if (w.startsWith(p) && w.length - p.length >= 4) { w = w.slice(p.length); break; } for (const x of AKHIR) if (w.endsWith(x) && w.length - x.length >= 4) { w = w.slice(0, -x.length); break; } return w; };
const pangkal = t => String(t).toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/)
  .filter(w => w.length > 2 && !["yang", "maha", "lagi", "dan", "segala", "pemberi", "memberi", "atas", "para", "dari", "penuh", "sangat"].includes(w)).map(dasar);
export const mirip = (a, b) => { const x = pangkal(a), y = pangkal(b); return x.some(w => y.some(v => w === v || (w.length >= 4 && v.length >= 4 && (w.includes(v) || v.includes(w))))); };
// pilih n pengecoh dari daftar (urutan acak) yang lolos syarat
export function pengecoh(r, kandidat, ok, n = 3) { const out = []; for (const c of acak(kandidat, Math.floor(r() * 1e9))) { if (out.length >= n) break; if (ok(c, out)) out.push(c); } return out; }
export function soalLanjut(H, r, hanya) {
  const MAKS = 110, calon = [];
  Object.keys(H.pendek).forEach(k => {
    if (hanya && !hanya.includes(Number(k))) return;
    const s = Number(k), a = H.pendek[k], unik = t => a.filter(x => x === t).length === 1;
    for (let n = 1; n < a.length; n++) { const t1 = a[n - 1], t2 = a[n]; if (t1.length <= MAKS && t2.length <= MAKS && unik(t1) && unik(t2)) calon.push([s, n]); }
  });
  for (let coba = 0; coba < 20; coba++) {
    const [s, n] = ambil(r, calon), a = H.pendek[s], benar = a[n];
    const lain = a.map((t, i) => [t, i]).filter(([t, i]) => i !== n && i !== n - 1 && t.length <= MAKS && t !== benar).map(([t]) => t);
    const sl = pengecoh(r, [...new Set(lain)], (c, o) => !o.includes(c)); if (sl.length < 3) continue;
    const { opsi, benar: b } = susun(r, benar, sl);
    return { jenis: "Lanjutan ayat", t: `Lanjutkan ayat berikut (QS. ${namaSurah(s)}: ${n})`, ar: a[n - 1], opsi: opsi.map(x => ({ ar: x })), benar: b,
      sumber: `QS. ${namaSurah(s)}: ${n}–${n + 1} · ${MUSHAF}`, buka: ["quranAyat", { s, a: n }], bukaT: "Baca surahnya" };
  }
  return null;
}
const DIKENAL = [1, 2, 3, 12, 18, 19, 36, 55, 56, 67, ...Array.from({ length: 37 }, (_, i) => 78 + i)];
export function soalSurah(r, sub, hanya) {
  const s = ambil(r, hanya || DIKENAL), [nm, , arti, jml, gol] = SURAH[s - 1], dasar = { jenis: "Mengenal surah", sumber: MUSHAF, buka: ["quranAyat", { s, a: 1 }], bukaT: "Buka surahnya" };
  const angka = (benar, lo, hi) => { const c = []; for (let v = Math.max(lo, benar - 6); v <= Math.min(hi, benar + 6); v++) if (v !== benar) c.push(v);
    const sl = pengecoh(r, c, (v, o) => !o.includes(v)); const op = [benar, ...sl].sort((a, b) => a - b); return { opsi: op.map(v => ({ t: String(v) })), benar: op.indexOf(benar) }; };
  if (sub === "urut") return { ...dasar, t: `Surah ${nm} adalah surah ke-berapa dalam Al-Qur'an?`, ...angka(s, 1, 114) };
  if (sub === "ayat") return { ...dasar, t: `Berapa jumlah ayat surah ${nm}?`, ...angka(jml, 3, 286) };
  if (sub === "jenis") return { ...dasar, t: `Surah ${nm} tergolong surah …`, opsi: [{ t: "Makkiyah" }, { t: "Madaniyah" }], benar: gol === "Makkiyah" ? 0 : 1, sumber: MUSHAF + " (keterangan surah)" };
  if (sub === "juz") {
    const awal = JUZ.map((x, j) => [j + 1, x[0], x[1]]).filter(x => x[2] === 1 && x[0] > 1), [j, sb] = ambil(r, awal).slice(0, 2);
    const sl = pengecoh(r, [...new Set(JUZ.map(x => x[0]).filter(v => v !== sb))], (v, o) => !o.includes(v));
    const { opsi, benar } = susun(r, sb, sl);
    return { ...dasar, t: `Juz ${j} diawali dengan surah …`, opsi: opsi.map(v => ({ t: namaSurah(v) })), benar, buka: ["quranAyat", { s: sb, a: 1 }] };
  }
  // arti nama surah
  const sl = pengecoh(r, SURAH.map((x, i) => i + 1).filter(v => v !== s), (v, o) => !mirip(SURAH[v - 1][2], arti) && SURAH[v - 1][2] !== arti && !o.some(u => SURAH[u - 1][2] === SURAH[v - 1][2]));
  const { opsi, benar } = susun(r, s, sl);
  return { ...dasar, t: `Arti nama surah ${nm} adalah …`, opsi: opsi.map(v => ({ t: SURAH[v - 1][2] })), benar };
}
const _soal = {};
