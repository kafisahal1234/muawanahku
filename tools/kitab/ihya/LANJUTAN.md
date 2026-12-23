# Melanjutkan kitab Ihya' Ulumiddin dan Tafsir Jalalain

Catatan serah terima supaya siapa pun bisa meneruskan. Diperbarui setiap rilis.

## Posisi terakhir

- Terbit: Muqaddimah, Kitab Ilmu, Qawa'idul 'Aqa'id, Asrar Thaharah, Shalat, Zakat, Puasa, Haji = halaman n 0–460 (`i05.txt`–`i52.txt`, bab 5 Kitab Ilmu di `i1.json`–`i4.json`).
- **Berikutnya: Kitab Adab Tilawah Al-Qur'an**, baris OpenITI 11570–12485, n mulai 461, berkas mulai `i53.txt`. Pembuka 11571–11591, bab 1 11592, bab 2 11695, bab 3 11899, bab 4 12273.
- Sesudahnya: Dzikir & Doa 12486, Tertib Wirid 13603 (akhir rubu' ibadah 14757), Adab Makan 14760, Nikah 15557, Mencari Nafkah 17128, Halal Haram 18339, Persaudaraan 21424, 'Uzlah 24033, Safar 25087, Sama' 26202, Amar Ma'ruf 27991, Akhlak Nabi 30326, lalu rubu' muhlikat mulai 30923 (berkas sumber 69.625 baris).
- Setelah Ihya' selesai: Tafsir Jalalain juz 1–29 (lihat bagian bawah).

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
4. Tulis `iNN.txt`: `# bagian | judul | judul Arab`, lalu baris Arab berharakat dan baris terjemahnya bergantian (paragraf ±30 kata Arab, paling banyak ±60). Syair `~ shatr 1 ~ shatr 2`. Ayat `{surah:ayat|teks polos}`. Kata yang hilang di sumber ditulis dalam `[ ]`.
5. Daftarkan bagian di `BATAS` (`urai.py`) dan `BAG` (`rakit.py`). Salah ketik sumber: `BETUL` di `urai.py` (kunci = baris awal bagian, tiap pola harus ketemu tepat sekali).
6. `python3 tools/kitab/ihya/urai.py $F && python3 tools/kitab/ihya/rakit.py` harus "beda 0" dan tanpa pesan BETUL.
7. Harakat: `node tools/kitab/ihya/alat/ambil.mjs <n awal> /tmp/cek`, lalu `KITAB_DIR=/tmp/cek/pola python3 tools/kitab/riyadh/cek_pola.py` dan `python3 tools/kitab/banding_harakat.py /tmp/cek/teks.json <folder CATT>`. Hasilnya dibaca satu per satu; model sering keliru, yang dibetulkan hanya yang memang salah.

Gaya harakat: sukun pada huruf mad (`فِيْ`, `الدِّيْنِ`), alif kecil (`عَلٰى`, `هٰذَا`, `ذٰلِكَ`), `اللهُ`, `لِلّٰهِ`, `اللّٰهُمَّ`.

## Setiap rilis

1. `node tools/kitab/jajar.mjs --baru && node tools/bank/kata.mjs && node tools/bank/cek.mjs` (GALAT 0).
2. `src/maktabah_data.js` (isi kitab `ihya`), `BAB_FASAL` di `src/fiqih.js` bila menyangkut fiqih, `VERSI`, `RIWAYAT` di `src/yangbaru.js`, paragraf versi di `CLAUDE.md`, dan catatan ini.
3. `python3 build.py`, server `dist` di :8765, lalu `test/ihya_layar.py <n…>` (gambar di `test/out/ihya/`), `tanya_layar`, `fiqih_layar`, `belajar_layar`, `sw_luring`, `flow`.
4. Periksa `origin/main` tepat sebelum rilis: pekerjaan lain bisa sudah memakai nomor versi yang sama.

## Tafsir Jalalain juz 1–29

- Terbit baru Juz 30 (surah 78–114). Sumber: `OpenITI/0925AH`, `0911Suyuti.TafsirJalalayn.Shamela0012876-ara1`.
- `tools/kitab/jalalain/urai.py` dan `rakit.mjs` masih dibuat untuk surah 78 ke atas, dan `src/maktabah_isi.js` menulis "Juz 30" langsung; keduanya perlu dibuat berlaku untuk semua juz dulu. Setelah besar, pindahkan ke paket sendiri seperti `src/paket_ihya.js`.
- Draf harakat bisa dibantu `tools/kitab/draf.py` dan `tools/kitab/tulis.py` seperti Fathul Qarib.
