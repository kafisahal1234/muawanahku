# Serah terima: aplikasi HP MuawanahQu (Flutter)

Ditulis 27 Des 2026, diperbarui 31 Des 2026 (dilanjutkan dari proyek lain). Berkas ini cukup untuk meneruskan tanpa riwayat obrolan. Pemilik: Kafi (bahasa Indonesia, bukan programmer, memakai HP Android). Balas dengan bahasa sederhana dan singkat.

## Batas (masih berlaku)
- **Tujuan (Kafi 31 Des 2026):** "Selesaikan flutter semua,sebelum kita upload. Ke play console". Akun pengembang pribadi. Kafi sendiri yang mengunggah. iPhone tidak ikut.
- **AI dilewati dulu** (Kafi 31 Des 04.54). Ketentuan Gemini API melarang aplikasi yang mungkin dipakai orang di bawah 18 tahun, gratis maupun berbayar, jadi Tanya Kitab di HP rilis **tanpa AI** dan `Pendaftaran.ai` tetap `false`. Calon pengganti nanti Groq, **belum disetujui**. Asisten AI nanti proyek tersendiri, tanpa data santri. Jangan mendaftarkan App Check untuk AI.
- Izin Firebase yang sudah ada hanya satu: memperbarui pengirim notifikasi (`tools/notif/mesin.mjs`).
- PR #258 (draf, cabang `claude/android-asli`) **belum disetujui untuk digabung**.
- **Belum ada izin** rilis ke toko aplikasi, mengubah aturan Firebase (`firestore.rules`), atau menyentuh data pondok yang asli. Menguji hanya dengan emulator dan data contoh.
- Web tidak diubah dari pekerjaan ini. Acuannya selalu `origin/main` (lebih baru daripada `src/` di cabang ini): `git show origin/main:src/...`.
- Repo ini publik: jangan menaruh data santri, wali, atau ustadz asli, sandi, nomor HP, atau kunci rahasia, juga di log Actions.
- Hanya satu sesi yang menulis cabang ini pada satu waktu.

## Permintaan Kafi yang tetap berlaku
- "Lanjut semua menu": pindah menu ke menu tanpa menunggu.
- Isinya sama lengkap dengan web ("jangan ada yang dihapus-hapus"), tampilannya gaya HP: "pakai flutter tapi tetap user Frendly", "Buat yang bagus banget ya", "Animasi2 nya jangan lupa".
- Kotak sholat di Beranda **tidak berubah**. Saat digulir, kotak putih bergaris emas yang ringkas tetap di atas. Video dan artikel digulir ke bawah.
- Hari ini (Ayat, Doa, Kalam): satu per satu selebar layar, tetangganya tidak mengintip, tinggi mengikuti isi.
- Hak akses sama dengan web: "Yayasan dan Mudir hanya menerima rekapan. Yang punya data detail ada di Wadir2."
- Uji penuh "cukup sekali aja. Per 25 persen dari seluruh komponen". Cek ringan boleh.
- Aplikasi harus ringan. Isi berat (Al-Qur'an, kitab, tafsir, gambar, suara Games) tidak ikut di APK, tetapi **terunduh sendiri di belakang layar** sesudah aplikasi terbuka (Kafi 30 Des 2026: menu yang belum pernah dibuka pun harus jalan tanpa sinyal). **Murottal tidak pernah otomatis**, selalu diunduh pengguna. Catat ukuran APK tiap uji penuh dan sebutkan ke Kafi (acuan x86_64: 21,8 MB di `3186a350`).
- Murottal **tidak otomatis**: diputar dari internet, atau disimpan per juz, semua, atau per surah atas pilihan orangnya.
- "Pasang Infaq" di aplikasi HP. Ingatkan risikonya di toko aplikasi sebelum rilis (CLAUDE.md masih menulis Infaq tidak ada di aplikasi toko).
- Baca `CLAUDE.md` sebelum menyentuh kitab. Isi kitab hanya dari sumber aslinya, ayat dari Mushaf Kemenag.
- Link tetap untuk mencoba (prarilis `flutter-uji`) disetujui, isinya hanya diganti bila uji penuh lulus.

## Keadaan (29 Des 2026, malam)
Link tetap berisi hasil uji penuh terakhir yang lulus (lihat tanggal di prarilis `flutter-uji`; sebelumnya `3186a350`, 21,8 MB x86_64; `a2128f1f` 34,5 MB x86_64 dan 32,9 MB arm64, perkiraan unduhan toko 16 MB).
Baca kesimpulan jobnya, jangan hanya daftar kegagalan: cek yang terhenti di GitHub bukan hijau.

Semua menu web v23.6 sudah ditulis, termasuk Games Islami lengkap, tab Belajar, Rapat Evaluasi, Beranda tamu, Silabus baru, Tanya Kitab dengan suara, Infaq dan Kabar Terbaru, tab bawah mengambang, halaman kitab sesuai cetakan, tarik untuk memuat ulang, dan geser untuk menghapus notifikasi.

Berkas yang baru: `lib/tamu.dart`, `layar_tamu.dart`, `poster_tamu.dart` (tamu); `belajar_islami.dart`, `layar_belajar.dart` (Belajar); `terkait.dart` (video dan artikel terkait); `layar_rapat.dart` (Rapat Evaluasi); `infaq_kabar.dart`; `santri_masuk.dart` dan `layar_masuk.dart` (halaman masuk seperti web); `unduh.dart`, `unduh_ziyadah.dart`, `layar_unduh.dart` (tabel PDF dan Excel, dibuat dengan paket `pdf`); `layar_cetak.dart` (surat, rapor, laporan ananda, piagam). Aplikasi terbuka sebagai tamu; layar masuk ada di tab Pondok.

**Lembar cetak A4 memakai kode web apa adanya.** `uji/cetak.mjs` menyatukan `src/surat.js`, `s_rapor.js`, `laporan_ananda.js`, `piagam.js`, `pdf.js`, dan `word.js` menjadi `isi-hp/cetak*.json.gz` (juga `lk_cetak.js` untuk lembar kerja dan `pdf_jawab.js` untuk jawaban Tanya Kitab; diunduh HP saat lembar pertama dibuka). `lib/layar_cetak.dart` membukanya di WebView tertutup, mengirim data santri yang dicetak saja, lalu menerima PDF/Word-nya. Bila fungsi web itu berubah nama, `cetak.mjs` berhenti dengan pesan "kode web berubah". Uji emulator membaca isi berat dari hasil bangunan sendiri (`ASAL_HP`), bukan dari prarilis.

**Tergantung Firebase** (`PENDAFTARAN.md`): notifikasi saat aplikasi tertutup (`push.dart`, menunggu pengirimnya di `main`), akun Google (`google_masuk.dart`, `layar_google.dart`: hanya di menu Akun dan Pengaturan tamu, TIDAK di layar masuk, keputusan Kafi 31 Des 2026; menyala sejak 31 Des 2026), dan yang tetap mati: Asisten AI (`ai.dart` mesin, `ai_alat.dart` pembaca data menurut hak akun, `ai_konteks.dart` bekal, `obrolan.dart` percakapan, `layar_asisten.dart`, `teks_ai.dart`). Sakelarnya `Pendaftaran` di `lib/pendaftaran.dart`; dalam uji diisi lewat `Pendaftaran.uji`.
- Percakapan AI yang membaca pelanggaran, izin, biodata, atau laporan tidak ditulis ke HP (`bacaanRahasia`), dan semua riwayatnya terhapus saat keluar akun. Alat baru yang membaca data seperti itu wajib masuk `_alatRahasia`.
- Tanya Kitab di HP tetap tanpa AI. Foto dan berkas belum bisa dilampirkan ke Asisten AI (di web juga sudah dilepas).

**Sudah ditambahkan 30 Des 2026:** impor data awal hafalan dan jadwal dari Excel, Word, CSV, atau tempelan pesan (`impor.dart`, `layar_impor.dart`), video story (`layar_story_video.dart`).

**31 Des 2026:** Info Pondok menjadi ebook (`lib/ebook.dart` = `src/dok_ebook.js`; `teksWord` di `impor.dart`; teks PDF dibaca kode web lewat `BacaTeksPdf` di `layar_pdf.dart`). Hanya teksnya disimpan, di atas 60.000 huruf dibagi. PDF lama diubah sendiri saat pengelola membuka Info Pondok, berkas aslinya tidak dihapus; hasil pindai tetap memakai berkasnya karena tanpa AI. Acuan uji: `node flutter_app/uji/acuan_ebook.mjs`. "Tambah PDF" buku dilepas seperti web v24.10. Tab Kitab di Fiqih: tujuh Kitab Fiqih langsung membuka kitabnya. `KerangkaQuran` memberi konteks badan layar ke `isi`, jadi `MediaQuery.paddingOf(context).bottom` sudah termasuk menu mengambang.

**31 Des 2026, menyusul web v25.3:** satu hitungan kehadiran (`kehadiran.dart`, `aturan_nilai.dart`, spesifikasi `hitungan-kehadiran.md` di folder proyek; dibandingkan dengan web oleh `test/aturan_test.dart`), baris absen bersama (`baris_absen.dart`), rincian nilai (`asal_nilai.dart`, `lembar_rincian.dart`), `layar_cara_nilai.dart` (teksnya dari web: `cara_nilai_web.dart` dibuat `uji/acuan_aturan.mjs`), lembar "Yang baru" (`ajakYangBaru`). Jangan menghitung persen kehadiran sendiri di layar mana pun: pakai `L.ketHadir` dan kawan-kawannya.
Unggah silabus sudah lengkap: pembaca (`pdf_baca.dart`, `silabus_berkas.dart`, `excel_lama.dart`, `silabus_baca.dart`; acuannya `uji/acuan_silabus.mjs`) dan layar `layar_silabus_unggah.dart` menurut `silabus-unggah.md` 31 Des 07.10. `saranJp` ditulis dari dokumen itu; cocokkan lagi begitu kode webnya ada. Izin wali WhatsApp: `pesan_izin.dart` (uji `pesan_izin_test.dart`, teks `izin-wali-wa.md`). Garis besar pekan: `tema_pekan.dart`. Kata panjang: `TeksUtuh` di `teks_utuh.dart`.

**Belum ada**, sebutkan jujur bila ditanya: impor dari PDF atau foto, dan AI di Tanya Kitab.

Susunan menu disamakan dengan web **v21.4**. **Jangan lepas** Histori Santri, Di bawah KKM, Perlu perhatian, Slogan & Penyemangat, Terjemah & Tafsir, atau Jadwal Sholat: itu baru usulan dan Kafi belum memilih.

**Beda yang disengaja dari web: akun Admin** (Kafi, 28 Des 2026: "Untuk akun admin tidak pegang semua menu2 role Wadir ya. Cukup cakupan admin dan administrasi aja dl"). `peranLayar()` dihapus; Admin tidak lagi otomatis Mudir + Wadir.
- Tetap di Admin: Data Master (santri, akun, akhir tahun dan arsip, asrama, halaqah, kelas, data awal dan target hafalan, poster, slogan, tamu, ulasan, infaq, pantauan aplikasi, riwayat perubahan, laporan konten), Kalender, Infaq, Tim, Data Alumni, Info Pondok, Pengumuman, kelola kitab dan kajian, saran wali, menu ibadah.
- Dilepas: Pantauan Santri, Tahfidz, Pengelolaan Tahfidz, Ujian Iqro', Kurikulum, Kesantrian (izin, BAP, cek kesehatan), Rapor, Hari Ini, Laporan, Kinerja, mengatur pengganti guru, menyetujui silabus, mengoreksi isian orang lain.
- Akun yang juga Mudir, Wadir, guru, atau wali asrama tetap mendapat menu peran itu. `firestore.rules` dan web belum diubah.

## Keadaan 31 Des 2026, siang (dilanjutkan di sini atas permintaan Kafi: "Selesaikan ya. Kalo sudah jadi semua baru kiirm link buat download file apk")
- Web: semua cabang sampai v25.6 sudah masuk `main`, tidak ada yang tertinggal. **v25.7 terbit** 31 Des 2026 siang (PR #318, izin Kafi "Rilis v25.7"): notifikasi satu pintu, kuis kitab memakai soal Kuis Islami lagi, suara adzan disiapkan tetapi tersembunyi. Aplikasi HP sudah sama; gabungkan `main` ke cabang ini saat pekerjaan berikutnya.
- **v25.8 terpasang** 31 Des 2026 siang (PR #319, izin Kafi "Rilis v25.8"): web, pengirim notifikasi baru, dan `storage.rules` untuk rekaman adzan. Rinciannya di `docs/RIWAYAT.md`. `main` sudah digabung ke cabang ini. Pemasangan fungsi sekali gagal dengan "Firebase Storage has not been set up", lulus saat diulang tanpa perubahan.
- APK di link tetap: c4942b7d, uji penuh lulus 31 Des 12.47 WIB (arm64 36,4 MB); adzan berbunyi dengan aplikasi tertutup di emulator memakai nada buatan.
- Menunggu Kafi: rekaman adzan yang dipilih Admin, hasil coba di HP Android asli, Cek Kesehatan tetap ada atau tidak di versi toko, dan pindahnya alamat isi `hp/...` ke hosting pondok sebelum versi toko.

- **Disamakan dengan web v28.5** (1 Jan 2027; Kafi: laporan dan menu "jelimet", "kitab fikih itu digabung aja"): laporan satu bentuk untuk semua akun (`LayarLaporan(jenis, ref)` di `layar_laporan.dart`; Guru Mapel murni `laporan_mapel.dart`), terbuka di bulan terakhir yang ada isinya (`L.bulanTerisi`). Layar bidang: paling banyak 4 kotak lalu `MenuBaris` (`alat_layar.dart`, kunci `menu-<judul>`). Kinerja, Hari Ini, dan Ujian Iqro' tidak lagi di Beranda. Fiqih, Kitab, Hadits, dan Tanya Kitab menjadi satu menu **Kitab** (`LayarFiqih`), Tajwid & Iqra menjadi **Tajwid**; susunan lama yang tersimpan diganti lewat `rapikanUrutan` di `layar_atur.dart`.
- **Disamakan dengan web v26.3** (31 Des 2026, malam): `lib/peran.dart` (Akun Server terpisah dari Admin, mengikuti `src/logic.js`; `serverAktif` dibaca dari `mk_server/aktif` dan ikut tersimpan untuk luring), `Data.aktifkanServer` dan `Data.aturanServer` (= `src/server_akun.js`), sandi Server lewat `sidikCocok` (sidik ganda, `kuat`, `tk`), layar Akun Admin dan tab Pantauan untuk Server, menu Video dengan panjang dan pilihan channel, `lib/nav_kecil.dart` (navigasi mengecil selama digulir; navigasi bawah baru wajib dibungkus `NavKecil`), dan penggambaran ulang data yang digabung 60 milidetik. Akun Server baru bisa dibuat sesudah Kafi memasang `firestore.rules` terbaru; sebelum itu Admin tetap memegang semuanya.
- **Disamakan dengan web v26.10** (31 Des 2026, tengah malam): saringan Kabar (`saringKabar`), satu susunan poster untuk tamu dan layar pengaturan (`susunPoster`), Slogan hanya motto dan kalimat Kinerja (`sloganHariIni`), Riwayat perubahan dan Laporan konten lepas dari Admin yang hanya mengurus akun, tombol Daftar SMA dan SMP untuk tamu, serta `lib/layar_pendaftar.dart` (Pendaftar Santri Baru, notifikasi `pendaftarAdmin`). Data pendaftar tidak disimpan di HP, tidak dicatat di Riwayat perubahan, dan tidak dikirim ke AI dari HP; hasil baca bukti dari web hanya ditampilkan. Untuk Admin, "Pemakaian akun" kini di menu Akun dan "Unduh ke Excel" di grup Santri & akun. Ujinya `test/pendaftar_test.dart`. Alamat formulir ada di `Psb.daftar` (`lib/poster_tamu.dart`), ganti bersama `src/psb_data.js`.
- **Poster milad** sama dengan web v27.4 (Kafi 1 Jan 2027): `_milad`, `_miladUstadz`, `_fotoMilad` di `lib/poster.dart`, tanpa bingkai; doanya `doaMiladDaftar` di `lib/kabar.dart`. Umur hanya di poster santri, untuk staf dan wali anaknya; poster ustadz tanpa umur dan jabatan. Ubah bersamaan dengan `src/poster.js`. Cabang ini sudah memuat `main` v27.3.
- **Potong video story** (Kafi 1 Jan 2027: "Untuk unggah video belum bisa motong sendiri ya di app biar seperti app betulan"): `lib/potong_video.dart` (layar dan `PilihanPotong`), `uji/video/PotongVideo.kt` (Media3 Transformer; versinya mengikuti `video_player_android`, dipasang di akhir `uji/siapkan.sh`). Semua video story lewat layar ini. Yang tidak dipotong dan paling besar 30 MB dikirim apa adanya; selain itu disusun ulang menjadi H.264, sisi pendek 720, 4 Mbps. Pemutar dilepas selama memotong karena HP sederhana tidak sanggup membuka dua sekaligus. iPhone belum ada pemotongnya. Diuji di emulator dengan video buatan (`uji/jalan.sh`).
- **Lupa kata sandi lewat email** (Kafi 1 Jan 2027, sama dengan web v28.9): `lib/lupa_sandi.dart` dan `lib/email_sandi.dart`; penggantian sandinya oleh fungsi server `sandiEmail` (`functions/src/sandi.mjs`), jadi baru berjalan sesudah web v28.9 dirilis dan `firestore.rules` dipasang. Sandi baru juga boleh langsung diketik di kotak masuk.
- **Navigasi mengecil hanya yang mengambang** (Kafi 1 Jan 2027): `NavKecil` membungkus tab bawah staf, wali, tamu, dan navigasi Fiqih & Tajwid; bilah kotak (Games, pembaca kitab, dzikir) tidak dibungkus.
- **Flutter di komputer awan**: SDK bisa diunduh dari `storage.googleapis.com/flutter_infra_release`, jadi `flutter analyze` dan `flutter test` cukup dijalankan di tempat sebelum push.

## Urutan berikutnya
**Uji penuh terakhir lulus 31 Des 2026, 10.39 WIB (`755b5a2`; Android dan iPhone simulator)**: arm64 36,4 MB, x86_64 38,1 MB; Kafi mencobanya di HP Android sungguhan, tunggu temuannya. Sebelumnya 30 Des 18.40 (`585a654`): arm64 35,0 MB, x86_64 36,6 MB; link tetap sudah berganti. Kafi diminta mencobanya di tablet, termasuk suara Games. Uji penuh sekarang ±17 menit: `cek`, `android`, dan `berkas-toko` berjalan bersamaan. `uji/jalan.sh` mengganti `project_id` di `firebase.xml` menjadi `demo-mq`; tanpa itu uji masuk akun gagal karena berkas pendaftaran Android menang atas `lib/data.dart`.

Uji penuh putaran 2 **lulus** 29 Des 2026 (`c4067c0`, 34,5 MB x86_64, 32,9 MB arm64), link tetap sudah berganti. Kafi ditanya 30 Des 2026 mana yang dikerjakan dulu; ikuti jawabannya di obrolan.

1. **Menyamakan tampilan dengan web (pilihan Kafi, 30 Des 2026).** Acuan sekarang web v24.7. Catatan lama bahwa Beranda "sudah sama" keliru; Beranda lalu ditulis ulang.
   - **Selesai, dibandingkan lewat gambar berdampingan, terang dan gelap:** Beranda staf dan tamu, tab tamu, Al-Qur'an, Fiqih, Kitab, Tanya Kitab, Tajwid, Dzikir, Jadwal Sholat, Tahfidz, Laporan, Kesantrian, Kinerja, Rapor, Asrama, Kabar, Cari, Riwayat, Akun, dan **Kamus Bahasa** (menu baru).
   - **Tajwid memakai tampilan semula.** "Peta mulut" (v23.8) dibatalkan Kafi, jangan dibuat.
   - **Arahan Kafi 30 Des 2026, 06.46:** jangan kaku mengikuti web yang memakai JavaScript, harus lancar di HP RAM kecil, "tapi tetep harus lebih bagus dan keren". Web = acuan isi, warna, dan letak menu; jarak atau bayangan kecil tidak dikejar.
   - **Selesai juga:** akun wali semua layar (`lib/gaya_wali.dart`), kotak isian, tombol, petunjuk (`Petunjuk`, `KotakKunci`), kartu evaluasi, setoran, dan mutaba'ah.
   - **Sudah (30 Des pagi, belum ikut uji penuh):** rincian santri, progres, peringkat, target, izin guru, nilai, jadwal, papan, Data Master, Data Santri, akun guru, kenaikan kelas, pengumuman, surat izin, BAP, cek kesehatan, tahsin, rekap pelanggaran, profil. Video, Artikel, Games, Fiqih, Dzikir, ringkasan wali sudah dibandingkan dan hanya beda kecil.
   - **Isi rapor (31 Des 2026):** kepala, bagian A sampai D, dan tabelnya mengikuti lembar asli `src/s_rapor.js` (`lib/tabel_rapor.dart`), widget biasa tanpa WebView; A4-nya dibuka dengan tombol. Riwayat di Tanya Kitab dan "Bagikan gambar" di ringkasan wali sudah ada.
   - Luring, antrean, dan pencegah catatan dobel sudah ditulis (lihat bagian "Aman saat sinyal buruk").
   - Rekap Pelanggaran: `KartuEvaluasi` bisa menulis nama santri, jadi Mudir dan Yayasan (`!aksesBap`) tetap memakai kartu angka. Dijaga tes "hak lihat".
   - Tasmi' yang dilewati (`lewatiTasmi`) tidak lagi terhitung "Di bawah KKM" di HP. Di web dibetulkan lewat PR #302 (v24.3).
2. **Alat banding gambar:** `GAMBAR=/tmp/g flutter test --no-pub test/gambar_layar.dart --name '^tahfidz(-gelap)?$'` memotret layar HP di komputer dengan data contoh. Komponen bersama yang menentukan rupa: `gaya.dart` (`Kartu`, `BarisBergaris`), `alat_layar.dart` (`DeretAngka`, `BarisDaftar`, `PilihPil`), `bagian.dart` (`Ubin`).
   Kamus: `uji/isi_bahasa.mjs` membuat `assets/bahasa.json` dari `src/bahasa_*.js`; `lib/kamus_bahasa.dart` isi dan pencarian, `lib/layar_bahasa.dart` layarnya (sengaja memakai `Text` bawaan karena isinya tidak ikut bahasa menu).
3. **Firebase:** aplikasi Android sudah terdaftar (30 Des 2026). Kunci tetap dan SHA **ditunda Kafi**, jangan ditunggu; lihat `PENDAFTARAN.md`.
4. Perbaiki yang ditemukan Kafi saat mencoba, lalu daftar "Belum ada" yang lain.

## Hasil percobaan Kafi di tablet Android (30 Des 2026)
- **Al-Qur'an (`lib/mushaf.dart`)** rapi seperti NU Online di semua 604 halaman, dengan huruf LPMQ Isep Misbah. Teks dan jenis tanda waqaf tetap Kemenag; huruf, gambar, dan data NU Online tidak diambil. Tanda waqaf digambar terpisah, kecil, di kiri atas ujung kata (`_tandaWaqaf`, `letakKata`). Ukur tulisan bersentuhan dengan `uji/tabrakan.py` sesudah mengubah jarak atau ukuran (terakhir: HP 0 sebaris dan 2 antarbaris dari 604 halaman). Pembagian kata per baris berbeda dari NU Online di sebagian baris: susunan kita Madinah 1405 H, data susunan mereka tidak terbuka. Tanda waqaf dibandingkan dengan gambar NU Online hanya di halaman 3, 5, dan 10.
- **Panduan Tajwid** (menu Al-Qur'an) sama dengan web v24.6: `lib/panduan_tajwid.dart` dibuat `node flutter_app/uji/panduan.mjs` dari akar repo, jangan diubah dengan tangan. Warna tajwid di `lib/tajwid.dart` harus sama dengan `src/tajwid.js`: angka di `test/quran_test.dart` berasal dari `node flutter_app/uji/acuan_tajwid.mjs`. Menu Tajwid tetap tampilan semula.
- **Geser (30 Des 2026, 17.27):** "Semua yang pola2 nya begitu bisa di geser". `lib/geser.dart`: `GeserTab` untuk tab yang mengganti isi (deret di kepala `LayarData` ikut sendiri; deret di badan layar diberi `geser: true`), `FisikaPas` untuk deretan kartu supaya berhenti tepat. Tidak digeser: tab bawah utama, tab bawah Games, tab Lembar Kerja, pilihan di formulir dan lembar. Larangan lama "geser antar-tab" di CLAUDE.md kini hanya untuk tab bawah utama. Tombol kembali di kiri bawah juga ada di HP dan bersembunyi saat menggulir ke bawah. Dijaga `test/geser_test.dart`.
- **`[cepat]`** di judul simpan = APK dan link uji tanpa emulator (sekitar 11 menit), hanya untuk perubahan kecil bila Kafi memintanya (30 Des 2026: "Tidak perlu uji penuh kelamaan").
- **Kepala dan tepi bawah layar** (30 Des 2026 22.13, Samsung S26 FE tiga tombol): semua kepala lewat `Kepala`/`KepalaBelajar` (isi 6 di bawah bilah status, panah kembali tanpa lingkaran dengan area sentuh 48). Isi, lembar bawah, dan tab tidak boleh tertutup tombol HP: `lib/bawah_hp.dart` mengganti `Scaffold` dan `showModalBottomSheet`, daftar yang digulir menambah `ruangBawah(context)`. Tingginya diambil dari HP, bukan angka tetap. Uji: `test/bawah_hp_test.dart`. Memeriksa semua layar: jalankan `test/gambar_layar.dart` dengan `ATAS=36 BAWAH=48` (tiga tombol) atau `BAWAH=20` (geser), lalu cari tulisan `TERTUTUP`. Belum dicoba di HP asli.
- **Kapsul infaq** (`lib/kabar_infaq.dart`, pilihan Kafi 30 Des 2026): 3 infaq terbaru yang umurnya paling lama 7 hari, tiga kapsul kaca buram terpisah di atas menu bawah, tampil bersamaan 7 detik (tinggi 28, huruf 13; ukuran 24 terlalu kecil bagi Kafi), sekali tiap aplikasi dibuka, tanpa X. Bunyinya "Nama infaq Rp…". Digeser menutup semuanya, ditekan membuka Infaq.
- **"Lainnya"** di Beranda = folder melayang (`lib/menu_lainnya.dart`), tetap terbuka sesudah kembali dari menunya. **Kembali**: geser dari tepi kiri, dan tombol di tepi kiri pada tablet (`lib/kembali.dart`).
- **Tujuan tombol** (30 Des 2026 23.39, "kayak di web itu loh"): tombol selalu sampai ke isinya, bukan ke menu umum. Membuka kitab: `bukaKitab(..., n, blok, terbuka, kutip: Kutipan(ar, tr, tepat, no))`; `lib/rujukan.dart` (padanan `tanda_rujuk.js`) mencari kata yang dikutip, memberi stabilo, dan menggulir ke sana. Fasal: `LayarFasalKitab(bait, sampai)`. Laporan: `LayarSatuLaporan`. Notifikasi: `layarNotif`. Uji: `test/tujuan_test.dart`.
- **Animasi**: `lib/gerak_tampil.dart` (kerangka muat, centang berhasil), `lib/jejak_kitab.dart` (kitab dibuka saat mencari jawaban), `JamLangit` di `lib/kebun.dart` (awan, bintang, lebah, kupu-kupu di Games). Semuanya berhenti bila animasi HP dimatikan. Kembali dengan geser: `PindahLayar` dan `GeserKembali` (tepi 48 px) di `lib/kembali.dart`; layar yang memakai geseran mendatar sampai tepi dibungkus `TanpaGeserKembali`.
- **Infaq** ada di menu semua akun (tamu di Beranda; ustadz dan wali di Lainnya bila Beranda penuh). **Nilai ujian rapor**: `KisiNilai`, 3 kolom di HP, juz dulu lalu surah.
- **Patokan pemilik (30 Des 2026 23.45): tampilan boleh sedikit berbeda dengan web, fungsi tidak boleh.** Pemeriksaan fungsi menu demi menu untuk tiap jenis akun menyusul; hasilnya ditulis di bagian "Perbedaan fungsi dengan web".
- **Halaman kitab** (`lib/layar_baca_kitab.dart`): judul diapit dua garis (`JudulBergaris`), tanpa bingkai; stabilo di atas, coret di kiri bawah.
- **Suara Games** sudah dibetulkan di kode, belum didengar di HP sungguhan.

## Perbedaan fungsi dengan web (30 Des 2026)

| Bagian | Dulu di HP | Keadaan |
|---|---|---|
| Hari ini: Ayat, Doa, Kalam | membuka menu umum | sudah betul |
| Rujukan kitab di Fiqih dan Tanya Kitab | halaman kitab tanpa stabilo | sudah betul |
| Dzikir: Buka di kitabnya | tidak menunjuk kata yang dikutip | sudah betul |
| Sumber di Games, film, dan praktik | kitab tanpa terjemah; Safinah bukan fasalnya | sudah betul |
| Panduan tajwid: Buka di kitabnya | babnya, bukan baitnya | sudah betul |
| Kartu Laporan di Beranda | daftar laporan | sudah betul |
| Tugas absen kelas | menu mapel | sudah betul |
| Notifikasi absen, setoran, kelas, kabar, story, sholat, izin, BAP | menu umum atau tidak ada tujuan | sudah betul |
| Laporan Hari Ini (pimpinan) | beberapa baris tidak bisa ditekan | sudah betul |
| Cari: pengumuman | daftar pengumuman | sudah betul |
| Tindak lanjut | hanya santri; ustadz tidak punya tautan | sudah betul |
| Akun Google di menu Akun | belum menyala | menyala 31 Des 2026; tautannya tercatat saja, masuk tetap dengan kata sandi (keputusan Kafi) |
| Notifikasi saat aplikasi tertutup | belum menyala | pengirimnya terpasang di server 31 Des 2026 05.04 (PR #313; mengembalikan: revert commit `bcd05dcb` di `main`), belum dicoba di HP sungguhan |
| Tamu: Masuk dengan Google, kemajuan tersimpan, hapus data saya | hanya nama di HP ini | sudah betul (`lib/tamu_simpan.dart`; dokumen `mk_tamuSimpan` sama dengan web, bentuk simpanan diubah di `bentukWeb`/`bentukHp`), belum dicoba di HP sungguhan |
| Asisten AI dan AI di Tanya Kitab | tidak ada | dilewati dulu (keputusan Kafi) |
| Pantauan (Akun Server) | Pengguna, Galat, Biaya halaman sendiri, sama dengan web v28.3 | sudah betul (`lib/layar_pemakaian.dart`, `LayarPantauServer` di `layar_master.dart`) |
| Pemakaian Akun (Admin): HP yang masuk, keluarkan HP, sandi awal | tidak ada | sudah betul |
| Pemakaian aplikasi HP, HP yang masuk, dan kesalahan aplikasi HP | tidak tercatat, jadi Admin tidak melihatnya | sudah betul (`lib/catat.dart`; bentuk data sama dengan web, aturan database tidak diubah) |
| Lencana: Bagikan ke WhatsApp | tidak ada | sudah betul |
| Tanya Kitab: Dari mana jawaban ini, dan nilai jawaban | tidak ada | sudah betul (masuk ke Umpan Balik) |
| Kabar untuk tamu (`mk_publik`) dan ringkasan rapor untuk website latihan (`mk_raporPublik`) | disusun oleh web saat staf membukanya; kabar yang dibuat di HP baru sampai ke tamu sesudah ada staf yang membuka web | dicatat saja, perlu keputusan Kafi (menampilkan data ke umum; sebaiknya di server) |
| Impor dokumen dengan AI (PDF, foto), baca bukti infaq dengan AI | butuh AI | dilewati dulu bersama AI |
| Cara memeriksa | tombol, layar, dan koleksi data web dicocokkan satu per satu dengan kode HP (31 Des 2026); belum dicoba di HP sungguhan | |

Membaca galat dari HP: letaknya berupa alamat karena kodenya disamarkan. Unduh `simbol-<nomor simpan>` (tersimpan 90 hari) dari Artifacts pembuatan APK itu, lalu `flutter symbolize -d app.android-arm64.symbols -i galat.txt`.

## Aman saat sinyal buruk (30 Des 2026, permintaan Kafi)
- **Simpanan Firestore tetap mati** (`persistenceEnabled: false`) karena ia menyimpan semua yang dibaca, termasuk BAP dan kesehatan. Gantinya `lib/simpanan.dart`: hanya koleksi dan kolom di `Simpanan.kolom` yang tertulis di HP. Isi sensitif (BAP, kesehatan, sakit, alasan izin, dan lainnya di `Simpanan.terkunci`) boleh disimpan sejak 30 Des 2026 (Kafi: "BAP dan kesehatan gpp di unduh juga"), tetapi hanya terenkripsi (ChaCha20-Poly1305, kunci di Keystore atau Keychain lewat `flutter_secure_storage`), hanya bila aturan database mengizinkan akunnya membaca, dibuang saat peran berubah, dan kuncinya diganti saat keluar akun. Tanpa kunci, isi itu tidak disimpan. **Jangan** menambah akun, infaq, atau riwayat perubahan ke daftar itu.
- `lib/antrean.dart`: absen halaqah dan setoran (termasuk lewati tasmi') ditulis ke HP dulu, baru dikirim, dengan nomor yang tetap. `lib/luring.dart` membaca dengan cadangan simpanan, mengirim antrean, dan membuka akun tanpa internet (paling lama 14 hari sejak terakhir tersambung). `lib/sambungan.dart`: tahu putus atau pulih dari hasil baca dan kirim. `lib/layar_antrean.dart`: `BarStatus` dan daftar isian belum terkirim.
- Isian luring **tidak pernah menimpa** milik orang lain. Sebelum masuk, setoran diperiksa ulang terhadap data server (`alasanTolak`), absen dengan `putusAbsen`; yang tidak cocok menjadi "perlu dicek".
- Semua penulisan lewat `Data.tulis` (transaksi). **Jangan** memakai `set()`, `delete()`, atau `batch.commit()` langsung: saat sinyal putus kirimannya tertahan di memori lalu masuk diam-diam sesudah layar berkata gagal.
- Catatan baru: `Simpan.baru(kol, awalan, isi)` atau `Simpan.sekali(awalan, isi, (id) ...)`. **Jangan** memanggil `idBaru()` di dalam tombol Simpan, karena menekan ulang membuat catatan kedua.
- **Isian lain juga luring** (Kafi: "konsepnya optimal ketika offline"): koleksi di `Antrean.luring` (absen, jurnal, mutaba'ah, ceklis, nilai, tahsin, izin, izin guru, rencana, silabus) masuk antrean jenis `ubah` lewat `Simpan.tulis` atau `Luring.isian`. `lib/tiga_arah.dart` membandingkan isi saat dibuka, isian ustadz, dan isi server, lalu menulis hanya bagian yang diubah. Bagian yang juga diubah orang lain tidak ditimpa: tampil di "perlu dicek" dengan pilihan "Pakai isian saya" atau "Buang".
- **Tetap perlu internet:** mengisi BAP dan kesehatan (membacanya bisa luring; antrean isian belum terenkripsi, jadi jangan dimasukkan ke `Antrean.luring`), surat skorsing, akun dan Data Master, pengumuman, catatan rapor, koreksi setoran, semua hapus, dan semua isian akun wali. `LayarData(bolehTiada: {...})` membuka layar tanpa koleksi rahasia saat luring; cek dengan `Toko.i.tiada(kol)`.
- **Bekal luring:** `uji/bekal.mjs` membuat `bekal.json.gz` (daftar nama, ukuran, sidik) dan paket `bekal-*.bin` (tafsir, gambar, suara Games) di prarilis `flutter-uji`, sekitar 75 MB. `lib/bekal.dart` mengunduhnya satu per satu, 8 detik sesudah aplikasi terbuka, berhenti saat aplikasi ditinggalkan, melanjutkan yang belum, dan hanya mengambil yang sidiknya berubah. Berkas isi baru cukup ditulis oleh `isi.mjs` ke `isi-hp/`; otomatis terdaftar. Bila folder simpan `gambar` atau `suara-kuis` berganti, ubah juga di `bekal.mjs` dan `_bongkar`.
- **Bekal data:** `lib/bekal_data.dart` menyalin koleksi yang dipakai peran akun itu sesudah masuk (`Toko._bekali`): kecil tiap hari, besar tiap 3 sampai 7 hari supaya jatah baca database hemat. Layar baru yang memakai koleksi lain: tambahkan ke `BekalData.koleksi` dan `Simpanan.kolom` atau `terkunci`. Koleksi di atas 12.000 catatan atau 15 MB tidak disalin.
- Sebelum rilis iPhone: folder isi perlu ditandai tidak ikut cadangan iCloud (aturan App Store).
- **Tanpa konfirmasi** (Kafi 30 Des 2026: "semua otomatis, tidak perlu konfirmasi"): Simpan langsung menyimpan, antrean terkirim sendiri. Pertanyaan hanya untuk menghapus dan yang tidak bisa dibatalkan.
- Keluar akun (pilihan Kafi): salinan data dihapus, isian yang belum terkirim tetap di HP dan terkirim saat akun itu masuk lagi, tanpa peringatan. Akun yang dinonaktifkan: semuanya dihapus.
- Uji: `test/luring_test.dart`, dan bagian "luring" serta "isi simpanan" di `integration_test/masuk_test.dart` (memutus jaringan Firestore di emulator).

## Kecepatan dan memori (aturan membuat fitur)
- Daftar panjang: isi `LayarData` dan `badan` mapel otomatis dipotong `kartuTerpotong` (gaya.dart) sehingga ListView hanya membuat yang terlihat. `Kartu` berisi lebih dari 20 baris di dalam Column tumbuh sedikit demi sedikit (`_Tumbuh`).
- Kitab: `isi-hp/buku-<k>.bin` (tulisBuku di uji/isi.mjs), teks termampat per potongan dan baru dibuka saat halamannya tampil. Ihya' dulu menambah ±100 MB memori, sekarang ±18 MB. Mencari di kitab lewat `Maktabah.cariBelakang`, bukan `cariDi`, supaya layar tidak berhenti.
- `Berkas.olah` dan `Berkas.belakang` = pekerjaan berat di proses lain. Tafsir dan jawaban fiqih hanya disimpan beberapa yang terakhir.
- Gambar dari internet memakai `gambarPas` (lib/memori.dart). Batas simpanan gambar mengikuti RAM HP (`Memori.atur`).
- Mengukur: `KECEPATAN=1 GAMBAR=/tmp/g flutter test --no-pub test/gambar_layar.dart --name 'laju-ranking$'`. Angka mode uji lebih besar daripada HP; bandingkan sebelum dan sesudah saja.

## Cara mengecek
Flutter biasanya tidak ada di mesin sesi; yang mengompilasi GitHub Actions (`.github/workflows/flutter.yml`).
- **Cek ringan:** judul commit memuat `[cek]` → hanya `flutter analyze` dan `flutter test`.
- **Uji penuh:** judul commit tanpa tanda → emulator Android, iPhone simulator, acuan web, lalu `rilis-uji` mengganti link tetap bila Android lulus. Jangan push lagi sebelum selesai, karena `rilis-uji` menolak mengganti link bila sudah ada commit yang lebih baru.
- **Tanpa cek:** `[skip ci]`.
- Sebelum push: `python3 uji/alat/lint.py` (dasarnya "lint 4" dan dua baris `ternary?[]`) dan `python3 uji/alat/impor.py | diff uji/alat/impor.dasar -` (tidak boleh ada baris baru yang berarti).
- Ringkasan kegagalan cek terakhir: `uji/alat/gagal.sh` (memakai `gh api`; "berjalan" = belum selesai).
- Tidak boleh ada tes yang dilewati atau dilonggarkan supaya hijau.

## Peta kode
- `lib/toko.dart`: salinan hidup koleksi `mk_*` dan `Simpan` (tulis, hapus, buang, catat). Untuk wali disaring per ananda. `lib/aturan.dart`: kelas `L`, padanan `src/logic.js`.
- `lib/alat_layar.dart`, `bagian.dart`, `gaya.dart`, `panel.dart`, `tema.dart`: komponen bersama (`LayarData`, `Kartu`, `BarisDaftar`, `lembar`, `simpan`, `tanya`, dan lainnya). Pakai ini, jangan membuat gaya baru.
- `lib/layar.dart`: Beranda, tab, dan `_buka(menu)` yang menghubungkan nama menu ke layarnya.
- `lib/data_web.dart` dan `test/acuan_web.dart` dibuat oleh `node uji/buat_data.mjs`; `isi-hp/*.json.gz` dan `isi-hp/buku-*.bin` oleh `node uji/isi.mjs`. Jangan diubah dengan tangan.
- `lib/berkas.dart` dan `lib/bekal.dart`: isi berat. Alamat `hp/...` masih diambil dari prarilis `flutter-uji`; sebelum rilis toko harus pindah ke hosting pondok (perlu persetujuan Kafi).
- Folder `android/` dan `ios/` dibuat `uji/siapkan.sh` saat CI, tidak disimpan di repo. Perubahan platform ditulis di `siapkan.sh` atau `uji/daftarkan.py --platform`.
- Rancangan tampilan mengikuti komponen yang sudah ada dan `lib/tema.dart`.

## Jebakan yang sudah ditemukan
- **Semua berkas `lib/` mengimpor `material.dart` milik kita, bukan `package:flutter/material.dart`** (kecuali `bahasa.dart`, `material.dart`, `tema.dart`, `unduh_ziyadah.dart`). `Text` dan `InputDecoration` di sana menerjemahkan sendiri; untuk teks di luar keduanya pakai `tj('...')`. Kamus dibuat `uji/isi_kamus.mjs` dari kamus web ditambah `uji/kamus_hp.json`; kalimat yang belum ada tetap tampil Indonesia (`uji/alat/kamus_kurang.py` mendaftarnya).
- WebView HP lama belum punya fungsi JavaScript baru: tambalannya di `uji/cetak/tambal.js` (dimuat sebelum pdf.js). Bila `vendor/pdf*.mjs` diganti, cek lagi baris `chromium` di log uji Android.
- Pembaca PDF (`lib/layar_pdf.dart`) dan lembar cetak memakai halaman kode web yang dipasang `Berkas.pasang([...])`; paketnya dibuat `uji/cetak.mjs`. Memilih berkas dari HP lewat `lib/pilih_berkas.dart`.
- Ustadz pengganti: `Tugas.tujuan` berawalan `ganti...` membawa id halaqah atau jadwal; `muatHalaqah(..., halaqah:)` memuat halaqah yang digantikan, dan isian tetap dicatat atas nama pengganti seperti di web.
- Bahasa Dart 3.6: tidak ada elemen `?x` di daftar, dan `(_, _)` harus ditulis `(_, __)`. `final (a, b) = x, c = y;` tidak sah, pisahkan jadi dua baris.
- `syarat ? a?['x'] == b : c` salah dibaca kompiler. Tulis `a != null && a['x'] == b`.
- `ListTile` perlu leluhur `Material` (`Kartu` sudah). `List.sort` tidak stabil, tambahkan pembeda urutan.
- Tes: `Hp` menyimpan isi antar tes dalam satu berkas. Kosongkan dulu dengan `pumpWidget(const SizedBox())` sebelum memasang layar lain, karena rute lama tetap ada. Pakai `Toko.i.isiUji({...})` supaya tidak ada pengatur waktu yang tertinggal. Tombol di luar layar perlu `ensureVisible`.
- Huruf uji jauh lebih lebar daripada huruf asli, jadi baris dengan dua teks perlu `Flexible`.
- Aturan Firestore untuk wali: log memakai `oleh: 'w:<id>'`, dokumen lain `w_<id>`, dan kolom yang boleh ditulis terbatas (lihat `test/wali_test.dart`). Wali tidak boleh membaca `mk_log`.
- `local_auth` butuh `AudioServiceFragmentActivity` (sudah di `uji/siapkan.sh`, belum pernah diuji di Android).
- Perintah `rev` pada teks Arab bisa menggantung. Pakai `timeout`.
- Kuis kitab di web sempat tidak memakai soal Kuis Islami; dibetulkan di PR #318.

## Waktu sholat dan suara adzan (31 Des 2026, pilihan Kafi: "Adzan: kosong dulu. Admin yang memilih suaranya, lalu berlaku di semua akun")
- Rekaman tidak ikut di aplikasi. Admin memilihnya di Data Master > Suara Adzan (`lib/layar_atur_adzan.dart`, web `src/adzan.js`), disimpan di Storage `adzan/subuh` dan `adzan/biasa`, lalu tiap HP mengunduhnya sendiri saat aplikasi dibuka (`Adzan.segarkan`). Tiap orang memilih sendiri per waktu sejak 2 Jan 2027 (butir di bawah).
- Tempat simpannya (`storage.rules`) sudah terpasang sejak v25.8: hanya Admin yang bisa mengisi, semua orang bisa mendengar.
- **Pengingat 15 menit sebelumnya dan lokasi (1 Jan 2027, sama dengan web v27.7; Kafi: "pengingat 15 menit sebelum masuk waktu shalat", "15 aja", "Ini umum", "lokasinya belum akurat, perbaiki sistemnya")**: jenis 2 di jadwal `Adzan.jadwal`, ditampilkan `menjelang` di `Adzan.kt` (saluran "Menjelang waktu sholat", muncul di atas layar). Lokasi di `lib/lokasi_sholat.dart` dan `lib/wilayah.dart`: nama kecamatan, zona, dan ketinggian dari `assets/wilayah.json` (salinan `aset_wilayah/wilayah.json`), GPS teliti (`ACCESS_FINE_LOCATION`), disegarkan sendiri paling cepat tiap 30 menit, tidak dikirim ke server. Tamu ditanya izin lokasi sekali sesudah izin notifikasi.
- **Pengaturan dan Notifikasi waktu sholat (2 Jan 2027, sama dengan web v30.1; Kafi: "tambahan fitur di menu waktu shalat", contohnya NU Online)**: gerigi di Jadwal Sholat membuka `LayarAturSholat` (lokasi dengan koordinat dan ketinggian, ikuti lokasi HP, cara menghitung, koreksi menit), baris Notifikasi membuka `LayarNotifSholat` (mati, notifikasi biasa, atau suara adzan untuk 8 waktu, 15 menit sebelumnya, dengar adzan, pemeriksaan izin notifikasi, izin alarm, penghemat baterai, suara HP). Keduanya di `lib/layar_atur_sholat.dart`, menggantikan layar Suara adzan yang lama. Pilihannya di `lib/atur_sholat.dart` (`mq:sholat-atur`, isi sama dengan web `src/sholat_atur.js`), dikirim ke `mk_pushToken.sholat` supaya kiriman server mengikuti.
- **Lokasi di latar belakang** (hanya HP, awalnya mati): `uji/adzan/LokasiLatar.kt` berjalan kira-kira tiap 3 jam, lewat mesin yang masih hidup atau `lokasiLatar` di `lib/main.dart` tanpa layar. Perlu izin "sepanjang waktu"; tidak ada di versi Play Store dan iPhone. Uji emulatornya baris "LATAR:" di log job android.
- Tanggal Hijriah tetap kalender pemerintah, tidak ikut NU (pilihan Kafi 2 Jan 2027).
- Tamu: HP memberi tahu waktu sholat sendiri sejak awal, juga saat aplikasi ditutup. Akun: HP sendiri bila izin alarm ada atau Admin sudah memilih adzan; selain itu kiriman server (jadwal Metro). Mematikan Pengingat masuk waktu juga menghentikan kiriman server. Kolom `adzan` di `mk_pushToken` membuat pengirim tidak mengirim dobel.
- `lib/adzan.dart` menghitung jadwal 60 hari dengan `lib/waktu.dart`, lalu `uji/adzan/Adzan.kt` (disalin `siapkan.sh`) memasang satu alarm, notifikasi, dan pemutarnya. `MainActivity.kt` kita menurunkan `AudioServiceFragmentActivity`.
- Menghormati senyap, getar, Jangan Ganggu, dan telepon. Tanpa izin alarm tepat, sistem melarang bunyi dari belakang layar: yang muncul hanya notifikasinya.
- Memeriksa Kotlin tanpa Android SDK: kompilator Kotlin dan `android-all` dari Maven dengan potongan tiruan Flutter.

## Kabar versi baru
- `lib/pembaruan.dart`: "Versi baru siap" dengan tombol Perbarui, sekali tiap versi. Nomornya = nomor urut alur GitHub (`NOMOR_HP`), dibandingkan dengan `versi.json` di prarilis `flutter-uji`. Versi toko (`TOKO_HP=true`) bertanya ke Play dan hanya membuka halaman Play Store, sesuai aturan Device and Network Abuse ("may not modify, replace, or update itself using any method other than Google Play's update mechanism").

- Baris **Pembaruan aplikasi** (`BarisPembaruan`) ada di Akun semua peran dan wali serta Pengaturan tamu (Kafi 1 Jan 2027, sama dengan web v27.5): ditekan untuk memeriksa, ditekan lagi untuk memperbarui. Tidak tampil di emulator dan bangunan komputer.

## Pengaturan notifikasi
- Satu pintu: lonceng, lalu tombol gerigi (`LayarAturNotif`). Baris Notifikasi di Akun dilepas atas permintaan Kafi 31 Des 08.17. Tombol uji tidak ditambahkan di HP.

## Akun contoh (hanya emulator, data rekaan dari `test/contoh/seed.json`)
Staf: yudistira, syamsul, hidayat, kaafi, khanza, sandi = username + "123". Wali contoh ada di `integration_test/masuk_test.dart`.

## Permainan bergerak (v28.2)
- Lari, Ketapel, Gelembung, Menara memakai mesin web apa adanya (`src/seru/`), dibungkus `uji/seru/masuk.js` lewat `uji/cetak.mjs` menjadi `isi-hp/seru.json.gz` dan berjalan di halaman tertutup. `lib/layar_seru.dart` mengurus soal (`soalSeru` di `kuis.dart`, sama persis dengan `src/seru_soal.js`), suara, rekor, poin, dan hasil.
- Mengubah permainannya cukup di web. Soal kuis atau `seru_soal.js` berubah: jalankan `node uji/acuan_kuis.mjs`.
- Gambar pintunya `assets/seru/` = salinan `aset_adegan/main.webp` dan `lari_*.webp`; letaknya `src/seru/letak.js`.
- Dihapus mengikuti web: kuis lima soal "Kuis Islami", mode Balita, lembar kerja, dan 15 permainan kecil.

## Hemat bacaan akun staf (v28.7, `lib/arsip_hp.dart`)
- `setoran`, `absenHalaqah`, `absenKelas`, `mutabaah`, `khidmah`, `izin`: catatan lebih tua dari sepekan dipakai dari salinan `<koleksi>@toko`, yang didengar hanya yang baru. Isi Toko tetap lengkap, jadi hitungan tidak disentuh. Salinan membawa jam server (`CapArsip`); tanpa itu, atau bila diragukan, semuanya diunduh seperti biasa.
- Catatan lama yang berubah ditandai server di `mk_ubahLama` dan dibaca ulang satu per satu. Koleksi baru: tambahkan di `ArsipHp.kolom`, `Simpanan.kolom`, web, dan pemicunya.
- Setoran guru: dilanjutkan dari HP hanya bila mengunduh sepekan setoran satu pondok lebih sedikit daripada seluruh setoran santrinya (`_kueriBaru`), karena menyaring santri dan tanggal sekaligus perlu indeks yang belum ada di database.
- `mk_log` tidak pernah didengar di HP, hanya dimuat saat layarnya dibuka.
- Uji: `test/arsip_test.dart` (database tiruan) dan bagian "catatan lama dari HP" di `integration_test/masuk_test.dart`.

## Mushaf dirapikan (sama dengan web v30.1, 2 Jan 2027)
- `lib/mushaf.dart`: tanpa ekor nun panjang, tepi halaman 6, tanda nomor ayat dan kepala surah digambar baru (`BingkaiAyat`, `KepalaSurah`), tombol layar penuh di samping nomor halaman (tombol kembali menutupnya dulu).
- `harakat` dan `judulArab` di `lib/quran_meta.dart` = `NAMA_AR` dan `JUDUL_AR` di `src/quran_nama.js` web; ubah bersamaan. Belum diperiksa ustadz.
- Diukur `test/letak_mushaf.dart` + `uji/tabrakan.py`: tidak ada kata bertumpuk di 604 halaman layar HP biasa; layar kecil hanya dua sentuhan 4 sampai 6 titik.

## Huruf Amiri untuk doa dan dzikir (sama dengan web v30.5, 2 Jan 2027)
Pilihan Ustadz Kafi. `gayaDoa` di `lib/layar_dzikir.dart` dipakai layar Dzikir & Doa (juga kalam, hadits, Asmaul Husna) serta tab Doa dan Kalam di Beranda. Ayat tetap LPMQ. `locale: Locale('ar')` jangan dihapus: tanpa itu koma Arab Amiri terbalik di HP berbahasa Indonesia.
## Jadwal mengajar dengan jam bebas (sama dengan web v29.7, 2 Jan 2027)
- `lib/jadwal_inti.dart` = `src/jadwal_inti.js`, `lib/jadwal_simpan.dart` = `src/jadwal.js`. Jam dibaca dari `mulai` dan `selesai` tiap pelajaran; `jamBawaan` hanya untuk jadwal bawaan tanpa jam, `paruhKbm` (pagi/siang) untuk "Libur sebagian".
- `L.jadwalAll` = yang berlaku sekarang, `L.jadwalSemua` = termasuk yang sudah diganti (untuk membaca catatan lama), `L.jadwalPada(tgl)` = menurut tanggalnya.
- Guru di jadwal otomatis menjadi pengampu: `L.ajar` dan `Pengguna.pakaiJadwal` (dipanggil saat Beranda dimuat). `L.ajarAkun` = yang tertulis di akunnya, dipakai saat Admin mengubah akun.
- Impor juga mengenali "Jam 3" menurut daftar jam di tab Jam. Absen guru berbasis lokasi belum ada di HP.
- Uji: `test/jadwal_test.dart`; gambar: `test/gambar_layar.dart --name 'jadwal-(tabel|jam|kotak)'`.
