// Absen guru mapel berbasis lokasi (permintaan pemilik 2 Jan 2027): hitungan dan data, tanpa tampilan. Layarnya: absen_guru.js.
// mk_absenGuruAtur/atur: { aktif, lokasi: {id: {nama, lat, lng, jarak, urut}}, buka, telat, masa: [{dari, sampai?}], oleh, ts }  (hanya Akun Server)
//   masa = rentang absen dinyalakan (ms); pelajaran di luar masa tidak pernah dihitung tidak hadir.
// mk_absenGuru/<tanggal>_<jadwal>: { bulan, tanggal, jadwal, guru, kelas, mapel, mulai, selesai, status, ts, cara, ... }
//   cara "lokasi" = guru sendiri (lokasi, jarak, akurasi dalam meter; titik HP-nya tidak disimpan) · "catat" = Wadir Kurikulum (oleh, ket, pengganti).
// Jam, batas terlambat, dan status diperiksa lagi di firestore.rules: ubah keduanya bersamaan.
import { S, all, get, dengarGabung } from "./store.js";
import * as L from "./logic.js";

export const STATUS = { H: ["Hadir", "green"], T: ["Terlambat", "gold"], I: ["Izin", "blue"], G: ["Digantikan", "blue"], A: ["Tidak hadir", "red"] };
export const AWAL = { aktif: false, buka: 15, telat: 15, masa: [], lokasi: { p29: { nama: "Pondok 29", jarak: 100, urut: 1 }, p21: { nama: "Pondok 21", jarak: 100, urut: 2 } } };
export function atur() { const d = get("absenGuruAtur", "atur"); return d ? { ...AWAL, ...d } : AWAL; }
export const adaTitik = x => !!x && Number.isFinite(x.lat) && Number.isFinite(x.lng);
export const lokasiSemua = (a = atur()) => Object.entries(a.lokasi || {}).map(([id, x]) => ({ id, ...x })).sort((x, y) => (x.urut || 0) - (y.urut || 0));
export const aktif = () => { const a = atur(); return !!a.aktif && lokasiSemua(a).some(adaTitik); };

// meter antara dua titik
export function jarakMeter(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r, h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h))));
}
export const teksJarak = m => (m >= 1000 ? `${(m / 1000).toFixed(1).replace(".", ",")} km` : `${m} meter`);
// Titik dari tempelan Google Maps: "-5.11, 105.30", tautan berisi !3d…!4d…, @lat,lng, atau q=lat,lng. Selain itu null.
export function bacaTitik(t) {
  const s = decodeURIComponent(String(t || "").replace(/%(?![0-9a-f]{2})/gi, "%25")), m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(s) || /(-?\d{1,2}\.\d+)\s*,\s*\+?(-?\d{1,3}\.\d+)/.exec(s);
  if (!m) return null; const lat = +(+m[1]).toFixed(6), lng = +(+m[2]).toFixed(6);
  return lat > -11.5 && lat < 6.5 && lng > 94 && lng < 142 ? { lat, lng } : null;
}
// lokasi absen terdekat: { ...lokasi, m, dalam }; yang areanya memuat titik itu didahulukan
export function terdekat(titik, a = atur()) {
  const l = lokasiSemua(a).filter(adaTitik).map(x => { const m = jarakMeter(titik, x); return { ...x, m, dalam: m <= x.jarak }; });
  return l.sort((x, y) => y.dalam - x.dalam || x.m - y.m)[0] || null;
}

// ---------- waktu ----------
export const msJam = (tgl, jam) => Date.parse(`${tgl}T${jam.replace(".", ":")}:00+07:00`);
const MENIT = 60000;
// batas "15 menit" dihitung sampai menit itu habis: masuk 07.30, pukul 07.45 masih hadir, 07.46 terlambat
export const waktuAbsen = (j, tgl, a = atur()) => { const masuk = msJam(tgl, j.mulai); return { masuk, buka: masuk - a.buka * MENIT, telat: masuk + (a.telat + 1) * MENIT, tutup: msJam(tgl, j.selesai) + MENIT }; };
export const statusJam = (j, tgl, ms, a = atur()) => (ms < waktuAbsen(j, tgl, a).telat ? "H" : "T");
export const jamMs = ms => { const w = L.wib(ms), p = n => String(n).padStart(2, "0"); return `${p(w.j)}.${p(w.mn)}`; };
const dalamMasa = (ms, a) => (a.masa || []).some(x => ms >= x.dari && (!x.sampai || ms < x.sampai));
// masa baru saat saklar diubah
export function masaBaru(masa, nyala, ms) {
  const l = (masa || []).map(x => ({ ...x })), akhir = l[l.length - 1], buka = akhir && !akhir.sampai;
  if (nyala && !buka) l.push({ dari: ms }); if (!nyala && buka) akhir.sampai = ms; return l;
}

// ---------- data ----------
export const idAbsen = (j, tgl) => `${tgl}_${j.id}`;
export const pengawas = st => !!st && (st.roles || []).some(r => r === "wadir_kurikulum" || r === "mudir");
export const bolehCatat = st => !!st && (st.roles || []).includes("wadir_kurikulum");
export const dengarSaya = gid => dengarGabung("absenGuru", ["guru", gid]);
export function dengarRentang(rg) { let b = rg.dari.slice(0, 7), siap = true; const s = (rg.sampai < L.today() ? rg.sampai : L.today()).slice(0, 7); for (let i = 0; b <= s && i < 12; i++) { const x = dengarGabung("absenGuru", ["bulan", b]); siap = siap && x; const [y, m] = b.split("-").map(Number); b = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`; } return siap; }
// keadaan satu pelajaran: k = H T I G A, "buka" (bisa absen sekarang), "nanti", atau null (absen belum dinyalakan waktu itu)
export function keadaan(j, tgl, kini = L.kini(), a = atur()) {
  const d = get("absenGuru", idAbsen(j, tgl)); if (d && STATUS[d.status] && d.guru === j.guru) return { k: d.status, d };
  const w = waktuAbsen(j, tgl, a); if (!dalamMasa(w.masuk, a)) return { k: null };
  const iz = all("izinGuru").find(i => i.guru === j.guru && i.tanggal === tgl); if (iz) return { k: iz.pengganti ? "G" : "I", iz };
  return { k: kini < w.buka ? "nanti" : kini < w.tutup ? "buka" : "A", w };
}
export const pelajaranHari = (tgl, saring) => L.jadwalHari(tgl).filter(j => !saring || saring(j)).sort(L.urutJadwal);
// Rekap per guru: pelajaran yang sudah dicatat atau sudah selesai dalam masa absen
export function rekap(rg, saring, kini = L.kini()) {
  const a = atur(), rh = L.rentangHitung(rg), m = new Map(); if (rh.kosong) return [];
  for (let t = rh.dari; t <= rh.sampai; t = L.addDays(t, 1)) pelajaranHari(t, saring).forEach(j => {
    const x = keadaan(j, t, kini, a); if (!STATUS[x.k]) return;
    if (!m.has(j.guru)) m.set(j.guru, { guru: j.guru, H: 0, T: 0, I: 0, G: 0, A: 0, n: 0, l: [] });
    const r = m.get(j.guru); r[x.k]++; r.n++; r.l.push({ j, t, x });
  });
  return [...m.values()].map(r => ({ ...r, hadir: r.H + r.T, izin: r.I + r.G, pct: r.n ? Math.round(((r.H + r.T) / r.n) * 100) : null, l: r.l.reverse() })).sort((x, y) => L.staffAman(x.guru).nama.localeCompare(L.staffAman(y.guru).nama));
}
// tugas di Beranda guru (bentuk sama dengan daftarTugas di s_home.js); go diisi pemanggil
export function tugasAbsen(st, tgl) {
  if (!aktif()) return []; dengarSaya(st.id); const a = atur();
  return pelajaranHari(tgl, j => j.guru === st.id).map(j => { const x = keadaan(j, tgl, undefined, a); if (!["H", "T", "A", "buka", "nanti"].includes(x.k)) return null;
    return { t: `Absen guru, ${L.mapelById(j.mapel).nama} ${j.kelas}`, jam: jamMs(waktuAbsen(j, tgl, a).buka), ok: x.k === "H" || x.k === "T", info: x.k === "A",
      s: x.k === "H" || x.k === "T" ? `${STATUS[x.k][0]}${x.d.cara === "lokasi" ? " pukul " + jamMs(x.d.ts) : ""}` : x.k === "A" ? "Terlewat, hubungi Wadir Kurikulum" : `Dari area pondok, tepat waktu sampai ${jamMs(waktuAbsen(j, tgl, a).telat - MENIT)}` }; }).filter(Boolean);
}
