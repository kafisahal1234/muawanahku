# MuawanahQu: panduan kerja untuk Claude

Aplikasi internal **Pondok Tahfidz Modern Kampung Qur'an Al Muawanah** (Metro, Lampung). Pemilik dan pengambil keputusan: **Ust. M. Kafi Sahal Muhtar, S.Pd** (Wadir Kurikulum, "Tim IT Pondok"). Selalu jawab dalam **Bahasa Indonesia**, singkat dan jelas; pemilik bukan programmer.

Berkas ini hanya memuat **aturan yang berlaku sekarang**. Riwayat tiap versi ada di `docs/RIWAYAT.md` (sangat panjang, jangan dibaca seluruhnya). **Sebelum mengubah sebuah fitur, cari dulu keputusannya**: `grep -n "nama_berkas.js" docs/RIWAYAT.md`. Bila catatan berbeda, yang berlaku: berkas ini, lalu versi terbaru di riwayat, lalu kode di `main`.

- Produksi: https://login.muawanahqu.com. Sedang pindah dari GitHub Pages ke **Firebase Hosting** (27 Des 2026): keduanya terbit dari `main` (`deploy.yml` dan `firebase-deploy.yml`, langkah build harus sama) dan yang dibuka orang ditentukan DNS di Hostinger. Jangan mematikan GitHub Pages atau mengubah domain tanpa diminta. Di `firebase.json` jangan memakai `cleanUrls` atau `rewrites` ke `index.html` (merusak simpanan luring).
- Database: Firebase Firestore `muawanahku-15687`, koleksi berawalan `mk_`.
- Repo ini **publik**: jangan menaruh data santri, wali, atau ustadz asli, sandi, nomor HP, atau kunci rahasia, juga di log GitHub Actions. Uji memakai `test/contoh/seed.json` (fiktif). Jangan menulis ke Firebase produksi saat menguji.

## 1. Bekerja bersama akun Claude lain

Beberapa akun Claude mengerjakan repo ini bersamaan. Bentrok paling sering terjadi pada nomor versi dan daftar kitab.

**Sebelum mulai**
1. `git fetch origin main`, lalu bercabang dari `origin/main`. Jangan bekerja langsung di `main`.
2. Lihat PR yang terbuka: `gh api 'repos/kafisahal1234/muawanahku/pulls?state=open' --jq '.[]|"\(.number) \(.title) \(.head.ref)"'`. Bila ada yang mengerjakan hal atau kitab yang sama, jangan dikerjakan dobel; beri tahu pemilik.
3. Untuk Ihya' dan Jalalain, baca `tools/kitab/ihya/LANJUTAN.md` (posisi terakhir dan bagian yang sedang dikerjakan akun lain).
4. Buka PR sejak awal pekerjaan yang panjang, dengan judul yang menyebut bagiannya, supaya akun lain tahu.

**Tepat sebelum menggabung**
1. `git fetch origin main && git merge origin/main`. Jangan force-push ke cabang milik akun lain.
2. Baca `VERSI` di `src/s_system.js` pada `origin/main`, lalu pakai nomor **sesudahnya**. Yang masuk `main` lebih dulu memegang nomornya; yang belakangan naik satu, termasuk di `src/yangbaru.js`, catatan riwayat, dan judul PR. Jangan memesan nomor.
3. **Pola nomor**: angka belakang hanya 1 sampai 10, sesudah `.10` angka depan naik: `v11.9`, `v11.10`, `v12.1`. Tanpa `.0` dan `.11`.
4. Saat ada konflik, simpan isi **kedua pihak**. Daftar satu baris yang sering bentrok: `src/paket_kitab.js`, `satuan` dan `pasangGeser` di `src/maktabah.js`, daftar kitab di `src/maktabah_isi.js`, `src/maktabah_data.js`, `RIWAYAT` di `src/yangbaru.js`. Berkas buatan alat (`src/jajar_*.js`, `src/bank/kata.js`, `src/kitab_teks.js`) jangan digabung dengan tangan; jalankan ulang alatnya.
5. `git diff --stat origin/main` harus hanya berisi perubahan sendiri. Pernah satu PR menghapus isi dua PR lain karena langkah ini terlewat.

## 2. Build, uji, rilis

```bash
npm ci
python3 build.py                                          # hasil: dist/
node tools/uji/jalankan.mjs hitungan                      # uji hitungan yang juga dijalankan CI
node tools/uji/jalankan.mjs layar                         # uji layar CI (perlu Playwright + Chromium, setelah build)
python3 -m http.server 8765 -d dist                       # server untuk uji layar satu per satu
PYTHONPATH=test/pwseed python3 test/<nama>.py             # uji satu fitur
cd test/aturan && npm install && npm test                 # firestore.rules di emulator, harus "gagal 0"
```

| Yang diubah | Uji |
|---|---|
| Kitab, Maktabah | `test/maktabah_daftar.mjs`, `tools/bank/cek.mjs`, `kitab_teks_layar`, `belajar_layar`, `tanya_layar`, `fiqih_layar`, `sw_luring` |
| Tampilan apa pun | `goyang_layar` (GOYANG 0), `jelajah` (MASALAH 0), `pc_layar`, `akun_layar` |
| Rapor, surat | `rapor_layar`, `surat_check` |
| Tajwid, ebook | `tajwid_layar`, `ebook_layar`, `node tools/ebook/cek.mjs` |
| Games Islami (kuis) | `seru_layar` (SERU SALAH 0), `kuis_cepat`, `petualang_layar`, `arena_layar` |
| Tamu, wali, menu | `tamu_layar`, `wali_layar`, `menu_beranda` |
| Poster tamu | `poster_sama` (POSTER SALAH 0) |
| Poster milad | `poster_milad.mjs` (MILAD SALAH 0) |
| Pembaruan aplikasi (pil, baris di Akun dan Pengaturan tamu) | `pembaruan_layar` (PEMBARUAN SALAH 0), `sinyal_lemah` |
| Peran, menu Admin, menu yang diringkas | `admin_layar`, `server_layar`, `ringkas_menu` |
| Silabus, jurnal, unggah berkas silabus, garis besar untuk wali | `silabus.mjs`, `silabus_baca.mjs`, `silabus_layar`, `silabus_unggah_layar` |
| Jadwal mengajar, jam pelajaran | `jadwal.mjs`, `jadwal_layar` |
| Absen guru berbasis lokasi | `absen_guru.mjs`, `absen_guru_layar`, `test/aturan` |
| Jadwal Sholat, notifikasi waktu sholat, adzan | `sholat_atur.mjs`, `sholat_atur_layar`, `sholat_lokasi.cjs`, `adzan_layar`, `notif_acara.mjs` |
| Kamus Bahasa | `kamus_layar` |
| Lupa kata sandi, email pemulihan | `cd test/aturan && npm run sandi` (gagal 0) |
| Pendaftaran santri baru (situs `src/daftar/`, layar Admin) | `daftar_layar` (DAFTAR SALAH 0) |
| Mushaf | `mushaf_rapi`, `mushaf_tabrak` (604 halaman), `quran_layar`; warna dan Panduan Tajwid: `tajwid_warna.mjs` |
| Murottal: ulang, jeda, pilih ayat, sorotan | `murottal_ulang.mjs`, `murottal_atur_layar` (MUROTTAL SALAH 0) |
| Bagian bawah layar, lembar, bilah tetap | `bawah_layar` (BAWAH SALAH 0) |
| Navigasi mengambang mengecil saat digulir | `nav_kecil`, `nav_kecil menu` (NAV SALAH 0) |
| Tab yang digeser, kembali dari tepi kiri | `geser_layar` (GESER SALAH 0) |
| Potong video story | `potong_video_uji` (POTONG SALAH 0) |
| Folder "Lainnya", tombol kembali bawah, unduh sendiri, judul kitab, suara kuis | `baca_layar` (BACA SALAH 0) |

Uji lain ada di `test/`; cara menjalankan dan hasil yang diharapkan tertulis di kepala berkasnya atau di `docs/RIWAYAT.md`. Akun uji: `<username>` / `<username>-uji`, admin `admin123` / `contoh123`.

**Rilis** = PR digabung ke `main`; GitHub Actions menguji lalu menerbitkan sendiri. Pemilik ingin pekerjaan yang selesai dan lulus uji langsung dirilis, kecuali ia berkata "bahas dulu" atau masih menilai contoh. Tiap rilis:
1. `VERSI` di `src/s_system.js`.
2. Entri paling atas di `RIWAYAT` pada `src/yangbaru.js`, bahasa awam, untuk staf dan wali (`penting: false` untuk perbaikan kecil).
3. Satu paragraf pendek **di akhir `docs/RIWAYAT.md`**. `CLAUDE.md` hanya diubah bila **aturannya** berubah: ganti kalimat lamanya, jangan menambah catatan versi di sini.
4. `firestore.rules` berubah: ingatkan pemilik menempel isinya di Firebase Console → Firestore → Rules → **Publish**. `storage.rules` dan `functions/` terpasang otomatis.
5. Lihat tangkapan layarnya sendiri sebelum melapor: HP dan PC, terang dan gelap.

## 3. Kitab Maktabah

### Isi dan sumber
- **Isi harus dari naskah asli pengarang atau pensyarahnya, dengan sumber yang dicantumkan** (`sumber` di `src/maktabah_data.js`). Jangan mengarang isi, judul, harakat hadits, derajat hadits, atau nomor halaman. Sumber tidak ada: biarkan kosong dan laporkan.
- Jangan menyalin harakat, terjemah, atau catatan dari cetakan baru dan aplikasi lain (hak cipta). Aplikasi lain, misalnya Mujadid Turats, hanya pembanding.
- **Isi dimuat utuh, tidak ada yang ditutupi dengan "…"**, dengan terjemah yang lugas dan sopan. Pengecualian yang sudah ada hanya kata yang rusak di cetakan dan rincian yang menyangkut anak kecil (Kasyifatus Saja, Ihya'). Penjelasan tambahan ditulis "(Catatan tim: …)", kata yang hilang di sumber ditulis dalam [ ].
- Kutipan ayat = teks Mushaf Kemenag (`aset_quran`), terjemahnya Kemenag 2019.
- Harakat dan terjemah disebut "disusun dengan bantuan AI, perlu dicek kembali". **Jangan menulis "disusun tim pondok".**
- Terjemah tampil per paragraf pendek (±30 kata Arab), Arab lalu artinya.

### Judul, pembukaan, dan penutup
Berlaku untuk semua kitab, supaya judul tidak terbaca sebagai isi.

| Bagian | Tampilan |
|---|---|
| Awal kitab atau bab (كتاب, باب) | diapit dua garis tipis yang memudar di ujung, warna sampul kitab (`warnaKitab(m)` di `src/sampul.js`) |
| Fasal (فصل) dan judul halaman | dua garis yang sama, tulisannya lebih kecil |
| Pembukaan (muqaddimah) dan penutup (khatimah) | dua garis emas |

Tanpa bingkai dan tanpa pita (contoh pemilik 30 Des 2026). Coret, stabilo, dan ukuran huruf di bilah bawah, tidak mengambang di atas tulisan.

- Digambar `JudulHal` di `src/maktabah.js`; penandanya (`awalBab`, `jns`) dihitung `halamanDari` di `src/maktabah_isi.js`. Kitab baru ikut sendiri asalkan `bab` dan `judul` tiap halaman diisi benar. Jangan membuat gaya judul lain.
- Judul Arab dan Indonesia selalu tampil. Judul Kitab, Bab, atau Fasal yang tertulis di awal paragraf dibedakan tampilannya oleh `src/judul_dalam.js` tanpa mengubah teksnya (daftar `BUKAN` = yang bukan judul; judul yang batasnya keliru ditulis di `src/judul_tepat.js`).
- Setiap kitab sebaiknya punya pembukaan dan penutup, **tetapi hanya dari naskah asli pengarang atau pensyarahnya**. Yang belum ikut tersalin ditambahkan di `src/ujung_kitab.js` (`UJUNG`, wajib ber-`sumber`); penutup yang menyambung di halaman terakhir ditandai lewat `LETAK_TUTUP`.
- Memang tidak ada di naskah sumber kita, jangan dikarang: penutup Nihayatuz Zain dan Nashaihul 'Ibad, muqaddimah Al-Amtsilah At-Tashrifiyah; Al-Ajurumiyah dan Al-Hikam langsung ke isi; Al-Jaziri hanya juz 1 sampai 4.
- Kitab bertahap (Ihya', Adabud Dunya wad Din): penutup ditambahkan saat kitabnya selesai.

### Sampul dan bagian depan
Permintaan pemilik 24 Des 2026: kitab dibuka seperti buku, tidak langsung ke isi.
- Urutannya: **sampul → halaman judul → kata pengantar → daftar isi → pembukaan → isi → penutup** (`BagianDepan` di `src/maktabah.js`). Yang melanjutkan bacaan langsung ke halaman terakhirnya.
- Sampul digambar aplikasi (`src/sampul.js`), bukan foto cetakan: judul Arab, judul Latin, pengarang, bidang.
- Semua daftar kitab **berkelompok per bidang** menurut urutan `FAN`, lalu yang lengkap lebih dulu (`daftarKitab()`).
- **Warna menurut bidang ilmu**, ditulis sekali di `FAN[].w` (`src/maktabah_data.js`). Jangan menulis `w` per kitab. Bidang baru perlu `w` dan jumlah sudut bintang di `SUDUT`.
- Kitab baru: sampul dan daftar isi terbentuk sendiri; tulis kata pengantarnya di `src/pengantar_kitab.js`. Alasan penulisan hanya dari muqaddimah kitab itu sendiri, kutipan sama persis dengan terjemahnya; bila tidak ada, cukup keterangan kitab. Periksa: `node tools/kitab/cek_pengantar.mjs` harus "SALAH 0".

### Menambah atau melanjutkan kitab
1. Sumber dan alat di `tools/kitab/<k>/`, hasilnya `src/kitab_<k>.js`. Contoh ringkas: `tools/kitab/nawabigh/`; kitab panjang: `tools/kitab/ihya/LANJUTAN.md`; kitab tanpa harakat: `tools/kitab/draf.py` dan `tulis.py`; teks Arab saja: `tools/kitab/teks/` (harakat otomatis `harakat.py`, koreksi `<k>/betul*.txt`, terjemah bertahap `<k>/tr_*.txt` → `terjemah.py`).
2. **Nomor halaman `n` yang sudah terbit tidak boleh bergeser**: rujukan bank soal, coretan, dan `BAB_FASAL` memakainya. Halaman baru mendapat `n` paling belakang. Bila tampil di depan atau di tengah, tambah satu baris di `pasangGeser` (`src/maktabah.js`).
3. Daftarkan di `src/paket_kitab.js` (atau `paket_hadits.js`, `paket_ihya.js`), `KITAB` dan `PENGARANG` di `src/maktabah_data.js`, daftar kitab di `src/maktabah_isi.js`, `satuan` di `src/maktabah.js`, dan `BAB_FASAL` di `src/fiqih.js` bila menyangkut fiqih. Status `lengkap`, `bertahap`, atau `teks` harus jujur.
4. Periksa harakat: `tools/kitab/riyadh/cek_pola.py` dan `tools/kitab/banding_harakat.py`; hasilnya dibaca satu per satu karena model sering keliru.
5. `node tools/kitab/jajar.mjs --baru && node tools/bank/kata.mjs && node tools/bank/cek.mjs` harus GALAT 0. Bila `aset_kitab` berubah: `python3 tools/kitab/teks/daftar.py`.

Tafsir Jalalain juz 1 sampai 29 **dilewati** sampai pemilik memintanya.

### PDF bawaan menjadi ebook
- Buku dan kitab bawaan aplikasi berupa **bacaan teks**, bukan PDF atau foto, supaya ringan. **Jangan menambah PDF bawaan baru.**
- **Tetap PDF**: rapor, surat, laporan, piagam, dan unduhan yang dibuat aplikasi. Dokumen Info Pondok (AD/ART, SOP, aturan) disimpan sebagai ebook, hanya teksnya (`src/dok_ebook.js`); berkas PDF lamanya tidak dihapus tanpa bertanya. Tidak ada tombol menambah buku PDF.
- Urutannya: teks tampil di produksi dulu, baru PDF lamanya dihapus lewat `tools/buku/hapus.json`.
- Halaman latihan buku Iqro' cetakan (KH As'ad Humam) tidak disalin (hak cipta). Ebook Tajwid dan Iqro' ditulis dengan kalimat sendiri di `src/ebook_*.js`.
- Al-Bajuri sudah dibaca mesin dari fotonya; jangan membaca ulang. Memakai layanan berbayar atau berjatah untuk kitab lain perlu izin pemilik.

### Jawaban agama
- Setiap jawaban agama memakai pengingat dari `src/pengingat.js` (layar, WhatsApp, Salin, PDF): judul "Untuk diketahui", hijau, tidak membuat ragu. Jangan memakai kata "berwenang", "ahli", atau "makin mantap".
- Bank tanya jawab (`src/bank/`): tiap entri wajib bersumber dari kitab di aplikasi, atau `indo` bertautan resmi (Kemenag, MUI, NU, Muhammadiyah). Teks Arab tidak pernah ditulis AI. Lebih baik menawarkan pilihan daripada menjawab salah sasaran.
- Tanya Kitab tanpa AI: jawabannya sengaja terbuka 5 detik setelah bertanya (`LAMA_BUKA`). **Jawaban harus sesuai pertanyaannya** (permintaan pemilik 25 Des 2026): kitab dikutip hanya bila isinya memang menjawab, bukan supaya kitabnya beragam. Tidak ada di kitab: katakan belum dibahas, jangan dipaksakan. `src/bank/luas.js` hanya berisi kutipan yang langsung menjawab soalnya, dan padanan (`alias`) hanya untuk soal yang jawabannya memang menyebut hal itu.
- Video dan artikel hanya judul dan tautan dari sumber resmi atau channel yang disetujui; isinya tidak disalin.

## 4. Struktur kode

Preact + htm, dibundel esbuild. CSS: `theme`, `skin`, `dark`, `dark_manual`, `polish`; perubahan tampilan baru ke akhir `src/polish.css`, sertakan versi gelap `html[data-tema=gelap]`. `build.py` menulis ulang `src/dark.css`.

| Berkas | Isi |
|---|---|
| `src/main.js`, `src/tab_peran.js` | daftar layar (`SCREENS`), sesi, tab bawah per peran |
| `src/logic.js`, `src/waktu.js`, `src/libur.js` | aturan inti: hafalan, kalender, nilai, rekap, jam WIB |
| `src/store.js`, `src/cloud.js` | data (`put/del/get/all`), Firestore, sesi |
| `src/s_*.js` | layar per modul |
| `src/evaluasi.js` | satu sumber angka evaluasi untuk rekap, laporan, dan AI |
| `src/paket_*.js`, `src/paket.js` | paket yang dimuat saat dibutuhkan; paket baru didaftarkan juga di `build.py` (daftar paket, `TETAP`, `PRA`) |
| `src/maktabah*.js`, `src/kitab_*.js`, `src/fiqih*.js`, `src/bank/` | kitab, fiqih, bank tanya jawab |
| `src/tanya_kitab.js`, `src/paham.js`, `src/ai.js`, `src/ai_alat.js` | Tanya Kitab dan Asisten AI |
| `src/tajwid_*.js`, `src/ebook*.js`, `src/quran.js`, `src/dzikir.js` | tajwid, ebook, mushaf, dzikir |
| `src/kamus_bahasa.js`, `src/bahasa_*.js` | menu Kamus Bahasa (paket `bahasa`, digambar di shadow root); kata di `bahasa_kata.js` |
| `src/seru/`, `src/seru_*.js`, `src/gi_*.js`, `src/sirah.js`, `src/kuis*.js`, `src/arena_*.js`, `src/petualang*.js` | Games Islami (dulu Arena Ilmu) |
| `src/publik.js` | tamu (`MENU()`, `LAYAR_TAMU`) |
| `src/psb_data.js`, `src/daftar/`, `src/psb_admin.js` | pendaftaran santri baru: isian dan biaya, situs SMA dan SMP (`dist-daftar/`), layar Admin. Data pendaftar hanya untuk Admin dan Akun Server, dan tidak boleh lewat AI jalur gratis |
| `src/pdf.js`, `src/word.js`, `src/surat.js` | rapor, surat, laporan |
| `tools/notif/`, `functions/` | pengirim notifikasi dan fungsi server |
| `android/`, `ios/` | pembungkus aplikasi toko (`ios/PANDUAN.md`) |

Layar baru: daftarkan di `SCREENS`, `BANTUAN_LAYAR` (`bantuan_layar.js`), `HALAMAN` (`cari.js`), dan bila untuk tamu di `LAYAR_TAMU`. Koleksi baru: tulis aturannya di `firestore.rules` (wali tertutup kecuali diizinkan) dan data yang dikumpulkan di `src/privasi_isi.js`.

## 5. Keputusan yang berlaku (jangan diubah tanpa diminta)

**Akun dan peran**
- Aplikasi internal tanpa pendaftaran; akun santri dan wali dibuat pondok. Wali **tidak boleh** mengganti kata sandi sendiri. Rumus sandi awal tidak ditulis di layar mana pun. **Tidak ada tombol Google di layar masuk** (permintaan pemilik 31 Des 2026): akun pondok menautkan Google di menu Akun (`src/google_akun.js`), tamu di Pengaturan, keduanya pilihan; masuk selalu dengan username dan kata sandi pondok, atau Face ID dan sidik jari.
- Peran: Akun Server, Admin, Yayasan, Mudir (umum atau satu pondok), Wadir Tahfidz, Kurikulum, dan Kesantrian, Wali Asrama (= musyrif), Guru Halaqah, Guru Mapel, Wali santri. Satu akun bisa banyak peran. **Akun Server dan Admin terpisah** (permintaan pemilik 31 Des 2026, menggantikan 28 Des): Akun Server dipegang pemilik dan mengatur isi aplikasi, infaq, pantauan aplikasi, riwayat perubahan, laporan konten, dan akun Admin (seluruh grup "Tamu & aplikasi"); Admin dipegang admin pondok dan **hanya mengurus akun dan data santri** (termasuk kelas, asrama, impor, unduh, akhir tahun, alumni), ditambah pengumuman, saran dan survei wali, serta Info Pondok. Kalender di Wadir Kurikulum, pengaturan halaqah di Wadir Tahfidz (Mudir juga bisa). Pemantauan dan evaluasi di Mudir dan Wadir masing-masing. Keduanya tanpa menu umum (Al-Qur'an, kitab, games, dan lainnya); yang merangkap mendapat menu dari peran rangkapnya. Pembagian berlaku sejak Akun Server pertama kali masuk (`mk_server/aktif`); sebelumnya Admin memegang semuanya. Pakai `L.bolehKonten`, `L.adminAkunSaja`, `L.hanyaPengurus`, `kelolaKonten()`, dan `konten()` di `firestore.rules`; jangan memeriksa peran `admin` langsung untuk isi aplikasi. Sandi Server hilang: hapus `mk_server/aktif` di Firebase Console, lalu Admin bisa menggantinya. Penanda tangan tetap pejabat aslinya. Wadir = Wakil Mudir.
- Wali hanya melihat data anaknya, dengan bahasa orang tua, tanpa kronologi pelanggaran. Menghubungi ustadz lewat WhatsApp. Kinerja guru dan rincian BAP hanya pimpinan.
- Tamu langsung ke Beranda tamu tanpa akun; tidak membaca database pondok, tidak memakai AI.
- Asisten AI hanya staf (15 pertanyaan per hari, bersama Tanya Kitab); Tanya Kitab juga untuk wali (5 per hari).

**Pondok dan kegiatan**
- Pondok 29 = kelas 7–8, Pondok 21 = kelas 9A–9B; 29 ditampilkan dulu. Pakai "Ahad", bukan "Minggu".
- KBM Senin–Jumat; halaqah Senin–Sabtu (Sabtu hanya Shubuh); mutaba'ah Senin–Jumat; puasa sunnah hanya Senin dan Kamis.
- Jam pelajaran tidak paten (permintaan pemilik 2 Jan 2027): tiap pelajaran menyimpan `mulai` dan `selesai` sendiri (`src/jadwal_inti.js`); semua jam diatur di tab Jam oleh Wadir Kurikulum, umum dan khusus per hari (`L.daftarJam(hari)`), dan tab Jadwal mengajar berupa tabel jam × kelas (jangan dijadikan kartu lagi). Jadwal yang sudah berjalan tidak ditimpa atau dihapus, tetapi diakhiri (`sampai`), lewat `simpanJadwal`/`hapusJadwal`.
- Absen guru mapel memakai lokasi saja, tanpa foto (permintaan pemilik 2 Jan 2027; `src/absen_guru_inti.js`): satu kali tiap jam pelajaran menurut jadwal, bebas di Pondok 29 atau Pondok 21. Titik, jarak, waktu, dan saklar diatur **Akun Server**; yang tidak bisa absen dicatatkan Wadir Kurikulum; rekapnya untuk Wadir Kurikulum dan Mudir. Titik HP guru tidak disimpan. Batas waktunya diperiksa juga di `firestore.rules`, ubah bersamaan.
- Libur hanya dari Kalender, bisa per pondok; hari libur keluar dari pembagi. **"Semua libur" menutup semua isian harian, termasuk ziyadah.**
- Tahfidz: 15 baris = 1 halaman, 20 halaman = 1 juz, target 2 juz per semester, urutan juz 30, 29, 1, 2, dan seterusnya. Tasmi' boleh dilewati lalu disusul.

**Nilai dan rapor**
- **KKM 65** semua bidang (`L.KKM`, jangan menulis angkanya langsung). A 90–100, B 80–89, C 65–79, D di bawah 65. Tahfidz di rapor ditulis A, B, C, D, tanpa istilah Arab.
- PAS = 30% projek + 30% UTS + 40% UAS, komponen kosong = 0; nilai akhir = 50% PAS + 35% aspek + 15% kehadiran. Field lama: `pts` = UTS, `pas` = UAS.
- Nilai disimpan per semester; pakai `L.nilaiKey`, `L.idUjian`, `L.idCatatan`. **Jangan mengubah atau memindah nilai yang sudah tersimpan.** Santri pindah kelas, halaqah, atau asrama: catatannya ikut.
- Absen halaqah dan kelas memakai satu bobot, `L.BOBOT_ABSEN`, sejak `L.ABSEN_MULAI` (4 Jan 2027): hadir 100, terlambat 80, izin 50, alpa 0, sakit dan libur tidak dihitung. Izin cukup lisan. Surat izin Kesantrian mengisi dan mengunci absen serta Mutaba'ah sampai dicatat kembali; terlambat kembali tidak menjadi alpa. Jangan membaca `status` absen langsung: pakai `L.statusHalaqah`, `L.statusKelas`, `L.statusAbsen`. **Satu rumus untuk semua layar**: jangan menghitung persen kehadiran atau Mutaba'ah sendiri (uji `test/satu_angka.mjs`); penjelasannya untuk pengguna di `src/aturan_nilai.js`, ubah bersamaan bila aturannya berubah.
- Mutaba'ah yang terisi kurang dari 80%: sejak 4 Januari 2027 nilai santri **tidak dipotong**, cukup ditulis "data belum lengkap" (sebelumnya dipotong). Persen Ibadah tidak memuat butir halaqah, karena halaqah sudah dinilai di Kehadiran halaqah. Bobot Ranking Prestasi: total hafalan 15, ujian tahfidz 15, target semester 15, mapel 40, mutaba'ah 15 (rata-rata Kehadiran halaqah, Ibadah, Adab), dikurangi pelanggaran.
- Rapor: isi di tengah (tepi kiri = kanan 77px, lebar 640px), garis hitam tipis, PDF vektor, Word harus sama dengan PDF. Tanda tangan hitam lewat `L.ttdOf`; stempel = logo asli pondok, otomatis di kolom Mudir. Semua keluaran selalu Bahasa Indonesia.
- Rekap hanya Bulanan, Tengah semester, dan Semester; kehadiran selalu persen; data kosong = "Belum ada data". Kinerja ustadz dihitung otomatis dari isian, tanpa penilaian atasan.

**Silabus dan jurnal** (31 Des 2026)
- Silabus boleh diunggah dari Word, Excel, atau PDF (`src/silabus_berkas.js`, `silabus_baca.js`, `silabus_unggah.js`): dibaca di perangkat, **tanpa AI**, berkasnya **tidak disimpan**, dan selalu diperiksa guru sebelum masuk. Layarnya menampilkan hasil dulu; hanya satu pertanyaan yang wajib, sisanya di "Cara membaca". JP per pertemuan boleh diperkirakan (`saranJp`: dari berkas atau lama pertemuan di jadwal) asal disebut "perkiraan" dan bisa diganti; tanpa dasar = ditanyakan. Yang tidak dikenali ditandai, bukan ditebak.
- Jurnal: pilih dari silabus, tulis sendiri, atau keduanya. Tulisan sendiri tidak menambah kemajuan silabus kecuali namanya sama, dan itu diberitahukan.
- Orang tua hanya melihat garis besar (nama bab per mapel, `src/tema_pekan.js`), sekali sepekan sesudah pekannya selesai, dan hanya bila dinyalakan Wadir Kurikulum. Jangan menampilkan tulisan guru, tanggal, ketercapaian, atau ketertinggalan.

**Games Islami**
- Tiga mode Anak-anak, Remaja, Dewasa (permintaan pemilik 1 Jan 2027; Balita dan lembar kerja dihapus, jangan dibuat lagi). Pembagian umurnya tidak ditulis dan tidak ditanyakan. Anak-anak: isinya beragam, bukan hanya agama.
- Permainan harus seru dan bisa diulang, tidak perlu banyak. Yang utama Lari, Ketapel, Gelembung, Menara (`src/seru/`, layar `src/seru_layar.js`). Soalnya berganti terus: yang paling jarang muncul didahulukan, dari `src/kuis_soal.js` dan bank tanya jawab (`src/kuis_bank.js`, buatan `tools/kuis/rakit_bank.mjs`).
- Tetap ringan: gambar 3D permainan dalam satu lembar kecil (`tools/adegan/benda.py`, `lari.py`), tanpa berkas besar.
- Suara tidak boleh kaku (olahan nada tipis saja), soal dibacakan otomatis, musik diam selama ada yang dibacakan, semuanya bisa dimatikan. Tanpa nyawa dan konfeti; hanya Kilat yang berwaktu.
- **Nabi dan para sahabat tidak digambar dan tidak disuarakan.** Tiap kisah sirah menyebut sumbernya (`sb`).
- Nama tokoh cukup nama depan; nama lengkap, kelas, dan data lain santri tidak boleh masuk repo.
- PDF hasil karya tanpa identitas pondok, kop, kaki halaman, dan logo; nama aplikasi boleh sebagai teks. PDF dilihat dulu dan tersimpan hanya saat ditekan, layar tidak berpindah.
- Kalimat baru direkam alur "Suara kuis", gambar tokoh dan tempat oleh alur "Gambar adegan" (`tools/adegan/`, setelah itu `python3 tools/rapikan_adegan.py`).

**Tampilan**
- Berlaku untuk **semua akun** (staf semua peran dan wali) kecuali disebut khusus. Menyesuaikan HP, tablet, dan PC, terang dan gelap.
- Beranda akun: kepala hijau dengan motif bintang emas, kartu sholat, lalu Menu 2 baris (HP 7 menu + Lainnya, PC 15 + Lainnya, bisa diatur); "Lainnya" terbuka melayang gaya folder iPhone (`src/menu_folder.js`). Kotak sholat **putih bergaris emas di akun pondok** (kepalanya sudah hijau) dan **toska sedang di Beranda tamu** (pilihan pemilik 1 Jan 2027), keduanya berakhir di bilah perjalanan, tanpa baris jam sholat sebelum dan sesudah, menyambung ke Menu tanpa pembatas; saat digulir di HP, versi ringkasnya menempel di atas. **Tugas hari ini** di bawah banner Infaq hanya berisi yang belum selesai dan hilang bila semuanya beres; jangan membuat kotak tugas yang melayang lagi (2 Jan 2027). Video dan artikel digulir ke bawah, bukan ke samping. Tab bawah staf, wali, dan tamu **mengambang** (jangan dibuat rata lagi), tengah = Kabar. **Navigasi yang mengambang, juga yang di dalam menu, mengecil selama digulir lalu kembali saat berhenti** (`NAVIGASI` di `src/nav_kecil.js`; navigasi mengambang baru didaftarkan di situ). Bilah kotak yang menempel di tepi bawah (Games, pembaca kitab, dzikir) tetap diam (permintaan pemilik 1 Jan 2027).
- Tamu: tab Beranda, Al-Qur'an, Kabar (tengah), Pondok, Pengaturan, dengan tab bawah **mengambang**. **Menu tetap di Beranda, 2 baris seperti akun lain** (HP 7 menu + Lainnya), termasuk Al-Qur'an walau sudah punya tab, dan tidak dibagi ke tab lain; tanpa kotak cari di bawah Menu (dihapus pemilik 1 Jan 2027). Masuk wali/ustadz di tab Pondok; tab Pengaturan hanya pengaturan tamu dan akun Google, tiap baris harus berfungsi. Latar putih, tidak hijau muda (pilihan pemilik 1 Jan 2027), warna toska emas (`--tb-*` di `src/polish.css`).
- Infaq (`src/infaq.js`): menu dan banner di Beranda (selalu tampil, tanpa tombol tutup, dengan pembatas dari Menu), pop-up saat membuka Games, Kitab, dan Tajwid (paling banyak 3 kali sehari). Untuk ustadz, wali, dan tamu; tidak di aplikasi toko, dan tanpa pop-up di Games mode Anak-anak. Semua jalan masuk ke **halaman pembuka** (tujuan, tombol, riwayat), baru ke isian nominal; yang pembayarannya belum selesai langsung ke langkah bayar. Tujuannya khusus pengembangan aplikasi, bukan sosial. Kabar Terbaru (`src/infaq_kabar.js`) = laporan masuk per bulan dan rincian pemakaian yang ditulis Akun Server; angkanya tidak boleh dikarang.
- Data infaq (`mk_infaq`, `mk_infaqBukti`: nama, kontak, bukti) hanya untuk Akun Server (Admin hanya selama Akun Server belum aktif); jangan dicatat di Riwayat perubahan. Pendapatan hanya yang ditandai masuk oleh Akun Server; AI hanya mencocokkan bukti. Ustadz, wali, dan tamu hanya melihat nama (atau "Hamba Allah") dan jumlah yang sudah masuk, sebagai **3 kapsul kecil terpisah** yang transparan di atas tab bawah (`KapsulInfaq`, pilihan pemilik 30 Des 2026): "Nama infaq Rp…", tiga terbaru yang umurnya paling lama 7 hari, tampil bersamaan sekali tiap aplikasi dibuka, hilang 7 detik, tanpa tombol X, digeser untuk menutup, ditekan membuka Infaq.
- Menu Admin: daftar berkelompok di Data Master, menu mirip jadi satu halaman bertab. Tab Akun: daftar berkelompok; yang jarang dipakai ke "Lainnya", jangan dihapus.
- **Satu fungsi satu menu** (permintaan pemilik 28 Des 2026): jangan menaruh layar yang sama di beberapa menu. Prestasi & Lomba dan Pantau Hafalan sudah dilepas, jangan dipasang lagi. Rapat Evaluasi hanya di Laporan.
- **Satu menu Kitab** untuk tamu dan semua akun (permintaan pemilik 1 Jan 2027): jangan memasang lagi menu Fiqih, Hadits, atau Tanya Kitab sendiri; semuanya ada di dalam Kitab. Tajwid dan Iqra satu menu bernama Tajwid.
- **Menu kerja dan laporan tidak boleh berbelit** (permintaan pemilik 1 Jan 2027; menu umum lainnya tidak diringkas). Laporan semua staf satu bentuk (`src/laporan_staf.js`; Guru Mapel murni `src/laporan_mapel.js`): waktu (bulan terakhir yang ada isinya, `L.bulanTerisi`) → Perlu dilengkapi dengan tombol Isi → Perlu ditindak → per bidang, yang membuka layar rincian `rekap*`. Kinerja dan semua rekap hanya dibuka dari Laporan, Keadaan pondok hari ini dari kartu tugas Beranda. Layar menu tiap bidang (Mapel, Tahfidz, Kurikulum, Kesantrian, Asrama, Pengelolaan): **semuanya kotak berikon dalam satu kartu Menu**, paling banyak 8 atau 9, tanpa baris "Lainnya" dan tanpa tombol teks (permintaan pemilik 2 Jan 2027: tanpa ikon membingungkan).
- **Layar tidak boleh bergeser ke samping, berkedip, atau meloncat.** Animasi hanya `transform` dan `opacity`, hormati `prefers-reduced-motion`. Jangan memasang `will-change` pada elemen yang berulang banyak, `overscroll-behavior: contain` dua arah di dalam penggeser mendatar, atau `overflow-x: hidden` pada `.app`.
- Tombol kembali di kiri bawah untuk layar sentuh (`src/kembali_bawah.js`), selalu mundur satu langkah. Pendampingnya geser dari tepi kiri (permintaan pemilik 30 Des 2026): hanya tanda panah yang mengikuti jari, layar tidak ikut bergeser dan tidak disalin.
- **Tab yang mengganti isi layar bisa digeser kiri-kanan** (`src/geser_isi.js`, aturannya sama dengan aplikasi HP) dan berhenti tepat di tempatnya. `role="tablist"` dan `<Seg>` di dalam `SubHeader` ikut sendiri; `<Seg geser="ya">` untuk tab di tubuh layar; isian formulir ditandai `diam`/`data-diam`. Kartu selebar layar memakai `.gsr-rak`, bukan gulir browser. Tidak digeser: tab bawah utama, formulir, lembar.
- Semua bacaan terunduh sendiri di belakang layar (`src/bekal.js`), **kecuali murottal** yang diunduh manual. Berkas bacaan baru yang besar didaftarkan di `daftarBekal`. Keluar akun wajib menghapus salinan data pondok di browser.
- Halaman baca Al-Qur'an berlatar **putih** saat terang (permintaan pemilik 2 Jan 2027). Huruf ayat tetap LPMQ, juga ayat di dalam wirid; doa, dzikir, dan kalam berhuruf **Amiri** dengan `lang="ar"` (pilihan pemilik 2 Jan 2027). **Kerapian semua halaman mengikuti NU Online** (baris rata, tanda waqaf kecil dan rapat di akhir kata); teks dan jenis tanda waqaf tetap Mushaf Kemenag.
- **Poster milad** (permintaan pemilik 1 Jan 2027): ustadz dan santri berbeda gambar. Ustadz: foto di kiri, judul besar, doa di kotak. Santri: judul dan umur di kiri, foto di kanan, nama dan doa di bidang bawah. Fotonya tanpa bingkai; yang belum dipotong tepinya memudar (`FotoMilad`). Di bawah nama ustadz tidak ditulis jabatan, umur, atau "Al Muawanah". Doanya sama dengan keterangan kabar, berbeda untuk ustadz dan santri (`DOA_MILAD` di `src/poster.js`). Tanpa foto gedung dan kaki situs/IG/TikTok. Umur hanya di poster santri: tampil untuk staf, dan bagi wali hanya umur anaknya; tidak untuk tamu, karena tahun lahir bagian kata sandi wali.
- Jangan memakai `lang="ar"` pada teks berhuruf LPMQ. Kalimat Arab di poster lewat `tools/poster/arab_path.py`.
- Kamus Bahasa: pencarian kata yang utama, gambar hanya membantu. **Tanpa suara mesin**; tombol Dengar hanya untuk rekaman orang yang disetujui guru. Kata baru ditandai belum diperiksa sampai guru bahasa memeriksanya.
- Bahasa Inggris dan Arab hanya untuk sistem (menu, tombol); isi tetap Indonesia. Teks antarmuka baru: `src/kamus2.js`.

**Sudah dicoba atau diusulkan lalu ditolak (jangan dibuat lagi)**
- Kuis pekanan "Kuis Islami" lima soal di Beranda dan di dalam Games (dihapus pemilik 1 Jan 2027); mode Balita; lembar kerja.
- Pesan (DM) antarakun; menu berfolder; satu pintu "Rekap Modul"; geser antar-tab **bawah utama**; pemutar murottal mengambang; tombol tengah tab bawah yang menonjol; kartu Penyemangat dan info libur di Beranda; libur panjang otomatis; akun demo.
- Mewajibkan akun Google untuk siapa pun (dibatalkan pemilik 29 Des 2026: merepotkan).
- Wali membuat sandi sendiri, wajib ganti sandi awal, kunci akun karena salah sandi, perkiraan khatam, syahriah atau tabungan, satu akun banyak anak.
- Ringkasan nilai santri di situs umum (situs latihan presentasi rapor dihentikan pemilik 1 Jan 2027); rapor digital untuk wali; peringkat atau hukuman untuk hari kosong; tampilan yang ramai atau berlebihan.

## 6. Cara kerja dengan pemilik
- Kerjakan sesuai permintaan, berurutan dari atas. Jangan menambah fitur yang tidak diminta; usulkan saja. "Bahas dulu" = jangan ubah kode atau rilis.
- Revisi teks atau format = ubah teks saja, bukan sistem.
- Tampilan besar yang masih ragu: tunjukkan gambar contoh dulu.
- Setelah selesai: laporkan singkat apa yang berubah dan versinya, tanpa istilah teknis. Sebut jujur yang belum diuji atau belum diperiksa ustadz.

**v19.8 Perbaikan sistem internal** (permintaan pengguna 24 Des 2026: "kerjakan semua", dari dokumen Analisis sistem internal MuawanahQu; pilihan sementara yang bisa diubah pengguna: kehadiran tetap dihitung dari sesi yang diabsen + keterangan, poin pelanggaran terakumulasi, pengisi cek kesehatan = wali asrama + Petugas Kesehatan, izin wali diajukan di aplikasi): (1) **Keamanan per peran** (`firestore.rules`, `PERAN_KOL` di store.js): `mk_bap` hanya Admin/Mudir/Wadir/Yayasan/wali asrama (tulis: Admin, Mudir, Wadir Kesantrian, wali asrama); `mk_kesehatan` & `mk_cekSehat` hanya Admin/Mudir/Wadir Kesantrian/wali asrama/`petugas_kesehatan`; wali tetap hanya ananda. Staf tanpa peran tidak memasang pendengar. Guru lain membaca cermin `mk_sakit` {santri, mulai, sembuh, dicek, ts} (ditulis otomatis di `put/del` kesehatan, data lama dilengkapi `cerminSemua`) untuk absen otomatis S. `bolehBap` di common.js untuk layar BAP, kartu Catatan, tombol WA. Riwayat perubahan (`jejak.js` `RAHASIA`) tidak menyimpan isi kesehatan/BAP. Asisten AI: Yayasan-saja hanya alat angka per pondok, Mudir satu pondok dipaksa pondoknya, biodata hanya pimpinan/wali asrama. Notifikasi BAP: "Ada BAP baru · Asrama X". Koleksi baru yang sensitif: tambahkan ke PERAN_KOL **dan** blok rules sendiri (keluarkan dari aturan umum). (2) **Angka**: `L.lengkapAbsen`/`teksHadir` ("X dari Y sesi diabsen", < 80% = data belum lengkap, tidak untuk wali), `L.nilaiLengkap` (nilai belum lengkap tidak dihitung di bawah KKM), `L.targetBaris` + `teksTarget` (satu aturan target ziyadah per hari aktif), `juzPosisi` (Juz 30 = 23 halaman), `L.tglWib` (tanggal izin WIB), `rgSebanding` (angka jumlah dibanding hari yang sama periode lalu), Yayasan memakai ev* per pondok, Mudir satu pondok di Kinerja & Tugas hari ini, Tahsin atur posisi berlaku. (3) **Satu data**: `put(col, id, obj, {gabung:true})` (merge; `HAPUS` membuang kolom) untuk absen halaqah per santri, nilai mapel per kotak (+ peringatan diubah orang lain), izin; `L.barisBaru` (ziyadah dua HP tidak dobel); ziyadah susulan H-2 (`susulan:true`); jam tiba izin + hitung ulang terlambat; peringatan izin bertumpuk; skorsing bukan izin keluar; `absenAwal(sid, tgl)`; satu arti sakit `L.sakitAktif`/`sakitPerluKonfirmasi` (> 7 hari = perlu konfirmasi; menggantikan batas 7 hari v9.4); santri sakit tidak dinilai mutaba'ah; **izin wali diajukan di aplikasi** (`mk_izinAju`, WA tetap terbuka sebagai pemberitahuan; menggantikan v5.52), Wadir/Mudir setujui sekali ketuk → surat izin; semua BAP diunduh (poin tidak menyusut). (4) **Tindak lanjut** `src/tindak_lanjut.js` (`mk_tindakLanjut`: status, PJ, tenggat, catatan) di setiap "Perlu tindak lanjut" + "Tindak lanjut bulan lalu"; butir baru (poin dekat SP, mutaba'ah < 60% 2 pekan, terlambat berulang, sakit berulang, sakit > 7 hari); **Rapat Evaluasi Bulanan** `src/s_rapat.js` (`mk_rapat/<pondok>_<YYYY-MM>`, PDF). (5) **Silabus & jurnal** `src/silabus.js` (`mk_silabus/<tp>_<smt>_<mapel>_<kelas>`, disetujui Wadir Kurikulum), jurnal memilih materi dari silabus + ketercapaian, `progresSilabus`, **Papan Kelengkapan** (absen/jurnal/nilai/silabus per mapel × kelas, Ingatkan lewat WA). (6) **Cek Kesehatan Bulanan** `src/cek_sehat.js` + `src/sehat_data.js` (`mk_cekSehat/<sid>_<YYYY-MM>`: bb, tb, IMT, tdSis/tdDia, gds + gdsJenis, keluhan, catatan petugas yang tidak tampil untuk wali, tanda): tanda penyaringan (bukan diagnosis) berat turun ≥ 2 kg/5%, tensi ≥ 120/80 kuning, ≥ 140/90 merah, < 90/60 kuning, gula sewaktu ≥ 200 / puasa ≥ 126 merah, puasa 100–125 kuning, < 70 merah, keluhan berulang; IMT menurut umur WHO 2007 (`src/imt_who.js`, bulan 108–228, jenis kelamin kosong = laki-laki); peran baru `petugas_kesehatan`. (7) Tambahan 25 Des dari pengguna: **Wadir Kesantrian memang memegang BAP dan catatan sakit** (baca + tulis di rules, layar, dan AI; Wadir Kesantrian tanpa pondok = semua santri, bukan kosong); **jurnal boleh diketik manual**, memilih dari silabus tidak wajib. **Publish firestore.rules setelah deploy** (`test/aturan` diperbarui).

**v19.9 Menu Kesehatan Santri dihapus** (permintaan pengguna 25 Des 2026: "kalo mereka sakit sudah masuk absen datanya dan sudah digantikan cek kesehatan"): tile di Asrama Saya, Kesantrian, Beranda Petugas Kesehatan, Cari, petunjuk, dan kartu sakit di menu Izin wali dihapus. `L.CATATAN_SAKIT = false` mematikan `indeksSakit` → `sakitAktif` selalu null (tidak ada S otomatis, santri tetap dinilai mutaba'ah, butir "sakit > 7 hari" tidak muncul). Data `mk_kesehatan`/`mk_sakit` lama tidak dihapus; layar `kesehatan` masih ada di main.js untuk tautan lama. Hak akses (pengguna): **Yayasan dan Mudir hanya menerima rekapan; data rinci dipegang para Wadir.** Diterapkan v19.9: `mk_bap`, `mk_cekSehat`, `mk_kesehatan` tidak lagi dibaca Mudir/Yayasan (rules + `PERAN_KOL` + `PIMPINAN_BAP` + `PERAN_SEHAT`). Mereka membaca **`mk_rekapPimpinan/<pondok>_<YYYY-MM>`** (`src/rekap_pimpinan.js`: `bap.hari{tgl:[ringan,sedang,berat,poin]}`, `bap.asrama`, `akhir{spDekat,p50}`, `sehat{total,dicek,merah,kuning,tanda,kat,asrama}`, angka saja), ditulis otomatis lewat `S.setelahUbah`/`S.setelahServer` oleh akun Admin/Wadir Kesantrian/wali asrama/Petugas Kesehatan. `evKesantrian` memakai `bapRentang`/`akhirRentang` bila `!aksesBap()` (tanpa rincian & tanpa nama), Cek Kesehatan untuk Mudir/Yayasan = `RekapSehatPimpinan`, Ranking Prestasi hanya untuk pemegang BAP. Uji: `test/rekap_pimpinan.mjs`.
