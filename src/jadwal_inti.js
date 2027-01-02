// Jadwal mengajar (v29.2): satu sumber untuk jam tiap pelajaran. Jam ditulis di pelajarannya sendiri, tidak lagi paten Jam 1 dan Jam 2.
// mk_jadwal/<id>: { hari, kelas, mapel, guru, mulai "HH.MM", selesai "HH.MM", jam, dari?, sampai?, hapus? }
//   dari / sampai = tanggal berlaku. Jadwal yang diganti di tengah jalan tidak dihapus: diberi `sampai` (dan `hapus: true` untuk aplikasi versi lama),
//   supaya absen, kehadiran, dan nilai yang sudah lewat tetap dihitung dengan jadwal lama.
//   jam = "j1" bila mulai sebelum 12.00, selain itu "j2"; hanya untuk "Libur sebagian" di Kalender (KBM pagi / siang) dan jadwal bawaan tanpa jam.
import { DATA } from "./data.js";
import { S } from "./store.js";

export const JAM = DATA.jam.map((j, i) => ({ ...j, nama: i ? "siang" : "pagi", ket: i ? "mulai 12.00 ke atas" : "mulai sebelum 12.00" }));
export const jamById = id => JAM.find(j => j.id === id);

// "7", "715", "1015", "10:15", "10.15" → "10.15"; selain jam = ""
export function rapikanJam(v) {
  const t = String(v == null ? "" : v).trim(), m = /^(\d{1,2})(?:\s*[.:,\s]\s*(\d{1,2}))?$/.exec(t) || /^(\d{1,2})(\d{2})$/.exec(t); if (!m) return "";
  const j = Number(m[1]), mn = m[2] == null ? 0 : m[2].length === 1 ? Number(m[2]) * 10 : Number(m[2]);
  return j < 24 && mn < 60 ? `${String(j).padStart(2, "0")}.${String(mn).padStart(2, "0")}` : "";
}
export const paruhHari = mulai => (mulai < "12.00" ? "j1" : "j2");
export const teksJam = j => (j && j.mulai ? `${j.mulai}–${j.selesai}` : "");
export const urutJam = (a, b) => a.mulai.localeCompare(b.mulai) || a.selesai.localeCompare(b.selesai);
export const urutJadwal = (a, b) => urutJam(a, b) || String(a.kelas).localeCompare(String(b.kelas));

let _j = { ov: undefined, semua: null, kini: null, hari: new Map(), id: new Map() };
function susun() {
  const ov = S.data.jadwal; if (_j.semua && _j.ov === ov) return _j;
  const o = ov || {}, bawaan = new Set(DATA.jadwal.map(j => j.id)), l = DATA.jadwal.map(j => ({ ...j, ...(o[j.id] || {}), id: j.id }));
  Object.entries(o).forEach(([id, v]) => { if (!bawaan.has(id)) l.push({ ...v, id }); });
  const semua = l.filter(j => (!j.hapus || j.sampai) && DATA.hari.includes(j.hari)).map(j => {
    const lama = DATA.jam.find(x => x.id === j.jam) || {}, mulai = rapikanJam(j.mulai) || lama.mulai, selesai = rapikanJam(j.selesai) || lama.selesai;
    return mulai && selesai ? { ...j, mulai, selesai, jam: paruhHari(mulai) } : null; }).filter(Boolean);
  _j = { ov, semua: Object.freeze(semua), kini: Object.freeze(semua.filter(j => !j.sampai)), hari: new Map(), id: new Map(semua.map(j => [j.id, j])) };
  return _j;
}
// jadwal yang dipakai sekarang (yang sudah diganti tidak ikut). Hasil dibekukan; disimpan sementara selama data jadwal tidak berubah.
export const jadwalAll = () => susun().kini;
// termasuk jadwal lama yang sudah diganti, untuk membaca catatan yang sudah lewat
export const jadwalSemua = () => susun().semua;
export const jadwalById = id => susun().id.get(id) || null;
export const berlakuPada = (j, tgl) => (!j.dari || j.dari <= tgl) && (!j.sampai || j.sampai >= tgl);
export function jadwalNamaHari(h) { const x = susun(); let r = x.hari.get(h); if (!r) { r = x.semua.filter(j => j.hari === h); x.hari.set(h, r); } return r; }

// Daftar Jam 1, Jam 2, dan seterusnya (v29.4), disusun Wadir Kurikulum: mk_kalender/setelan.jamKbm [{ mulai, selesai }]. Belum pernah disusun = dua jam bawaan.
// Hanya untuk memudahkan mengisi; yang dipakai absen, pengingat, dan rekap tetap jam di tiap pelajaran, yang boleh di luar daftar ini.
export function daftarJam() {
  const s = ((S.data.kalender || {}).setelan || {}).jamKbm, l = (Array.isArray(s) ? s : DATA.jam).filter(j => j && j.mulai && j.selesai);
  return l.map(j => ({ mulai: j.mulai, selesai: j.selesai, k: teksJam(j) })).sort(urutJam).map((j, i) => ({ ...j, nama: `Jam ${i + 1}` }));
}
export const namaJam = (j, d = daftarJam()) => (d.find(x => x.k === teksJam(j)) || {}).nama || "";

// dua pelajaran bertabrakan: hari sama, jamnya bersinggungan, dan kelas atau gurunya sama
export const tabrak = (a, b) => a.hari === b.hari && a.mulai < b.selesai && b.mulai < a.selesai && (a.kelas === b.kelas || a.guru === b.guru);
export const bentrok = (slot, kecuali, daftar = jadwalAll()) => daftar.filter(j => j.id !== kecuali && tabrak(j, slot));
