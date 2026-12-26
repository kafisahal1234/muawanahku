# Aplikasi Android asli MuawanahQu (Kotlin)

Permintaan pemilik 26 Des 2026: "Tulis ulang Kotlin". Aplikasi web tetap dipakai dan tidak diubah.
Keduanya memakai database Firebase yang sama, jadi datanya satu.

## Yang sudah ada (tahap 0)

- Masuk staf (username + kata sandi), wali (NIS + kata sandi), dan kode akses lama. Aturannya sama dengan web.
- Beranda menurut peran: kepala hijau bersudut bulat, ubin ikon besar berwarna, 7 menu + Lainnya.
- Keluar akun. Belum ada data pondok yang disimpan di HP.
- Menu lain membuka penjelasan "belum dipindahkan" dengan tombol ke web.

Belum sama dengan web: kartu jadwal sholat, lencana angka di menu, tab Kabar dan Cari, atur urutan menu,
mode gelap, dan penyaringan menu menurut asrama/halaqah yang benar-benar dipegang.

## Urutan pembuatan

| Tahap | Isi | Koleksi utama (awalan `mk_`) |
|---|---|---|
| 1. Kerja harian ustadz | Absen halaqah, setoran dan tasmi', mutaba'ah, absen dan jurnal mapel | `setoran`, `absenHalaqah`, `motd`, `mutabaah`, `absenKelas`, `jadwal` |
| 2. Wali santri | Beranda ananda, hafalan, kehadiran, pengajuan izin, notifikasi | `santriEdit`, `santriRingkas`, `setoran`, `izin`, `izinAju`, `pushToken` |
| 3. Kesantrian | Izin, BAP, cek kesehatan bulanan, ceklis musyrif, rekap pimpinan | `izin`, `bap`, `cekSehat`, `khidmah`, `rekapPimpinan` |
| 4. Nilai dan laporan | Nilai mapel dan tahfidz, rapor, rekap, silabus, rapat evaluasi | `nilaiMapel`, `nilaiTahfidz`, `raporCatatan`, `silabus`, `rapat`, `tindakLanjut` |
| 5. Admin | Data Master, akun, kalender, pengumuman | `akun`, `staffEdit`, `asramaEdit`, `halaqahEdit`, `kalender`, `pengumuman` |
| 6. Ibadah dan belajar | Al-Qur'an, dzikir, jadwal sholat dan adzan, tajwid, kitab, games | sebagian besar berkas di dalam aplikasi |
| 7. Ganti yang lama | Pakai `com.muawanahqu.app` dan kunci tanda tangan Play Store, gantikan `android/` | |

Tiap tahap selesai setelah dicoba di HP dan angkanya sama dengan web.

## Aturan yang tidak boleh berubah

- Hak baca diputuskan `firestore.rules`, bukan menu aplikasi.
- Mudir dan Yayasan hanya menerima rekap (`mk_rekapPimpinan`). Rincian BAP dan kesehatan dipegang para Wadir.
- Hitungan (hafalan, nilai, rekap) harus diuji sama dengan `src/logic.js` sebelum dipakai.
- Tidak ada data asli di repo.

## Yang perlu dicek pemilik di Firebase Console

- Coba masuk dari APK memakai akun asli. Uji otomatis hanya memakai database tiruan.
  Bila ditolak padahal sandi benar, kemungkinan App Check atau pembatasan kunci API:
  aplikasi Android ini perlu didaftarkan di Firebase Console.

## Membuat APK

GitHub Actions "Aplikasi Android asli (Kotlin)" membuat `muawanahqu-coba-apk` tanpa rahasia apa pun.
APK ini versi coba (tanda tangan debug): untuk memasang versi coba yang lebih baru, hapus dulu yang lama.
