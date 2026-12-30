# Bahan Google Play (belum diunggah, menunggu perintah Kafi)

Dibaca dari halaman resmi Play Console Help, Desember 2026. Periksa lagi sebelum mengisi, karena aturannya sering berubah.

## Berkas
- `muawanahqu-toko-1.0.0-<nomor>.aab`, dibuat alur "berkas-toko" (`.github/workflows/flutter.yml`) pada setiap uji penuh: bertanda tangan kunci tetap, nama "MuawanahQu", nomor naik sendiri.
- Target API 36 (syarat Google sejak 31 Agustus 2026), HP paling lama Android 7.
- Nama paket `com.muawanahqu.app.asli` sudah terdaftar di Firebase. **Tidak bisa diganti sesudah terbit.** `com.muawanahqu.app` lebih rapi, tetapi perlu pendaftaran baru di Firebase (izin Kafi) lalu diuji ulang.
- Sesudah unggahan pertama, Google menandatangani ulang: SHA-1 dan SHA-256 "App signing key" di Play Console ditambahkan ke Firebase (izin Kafi). Tanpa itu akun Google (menu Akun dan Pengaturan tamu) gagal di versi toko.

## Akun pribadi: yang wajib
1. Uji tertutup dulu: 12 orang ikut terus 14 hari berturut-turut (akun dibuat sesudah 13 November 2023), baru boleh minta rilis. Google menanyakan masukan penguji dan apa yang diperbaiki, jadi catat masukannya.
2. Akun untuk pemeriksa Google: satu akun ustadz dan satu akun wali **contoh**, tanpa data santri asli. Perlu keputusan Kafi, karena akun di aplikasi melihat data pondok.

## Catatan kesehatan santri
- Google mewajibkan akun organisasi untuk "health apps, such as medical apps". Contoh aplikasi medis termasuk catatan kesehatan elektronik dan pengelolaan penyakit.
- MuawanahQu bukan aplikasi kesehatan, tetapi punya fitur catatan sakit, obat, dan cek kesehatan. Aplikasi begini tetap kena aturan kesehatan (deklarasi, kebijakan privasi, kalimat "bukan alat medis"). Apakah akun pribadi boleh, halamannya tidak menyebut dengan jelas: risiko ditolak ada.
- Pilihan (Kafi yang memutuskan, fitur belum diubah):
  1. Menu kesehatan tidak ikut di versi toko, tetap ada di web.
  2. Akun organisasi atas nama yayasan: perlu nomor D-U-N-S (gratis dari Dun & Bradstreet).
  3. Dikirim lengkap dengan deklarasi, siap bila ditolak.

## Isian halaman toko
- **Nama (30):** MuawanahQu
- **Deskripsi singkat (80):** Al-Qur'an, dzikir, kitab, dan kabar santri Kampung Qur'an Al Muawanah.
- **Kategori:** Pendidikan. **Iklan:** tidak ada. **Kebijakan privasi:** https://login.muawanahqu.com/privasi.html
- **Hapus akun:** https://login.muawanahqu.com/privasi.html#hapus-akun; tamu Google juga bisa di Pengaturan, Ubah data, Hapus data saya.
- **Kontak:** email yang dipilih Kafi (tampil ke umum).
- **Deskripsi lengkap:**

> MuawanahQu adalah aplikasi Pondok Tahfidz Modern Kampung Qur'an Al Muawanah, Metro, Lampung.
>
> Tanpa akun, siapa saja bisa memakai:
> • Al-Qur'an dengan terjemah, tafsir, murottal, dan warna tajwid
> • Dzikir, doa, tasbih, dan jadwal sholat
> • Fiqih dan kitab berharakat dengan terjemah
> • Tanya Kitab, mencari jawaban dari kitab beserta sumbernya
> • Pelajaran tajwid, kamus tiga bahasa, dan Games Islami untuk anak
> • Kabar pondok dan info pendaftaran
>
> Wali santri bisa melihat perkembangan ananda: hafalan, kehadiran, nilai, rapor, dan pengumuman. Ustadz memakainya untuk absen, setoran hafalan, jurnal mengajar, dan laporan. Akun wali dan ustadz dibuat oleh pondok.
>
> Jawaban di Tanya Kitab untuk belajar, bukan fatwa. Tanyakan lagi kepada guru, ustadz, ulama, atau kiai.

- **Gambar:** sudah dibuat di `/mnt/project-files/muawanahqu-play-store/` (ikon 512, gambar utama 1024x500, 8 gambar layar 1215x2160 dari menu tamu, tanpa data santri; contoh gambar utama belum dilihat Kafi). Membuat ulang layar: `UKURAN=405x720 ATAS=24 BAWAH=0 SKALA=3 GAMBAR=/tmp/t flutter test --no-pub test/gambar_layar.dart --name '^(beranda-tamu|mushaf|kitab|tanya|dzikir|kamus-awal|games)$'`.

## Pernyataan di Play Console
| Bagian | Isian |
|---|---|
| Pemutar di latar belakang (mediaPlayback) | murottal tetap berbunyi saat layar terkunci; perlu video singkat: buka surah, tekan putar, kunci HP |
| Mikrofon | merekam latihan bacaan (hanya di HP) dan mengucapkan pertanyaan |
| Lokasi perkiraan | menghitung jadwal sholat di HP, tidak dikirim |
| Notifikasi | pengingat dan kabar pondok |
| Data yang dikumpulkan | nama, email (bila masuk Google), kontak wali, foto, pesan dan komentar, catatan kesehatan santri, pemakaian aplikasi, catatan kesalahan, jenis HP |
| Dijual atau untuk iklan | tidak. Terenkripsi saat dikirim: ya. Bisa minta dihapus: ya |
| Isi buatan pengguna | kabar, story, dan komentar; ada tombol Laporkan dan Admin bisa menghapus |
| Usia | menu umum juga dipakai anak: isi "Target audience" dengan jujur; bila anak dipilih, aturan Families berlaku |
| Aplikasi kesehatan | sesuai pilihan di atas |
