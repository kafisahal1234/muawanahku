// DIBUAT OTOMATIS oleh uji/acuan_aturan.mjs dari src/aturan_nilai.js dan src/bantuan_layar.js. Jangan diubah dengan tangan.
// Kunci true = orang tua. Butir: (judul, kalimat, contoh).

const daftarNilaiCara = <(String, String, String)>[("Hadir", "100", "hijau"), ("Terlambat", "80", "ungu"), ("Izin", "50", "emas"), ("Alpa", "0", "merah"), ("Sakit", "tidak dihitung", "biru"), ("Libur", "tidak dihitung", "mut"), ("Belum diabsen", "tidak dihitung", "mut")];
const pembukaCara = {true: ["Nilai di sini membantu Bapak dan Ibu mengikuti perkembangan ananda. Mulai 4 Jan 2027 caranya sama untuk halaqah dan kelas.", "Nilai dan rapor semester ganjil tidak berubah."], false: ["Mulai 4 Jan 2027 kehadiran halaqah dan kelas memakai satu aturan yang sama, di semua layar dan di akun orang tua.", "Nilai dan rapor semester ganjil tidak berubah."]};
const umumCara = {true: ("Cara menghitungnya", ["Nilai semua pertemuan dijumlah, lalu dibagi banyaknya pertemuan yang dihitung.", "Caranya sama untuk sepekan, sebulan, dan satu semester."], "40 hadir, 3 terlambat, 2 izin, dan 1 sakit nilainya 96%. Yang sakit tidak ikut dibagi."), false: ("Cara menghitungnya", ["Nilai semua pertemuan dijumlah, lalu dibagi banyaknya pertemuan yang dihitung.", "Caranya sama untuk sepekan, sebulan, dan satu semester.", "Dari tiap mapel, semua pertemuannya digabung dulu, baru dibagi."], "40 hadir, 3 terlambat, 2 izin, dan 1 sakit nilainya 96%. Yang sakit tidak ikut dibagi.")};
const penutupCara = {true: "Bila ada angka yang terasa kurang sesuai, silakan tanyakan kepada ustadz lewat menu Tanya ustadz.", false: "Ketuk nilai di rekap atau di data santri untuk melihat asal angkanya."};
const bagianCara = <String, (String, List<(String, List<String>, String?)>)>{
  "wali": ("Untuk orang tua", [
    ("Bila ananda sakit", ["Sakit tidak mengurangi nilai. Pulang karena sakit juga tidak.", "Saat mengajukan izin, pilih Sakit. Kesantrian yang memastikannya."], "10 pertemuan, 2 sakit dan 8 hadir: nilainya tetap 100%."),
    ("Bila ananda izin", ["Izin mengurangi sedikit karena ananda tidak ikut belajar, dan jauh lebih ringan daripada tidak hadir tanpa keterangan.", "Selama izin pulang, ibadah dan adab hariannya tidak dinilai, jadi tidak berkurang."], "10 pertemuan, 1 izin dan 9 hadir: nilainya 95%."),
    ("Bila ananda terlambat", ["Ananda tetap dihitung hadir dengan nilai 80."], "10 pertemuan, 1 terlambat dan 9 hadir: nilainya 98%."),
    ("Libur dan yang belum dicatat", ["Hari libur pondok dan pertemuan yang belum diabsen ustadz tidak dihitung.", "Bila wali asrama belum mengisi Mutaba'ah, nilai ananda tidak berkurang."], null),
    ("Data belum cukup", ["Tulisan ini muncul bila ananda lebih banyak sakit daripada masuk. Angkanya belum menggambarkan ananda, jadi tidak perlu khawatir."], null),
  ]),
  "guru_tahfidz": ("Untuk guru halaqah", [
    ("Mengabsen", ["Semua santri sudah Hadir. Ubah hanya yang terlambat (T), sakit (S), izin (I), atau alpa (A).", "Izin cukup lisan. Tekan I."], "Sehari 3 halaqah, 2 hadir dan 1 terlambat: 93%."),
    ("Santri yang terkunci", ["Santri dengan surat izin dari Kesantrian terisi sendiri dan terkunci sampai dicatat kembali. Ustadz tidak perlu mengisinya."], null),
    ("Bila lupa atau salah absen", ["Halaqah yang belum diabsen tidak dihitung, jadi santri tidak dirugikan. Tetap isi menyusul supaya datanya lengkap.", "Absen yang diperbaiki langsung mengubah nilai di semua layar, juga butir halaqah di Mutaba'ah."], null),
  ]),
  "guru_mapel": ("Untuk guru mapel", [
    ("Absen kelas", ["Pilihannya sama dengan halaqah: Hadir, Terlambat, Sakit, Izin, Alpa.", "Santri yang sedang pulang terisi sendiri dari surat izin."], "12 pertemuan, 10 hadir, 1 izin, 1 alpa: 88%."),
    ("Pengaruhnya ke nilai mapel", ["Nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran.", "Bila kelasnya belum pernah diabsen, bagian kehadiran tidak dihitung. Dulu dianggap hadir semua."], "PAS 80, aspek 80, kehadiran 100: nilai akhirnya 83. Bila belum pernah diabsen: 80."),
  ]),
  "musyrif": ("Untuk musyrif", [
    ("Mutaba'ah", ["Butir halaqah (Shubuh, Dhuha, Malam) terisi sendiri dari absen halaqah.", "Halaqah dinilai sekali saja, di Kehadiran halaqah. Persen Ibadah menghitung butir yang lain."], "17 dari 17 ibadah dikerjakan dan 1 halaqah alpa: Ibadah tetap 100%, yang turun Kehadiran halaqah."),
    ("Santri yang pulang", ["Hari pulang penuh tertutup dan tidak perlu diisi. Hari berangkat dan hari kembali diisi sebagian saja.", "Kapan pulang, rencana kembali, dan karena apa ada di Asrama Saya, menu Izin & Catatan."], null),
    ("Bila lupa mengisi", ["Masih bisa diisi menyusul paling lambat 7 hari.", "Nilai santri tidak dikurangi, tetapi tertulis \"data belum lengkap\"."], "Diisi 12 dari 20 hari, semuanya baik: nilainya tetap 100% dengan tulisan \"data belum lengkap\"."),
  ]),
  "wadir_kesantrian": ("Untuk Kesantrian", [
    ("Surat izin", ["Pilih karena Izin biasa atau Sakit. Pada pengajuan orang tua, pilihannya sudah terisi dan bisa diubah. Begitu disimpan, absen halaqah, absen kelas, dan Mutaba'ah santri itu terisi dan terkunci sendiri, mulai jam keluarnya.", "Izin biasa bernilai 50. Sakit tidak mengurangi nilai. Skorsing dihitung sama dengan izin biasa."], "Keluar Senin pukul 16.00: halaqah Shubuh dan Dhuha hari itu tetap Hadir, yang Malam menjadi Izin."),
    ("Catat Kembali", ["Tekan begitu santri tiba, supaya absennya terbuka lagi. Ada kelonggaran 1 hari sesudah batas kembali sebelum tertulis terlambat.", "Pilih Tepat waktu, Terlambat, atau Tambah waktu. Yang dihitung jam santri tiba, dan absen sesudah jam itu tidak terisi izin.", "Selama belum dicatat kembali, santri tetap tertulis izin. Tidak berubah menjadi alpa."], null),
    ("Bila surat salah", ["Surat boleh diubah. Absen yang sudah diisi ustadz tidak terhapus dan berlaku lagi bila suratnya tidak lagi mencakup jam itu."], null),
    ("Siapa yang bisa membaca sakitnya", ["Wali asrama santri itu, Kesantrian, Mudir, Admin, dan orang tuanya. Guru lain hanya melihat kata Sakit."], null),
  ]),
  "pimpinan": ("Untuk pimpinan", [
    ("Satu hitungan untuk semua", ["Rekap, rapor, laporan, akun orang tua, dan layar pimpinan memakai rumus dan catatan yang sama.", "Nilai kelompok adalah rata-rata nilai tiap santri. Ketuk angkanya untuk melihat isinya."], null),
    ("Ranking Prestasi", ["Bagian Mutaba'ah (15%) kini rata-rata dari Kehadiran halaqah, Ibadah, dan Adab.", "Santri yang salah satunya belum ada nilainya, atau lebih banyak sakit daripada masuk, belum diberi peringkat."], "Halaqah 60, ibadah 100, adab 100: bagian Mutaba'ah-nya 87. Dengan cara lama 97."),
    ("Data belum lengkap dan data belum cukup", ["Belum lengkap: ustadz baru mengisi kurang dari 80%. Yang perlu diingatkan ustadznya.", "Belum cukup: santrinya lebih banyak sakit daripada masuk."], null),
    ("Saat libur", ["Halaqah dan kelas yang libur di Kalender tidak dihitung dan tidak ditagih, juga bila hanya satu pondok yang libur."], null),
  ]),
};
const layarCara = {"absenHalaqah", "absenKelas", "mutabaah", "asramaSaya", "izinCatatan", "suratIzin", "catatKembali", "kesantrian", "raporView", "raporList", "rankingPrestasi", "nilaiMapel", "rekapKelas", "rekapTahfidz", "rekapMapel", "rekapAsrama", "rekapKesantrian", "rekapKehadiran", "rekapNilai", "rekapDetail", "santri", "waliRekap", "ananda", "ringkasBulan", "waliIzin", "hariIni", "laporan", "kinerjaTahfidz"};
