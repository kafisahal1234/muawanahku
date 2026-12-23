// Kebijakan Privasi MuawanahQu (v5.41) — SATU sumber teks: dipakai layar Kebijakan Privasi di aplikasi,
// lembar "Kebijakan Privasi" di layar masuk, dan halaman publik dist/privasi.html (dibuat build.py) yang
// alamatnya dicantumkan di Google Play Console & App Store Connect. Ubah teks di sini saja.
export const PRIVASI_TGL = "23 Desember 2026";
export const PRIVASI_HTML = `
<p>MuawanahQu adalah aplikasi internal Pondok Tahfidz Modern Kampung Qur'an Al Muawanah (Metro, Lampung) untuk mencatat kegiatan belajar santri. Catatan santri hanya bisa dibuka pengurus, ustadz/guru, dan wali santri yang diberi akun oleh pondok. Tidak ada pendaftaran akun dari dalam aplikasi. Menu umum (Al-Qur'an, tafsir, dzikir dan doa, jadwal sholat, tajwid, fiqih dan kitab, video, artikel, kuis, dan Kabar Pondok) bisa dibuka siapa saja tanpa akun; pilihan dan riwayat bacanya hanya disimpan di perangkat Anda.</p>
<h4>Data yang dikumpulkan</h4><ul>
<li><b>Data akun</b>: nama, username, peran, dan (bila dipasang sendiri) email pemulihan kata sandi serta foto profil.</li>
<li><b>Data santri</b>: nama, NIS, kelas, asrama, halaqah, tanggal lahir, nomor WhatsApp wali, dan biodata pelengkap yang diisi wali atau wali asrama.</li>
<li><b>Catatan pendidikan</b>: hafalan, absensi, nilai, mutaba'ah, perizinan, dan pelanggaran, termasuk foto bukti dan tanda tangan pada BAP.</li>
<li><b>Tanda tangan</b> Mudir, Wadir, dan wali asrama yang mereka simpan sendiri, khusus untuk dicetak pada surat, rapor, dan rekap resmi pondok.</li>
<li><b>Kinerja ustadz</b>: nilai budaya kerja dari input harian, penilaian atasan, dan apresiasi — hanya untuk akun ustadz/staf; tidak terlihat oleh wali santri.</li>
<li><b>Kabar, Story, dan komentar</b> yang Anda tulis di aplikasi.</li>
<li><b>Saran wali</b>: hanya dibaca Mudir dan Admin beserta nama pengirimnya. <b>Jawaban survei</b> ditampilkan kepada Mudir dan Admin tanpa nama; penandanya disimpan agar satu wali mengisi satu kali.</li>
<li><b>Data dan kabar alumni</b>: angkatan, kegiatan setelah lulus, kota, dan kontak, dikelola Admin dan dibaca ustadz. Kabar alumni tampil untuk umum hanya bila Admin menandai sudah diizinkan.</li>
<li><b>Riwayat perubahan data</b>: akun yang menambah, mengubah, atau menghapus data, waktunya, dan isi sebelum serta sesudahnya.</li>
<li><b>Data tamu</b>: nama dan kelompok umur (anak-anak, remaja, atau dewasa) yang diisi tamu sebelum membuka menu, serta kapan terakhir membuka aplikasi. Bila tamu memilih Simpan permanen, disimpan juga email dan salinan kemajuannya (penanda, catatan, dan nilai latihan). Email dan kemajuan tidak wajib.</li>
<li><b>Alamat notifikasi HP</b> (token push) bila Anda mengaktifkan notifikasi.</li></ul>
<h4>Tujuan</h4><p>Data dipakai hanya untuk administrasi pendidikan dan pembinaan santri: rekap, rapor, notifikasi, dan informasi kepada wali. Data <b>tidak dipakai untuk iklan, tidak dijual, dan tidak dibagikan</b> kepada pihak luar. Aplikasi tidak memuat iklan dan tidak memakai pelacak pihak ketiga.</p>
<h4>Data anak</h4><p>Sebagian besar santri berusia di bawah 18 tahun. Datanya dikelola pondok sebagai lembaga pendidikan, dengan sepengetahuan wali. Santri tidak memiliki akun sendiri; aplikasi dipakai oleh orang dewasa (pengurus, ustadz, dan wali).</p>
<h4>Siapa yang bisa melihat</h4><ul>
<li>Wali santri hanya melihat data anaknya sendiri.</li>
<li>Guru tahfidz dan wali asrama melihat santri halaqah dan asramanya; guru mapel melihat kelas yang diajar.</li>
<li>Wadir melihat bidangnya, Mudir dan Pengurus Yayasan melihat ringkasan pondok.</li>
<li>Admin mengelola data master.</li>
<li><b>Tamu</b> (tanpa akun) hanya bisa membaca Kabar Pondok (poster tasmi', selesai juz, milad, album, dan pengumuman beserta jumlah Barakallah dan komentarnya), Al-Qur'an, Dzikir & Doa, dan Jadwal Sholat, serta memberi suka pada kabar (dicatat tanpa nama, hanya nomor acak HP) dan menilai aplikasi (bintang, ulasan, dan nama yang diisi sendiri; ulasan tampil setelah disetujui Admin). Nama, umur, dan email tamu hanya dibaca Admin pondok; salinan kemajuannya hanya bisa dibuka pemiliknya. Tamu bisa mengubah atau menghapusnya sendiri di tab Pondok, bagian Data Anda. Untuk anak, isian didampingi orang tua. Tamu tidak bisa berkomentar dan tidak bisa melihat NIS, hafalan, absensi, nilai, rapor, atau data santri lainnya.</li></ul>
<h4>Layanan pihak ketiga</h4><ul>
<li><b>Google Firebase</b> (penyimpanan data, masuk akun, dan notifikasi) — data disimpan di server Google atas nama pondok.</li>
<li><b>Google Gemini</b> (Asisten AI dan Tanya Kitab) — pertanyaan yang Anda ketik beserta data yang dibutuhkan untuk menjawabnya dikirim ke Google untuk diproses. Asisten hanya membaca data sesuai hak akses akun Anda. Tanya Kitab hanya mengirim pertanyaan dan potongan kitab, tanpa nama atau data akun.</li>
<li><b>Google Fonts</b> (huruf tampilan).</li>
<li><b>Laporan galat</b>: bila aplikasi mengalami kesalahan, HP mengirim catatan teknis (pesan kesalahan, layar, versi aplikasi, jenis HP, dan id akun) ke database pondok agar bisa diperbaiki. Tanpa isi data santri; hanya Admin yang membaca; dihapus otomatis setelah 30 hari.</li>
<li><b>Quran.com / quranicaudio.com</b>, <b>everyayah.com</b>, dan <b>islamic.network</b> (suara murottal di menu Al-Qur'an dan bacaan ayat di Kuis Islami) — saat Anda menekan Putar atau Unduh suara, atau saat bermain kuis dengan bacaan ayat menyala (bisa dimatikan di Atur suara); HP mengambil rekaman surah/ayat dan data waktu ayat, tanpa data akun atau santri. Suara yang diunduh untuk offline disimpan di HP ini saja (bisa dihapus di Al-Qur'an → Pengaturan → Unduh suara), tidak di database pondok.</li>
<li><b>YouTube (youtube-nocookie.com)</b> (video pengajaran di menu Tajwid dan Video Islami) — hanya saat Anda mengetuk video; tanpa data akun atau santri.</li></ul>
<h4>Izin perangkat</h4><ul>
<li><b>Kamera / galeri</b>: hanya saat Anda mengunggah foto (bukti, profil, tanda tangan, Story, atau lampiran Asisten AI). Penghapusan latar foto dilakukan di HP Anda sendiri.</li>
<li><b>Mikrofon</b>: hanya saat Anda menekan tombol bicara di Asisten AI atau Tanya Kitab, atau tombol "Rekam suaraku" di latihan Tajwid. Rekaman latihan Tajwid hanya diputar di HP Anda dan tidak dikirim ke mana pun.</li>
<li><b>Lokasi</b>: hanya bila Anda menekan "Pakai lokasi HP (GPS)" di Jadwal Sholat. Lokasi disimpan di HP Anda saja dan tidak dikirim ke server.</li>
<li><b>Notifikasi</b>: hanya bila Anda mengizinkannya.</li></ul>
<p>Aplikasi tidak mengakses kontak, SMS, atau riwayat panggilan.</p>
<h4>Penyimpanan dan masa simpan</h4><ul>
<li>Catatan pendidikan disimpan selama santri belajar di pondok dan sesuai ketentuan arsip pondok.</li>
<li>Posting Kabar beserta Barakallah dan komentarnya dihapus otomatis setelah 2,5 tahun; Story hilang setelah 24 jam.</li>
<li>Admin, Mudir, dan Wadir bisa mengunduh data bidangnya ke Excel untuk arsip pondok. Berkasnya dibuat di perangkat dan tidak dikirim ke layanan lain.</li>
<li>Stabilo, coretan pena, tanda halaman, dan catatan di pembaca kitab disimpan di akun Anda supaya tidak hilang saat ganti HP. Isinya hanya bisa dibuka lewat akun Anda, dan bisa Anda hapus kapan saja.</li>
<li>Penanda bacaan Al-Qur'an, hitungan dzikir, dan pengaturan tampilan hanya disimpan di HP Anda, kecuali tamu yang memilih Simpan permanen.</li>
<li>Nama dan umur tamu dihapus otomatis setelah satu tahun tidak membuka aplikasi. Salinan Simpan permanen disimpan sampai pemiliknya menghapusnya.</li></ul>
<h4>Keamanan</h4><p>Setiap akun dilindungi kata sandi (wali santri masuk dengan NIS dan kata sandi) dan dibatasi sesuai perannya oleh aturan keamanan database. Kata sandi disimpan dalam bentuk acak (hash), bukan teks asli. Koneksi ke server selalu terenkripsi (HTTPS).</p>
<h4 id="hapus-akun">Hak Anda dan penghapusan akun/data</h4><ul>
<li>Melihat data sesuai peran Anda dan meminta perbaikan data melalui Admin pondok.</li>
<li>Akun dibuat dan dihapus oleh Admin pondok. Untuk <b>menghapus akun beserta datanya</b>, kirim permintaan ke Admin pondok atau Tim IT Pondok (lihat Kontak). Permintaan diproses paling lambat 30 hari. Akun wali otomatis terhapus saat data santri dihapus.</li>
<li>Komentar dan Story yang Anda tulis bisa Anda hapus sendiri kapan saja.</li></ul>
<h4>Kontak</h4><p>Pondok Tahfidz Modern Kampung Qur'an Al Muawanah, Jl. Dewi Sartika, Banjar Sari 29, Metro Utara, Kota Metro, Lampung. Situs: <a href="https://www.muawanahqu.com">www.muawanahqu.com</a>. Di aplikasi: menu Akun → Bantuan (WhatsApp Tim IT Pondok).</p>
<h4>Perubahan kebijakan</h4><p>Bila kebijakan ini berubah, versi terbaru ditampilkan di aplikasi dan di halaman ini beserta tanggal berlakunya.</p>`;
