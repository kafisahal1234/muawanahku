// v6.1 "Yang baru di aplikasi": ringkasan tiap pembaruan.
// - Lembar muncul SEKALI setelah aplikasi diperbarui, hanya bila ada pembaruan `penting` untuk akun ini.
// - Riwayat lengkap: Akun → Yang baru di aplikasi (layar `yangBaru`).
// Setiap rilis yang terasa bagi pengguna: tambahkan entri PALING ATAS di RIWAYAT.
//   staf = poin untuk akun ustadz/staf, wali = poin untuk wali (bahasa orang tua; kosongkan bila tidak terasa bagi wali).
//   penting: true = lembar muncul; false = hanya dicatat di riwayat.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Sheet, Btn, Empty } from "./ui.js";
import { VERSI } from "./s_system.js";

export const RIWAYAT = [
  { v: "v7.6", tgl: "17 Desember 2026", penting: false,
    staf: ["Artikel Islami kini bersampul gambar: foto dari situs sumber bila tersedia, atau ilustrasi (masjid, tangan berdoa, mushaf, mimbar, lentera, keluarga)."],
    wali: ["Bacaan Islami di Beranda kini bersampul gambar agar lebih menarik."] },
  { v: "v7.5", tgl: "17 Desember 2026", penting: true,
    staf: ["Artikel Islami: bacaan terbaru dari Kemenag, Muhammadiyah, pesantren NU, dan lembaga Islam resmi lainnya — tampil di bawah Beranda dan menu Artikel Islami, diperbarui otomatis.", "Artikel dibuka dari situs resminya lewat jendela baca, lalu kembali ke aplikasi. Ada Simpan, Bagikan, dan Artikel terkait."],
    wali: ["Ada bacaan Islami terbaru dari lembaga resmi di bawah Beranda, diperbarui otomatis. Ketuk untuk membaca, lalu tutup untuk kembali ke aplikasi."] },
  { v: "v7.4", tgl: "17 Desember 2026", penting: false,
    staf: ["Dzikir & Doa: sebagian besar doa kini dilengkapi keutamaan & dalil, waktu & cara membaca, dan tautan sumber dari NU Online, Muhammadiyah, MUI, atau Kemenag."],
    wali: ["Dzikir & Doa: sebagian besar doa kini dilengkapi keutamaan, cara membaca, dan sumber penjelasan dari lembaga Islam resmi."] },
  { v: "v7.3", tgl: "17 Desember 2026", penting: true,
    staf: ["Dzikir & Doa → Doa: kategori baru Doa Mustajab (14 doa) dan Doa Ketika Sedih & Gelisah (7 doa), lengkap dengan keutamaan, dalil hadits, dan tautan penjelasan dari NU Online, Muhammadiyah, MUI, dan Kemenag."],
    wali: ["Menu Dzikir & Doa kini punya Doa Mustajab dan Doa Ketika Sedih & Gelisah, lengkap dengan keutamaan dan dalilnya."] },
  { v: "v7.2", tgl: "17 Desember 2026", penting: false,
    staf: ["Menu Dokumen Pondok berganti nama menjadi Info Pondok."], wali: ["Di menu Akun, Dokumen pondok kini bernama Info Pondok."] },
  { v: "v7.1", tgl: "17 Desember 2026", penting: true,
    staf: ["Dokumen Pondok kini dibaca langsung seperti halaman informasi: isi PDF tampil di layar tanpa perlu diunduh, teks dirapikan (judul, nomor, butir)."],
    wali: ["Aturan dan informasi pondok kini bisa dibaca langsung di aplikasi tanpa mengunduh berkas."] },
  { v: "v7.0", tgl: "17 Desember 2026", penting: false,
    staf: ["Menu Beranda di HP kini 2 baris: 7 menu + Lainnya. Menu lain dibuka lewat Lainnya, urutan diatur lewat Lainnya → Atur."], wali: [] },
  { v: "v6.99", tgl: "17 Desember 2026", penting: true,
    staf: ["Kartu \"Penyemangat hari ini\" di Beranda: slogan pondok, ayat/hadits, dan budaya kerja, berganti tiap hari.", "Admin: atur isinya di Data Master → Slogan & Penyemangat."],
    wali: ["Ada kartu \"Penyemangat hari ini\" di Beranda, berganti tiap hari."] },
  { v: "v6.98", tgl: "17 Desember 2026", penting: true,
    staf: ["Menu baru Kinerja: nilai bulanan dari 15 perilaku Budaya Kerja (Amanah, Kolaboratif, Bertumbuh).",
      "Sebagian besar terisi otomatis dari input harian yang sudah ada (ceklis musyrif, absen, jurnal, mutaba'ah, capaian santri). Tidak ada yang perlu dicentang.",
      "Atasan menilai 5 perilaku (bawaannya Baik, ubah yang menonjol saja) dan bisa mengirim apresiasi \"Jazakallah khairan\".",
      "Mudir dan Yayasan melihat hasil nilai tiap ustadz, bukan isi inputnya."],
    wali: [] },
  { v: "v6.97", tgl: "16 Desember 2026", penting: false,
    staf: ["Rekap KBM/Rekap Mapel & Rekap Nilai (Wadir Kurikulum): kini menampilkan nilai akhir per mapel (rata-rata & persen tuntas KKM), tidak hanya kehadiran/jurnal. Kesimpulan evaluasi menyebutkan mapel & kelas mana yang paling banyak nilainya di bawah KKM sebagai bahan tindak lanjut."],
    wali: [] },
  { v: "v6.96", tgl: "16 Desember 2026", penting: false,
    staf: ["Saat Kalender diatur \"Semua libur\" (mis. libur panjang Lebaran), ziyadah (tambah hafalan) kini ikut ditutup juga — sebelumnya ziyadah tetap bisa diisi saat semua kegiatan lain libur."],
    wali: [] },
  { v: "v6.95", tgl: "16 Desember 2026", penting: false,
    staf: ["Video Story lebih dari 30 detik kini bisa dipotong langsung di aplikasi (geser pilih bagian, seperti WA/IG), tidak langsung ditolak."],
    wali: [] },
  { v: "v6.94", tgl: "16 Desember 2026", penting: false,
    staf: ["Video Story dibatasi 2× unggah per akun per hari (foto tidak dibatasi) agar biaya penyimpanan video tetap terkendali."],
    wali: [] },
  { v: "v6.93", tgl: "16 Desember 2026", penting: false,
    staf: ["Video Story: ditambah putaran kecil saat sedang memuat (sebelumnya layar hitam diam tanpa tanda apa-apa)."],
    wali: [] },
  { v: "v6.92", tgl: "16 Desember 2026", penting: false,
    staf: ["Perbaikan: video di Story sempat gagal tersimpan (aturan database belum mengenali video) — sudah diperbaiki."],
    wali: [] },
  { v: "v6.91", tgl: "15 Desember 2026", penting: true,
    staf: ["Story kini bisa berupa video (maks. 30 detik, dengan suara) — perlu paket Blaze aktif. Tanpa stiker/teks/filter dulu, cukup video + keterangan singkat."],
    wali: ["Story ustadz/staf kini bisa berupa video singkat, tidak hanya foto."] },
  { v: "v6.90", tgl: "15 Desember 2026", penting: true,
    staf: ["Pelajaran Tajwid kini seperti buku pelajaran: daftar isi, tiap bab ada pendahuluan, subbab bernomor (pengertian bahasa & istilah, hurufnya, cara membaca, contoh ayat, kesalahan yang sering terjadi), rangkuman, dan latihan bab.",
      "Gambar letak makhraj diganti gambar penampang mulut & tenggorokan standar (lengkap 3 bagian tenggorokan).",
      "Permainan dibuat santai dan lebih dewasa: 10 soal, tanpa waktu, tanpa nyawa, tanpa bunyi. Pasangkan Huruf & Kilat Makhraj dihapus.",
      "Suara huruf dari HP dihapus karena kurang tepat; contoh bacaan memakai suara qari."],
    wali: ["Pelajaran Tajwid kini tersusun seperti buku pelajaran dengan gambar makhraj yang lebih tepat dan latihan santai tanpa batas waktu."] },
  { v: "v6.89", tgl: "15 Desember 2026", penting: true,
    staf: ["Tajwid lebih mudah dipakai: Beranda Tajwid berisi tombol besar \"Lanjutkan belajar\", target hari ini, dan pilihan permainan.",
      "Tiap materi kini bertahap: kenali → rinciannya → coba temukan di ayat → cek singkat → selesai, dengan tombol Lanjut besar di bawah.",
      "3 permainan baru yang menantang dengan ayat asli: Pemburu Tajwid (ketuk kata yang dibaca dengan hukum tertentu), Sortir Kilat (kata jatuh, pilih keranjang hukumnya), dan Berapa Harakat?",
      "Permainan punya nyawa, kombo, waktu yang makin singkat, bintang, dan bunyi (bisa dimatikan)."],
    wali: ["Menu Tajwid lebih mudah dan seru: pelajaran bertahap dan permainan baru dengan ayat asli Al-Qur'an untuk belajar bersama ananda."] },
  { v: "v6.88", tgl: "15 Desember 2026", penting: true,
    staf: ["Tajwid kini seperti aplikasi sendiri: menu Jalur · Belajar · Main · Buku · Saya.",
      "Jalur belajar 15 bab sesuai urutan Muqaddimah Al-Jazariyah — dari makhraj, sifat huruf, sampai semua hukum bacaan (izhar, idgham, iqlab, ikhfa', mad, qalqalah, waqaf, dst.). Boleh dibuka urut atau langsung bab mana saja.",
      "Tiap materi: animasi, contoh ayat asli dari mushaf + suara qari, dalil bait Jazariyah, dan uji bab.",
      "6 permainan (Kilat Makhraj, Tebak Hukum Bacaan, Pasangkan Huruf, dll.), poin, level, dan lencana.",
      "Admin/pimpinan bisa menambah video pengucapan YouTube di tiap materi."],
    wali: ["Menu Tajwid jadi lebih seru untuk belajar bersama ananda: jalur belajar bertahap, contoh ayat + suara qari, permainan, dan lencana."] },
  { v: "v6.87", tgl: "15 Desember 2026", penting: true,
    staf: ["Tajwid & Buku Iqra: menu Latihan baru — Tebak makhraj dan Kenali huruf (10 soal, nilai terbaik tersimpan).",
      "Huruf hijaiyah diberi warna sesuai tempat keluarnya (makhraj), dan topik yang sudah dipelajari diberi centang.",
      "Rak buku kini bisa digeser ke samping, jadi topik belajar lebih cepat terlihat."],
    wali: ["Menu Tajwid & Buku Iqra punya Latihan baru: Tebak makhraj dan Kenali huruf — bisa dipakai belajar bersama ananda di rumah."] },
  { v: "v6.86", tgl: "15 Desember 2026", penting: false,
    staf: ["Buku Tajwid & Buku Iqra tidak lagi membuat aplikasi memuat ulang saat dibuka."],
    wali: ["Buku Tajwid & Buku Iqra tidak lagi membuat aplikasi memuat ulang saat dibuka."] },
  { v: "v6.85", tgl: "15 Desember 2026", penting: false,
    staf: ["Buku Tajwid & Buku Iqra lebih ringan: halaman buku ditampilkan sebagai gambar, sehingga buku besar (mis. Dasar-Dasar Tilawah Shahihah) tidak lagi membuat aplikasi memuat ulang."],
    wali: ["Buku Tajwid & Buku Iqra lebih ringan dan tidak lagi membuat aplikasi memuat ulang saat dibuka."] },
  { v: "v6.84", tgl: "15 Desember 2026", penting: false,
    staf: ["Perbaikan: aplikasi tidak lagi memuat ulang sendiri saat sedang dipakai (mis. tepat setelah membuka buku). Pembaruan dipasang saat aplikasi ditutup atau didiamkan di Beranda.", "Membaca buku PDF lebih hemat memori HP."],
    wali: ["Perbaikan: aplikasi tidak lagi memuat ulang sendiri saat sedang dipakai."] },
  { v: "v6.83", tgl: "15 Desember 2026", penting: true,
    staf: ["Tajwid & Buku Iqra lebih mudah dipakai: kotak cari, tab topik (Huruf · Makhraj · Hukum · Dasar), dan tiap topik berisi urutan belajar + tombol Mulai belajar.",
      "Halaman buku lebih rapi: kop/kaki berisi nama & alamat lembaga penyusun disembunyikan saat dibaca (selain Muqaddimah Al-Jazariyah).",
      "Siap untuk buku Iqro' jilid 1–6: tambahkan PDF dengan judul \"Iqro Jilid 1\" dst., otomatis tersambung ke materi tiap jilid."],
    wali: ["Menu Tajwid & Buku Iqra lebih mudah dipakai: ada kotak cari, topik per huruf, dan halaman buku lebih rapi."] },
  { v: "v6.82", tgl: "15 Desember 2026", penting: true,
    staf: ["Menu Tajwid & Buku Iqra kini berisi buku PDF asli yang saling terhubung: dari kartu huruf langsung ke dalilnya di Muqaddimah Al-Jazariyah, penjelasan bergambar, dan latihan lafal.",
      "Belajar per topik: ketuk makhraj, huruf hijaiyah, hukum bacaan, atau jilid Iqro' — semua halaman yang membahasnya dari tiap buku tampil sekaligus.",
      "Membaca buku seperti Al-Qur'an: geser kiri-kanan, daftar isi, penanda halaman, perbesar (ketuk dua kali/cubit), mode malam, lanjutkan dari halaman terakhir."],
    wali: ["Menu Tajwid & Buku Iqra kini berisi buku PDF asli yang saling terhubung — dibaca dengan geser kiri-kanan seperti Al-Qur'an."] },
  { v: "v6.81", tgl: "15 Desember 2026", penting: false, staf: ["Buku PDF di menu Tajwid & Buku Iqra tampil sebagai menu bergambar sampul — tinggal ketuk untuk membaca."], wali: ["Buku PDF di menu Tajwid & Buku Iqra tampil sebagai menu bergambar sampul — tinggal ketuk untuk membaca."] },
  { v: "v6.80", tgl: "15 Desember 2026", penting: true, staf: ["Menu Tajwid & Buku Iqra kini punya rak Buku PDF: buku dibuka apa adanya (halaman asli), bisa diperbesar, ingat halaman terakhir, dan tersimpan di HP setelah sekali dibuka.", "Admin & pimpinan menambah buku lewat tombol Tambah PDF di menu itu. Buku hanya bisa dibuka akun pondok."], wali: ["Menu Tajwid & Buku Iqra kini berisi buku PDF yang bisa dibaca langsung di aplikasi."] },
  { v: "v6.79", tgl: "15 Desember 2026", penting: true, staf: ["Tajwid & Buku Iqra: kembali ada menu depan per topik (5 Kelompok Makhraj, 29 Huruf, Sifat Huruf, Alif & Lam Alif, Nazham Jazariyah / Pengantar, Metode Mengajar, Jilid 1-6) — ketuk topik baru masuk ke tampilan buku geser-halaman bagian itu.", "Isi antar-bagian kini saling terhubung: di halaman huruf, sifat-sifatnya diberi tombol kecil \"Bait ...\" yang langsung melompat ke bait Nazham Jazariyah yang membahasnya; begitu juga sebaliknya dari Glosarium Sifat Huruf. Ada tombol \"Kembali\" (ikon merah di kepala layar) untuk pulang ke halaman asal.", "Buku Iqra: tiap Jilid diberi tombol \"Lihat Metode Mengajar\" dan sebaliknya."], wali: ["Menu Tajwid & Buku Iqra kini punya menu topik di depan (tinggal pilih bagian yang mau dibaca), dan bagian-bagiannya saling terhubung lewat tombol kecil — mis. dari huruf langsung ke dalil Nazham-nya."] },
  { v: "v6.78", tgl: "14 Desember 2026", penting: true, staf: ["Menu Tajwid & Buku Iqra dirombak total: sekarang dibaca seperti BUKU — geser halaman demi halaman atau ketuk \"Daftar Isi\" untuk langsung ke bagian tertentu, bukan kartu/layar terpisah yang harus dibuka satu-satu lagi."], wali: ["Menu Tajwid & Buku Iqra kini dibaca seperti buku — tinggal geser halaman atau buka Daftar Isi."] },
  { v: "v6.77", tgl: "14 Desember 2026", penting: false, staf: ["Tampilan menu Tajwid dirombak lagi, kali ini berdasar aplikasi tajwid yang sudah ada: tiap huruf dapat kartu besar berwarna (huruf + nama), kartu \"Ilustrasi Makhraj\" (gambar wajah + titik menyala menandai letak keluar huruf), dan label bagian biru (Deskripsi Makhraj, Cara Pengucapan, dll.) seperti aplikasi tajwid lain. Latar krem kemarin dibatalkan, kembali ke latar bersih aplikasi."], wali: [] },
  { v: "v6.76", tgl: "14 Desember 2026", penting: false, staf: ["Tampilan menu Tajwid & Buku Iqra dirombak total: latar krem seperti halaman kitab (bukan putih polos), diagram letak 5 Kelompok Makhraj (bukan lingkaran angka), dan rak buku Jilid 1-6 beneran berbentuk buku berjajar (bukan kotak-kotak kartu)."], wali: [] },
  { v: "v6.75", tgl: "14 Desember 2026", penting: true, staf: ["Dua menu baru di Beranda: Buku Iqra (panduan metode mengajar Iqra' 5 tahap + peta konsep tiap Jilid 1-6 + target hafalan pendamping) dan Tajwid (Makharijul Huruf 29 huruf, glosarium Sifat Huruf, rujukan Nazham Jazariyah). Bukan halaman latihan baca Iqra' cetakan — ini panduan mengajarnya.", "Kedua menu ini juga bisa dibuka tamu/pengunjung tanpa akun."], wali: ["Dua menu baru di Beranda: Buku Iqra (panduan tahapan mengajar Iqra' per jilid) dan Tajwid (cara mengucapkan huruf hijaiyah & istilah-istilahnya) — bisa dibuka siapa saja, termasuk tanpa masuk akun."] },
  { v: "v6.74", tgl: "14 Desember 2026", penting: true, staf: ["Saat \"Semua libur\" (diatur di Kalender), semua isian harian ditutup: absen halaqah, absen kelas, jurnal, murojaah, manzil, tasmi', tahsin, mutaba'ah, dan ceklis musyrif. Yang tetap bisa diisi hanya setoran ziyadah.", "Kartu libur di Beranda cukup satu, dan pemberitahuan libur dikirim sekali saja (malam sebelum libur dimulai).", "Libur otomatis dihapus: libur cukup diatur sendiri lewat Kalender → Tambah libur."], wali: [] },
  { v: "v6.72", tgl: "11 Desember 2026", penting: false, staf: ["Nilai mutaba'ah (ibadah & adab) kini dipotong sedikit bila hari yang diisi kurang dari 80% hari yang seharusnya diisi. Berlaku di rapor dan Ranking Prestasi."], wali: [] },
  { v: "v6.70", tgl: "11 Desember 2026", penting: false, staf: ["Rapor Word: halaman yang penuh otomatis dikecilkan sedikit supaya tidak meluber ke halaman berikutnya."], wali: [] },
  { v: "v6.69", tgl: "11 Desember 2026", penting: false, staf: ["Rapor Word: huruf Montserrat ikut terbawa di file, jadi tampilan sama walau laptop belum punya huruf itu."], wali: [] },
  { v: "v6.68", tgl: "11 Desember 2026", penting: true, staf: ["Rapor Word kini sama dengan PDF: jarak baris dirapikan sehingga tabel tidak meluber ke halaman berikutnya, dan nama surat yang panjang tetap satu baris."], wali: [] },
  { v: "v6.67", tgl: "11 Desember 2026", penting: false, staf: ["Ranking Prestasi: target total hafalan tetap Kelas 7 = 10 juz, Kelas 8 = 20 juz, Kelas 9 = 30 juz di kedua semester."], wali: [] },
  { v: "v6.66", tgl: "11 Desember 2026", penting: false, staf: ["Ranking Prestasi: nilai mapel kini 40%, kehadiran halaqah tidak lagi dihitung."], wali: [] },
  { v: "v6.65", tgl: "11 Desember 2026", penting: false, staf: ["Ranking Prestasi: bobot baru. Total hafalan 15% (target 10 juz per tahun sesuai kelas), ujian tahfidz 15%, target hafalan semester 15%, nilai mapel 30%, mutaba'ah 15%, kehadiran halaqah 10%. Nilai paling tinggi 100."], wali: [] },
  { v: "v6.64", tgl: "11 Desember 2026", penting: false, staf: ["Ranking Prestasi: hafalan lebih dari target tetap menambah nilai. Makin banyak hafalan baru dalam semester, makin tinggi nilainya."], wali: [] },
  { v: "v6.63", tgl: "11 Desember 2026", penting: true, staf: ["Menu baru Ranking Prestasi (di menu Kurikulum): peringkat santri gabungan ujian tahfidz, capaian hafalan, nilai mapel, mutaba'ah, dan kehadiran halaqah. Ada ranking umum dan per kelas, tengah semester dan akhir semester.", "Rapor: penilaian tahfidz tampil sebagai predikat A/B/C/D."], wali: [] },
  { v: "v6.54", tgl: "10 Desember 2026", penting: false, staf: ["Tanda tangan di rapor & surat tidak setebal sebelumnya (tetap lebih tegas dari coretan asli)."], wali: [] },
  { v: "v6.53", tgl: "10 Desember 2026", penting: false, staf: ["Rapor: isi halaman kini tepat di tengah kertas (kiri = kanan).", "Rapor Word kini memakai huruf, tinggi baris, dan kotak catatan yang sama dengan PDF; stempel pondok juga tampil di Word."], wali: [] },
  { v: "v6.52", tgl: "10 Desember 2026", penting: false, staf: ["Daftar Rapor menampilkan NIS tiap santri (memudahkan membedakan nama yang mirip) dan bisa dicari dengan NIS."], wali: [] },
  { v: "v6.51", tgl: "10 Desember 2026", penting: false, staf: ["Halaman Al-Qur'an (per halaman) bisa digeser lagi di HP Android."], wali: ["Halaman Al-Qur'an (per halaman) bisa digeser lagi di HP Android."] },
  { v: "v6.50", tgl: "9 Desember 2026", penting: false, staf: ["Aplikasi jauh lebih ringan: membuka menu & kembali ke Beranda lebih cepat.", "Di iPhone, geser dari tepi layar tidak lagi memundurkan layar."], wali: ["Aplikasi lebih ringan dan cepat."] },
  { v: "v6.49", tgl: "9 Desember 2026", penting: false, staf: ["Aplikasi tidak lagi nge-lag/nge-hang saat membuka rapor & tanda tangan.", "Geser dari tepi kiri untuk kembali dihapus; pakai tombol kembali.", "Stempel logo pondok selalu tampil di kolom Mudir (rapor & surat)."], wali: ["Aplikasi lebih ringan, tidak nge-lag."] },
  { v: "v6.48", tgl: "9 Desember 2026", penting: false, staf: ["Semua tanda tangan di rapor & surat kini tebal seragam; pilihan Tipis/Sedang/Tebal dihapus."], wali: [] },
  { v: "v6.47", tgl: "9 Desember 2026", penting: false, staf: ["Poster Kabar: latar foto santri & ustadz yang lama kini dihapus otomatis, foto langsung menempel di poster."], wali: [] },
  { v: "v6.46", tgl: "9 Desember 2026", penting: false, staf: ["Kabar kini ditampilkan sejak 1 Oktober 2026, termasuk poster milad sejak tanggal itu."], wali: ["Kabar pondok kini ditampilkan sejak 1 Oktober 2026."] },
  { v: "v6.45", tgl: "9 Desember 2026", penting: false, staf: ["Perbaikan layar bertumpuk & meredup saat pindah layar di iPhone.", "Bulatan story lebih besar dengan warna seperti Instagram."], wali: ["Perbaikan layar bertumpuk & meredup di iPhone.", "Bulatan story lebih besar seperti Instagram."] },
  { v: "v6.44", tgl: "9 Desember 2026", penting: false, staf: ["Geser kiri-kanan untuk pindah tab dihapus; pindah tab lewat tombol di bawah."], wali: [] },
  { v: "v6.43", tgl: "9 Desember 2026", penting: false, staf: ["Aplikasi lebih ringan dibuka (berkas utama ±40% lebih kecil), Al-Qur'an lebih cepat terbuka, dan perbaikan Asisten AI saat membuka riwayat percakapan."], wali: ["Aplikasi lebih ringan & Al-Qur'an lebih cepat terbuka."] },
  { v: "v6.42", tgl: "9 Desember 2026", penting: true, staf: ["Stempel (logo pondok berwarna) dipasang otomatis di tanda tangan Mudir pada rapor & surat resmi, serta Wadir Kesantrian pada surat izin. Tanda tangan cukup coretan saja, tanpa stempel."], wali: [] },
  { v: "v6.41", tgl: "9 Desember 2026", penting: true, staf: ["Ketuk notifikasi langsung membuka kabar/layar yang dimaksud.", "Titik merah di tab Kabar saat ada kabar atau story baru.", "Story yang belum dilihat dilingkari warna merah-jingga seperti Instagram, jadi abu-abu setelah semua dilihat."], wali: ["Ketuk notifikasi langsung membuka kabar yang dimaksud.", "Titik merah di tab Kabar saat ada kabar atau story baru.", "Story yang belum dilihat dilingkari warna seperti Instagram."] },
  { v: "v6.40", tgl: "9 Desember 2026", penting: false, staf: ["Akun dengan sedikit menu: Beranda cukup 2 baris, menu lainnya di tombol Lainnya."], wali: [] },
  { v: "v6.39", tgl: "9 Desember 2026", penting: false, staf: ["Menu Beranda rapi tanpa celah: baris terakhir yang tidak penuh dibagi rata."], wali: [] },
  { v: "v6.38", tgl: "9 Desember 2026", penting: false,
    staf: ["Ketuk notifikasi di HP langsung membuka halaman yang dimaksud (absen, ziyadah, izin, pengumuman, laporan, milad, dll.), seperti membuka chat di WhatsApp. Rincian tetap bisa dilihat lewat tombol \"Lihat rincian\" atau lonceng di Beranda."],
    wali: ["Ketuk notifikasi di HP langsung membuka halaman yang dimaksud (hafalan, izin, kabar ananda, ringkasan bulanan)."] },
  { v: "v6.37", tgl: "8 Desember 2026", penting: true,
    staf: ["Input Nilai lebih jelas: tab Projek · Tengah Smt (UTS) · Akhir Smt (UAS & aspek), kotak yang belum diisi berwarna merah muda, angka merah = jumlah santri yang belum diisi, dan tombol \"Hanya yang belum\".", "Nilai yang tidak diisi dihitung 0. Nilai projek = rata-rata projek yang dikerjakan santri; belum ada nilai projek sama sekali = 0.", "Menu Rapor menandai santri yang nilainya belum lengkap, dan ada peringatan sebelum rapor diunduh."],
    wali: [] },
  { v: "v6.36", tgl: "8 Desember 2026", penting: false,
    staf: ["Rapor: nilai PAS dan Nilai Akhir mapel kini tetap muncul walau projek (atau UTS) belum diisi — PAS dihitung dari nilai yang sudah ada."],
    wali: [] },
  { v: "v6.35", tgl: "8 Desember 2026", penting: false,
    staf: ["Geser pindah tab lebih halus seperti Instagram: tab sebelah ikut terlihat sejak jari mulai menggeser, lalu meluncur mulus tanpa kedip."],
    wali: ["Geser pindah tab lebih halus: tab sebelah ikut terlihat sejak jari mulai menggeser, lalu meluncur mulus tanpa kedip."] },
  { v: "v6.34", tgl: "8 Desember 2026", penting: true,
    staf: ["Geser ke kiri atau ke kanan di layar utama untuk pindah tab bawah (Beranda, Cari, Kabar, …), seperti Instagram.", "Perbaikan: setelah geser kembali, layar tidak lagi tertinggal bertumpuk/meredup (tampak seperti 3 layar)."],
    wali: ["Geser ke kiri atau ke kanan di layar utama untuk pindah tab bawah (Beranda, Hafalan, Kabar, Ananda, Akun).", "Perbaikan: setelah geser kembali, layar tidak lagi tertinggal bertumpuk/meredup."] },
  { v: "v6.33", tgl: "8 Desember 2026", penting: true,
    staf: ["Fitur pesan (chat) di Kabar dihapus, termasuk balasan pesan dari story. Kabar tetap bisa diberi Barakallah dan komentar, dan story tetap bisa diberi ❤."],
    wali: ["Fitur pesan (chat) di Kabar dihapus. Untuk menghubungi ustadz, gunakan Akun → Hubungi ustadz."] },
  { v: "v6.32", tgl: "8 Desember 2026", penting: false,
    staf: ["Kartu waktu sholat dan menu Beranda naik sedikit dan lebih rapat, sehingga 3 baris menu terlihat utuh."],
    wali: ["Kartu waktu sholat dan pintasan di Beranda naik sedikit dan lebih rapat."] },
  { v: "v6.31", tgl: "8 Desember 2026", penting: true,
    staf: ["Menu Beranda kembali sederhana tanpa folder: 11 menu dalam 3 baris, dan tombol Lainnya di pojok kanan bawah untuk membuka semua menu (urutan diatur lewat Lainnya → Atur).", "Menu langsung di bawah kartu waktu sholat; kartu tugas, laporan, dan info lain pindah ke bawah menu.", "Menu yang jarang dibuka masuk ke menu induknya: Kalender di menu Kurikulum, Ceklis Musyrif (Mudir) di menu Kesantrian, Tampilan Beranda & Laporan Galat (Admin) di Data Master. Menu Jadwal Kunjungan dihapus, dan Jadwal Mengajar hanya di menu Kurikulum.", "Pindah layar dan geser kembali lebih halus, tidak berkedip lagi, dan layar rekap terbuka lebih cepat."],
    wali: ["Pindah layar dan geser kembali lebih halus, tidak berkedip lagi.", "Jadwal kunjungan tidak lagi ditampilkan di aplikasi."] },
  { v: "v6.30", tgl: "8 Desember 2026", penting: false,
    staf: ["Santri yang pindah kelas: nilai mapel dari kelas lama dan kelas baru kini digabung per aspek, dan rapor menampilkan nilai yang sama dengan hitungan nilai akhir."],
    wali: [] },
  { v: "v6.29", tgl: "8 Desember 2026", penting: true,
    staf: ["Folder menu kini seperti di iPhone: ketuk folder, isinya membesar di atas Beranda. Tutup dengan mengetuk area kosong, menarik ke bawah, atau tombol kembali.", "Pindah layar meluncur halus seperti iPhone. Geser dari tepi kiri layar untuk kembali: layar sebelumnya terlihat di belakang dan ikut bergeser, posisi gulirnya tetap seperti tadi.", "Lembar pilihan terasa benar-benar ditarik: mengikuti jari, memantul bila tarikan kurang, dan turun mengikuti kecepatan jari."],
    wali: ["Pindah layar meluncur halus seperti iPhone. Geser dari tepi kiri layar untuk kembali.", "Lembar pilihan terasa benar-benar ditarik: mengikuti jari dan memantul bila tarikan kurang."] },
  { v: "v6.28", tgl: "8 Desember 2026", penting: true,
    staf: ["Menu Beranda di HP lebih rapi: menu yang sekelompok digabung jadi folder (Ibadah, Jadwal & Agenda, Pondok; Mudir & Yayasan: Rekap). Ketuk folder untuk melihat menunya.", "Menu kerja harian (Tahfidz, Asrama Saya, Mapel, Rapor, Laporan) tetap di luar folder. Semua menu tetap ada di Atur, dan menu di dalam folder bisa ditaruh sendiri di Beranda.", "Lebih mudah dengan satu tangan: geser dari tepi kiri layar ke kanan untuk kembali, tarik lembar pilihan ke bawah untuk menutup, dan tombol kembali HP kini menutup lembar/pilihan yang terbuka dulu."],
    wali: ["Lebih mudah dengan satu tangan: geser dari tepi kiri layar ke kanan untuk kembali, tarik lembar pilihan ke bawah untuk menutup, dan tombol kembali HP menutup lembar yang terbuka dulu."] },
  { v: "v6.27", tgl: "8 Desember 2026", penting: false,
    staf: ["Santri yang dipindah kelas, halaqah, atau asrama oleh Admin: kehadiran, nilai mapel, mutaba'ah, dan hafalannya ikut pindah dan tetap terhitung di rapor."],
    wali: [] },
  { v: "v6.26", tgl: "8 Desember 2026", penting: true,
    staf: ["Mutaba'ah & Ceklis Musyrif: tombol \"Centang semua\" di kepala tiap bagian (Ibadah, Adab, dan tiap kelompok ceklis). Ketuk lagi untuk menghapus centang."],
    wali: [] },
  { v: "v6.25", tgl: "8 Desember 2026", penting: false,
    staf: ["Tanda tangan kini selalu tinta hitam (tulis di layar maupun dari foto). Tanda tangan lama yang biru otomatis menjadi hitam di rapor & surat."],
    wali: [] },
  { v: "v6.24", tgl: "8 Desember 2026", penting: true,
    staf: ["KKM sekarang 65 untuk semua bidang: nilai mapel, setoran hafalan, dan ujian tahfidz. Setoran dengan nilai 65 ke atas dinyatakan lulus.", "Predikat C (Cukup) kini 65–79; di bawah 65 = D (Perlu bimbingan). Rapor ikut menyesuaikan."],
    wali: ["Batas tuntas nilai (KKM) sekarang 65 untuk semua bidang."] },
  { v: "v6.23", tgl: "8 Desember 2026", penting: false,
    staf: ["Kartu di semua layar sedikit lebih lebar (jarak tepi kiri-kanan dipersempit)."],
    wali: ["Kartu di semua layar sedikit lebih lebar (jarak tepi kiri-kanan dipersempit)."] },
  { v: "v6.22", tgl: "8 Desember 2026", penting: true,
    staf: ["Asisten AI kini khusus akun ustadz, hanya chat (tanpa kirim foto/berkas), dengan jatah 15 pertanyaan per hari. Sisa jatah terlihat di layar Asisten.", "Jawaban AI bisa diunduh sebagai PDF: ketuk tombol PDF di bawah jawaban."],
    wali: [] },
  { v: "v6.21", tgl: "8 Desember 2026", penting: false,
    staf: ["Di tablet, aplikasi kini tampil penuh selebar layar (dulu sempit di tengah).", "Ada tombol \"Pasang MuawanahQu di layar utama\" di Beranda dan Akun → Informasi, untuk HP/tablet Android yang belum memasang aplikasi."],
    wali: ["Di tablet, aplikasi kini tampil penuh selebar layar.", "Ada tombol \"Pasang MuawanahQu di layar utama\" di Beranda agar aplikasi terbuka seperti aplikasi biasa."] },
  { v: "v6.20", tgl: "8 Desember 2026", penting: false,
    staf: ["Poster Milad: tulisan Arab dibetulkan menjadi بَارَكَ اللّٰهُ فِيْ عُمْرِكَ (fii 'umrika)."], wali: [] },
  { v: "v6.19", tgl: "8 Desember 2026", penting: false,
    staf: ["Poster Kabar dirapikan: tulisan Arab tidak lagi menempel ke logo, dan poster Milad kini tanpa logo pondok & yayasan."],
    wali: ["Poster Kabar dirapikan: tulisan Arab tidak lagi menempel ke logo, poster Milad lebih lapang."] },
  { v: "v6.18", tgl: "7 Desember 2026", penting: false,
    staf: ["Kesalahan aplikasi di HP pengguna kini tercatat otomatis. Admin bisa melihatnya di menu Laporan Galat, menyalinnya untuk Tim IT, lalu menandai selesai setelah diperbaiki."],
    wali: [] },
  { v: "v6.17", tgl: "7 Desember 2026", penting: false,
    staf: ["Perbaikan murottal: tombol Putar/Jeda di layar kunci dan Pusat Kontrol kini selalu bekerja, termasuk tanpa internet (suara yang sudah diunduh). Aplikasi tidak lagi memperbarui diri saat murottal sedang diputar atau dijeda."],
    wali: ["Perbaikan murottal: tombol Putar/Jeda di layar kunci kini selalu bekerja, juga tanpa internet untuk suara yang sudah diunduh."] },
  { v: "v6.16", tgl: "7 Desember 2026", penting: true,
    staf: ["Mode tamu: di layar masuk ada tombol \"Masuk sebagai tamu\". Keluarga besar, alumni, dan masyarakat bisa membuka Al-Qur'an, Dzikir & Doa, Jadwal Sholat, Info Pondok, dan Kabar Pondok tanpa akun.",
      "Tamu hanya bisa melihat Kabar (Barakallah, komentar, dan pesan tetap khusus akun pondok). NIS dan data santri lain tidak pernah tampil untuk tamu."],
    wali: ["Keluarga besar kini bisa ikut membaca Kabar Pondok, Al-Qur'an, dan Dzikir & Doa lewat tombol \"Masuk sebagai tamu\" di layar masuk, tanpa akun."] },
  { v: "v6.15", tgl: "7 Desember 2026", penting: true,
    staf: ["Warna tajwid di mushaf: Al-Qur'an → Pengaturan → Tampilkan warna tajwid. Ada juga Panduan Tajwid (Dasar · Mad · Waqaf) dengan contoh ayat dan suaranya.",
      "Pemutar murottal lebih ringkas seperti NU Online: saat diputar ada tombol mundur, jeda, maju, berhenti, dan tombol mik untuk ganti qori.",
      "Murottal tetap berbunyi saat pindah menu atau aplikasi, tanpa jendela kecil yang mengganggu.",
      "Nama surah di daftar Al-Qur'an kini berharakat, dan jarak antarbaris mushaf lebih lega."],
    wali: ["Warna tajwid di mushaf bisa dinyalakan di Pengaturan Al-Qur'an, lengkap dengan panduan tajwid.",
      "Pemutar murottal lebih ringkas dan tetap berbunyi saat membuka menu atau aplikasi lain."] },
  { v: "v6.14", tgl: "7 Desember 2026", penting: true,
    staf: ["Murottal bisa diunduh untuk offline: Al-Qur'an → Pengaturan → Unduh suara. Pilih qori, lalu unduh semua atau per juz. Setelah tersimpan, murottal bisa didengar tanpa internet dan lanjut ke surah berikutnya walau HP terkunci.",
      "Murottal tetap berbunyi saat kembali ke Beranda, membuka menu lain, atau berpindah ke aplikasi lain. Di luar layar Al-Qur'an ada pemutar kecil untuk jeda, lanjut, atau kembali ke ayat yang dibaca.",
      "Dzikir & Doa ditata ulang: tab Wirid · Doa · Hadits, kotak cari, kartu bernomor. Ketuk kategori doa → daftar doa → satu doa dengan tombol Sebelumnya / Berikutnya."],
    wali: ["Murottal bisa diunduh untuk offline: Al-Qur'an → Pengaturan → Unduh suara. Setelah tersimpan, bisa didengar tanpa internet dan lanjut ke surah berikutnya walau HP terkunci.",
      "Murottal tetap berbunyi saat kembali ke Beranda atau membuka aplikasi lain, dengan pemutar kecil untuk jeda atau lanjut.",
      "Dzikir & Doa lebih rapi: tab Wirid · Doa · Hadits, kotak cari, dan doa bisa dibaca satu per satu."] },
  { v: "v6.13", tgl: "7 Desember 2026", penting: true,
    staf: ["Dzikir & Doa: ada Kumpulan Doa 16 kategori (keseharian, rezeki, tolak bala, kesehatan, perjalanan, ilmu, sholat, haji, dan lainnya) serta Hadits Arba'in Nawawi 42 hadits lengkap dengan terjemah.",
      "Murottal Al-Qur'an tetap berbunyi walau HP dikunci atau layar mati, sampai surah selesai."],
    wali: ["Dzikir & Doa: ada Kumpulan Doa 16 kategori dan Hadits Arba'in Nawawi 42 hadits lengkap dengan terjemah.",
      "Murottal Al-Qur'an tetap berbunyi walau HP dikunci atau layar mati, sampai surah selesai."] },
  { v: "v6.12", tgl: "7 Desember 2026", penting: true,
    staf: ["Al-Qur'an kini bisa diputar suaranya: tekan Putar di bawah layar baca. Pilih qori Mishary Alafasy, Sa'ad Al-Ghamidi, atau Al-Husary (pelan, cocok untuk menghafal). Ayat yang dibaca ikut menyala dan halaman berpindah sendiri.",
      "Tampilan mushaf lebih rapi seperti mushaf cetak: jarak baris lebih rapat, huruf lebih tegas, tanda nomor ayat lebih besar."],
    wali: ["Al-Qur'an kini bisa diputar suaranya: tekan Putar di bawah layar baca. Pilih qori Mishary Alafasy, Sa'ad Al-Ghamidi, atau Al-Husary. Ayat yang dibaca ikut menyala, cocok untuk menemani Ananda murojaah di rumah.",
      "Tampilan mushaf lebih rapi dan mudah dibaca."] },
  { v: "v6.11", tgl: "7 Desember 2026", penting: false,
    staf: ["Lonceng notifikasi lebih rapi: hanya 7 hari terakhir. Notifikasi waktu sholat dan story baru tetap muncul di HP, tapi tidak menumpuk di lonceng."],
    wali: ["Lonceng notifikasi lebih rapi: hanya 7 hari terakhir. Notifikasi waktu sholat tetap muncul di HP, tapi tidak menumpuk di lonceng."] },
  { v: "v6.9", tgl: "7 Desember 2026", penting: true,
    staf: ["Beranda: kartu \"Tugas hari ini\" berisi daftar centang (absen halaqah, setoran, jurnal kelas, mutaba'ah, ceklis). Tercentang otomatis setelah diisi, jam yang terlewat ditandai merah.",
      "Absen lebih cepat: ketuk nama santri yang tidak hadir (atau geser ke kiri) untuk Alpa, geser ke kanan untuk Hadir lagi. Tombol status lebih besar.",
      "Saat data masih dimuat, tampil kerangka berkilau, bukan layar kosong atau \"Belum ada data\"."],
    wali: ["Saat data masih dimuat, tampil kerangka berkilau, bukan layar kosong."] },
  { v: "v6.8", tgl: "7 Desember 2026", penting: false,
    staf: ["Layar masuk lebih ringkas: kotak isian lebih kecil dengan ikon, tanpa keterangan panjang, dan sapaan bergantian."],
    wali: ["Layar masuk lebih ringkas dan rapi."] },
  { v: "v6.7", tgl: "7 Desember 2026", penting: true,
    staf: ["Layar masuk baru: satu pintu untuk semua akun, berlatar foto pondok. Ustadz tetap memakai username & kata sandi.",
      "Wali santri kini masuk dengan NIS ananda + kata sandi (nama panggilan + tanggal lahir, contoh: fulan010112). Kode akses lama tetap bisa dipakai.",
      "Cara masuk wali tampil di Biodata Santri (Asrama Saya) dan bisa dikirim lewat WhatsApp."],
    wali: ["Cara masuk baru: isi NIS ananda dan kata sandi (nama panggilan + tanggal lahir, contoh: fulan010112). Kode akses lama tetap bisa dipakai."] },
  { v: "v6.6", tgl: "7 Desember 2026", penting: false,
    staf: ["Asisten AI lebih hemat kuota: bila antrean AI penuh, aplikasi menunggu sebentar lalu mencoba lagi sendiri."],
    wali: ["Asisten AI lebih hemat kuota dan mencoba lagi sendiri saat antrean penuh."] },
  { v: "v6.5", tgl: "7 Desember 2026", penting: true,
    staf: ["Ringkasan bulanan untuk wali: wali asrama membuka Asrama Saya → Ringkasan ke Wali, lalu ketuk Kirim untuk membuka WhatsApp wali dengan pesan ringkasan yang sudah tersusun.",
      "Jadwal Kunjungan: Kesantrian (Wadir Kesantrian, Mudir, Admin) menambah jadwal jenguk; wali melihatnya di Beranda dan diingatkan sehari sebelumnya.",
      "Dokumen Pondok: tata tertib, SOP, surat keputusan tersimpan rapi dan bisa dicari. Pilih \"Untuk santri & wali\" agar terlihat di akun wali. Asisten AI ikut membaca isinya."],
    wali: ["Tiap tanggal 1 ada ringkasan perkembangan ananda bulan lalu (hafalan, kehadiran, ibadah & adab, izin) — bisa dibagikan ke keluarga lewat WhatsApp.",
      "Jadwal kunjungan tampil di Beranda, dengan pengingat sehari sebelumnya.",
      "Aturan pondok untuk santri bisa dibaca di Akun → Dokumen pondok."] },
  { v: "v6.4", tgl: "7 Desember 2026", penting: true,
    staf: ["Asisten AI lebih cepat: pertanyaan umum dijawab model ringan tanpa membaca database, beberapa data dibaca sekaligus, dan AI disiapkan sejak aplikasi dibuka.",
      "Di bawah jawaban AI ada tombol untuk langsung membuka profil santri atau menu yang disebut.",
      "Layar Asisten menampilkan 3 percakapan terakhir untuk dilanjutkan."],
    wali: ["Asisten AI lebih cepat menjawab, dan ada tombol langsung ke Izin, Rekap, atau Hubungi ustadz.", "Percakapan terakhir bisa dilanjutkan dari layar Asisten."] },
  { v: "v6.3", tgl: "7 Desember 2026", penting: true,
    staf: ["Kartu profil santri baru: peta 30 juz (sudah hafal, sedang dihafal, belum) dan peringkat yang lebih ringkas.",
      "Rapor: tabel nilai juz diurutkan ke bawah dulu (Juz 1–4, lalu 5–8, …); Word lebih rapi, tinggi baris sama dengan PDF.",
      "Perbaikan: nama santri di isian nilai mapel kini terlihat di mode gelap; kartu Tahsin (Iqro') tidak memanjang lagi."],
    wali: [] },
  { v: "v6.2", tgl: "7 Desember 2026", penting: true,
    staf: ["Story makin seperti Instagram: cubit dua jari untuk memperbesar & memutar stiker/teks, seret ke tempat sampah untuk membuang, pena untuk menggambar, gaya huruf, dan stiker jauh lebih banyak.",
      "Pesan (DM): ketuk dua kali untuk ❤, tekan lama untuk reaksi, balas, atau salin; geser pesan ke kanan untuk membalas; tombol emoji & ucapan cepat.",
      "Kabar milad tidak hilang lagi setelah harinya."],
    wali: ["Pesan ke ustadz lebih nyaman: ketuk dua kali untuk ❤, tekan lama untuk membalas atau menyalin, dan ada emoji & ucapan cepat.", "Kabar milad tetap bisa dilihat setelah harinya."] },
  { v: "v6.1", tgl: "7 Desember 2026", penting: true,
    staf: ["Setiap aplikasi diperbarui, ringkasan seperti ini muncul sekali. Riwayatnya ada di Akun → Yang baru di aplikasi."],
    wali: ["Setiap aplikasi diperbarui, ringkasan seperti ini muncul sekali. Riwayatnya ada di Akun → Yang baru di aplikasi."] },
  { v: "v6.0", tgl: "7 Desember 2026", penting: false,
    staf: ["Tampilan dirapikan: tulisan di foto Beranda lebih jelas, angka di tombol Atur tidak merah lagi, mode gelap lebih nyaman dibaca."],
    wali: ["Tampilan Beranda dan mode gelap dirapikan agar lebih nyaman dibaca."] },
  { v: "v5.99", tgl: "6 Desember 2026", penting: false,
    staf: ["Data lebih aman: wali hanya bisa membuka catatan anaknya sendiri, pesan pribadi tidak bisa dibaca orang lain."],
    wali: ["Akun wali tidak lagi keluar sendiri saat baru masuk."] },
  { v: "v5.92", tgl: "6 Desember 2026", penting: false,
    staf: ["Tombol simpan dan tab bawah lebih cepat, juga saat tanpa sinyal.", "Poster/video di Beranda tampil utuh di laptop."],
    wali: ["Aplikasi lebih ringan dan cepat, juga saat sinyal lemah."] },
  { v: "v5.90", tgl: "5 Desember 2026", penting: false,
    staf: ["Tandai santri di story atau album: walinya mendapat kabar \"Ada foto ananda hari ini\".", "Lencana pencapaian hafalan tampil di rincian santri.", "Catatan simak hafalan di rumah dari wali bisa dibaca di rincian santri."],
    wali: ["Kabar langsung setiap ananda setor hafalan.", "Momen ananda: foto kegiatan ananda tampil di Beranda.", "Lencana pencapaian hafalan, bisa dibagikan.", "Catat simak hafalan ananda di rumah saat libur."] },
];

const KUNCI = "mq:baru-lihat";
const angka = v => String(v || "").replace(/^v/, "").split(".").map(n => parseInt(n, 10) || 0);
const lebihBaru = (a, b) => { const x = angka(a), y = angka(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
const poin = (r, wali) => (wali ? r.wali : r.staf) || [];
let lihatAwal = null;
function bacaLihat() {
  if (lihatAwal !== null) return lihatAwal;
  try {
    lihatAwal = localStorage.getItem(KUNCI);
    // pemasangan baru di HP ini: tidak perlu ringkasan (sudah ada panduan pertama kali)
    if (!lihatAwal) { localStorage.setItem(KUNCI, VERSI); lihatAwal = VERSI; }
  } catch (e) { lihatAwal = VERSI; }
  return lihatAwal;
}
// pembaruan penting yang belum dilihat untuk akun ini
export function belumDilihat(wali) {
  const lihat = bacaLihat();
  return RIWAYAT.filter(r => r.penting && lebihBaru(r.v, lihat) && !lebihBaru(r.v, VERSI) && poin(r, wali).length);
}
// dipakai pembaruan.js: lembar akan muncul → tidak perlu pemberitahuan kecil
export const adaRingkasan = () => belumDilihat(false).length > 0 || belumDilihat(true).length > 0;
const tandaiDilihat = () => { try { localStorage.setItem(KUNCI, VERSI); } catch (e) { } lihatAwal = VERSI; };

export function LembarBaru() {
  useApp();
  const u = nav.user, wali = u && u.kind === "wali";
  const [buka, setBuka] = useState(false);
  const daftar = u ? belumDilihat(wali) : [];
  useEffect(() => {
    if (!u || !daftar.length) return;
    const t = setTimeout(() => { if (!document.querySelector(".sheet-bg,.pd-bg")) setBuka(true); }, 2500);
    return () => clearTimeout(t);
  }, [u && u.id, daftar.length]);
  if (!buka) return null;
  const tutup = () => { tandaiDilihat(); setBuka(false); };
  const isi = daftar.flatMap(r => poin(r, wali)).slice(0, 5);
  return html`<${Sheet} open=${true} title=${`Yang baru di ${VERSI}`} onClose=${tutup}>
    <div class="yb-lembar"><span class="yb-ic"><${Icon} n="sparkle" s=${22} /></span>
      <ul class="yb-ul">${isi.map(t => html`<li>${t}</li>`)}</ul>
      <${Btn} onClick=${tutup}>Mengerti</${Btn}>
      <button type="button" class="yb-link" onClick=${() => { tutup(); nav.go("yangBaru"); }}>Lihat semua pembaruan</button></div>
  </${Sheet}>`;
}

export function YangBaru() {
  useApp();
  const wali = nav.user && nav.user.kind === "wali";
  useEffect(() => { tandaiDilihat(); }, []);
  const daftar = RIWAYAT.filter(r => poin(r, wali).length && !lebihBaru(r.v, VERSI));
  return html`<${SubHeader} title="Yang baru di aplikasi" sub=${`Versi terpasang ${VERSI}`} />
    <div class="wrap">${daftar.length ? daftar.map((r, i) => html`<section class="card yb-kartu">
      <div class="yb-h"><b class=${"yb-v" + (i === 0 ? " kini" : "")}>${r.v}</b><small>${r.tgl}${i === 0 ? " · terbaru" : ""}</small></div>
      <ul class="yb-ul">${poin(r, wali).map(t => html`<li>${t}</li>`)}</ul></section>`)
      : html`<section class="card"><${Empty} t="Belum ada catatan pembaruan." icon="sparkle" /></section>`}</div>`;
}
