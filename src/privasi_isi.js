// Kebijakan Privasi MuawanahQu (v5.41) — SATU sumber teks: dipakai layar Kebijakan Privasi di aplikasi,
// lembar "Kebijakan Privasi" di layar masuk, dan halaman publik dist/privasi.html (dibuat build.py) yang
// alamatnya dicantumkan di Google Play Console & App Store Connect. Ubah teks di sini saja.
// Data atau layanan luar baru di aplikasi = tambahkan kalimatnya di sini pada rilis yang sama (v9.31).
export const PRIVASI_TGL = "25 Desember 2026";
export const PRIVASI_HTML = `
<p>Kebijakan ini berlaku untuk situs login.muawanahqu.com serta aplikasi MuawanahQu di Android dan iPhone. MuawanahQu adalah aplikasi internal Pondok Tahfidz Modern Kampung Qur'an Al Muawanah (Metro, Lampung) untuk mencatat kegiatan belajar santri. Catatan santri hanya bisa dibuka pengurus, ustadz/guru, dan wali santri yang diberi akun oleh pondok. Tidak ada pendaftaran akun dari dalam aplikasi. Menu umum (Al-Qur'an, tafsir, dzikir dan doa, jadwal sholat, tajwid, fiqih dan kitab, video, artikel, kuis, dan Kabar Pondok) bisa dibuka siapa saja tanpa akun. Tanpa akun, pilihan dan riwayat baca hanya disimpan di perangkat Anda.</p>
<h4>Data yang dikumpulkan</h4><ul>
<li><b>Data akun</b>: nama, username, peran, dan (bila dipasang sendiri) email pemulihan kata sandi serta foto profil.</li>
<li><b>Data santri</b>: nama, NIS, kelas, asrama, halaqah, tanggal lahir, nomor WhatsApp wali, dan biodata pelengkap yang diisi wali atau wali asrama.</li>
<li><b>Catatan pendidikan</b>: hafalan, absensi, nilai, mutaba'ah, prestasi, perizinan, dan pelanggaran, termasuk foto bukti dan tanda tangan pada BAP.</li>
<li><b>Catatan kesehatan santri</b>: keluhan, penanganan, dan tanggal sembuh. Dibaca ustadz dan wali santri itu sendiri.</li>
<li><b>Cek kesehatan bulanan santri</b>: berat dan tinggi badan, tekanan darah, gula darah, dan keluhan. Dibaca Admin, Mudir, Wadir Kesantrian, wali asrama santri itu, petugas kesehatan, dan wali santri itu sendiri. Catatan petugas tidak ditampilkan untuk wali.</li>
<li><b>Simakan di rumah</b>: catatan wali saat menyimak hafalan ananda, dibaca ustadz.</li>
<li><b>Tanda tangan</b> Mudir, Wadir, dan wali asrama yang mereka simpan sendiri, khusus untuk dicetak pada surat, rapor, dan rekap resmi pondok.</li>
<li><b>Kinerja ustadz</b>: nilai budaya kerja yang dihitung dari input harian, dan apresiasi. Hanya untuk akun ustadz dan staf, tidak terlihat oleh wali santri.</li>
<li><b>Kabar, Story, komentar, dan Barakallah</b> yang Anda buat di aplikasi, serta skor Kuis bersama yang tampil di papan juara. Papan juara umum menampilkan nama depan dan poin pemain pertama di HP ini, dan bisa Anda sembunyikan kapan saja di papan itu; nama pemain lain dan kemajuan kuis disimpan di HP ini saja.</li>
<li><b>Laporan dari pengguna</b>: komentar atau story yang dilaporkan, salah ketik kitab, umpan balik jawaban AI, dan penilaian aplikasi, beserta nama akun yang mengirimnya.</li>
<li><b>Pemakaian aplikasi</b>: akun, jenis HP, versi aplikasi, dan waktu terakhir dibuka, serta jumlah pertanyaan AI per hari. Dipakai Admin untuk membantu akun yang bermasalah dan mengeluarkan HP yang hilang.</li>
<li><b>Saran wali</b>: hanya dibaca Mudir dan Admin beserta nama pengirimnya. <b>Jawaban survei</b> ditampilkan kepada Mudir dan Admin tanpa nama; penandanya disimpan agar satu wali mengisi satu kali.</li>
<li><b>Konfirmasi infaq</b> (sukarela): jumlah, waktu, dan nama, serta nomor HP, email, dan gambar bukti pembayaran bila Anda mengisinya. Hanya dibaca Admin; gambar buktinya dibaca Google Gemini untuk mencocokkan jumlah dan tanggalnya. Setelah infaq diterima, nama dan jumlahnya tampil di Beranda semua pengguna, termasuk tamu; bila Anda memilih menyembunyikan nama, yang tampil "Hamba Allah". Pembayarannya sendiri berlangsung di aplikasi bank atau dompet digital Anda, bukan di MuawanahQu.</li>
<li><b>Data dan kabar alumni</b>: angkatan, kegiatan setelah lulus, kota, dan kontak, dikelola Admin dan dibaca ustadz. Kabar alumni tampil untuk umum hanya bila Admin menandai sudah diizinkan.</li>
<li><b>Riwayat perubahan data</b>: akun yang menambah, mengubah, atau menghapus data, waktunya, dan isi sebelum serta sesudahnya.</li>
<li><b>Data tamu</b>: nama yang diisi tamu sebelum membuka menu Kuis, serta kapan terakhir membuka aplikasi. Bila tamu memilih Simpan permanen, disimpan juga email dan salinan kemajuannya (penanda, catatan, dan nilai latihan). Email dan kemajuan tidak wajib.</li>
<li><b>Alamat notifikasi HP</b> (token push) bila Anda mengaktifkan notifikasi.</li>
<li><b>Kunci masuk Face ID atau sidik jari</b> bila Anda mengaktifkannya: kode kunci umum, jenis perangkat, dan waktu terakhir dipakai. Data wajah dan sidik jari diperiksa oleh perangkat Anda sendiri, tidak pernah dikirim ke pondok.</li>
<li><b>Akun terakhir</b>: username yang terakhir masuk (dan nama, khusus ustadz) disimpan di perangkat Anda saja supaya tidak perlu diketik ulang, tanpa kata sandinya. Hapus dengan tombol Ganti akun di halaman masuk.</li></ul>
<h4>Tujuan</h4><p>Data dipakai hanya untuk administrasi pendidikan dan pembinaan santri: rekap, rapor, notifikasi, dan informasi kepada wali. Data <b>tidak dipakai untuk iklan dan tidak dijual</b>. Data hanya diproses oleh layanan yang disebut di bawah, sebatas yang diperlukan untuk menjalankan aplikasi. Aplikasi tidak memuat iklan dan tidak memakai pelacak iklan.</p>
<h4>Data anak</h4><p>Sebagian besar santri berusia di bawah 18 tahun. Datanya dikelola pondok sebagai lembaga pendidikan, dengan sepengetahuan wali. Santri tidak memiliki akun sendiri; aplikasi dipakai oleh orang dewasa (pengurus, ustadz, dan wali).</p>
<h4>Siapa yang bisa melihat</h4><ul>
<li>Wali santri hanya melihat data anaknya sendiri.</li>
<li>Guru tahfidz dan wali asrama melihat santri halaqah dan asramanya; guru mapel melihat kelas yang diajar.</li>
<li>Wadir melihat bidangnya, Mudir dan Pengurus Yayasan melihat ringkasan pondok.</li>
<li>Admin mengelola data master.</li>
<li><b>Tamu</b> (tanpa akun) hanya bisa membaca Kabar Pondok (poster tasmi', selesai juz, milad santri dan ustadz (tanpa tahun lahir dan umur), album, dan pengumuman beserta jumlah Barakallah dan komentarnya, juga lewat tautan yang dibagikan) dan menu umum, serta memberi suka pada kabar (dicatat tanpa nama, hanya nomor acak HP) dan menilai aplikasi (bintang, ulasan, dan nama yang diisi sendiri; ulasan tampil setelah disetujui Admin) dan melaporkan komentar, serta mengirim konfirmasi infaq. Nama dan email tamu hanya dibaca Admin pondok, kecuali nama depan dan poin yang tampil di papan juara kuis (bisa disembunyikan kapan saja); salinan kemajuannya hanya bisa dibuka pemiliknya. Tamu bisa mengubah atau menghapusnya sendiri, termasuk akun Simpan permanennya, di tab Pondok, bagian Data Anda. Untuk anak, isian didampingi orang tua. Tamu tidak bisa berkomentar dan tidak bisa membuka data santri di aplikasi.</li>
<li><b>Situs latihan Panduan Rapor</b> milik pondok menampilkan ringkasan nilai, kehadiran, hafalan, dan mutaba'ah per kelas dengan nama panggilan saja, tanpa nama lengkap, NIS, tanggal lahir, catatan, atau pelanggaran. Wali yang keberatan bisa meminta data ananda dihapus dari situs itu lewat Admin.</li></ul>
<h4>Layanan pihak ketiga</h4><ul>
<li><b>Google Firebase</b> (penyimpanan data, masuk akun, dan notifikasi) — data disimpan di server Google atas nama pondok.</li>
<li><b>Google Gemini</b> (Asisten AI dan Tanya Kitab) — pertanyaan yang Anda ketik beserta data yang dibutuhkan untuk menjawabnya dikirim ke Google untuk diproses. Bila tidak ingin dikirim, jangan memakai kedua menu itu; menu lain tetap berjalan. Asisten hanya membaca data sesuai hak akses akun Anda. Tanya Kitab hanya mengirim pertanyaan dan potongan kitab, tanpa nama atau data akun. Bila Tanya Kitab memakai layanan gratis Google, isi pertanyaan juga dapat dipakai Google untuk mengembangkan produknya, jadi jangan menulis nama atau data pribadi di sana.</li>
<li><b>Google reCAPTCHA / App Check</b> (memastikan permintaan datang dari aplikasi ini, bukan robot) dan <b>Google Fonts</b> (huruf tampilan).</li>
<li><b>Laporan galat</b>: bila aplikasi mengalami kesalahan, HP mengirim catatan teknis (pesan kesalahan, layar, versi aplikasi, jenis HP, dan id akun) ke database pondok agar bisa diperbaiki. Tanpa isi data santri; hanya Admin yang membaca; dihapus otomatis setelah 30 hari.</li>
<li><b>Catatan pemakaian</b>: aplikasi mencatat kapan dibuka, berapa lama dipakai, dan berapa kali tiap menu dibuka untuk tiap akun (tamu dengan nomor acak HP), agar pondok tahu bagian mana yang berguna. Isi yang dibaca atau diketik tidak dicatat. Disimpan di database pondok, hanya Admin yang membaca, tidak dipakai untuk iklan, dan dihapus otomatis setelah 13 bulan.</li>
<li><b>Quran.com / quranicaudio.com</b>, <b>everyayah.com</b>, dan <b>islamic.network</b> (suara murottal di menu Al-Qur'an dan bacaan ayat di Games Islami) — saat Anda menekan Putar atau Unduh suara, atau saat bermain kuis dengan bacaan ayat menyala (bisa dimatikan di Atur suara); HP mengambil rekaman surah/ayat dan data waktu ayat, tanpa data akun atau santri. Suara yang diunduh untuk offline disimpan di HP ini saja (bisa dihapus di Al-Qur'an → Pengaturan → Unduh suara), tidak di database pondok.</li>
<li><b>YouTube (youtube-nocookie.com)</b> (video pengajaran di menu Tajwid dan Video Islami) — hanya saat Anda mengetuk video; tanpa data akun atau santri. Gambar sampul video diambil dari server YouTube.</li>
<li><b>Situs artikel</b> (Kemenag, NU, Muhammadiyah, MUI, dan pesantren): halamannya dibuka langsung dari situs itu dan mengikuti kebijakan privasinya sendiri.</li>
<li><b>WhatsApp</b>: dibuka hanya saat Anda mengetuk tombol hubungi atau bagikan.</li></ul>
<p>Layanan yang memproses data santri dan akun (Google Firebase dan Gemini) wajib menjaga kerahasiaan dan keamanan data setara dengan kebijakan ini.</p>
<h4>Izin perangkat</h4><ul>
<li><b>Kamera / galeri</b>: hanya saat Anda mengunggah foto (bukti, profil, tanda tangan, atau Story). Penghapusan latar foto dilakukan di HP Anda sendiri.</li>
<li><b>Mikrofon</b>: hanya saat Anda menekan tombol bicara di Asisten AI atau Tanya Kitab, atau tombol "Rekam suaraku" di latihan Tajwid. Rekaman latihan Tajwid hanya diputar di HP Anda dan tidak dikirim ke mana pun.</li>
<li><b>Lokasi</b>: hanya bila Anda menekan "Pakai lokasi HP (GPS)" di Jadwal Sholat. Lokasi disimpan di HP Anda saja dan tidak dikirim ke server.</li>
<li><b>Notifikasi</b>: hanya bila Anda mengizinkannya. Di aplikasi Android dan iPhone, adzan dihitung dan dibunyikan oleh HP itu sendiri tanpa mengirim data.</li></ul>
<p>Semua izin bisa dicabut kapan saja di Pengaturan HP. Notifikasi juga bisa dimatikan di Akun → Notifikasi.</p>
<p>Aplikasi tidak mengakses kontak, SMS, atau riwayat panggilan.</p>
<h4>Penyimpanan dan masa simpan</h4><ul>
<li>Catatan pendidikan disimpan selama santri belajar di pondok dan sesuai ketentuan arsip pondok. Ringkasan tiap tahun pelajaran (hafalan, nilai, kehadiran, dan prestasi), termasuk santri yang lulus, pindah, atau berhenti, tetap disimpan dan hanya bisa dibuka Admin, Mudir, dan para Wadir.</li>
<li>Posting Kabar beserta Barakallah dan komentarnya dihapus otomatis setelah 2,5 tahun; Story hilang setelah 24 jam. Laporan konten dihapus setelah 90 hari.</li>
<li>Cadangan database dibuat otomatis untuk pemulihan bila terjadi kerusakan: cadangan harian disimpan 7 hari, cadangan pekanan 98 hari. Data yang dihapus ikut hilang dari cadangan setelah masa itu.</li>
<li>Admin, Mudir, dan Wadir bisa mengunduh data bidangnya ke Excel untuk arsip pondok. Berkasnya dibuat di perangkat dan tidak dikirim ke layanan lain.</li>
<li>Stabilo, coretan pena, tanda halaman, dan catatan di pembaca kitab disimpan di akun Anda supaya tidak hilang saat ganti HP. Isinya hanya bisa dibuka lewat akun Anda, dan bisa Anda hapus kapan saja.</li>
<li>Penanda bacaan Al-Qur'an, hitungan dzikir, dan pengaturan tampilan hanya disimpan di HP Anda, kecuali tamu yang memilih Simpan permanen.</li>
<li>Nama tamu dihapus otomatis setelah satu tahun tidak membuka aplikasi. Salinan Simpan permanen disimpan sampai pemiliknya menghapusnya.</li></ul>
<h4>Keamanan</h4><p>Setiap akun dilindungi kata sandi dan dibatasi sesuai perannya oleh aturan keamanan database. Kata sandi disimpan dalam bentuk acak (hash), bukan teks asli. Face ID dan sidik jari bersifat pilihan, dan kuncinya bisa Anda hapus kapan saja di menu Akun. Koneksi ke server selalu terenkripsi (HTTPS).</p>
<h4 id="hapus-akun">Hak Anda dan penghapusan akun/data</h4><ul>
<li>Melihat data sesuai peran Anda dan meminta perbaikan data melalui Admin pondok.</li>
<li>Akun dibuat dan dihapus oleh Admin pondok. Untuk <b>menghapus akun beserta datanya</b>, kirim permintaan ke Admin pondok atau Tim IT Pondok (lihat Kontak). Cara yang sama berlaku untuk menarik persetujuan atas data yang bersifat pilihan, misalnya foto profil dan biodata pelengkap. Permintaan diproses paling lambat 30 hari. Akun wali otomatis terhapus saat data santri dihapus.</li>
<li>Komentar dan Story yang Anda tulis bisa Anda hapus sendiri kapan saja.</li>
<li>Komentar atau Story yang tidak pantas bisa dilaporkan lewat tombol Laporkan. Admin dan Mudir memutuskan paling lambat 24 jam. Anda juga bisa menyembunyikan komentar dan Story dari akun tertentu.</li></ul>
<h4>Kontak</h4><p>Pondok Tahfidz Modern Kampung Qur'an Al Muawanah, Jl. Dewi Sartika, Banjar Sari 29, Metro Utara, Kota Metro, Lampung. Situs: <a href="https://www.muawanahqu.com">www.muawanahqu.com</a>. Di aplikasi: menu Akun → Bantuan (WhatsApp Tim IT Pondok).</p>
<h4>Perubahan kebijakan</h4><p>Bila kebijakan ini berubah, versi terbaru ditampilkan di aplikasi dan di halaman ini beserta tanggal berlakunya.</p>`;
