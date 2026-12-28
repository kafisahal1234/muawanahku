# Melanjutkan kitab Ihya' Ulumiddin dan Tafsir Jalalain

Catatan serah terima supaya siapa pun bisa meneruskan. Diperbarui setiap rilis.

## Posisi terakhir

**24 Des 2026, sore (dikerjakan akun/sesi lain):** isi cabang `claude/project-thread-w4p06s` (Persaudaraan & 'Uzlah, n 0–824) disalin ke cabang `claude/ihya-persaudaraan-uzlah`, digabung dengan main v9.92, menjadi **v9.95**. PR #124 lama tidak perlu digabung lagi. Kitab Adab Safar **selesai** (n 825–848, `saf0`–`saf3`, `j03.txt`–`j13.txt`), cabang `claude/ihya-safar`, v9.98, **disetujui pemilik dan digabung ke main 24 Des ±16.35 WIB** (PR #133). Tugas sesi ini selesai; cabang `claude/ihya-safar` tidak perlu dilanjutkan. Cek main dan PR terbuka sebelum melanjutkan supaya tidak dikerjakan dua kali. Sudah terpasang atau belum: lihat `VERSI` di `src/s_system.js` pada main.

- Terbit: Muqaddimah, Kitab Ilmu, Qawa'idul 'Aqa'id, Asrar Thaharah, Shalat, Zakat, Puasa, Haji, Adab Tilawah Al-Qur'an, Dzikir & Doa, Tertib Wirid (rubu' ibadah lengkap), Adab Makan, Adab Nikah, Mencari Nafkah, Halal dan Haram, Adab Persaudaraan, Adab 'Uzlah, Adab Safar, Adab Sama' dan Wajd = halaman n 0–899 (`i05.txt`–`i99.txt`, `j00.txt`–`j22.txt`, bab 5 Kitab Ilmu di `i1.json`–`i4.json`).
- Terbit juga: Kitab Amar Ma'ruf Nahi Munkar (v22.2, n 2009–2062, `amr0`–`amr4`, `am01`–`am11`). Sumber Shamela baris 27991–30325. Dikerjakan di cabang `claude/ihya-amr` atas permintaan pemilik (29 Des), bukan di cabang `claude/project-thread-w4p06s`. **Seluruh 40 kitab Ihya' sudah terbit; jangan dikerjakan lagi.**
- Terbit juga: Akhlak Nabi (v10.8, n 900–923, `j23`–`j28`).
- Terbit juga: Kitab 'Aja'ibul Qalb / Keajaiban Hati (v11.0, n 924–983, `qlb0`–`qlb15`, `j29`–`j45`). Sumber teksnya edisi JK000001 (baris 36941–39088) karena edisi Shamela kehilangan banyak paragraf; potongan matan sesudah takhrij dicatat di `potong_jk.txt`.
- Terbit juga: Kitab Riyadhatun Nafs / Latihan Jiwa (v11.3, n 984–1026, `rdh0`–`rdh11`, `j46`–`j56`). Sumber JK000001 baris 39089–40473, potongan matan sesudah takhrij di `potong_jk2.txt`.
- Terbit juga: Kitab Kasrusy Syahwatain / Dua Syahwat (v11.5, n 1027–1059, `syh0`–`syh8`, `j57`–`j62`). Sumber JK000001 baris 40474–41684, potongan di `potong_jk3.txt`.
- Terbit juga: Kitab Afatul Lisan / Bahaya Lidah (v11.9, n 1060–1122, `lsn0`–`lsn32`, `j63`–`j79`). Sumber JK000001 baris 41685–44226, potongan di `potong_jk4.txt`; diperiksa sebagai satu sumber `lsn` (`kunci` di `rakit.py`).
- Terbit juga: Kitab Dzammil Ghadhab wal Hiqd wal Hasad / Amarah, Dendam, dan Dengki (v13.8, n 1123–1172, `gdb0`–`gdb18`, `j80`–`j93`). Sumber JK000001 baris 44227–45889, potongan di `potong_jk5.txt`; diperiksa sebagai satu sumber `gdb`.
- Terbit juga: Kitab Dzammid Dunya / Celaan Dunia (v14.4, n 1173–1210, `dny0`–`dny5`, `j94`–`j99`). Sumber JK000001 baris 45889–47225, potongan di `potong_jk6.txt`. Nama berkas `j` sudah habis: berikutnya perlu pola nama baru di `rakit.py` (nomor n tidak boleh bergeser).
- Terbit juga: Kitab Dzammil Bukhl wa Hubbil Mal / Celaan Kikir dan Cinta Harta (v14.10, n 1211–1261, `bkh0`–`bkh12`, `ja01`–`ja13`; berkas diurutkan `[ij]NN` lalu `jaNN`, `jbNN`). Sumber JK000001 baris 47225–49259, potongan di `potong_jk7.txt`. Berikutnya Kitab Dzammil Jah war Riya' mulai baris 49260, n mulai 1262.
- Terbit juga: Kitab Dzammil Jah war Riya' / Cinta Kedudukan dan Riya' (v15.5, n 1262–1342, `jah0`–`jah23`, `jb01`–`jb21`). Sumber JK000001 baris 49260–52169, potongan di `potong_jk8.txt`.
- Terbit juga: Kitab Dzammil Kibr wal 'Ujb / Sombong dan Ujub (v15.7, n 1343–1396, `kbr0`–`kbr15`, `jc01`–`jc15`). Sumber JK000001 baris 52170–54210, potongan di `potong_jk9.txt`. Berikutnya Kitab Dzammil Ghurur mulai baris 54210, n mulai 1397.
- Tafsir Jalalain juz 1–29: **dilewati dulu, jangan dikerjakan sampai pemilik aplikasi memintanya** (keputusan 23 Des 2026).

## Keputusan pemilik aplikasi

- Isi kitab dimuat utuh, tidak ada yang ditutupi dengan "…"; terjemah lugas dan sopan. Penjelasan tim ditulis "(Catatan tim: …)".
- Halaman yang sudah terbit tidak diulang dan nomor `n` tidak boleh bergeser: halaman baru selalu di belakang.
- Derajat hadits hanya dari takhrij Al-'Iraqi, tidak pernah dikarang.

## Sumber (tidak disimpan di repo)

1. Teks: OpenITI, repo `OpenITI/0525AH`, `0505Ghazali.IhyaCulumDin.Shamela0009472-ara1` (`$F`).
2. Takhrij: edisi kedua di repo yang sama, versi `JK000001` (`$J`). Beberapa bagian satu baris sangat panjang: jangan memakai `grep`, pakai `alat/cj.py`.

## Cara kerja satu bagian

1. `python3 -I tools/kitab/ihya/alat/lihat.py $F <baris awal> <baris akhir>`: teks per paragraf, sudah bersih dari penanda halaman.
2. `python3 -I tools/kitab/ihya/alat/takh.py $J "<awal frasa matan>" "<akhir frasa>"`: takhrij Al-'Iraqi di antara dua kalimat matan. `alat/cj.py $J "frasa"` mencari letak satu frasa.
3. `python3 tools/kitab/ihya/alat/tj.py 4:145 2:197`: terjemah Kemenag 2019 untuk ayat yang dikutip.
4. Tulis `iNN.txt`: `# bagian | judul | judul Arab`, lalu baris Arab berharakat dan baris terjemahnya bergantian (paragraf ±30 kata Arab, paling banyak ±60). Syair `~ shatr 1 ~ shatr 2`. Ayat `{surah:ayat|teks polos}`. Kata yang hilang di sumber dikembalikan lewat `BETUL`.
5. Daftarkan bagian di `BATAS` (`urai.py`) dan `BAG` (`rakit.py`). Salah ketik sumber: `BETUL` di `urai.py` (kunci = baris awal bagian, tiap pola harus ketemu tepat sekali) atau `betul.txt`. Untuk kitab yang panjang: baca semua baris BEDA dari `rakit.py`, betulkan tulisan kita yang keliru, lalu `python3 tools/kitab/ihya/betulkan.py <bagian…> >> tools/kitab/ihya/betul.txt` menuliskan sisanya; pola yang tidak ketemu (terpotong penanda halaman) dirapikan dengan tangan.
6. `python3 tools/kitab/ihya/urai.py $F && python3 tools/kitab/ihya/rakit.py` harus "beda 0" dan tanpa pesan BETUL.
7. Harakat: `node tools/kitab/ihya/alat/ambil.mjs <n awal> /tmp/cek`, lalu `KITAB_DIR=/tmp/cek/pola python3 tools/kitab/riyadh/cek_pola.py` dan `python3 tools/kitab/banding_harakat.py /tmp/cek/teks.json <folder CATT>`. Hasilnya dibaca satu per satu; model sering keliru, yang dibetulkan hanya yang memang salah.
8. Cari bagian yang hilang: sebagian matan di sumber tertimpa takhrij `(n) حديث …`. `python3 -I tools/kitab/ihya/alat/hilang.py tools/kitab/ihya/src.json $J <bagian…>` membandingkannya dengan JK000001; potongan yang hilang dikembalikan lewat `BETUL`.

Gaya harakat: sukun pada huruf mad (`فِيْ`, `الدِّيْنِ`), alif kecil (`عَلٰى`, `هٰذَا`, `ذٰلِكَ`), `اللهُ`, `لِلّٰهِ`, `اللّٰهُمَّ`.

## Setiap rilis

1. `node tools/kitab/jajar.mjs --baru && node tools/bank/kata.mjs && node tools/bank/cek.mjs` (GALAT 0).
2. `src/maktabah_data.js` (isi kitab `ihya`), `BAB_FASAL` di `src/fiqih.js` bila menyangkut fiqih, `VERSI`, `RIWAYAT` di `src/yangbaru.js`, paragraf versi di akhir `docs/RIWAYAT.md`, dan catatan ini.
3. `python3 build.py`, server `dist` di :8765, lalu `test/ihya_layar.py <n…>` (gambar di `test/out/ihya/`), `tanya_layar`, `fiqih_layar`, `belajar_layar`, `sw_luring`, `flow`.
4. Periksa `origin/main` tepat sebelum rilis: pekerjaan lain bisa sudah memakai nomor versi yang sama.

## Tafsir Jalalain juz 1–29

- Terbit baru Juz 30 (surah 78–114). Sumber: `OpenITI/0925AH`, `0911Suyuti.TafsirJalalayn.Shamela0012876-ara1`.
- `tools/kitab/jalalain/urai.py` dan `rakit.mjs` masih dibuat untuk surah 78 ke atas, dan `src/maktabah_isi.js` menulis "Juz 30" langsung; keduanya perlu dibuat berlaku untuk semua juz dulu. Setelah besar, pindahkan ke paket sendiri seperti `src/paket_ihya.js`.
- Draf harakat bisa dibantu `tools/kitab/draf.py` dan `tools/kitab/tulis.py` seperti Fathul Qarib.
- Terbit juga: Kitab Dzammil Ghurur / Tipu Daya (v16.1, n 1397–1445, `ghr0`–`ghr2`, `jd01`–`jd10`), sumber JK000001 baris 54210–55897, potongan di `potong_jk10.txt`. Rubu' al-muhlikat selesai. Berikutnya Kitab At-Taubah (rubu' al-munjiyat) mulai sekitar baris 55897, n mulai 1446.
- Terbit juga: Kitab At-Taubah (v16.4, n 1446-1526, `tbt1`-`tbt4`, `je01`-`je26`), sumber JK000001 baris 55897-58468, potongan di `potong_jk11.txt`. Berikutnya Kitab Ash-Shabr wasy-Syukr mulai sekitar baris 58468, n mulai 1527.

- Terbit juga: Kitab Ash-Shabr wasy-Syukr (v17.3, n 1527–1633, `sbr1`–`sbr3`, `jf01`–`jf30`), sumber JK000001 baris 58468–61991, potongan di `potong_jk12.txt`. Perhatian: jangan membuang segmen takhrij utuh saat menyiapkan sumber, karena matan sering menempel sesudahnya. Berikutnya Kitab al-Khauf war-Raja' mulai sekitar baris 61991, n mulai 1634.
- Terbit juga: Kitab al-Khauf war-Raja' (v17.9, n 1634–1692, `khf1`–`khf2`, `jg01`–`jg17`), sumber JK000001 baris 61991–64195, potongan di `potong_jk13.txt`. Berikutnya Kitab al-Faqr waz-Zuhd mulai sekitar baris 64196, n mulai 1693.
- Terbit juga: Kitab al-Faqr waz-Zuhd / Fakir dan Zuhud (v17.10, n 1693–1756, `fqr1`–`fqr2`, `jh01`–`jh12`). Sumber JK000001 baris 64196–66632, potongan di `potong_jk14.txt`. Berikutnya Kitab at-Tauhid wat-Tawakkul mulai baris 66633, n mulai 1757.
- Terbit juga: Kitab at-Tauhid wat-Tawakkul / Tauhid dan Tawakal (v18.1, n 1757–1820, `twk1`–`twk2`, `ji01`–`ji20`). Sumber JK000001 baris 66633–68845, potongan di `potong_jk15.txt`. Berikutnya Kitab al-Mahabbah mulai baris 68846, n mulai 1821.
- Terbit juga: Kitab al-Mahabbah / Cinta, Rindu, Keakraban, dan Rida (v21.5, n 1821–1878, `mhb1`, `jj01`–`jj22`). Sumber JK000001 baris 68845–71885, potongan di `potong_jk16.txt`. Berikutnya Kitab an-Niyyah wal-Ikhlas wash-Shidq mulai sekitar baris 71885, n mulai 1879.
- Terbit juga: Kitab an-Niyyah wal-Ikhlas wash-Shidq / Niat, Ikhlas, dan Shidq (v21.6, n 1879–1905, `niy1`, `jk01`–`jk16`). Sumber JK000001 baris 71886–73330, potongan di `potong_jk17.txt`. Berikutnya Kitab al-Muraqabah wal-Muhasabah mulai sekitar baris 73331, n mulai 1906.
- Terbit juga: Kitab al-Muraqabah wal-Muhasabah / Muraqabah dan Muhasabah (v21.7, n 1906–1923, `mur1`, `jl01`–`jl13`). Sumber JK000001 baris 73332–74665, potongan di `potong_jk18.txt`. Berikutnya Kitab at-Tafakkur mulai sekitar baris 74667, n mulai 1924.
- Terbit juga: Kitab at-Tafakkur / Tafakkur (v21.8, n 1924–1947, `taf1`, `tf01`–`tf07`). Sumber JK000001 baris 74667–75820, potongan di `potong_jk19.txt`. Berikutnya Kitab Dzikrul Maut (kitab terakhir) mulai baris 75821, n mulai 1948.
- Terbit juga: Kitab Dzikrul Maut / mengingat kematian (v21.9, n 1948–2008, `mwt1`, `tg01`–`tg22`). Sumber JK000001 baris 75821–80322. Satu kitab Ihya' belum terbit: Amar Ma'ruf Nahi Munkar (lihat catatan klaim di atas).
