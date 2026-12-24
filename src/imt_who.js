// v13 Cek kesehatan bulanan: acuan IMT menurut umur (WHO 2007 BMI-for-age, 5–19 tahun).
// Baris tabel = [umur dalam bulan, L, M, S]. Nilai di antara dua baris dihitung lurus (interpolasi linear).
// z = ((IMT / M)^L − 1) / (L × S); bila L = 0: z = ln(IMT / M) / S.
// Kategori: z < −3 sangat kurus, z < −2 kurus, z > +1 gemuk (berisiko lebih), z > +2 obesitas, selain itu normal.
// Batas kategori tidak terpengaruh koreksi WHO untuk |z| > 3 (koreksi itu hanya menggeser angka di luar ±3).
//
// PENTING: tabel SENGAJA KOSONG. Nilai L, M, S harus disalin dari berkas resmi WHO, bukan dari ingatan.
// Isi dengan alat `node tools/sehat/lms_who.mjs <laki.csv> <perempuan.csv>` dari tabel WHO
// "BMI-for-age (5-19 years), z-scores, expanded tables" (kolom Month, L, M, S), lalu cocokkan contoh yang dicetak alat itu
// dengan tabel PDF WHO. Selama kosong, aplikasi hanya menampilkan angka IMT dengan keterangan "kategori belum bisa dihitung".
export const SUMBER = "WHO Growth Reference 2007, BMI-for-age 5–19 tahun";
export const TERVERIFIKASI = false;
export const LMS = {
  L: [], // laki-laki: [[bulan, L, M, S], ...] urut naik
  P: [], // perempuan
};
