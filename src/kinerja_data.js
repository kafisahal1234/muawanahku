// v6.98 Kinerja Ustadz — data & aturan (tanpa tampilan; dipakai aplikasi DAN pengirim notifikasi).
// Dasar: dokumen pondok "Job Description & SOP" dan "Budaya Kerja" (3 poros, 15 perilaku). Ustadz tidak mencentang apa pun:
// nilai dari input harian yang sudah ada — v8.31 SEMUA otomatis, tanpa penilaian manual atasan (mk_kinerjaNilai tidak dipakai lagi).
// Koleksi:
//   mk_kinerjaNilai/<staf>_<yyyy-mm>    { n: { <perilaku>: 1..4 }, oleh, ts }                       — penilaian atasan (kosong = Baik)
//   mk_kinerjaApresiasi/<id>            { ke, dari, p (perilaku), teks ≤200, ts }                   — "Jazakallah khairan" dari atasan
import { all, get } from "./store.js";
import * as L from "./logic.js";

export const POROS = [
  { id: "amanah", n: "Amanah", k: "Niat & integritas kerja" },
  { id: "kolaboratif", n: "Kolaboratif", k: "Kebersamaan & kepemimpinan" },
  { id: "bertumbuh", n: "Bertumbuh", k: "Profesionalisme & perbaikan" },
];
export const PERILAKU = [
  ["ikhlas", "Ikhlas", "Meluruskan niat dan bekerja sebagai ibadah", 0],
  ["disiplin", "Disiplin", "Tepat waktu, konsisten, dan taat aturan", 0],
  ["sop", "Taat SOP", "Bekerja sesuai standar dan prosedur", 0],
  ["tuntas", "Tuntas", "Menyelesaikan tugas dan bertanggung jawab atas hasil", 0],
  ["dampak", "Berdampak", "Menghasilkan manfaat nyata bagi santri dan lembaga", 0],
  ["tim", "Kerja Tim", "Saling mendukung untuk mencapai tujuan bersama", 1],
  ["ukhuwah", "Ukhuwah", "Menjaga persaudaraan, lisan, dan kehormatan rekan", 1],
  ["empati", "Empati", "Peka, peduli, dan ringan tangan membantu", 1],
  ["komando", "Satu Komando", "Selaras dengan keputusan dan arah pimpinan", 1],
  ["belajar", "Semangat Belajar", "Aktif meningkatkan ilmu dan keterampilan", 1],
  ["masukan", "Terbuka Masukan", "Menerima kritik tanpa sikap defensif", 2],
  ["target", "Berorientasi Target", "Memiliki sasaran kerja yang jelas dan terukur", 2],
  ["monev", "Monev", "Memantau, mengukur, dan mengevaluasi pekerjaan", 2],
  ["solutif", "Solutif", "Tidak berhenti pada keluhan, tetapi mencari solusi", 2],
  ["perbaikan", "Perbaikan Berkelanjutan", "Menindaklanjuti evaluasi menjadi perubahan nyata", 2],
].map(([id, n, k, p], i) => ({ id, no: i + 1, n, k, p }));
export const perilakuById = id => PERILAKU.find(x => x.id === id);
// selalu dinilai atasan (tidak bisa dicatat aplikasi); perilaku lain dinilai atasan hanya bila tidak ada data otomatisnya
export const DINILAI = ["tim", "ukhuwah", "komando", "masukan", "solutif"];
export const SKALA = [
  { v: 4, n: "Sangat baik", s: 100 },
  { v: 3, n: "Baik", s: 85 },
  { v: 2, n: "Cukup", s: 70 },
  { v: 1, n: "Perlu dibina", s: 50 },
];
export const skalaDari = v => SKALA.find(x => x.v === v) || SKALA[1];

const peran = g => (g && g.roles) || [];
export const punya = (g, r) => peran(g).includes(r);
export const kunciBulan = (sid, ym) => `${sid}_${ym}`;

// ---------- siapa menilai siapa ----------
const aktif = () => L.STAFF.filter(g => !g.hapus && !g.nonaktif);
const pondokAsramaMusyrif = g => (L.asramaOf(g.id) || {}).pondok;
export function bisaMenilai(rater, x) {
  if (!rater || !x || rater.id === x.id) return false;
  if (punya(x, "yayasan")) return false;
  if (punya(x, "mudir")) return punya(rater, "yayasan") || (punya(rater, "mudir") && !rater.mudirPondok && !!x.mudirPondok);
  if (punya(rater, "mudir")) return !rater.mudirPondok || !L.pondokStaff(x).length || L.pondokStaff(x).includes(rater.mudirPondok);
  if (punya(rater, "admin")) return true;
  if (punya(x, "wadir_tahfidz") || punya(x, "wadir_kurikulum") || punya(x, "wadir_kesantrian")) return false;
  if (punya(rater, "wadir_tahfidz") && punya(x, "guru_tahfidz")) return true;
  if (punya(rater, "wadir_kesantrian") && punya(x, "musyrif") && (!rater.pondok || pondokAsramaMusyrif(x) === rater.pondok)) return true;
  if (punya(rater, "wadir_kurikulum") && punya(x, "guru_mapel")) return true;
  return false;
}
// akun yang punya kinerja (semua staf aktif kecuali Yayasan)
// v19.8 akun yang hanya Petugas Kesehatan tidak dinilai (bukan ustadz pengajar/pengasuh)
const hanyaPetugas = g => peran(g).length > 0 && peran(g).every(r => r === "petugas_kesehatan");
export const stafDinilai = () => aktif().filter(g => !punya(g, "yayasan") && !hanyaPetugas(g));
export const bawahan = rater => stafDinilai().filter(x => bisaMenilai(rater, x));
// Mudir umum, Yayasan, Admin melihat hasil semua ustadz; Wadir melihat bawahannya.
// v19.8 Mudir khusus satu pondok (mudirPondok) hanya melihat ustadz pondoknya (= bawahan lewat bisaMenilai).
export const lihatSemua = st => ["yayasan", "admin"].some(r => punya(st, r)) || (punya(st, "mudir") && !st.mudirPondok);
export const bolehLihat = (st, x) => st.id === x.id || lihatSemua(st) || bisaMenilai(st, x);
export const nilaiDoc = (sid, ym) => get("kinerjaNilai", kunciBulan(sid, ym));
export const apresiasiKe = sid => all("kinerjaApresiasi").filter(a => a.ke === sid).sort((a, b) => b.ts - a.ts);
// atasan yang belum menyimpan penilaian bulan ini (untuk pengingat tgl 25 & 27)
export const belumDinilai = (rater, ym) => bawahan(rater).filter(x => !nilaiDoc(x.id, ym));
