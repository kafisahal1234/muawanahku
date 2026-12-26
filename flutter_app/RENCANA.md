# MuawanahQu untuk Android dan iPhone (Flutter)

Pilihan pemilik 26 Des 2026: Flutter, satu kode untuk Android dan iPhone. Web tetap dipakai dan tidak diubah;
keduanya memakai database Firebase yang sama.

## Yang sudah ada (tahap 0)

- Masuk staf, wali (NIS + kata sandi), dan kode akses lama. Aturannya sama dengan web.
- Beranda mengikuti web: kepala hijau, kartu sholat (hitungan dan tanggal Hijriah sama), menu 7 + Lainnya, lima tab bawah.
- Tahap 1, bagian pertama: absen halaqah (sesi menurut hari dan libur, izin terisi otomatis, tidak menimpa isian yang sudah ada).
  Belum: guru pengganti dan koreksi (lewat web).
- Menu dan tab lain membuka penjelasan "belum dipindahkan" dengan tombol ke web.

Belum sama dengan web: kartu Tugas hari ini dan ringkasan ananda, lencana angka, latar foto di kepala, tombol Atur menu,
Jadwal Sholat lengkap, koreksi awal bulan Hijriah oleh Admin, mode gelap, dan penyaringan menu menurut asrama/halaqah.

## Urutan pembuatan

| Tahap | Isi | Koleksi utama (awalan `mk_`) |
|---|---|---|
| 1. Kerja harian ustadz | Tugas hari ini, absen halaqah, setoran dan tasmi', mutaba'ah, absen dan jurnal mapel | `setoran`, `absenHalaqah`, `motd`, `mutabaah`, `absenKelas`, `jadwal` |
| 2. Wali santri | Ringkasan ananda, hafalan, kehadiran, pengajuan izin, notifikasi | `santriEdit`, `santriRingkas`, `setoran`, `izin`, `izinAju`, `pushToken` |
| 3. Kesantrian | Izin, BAP, cek kesehatan bulanan, ceklis musyrif, rekap pimpinan | `izin`, `bap`, `cekSehat`, `khidmah`, `rekapPimpinan` |
| 4. Nilai dan laporan | Nilai, rapor, rekap, silabus, rapat evaluasi | `nilaiMapel`, `nilaiTahfidz`, `raporCatatan`, `silabus`, `rapat`, `tindakLanjut` |
| 5. Admin | Data Master, akun, kalender, pengumuman | `akun`, `staffEdit`, `asramaEdit`, `halaqahEdit`, `kalender`, `pengumuman` |
| 6. Ibadah dan belajar | Al-Qur'an, dzikir, jadwal sholat dan adzan, tajwid, kitab, games | sebagian besar berkas di dalam aplikasi |
| 7. Ganti yang lama | Pakai `com.muawanahqu.app` dan kunci toko, gantikan `android/` dan `ios/` | |

## Aturan yang tidak boleh berubah

- Hak baca diputuskan `firestore.rules`, bukan menu aplikasi.
- Mudir dan Yayasan hanya menerima rekap. Rincian BAP dan kesehatan dipegang para Wadir.
- Hitungan harus diuji sama dengan kode web sebelum dipakai (`uji/buat_data.mjs`).
- Tidak ada data asli di repo.

## Yang perlu disiapkan pemilik

- Coba masuk dari APK dengan akun asli (uji otomatis hanya memakai database tiruan).
- iPhone: akun Apple Developer (99 USD per tahun) untuk memasang di iPhone, dan mendaftarkan aplikasi iOS
  `com.muawanahqu.app.asli` di Firebase Console (sekarang appId iOS masih pengganti).
