// Acuan pembaca pendataan hafalan: hasil src/baca_hafalan.js untuk pesan contoh (nama fiktif). Jalankan: node uji/acuan_impor.mjs
import { writeFileSync } from "node:fs";
import { bacaFormatHafalan, keHalaman, keIqro, daftarJuz } from "../../src/baca_hafalan.js";
const teks = `*Halaqah Ust. Contoh — Asrama A*
Asrama : Abu Bakar
*1. Santri Satu*
Hafalan Awal Semester : 7 Juz
Total Hafalan : 9 Juz 13 Halaman
Juz Yang Sudah di Hafal : 29,30,1-7
Hafalan Sekarang : Juz 8 Halaman 14
2) Santri Dua (Umar)
Hafalan Awal Semester : 3
Total Hafalan : 5 juz
Juz yang sudah di hafal : ?
Hafalan Sekarang : Juz 30 surat Al lail
3. Santri Tiga
Hafalan awal semester : Juz 30
Juz yang sudah dihafal : 30 s.d 29
Hafalan sekarang : Juz 1 halaman 18 baris 15
4. Santri Empat
Iqro' Awal Semester : jilid 2 halaman 10
Iqro' Sekarang : 3 jilid 3 halaman 3
Jilid yang sudah lulus : 1, 2, 3
5. Santri Lima
Hafalan awal semester : 2,5 juz
Total hafalan :
6. Santri Enam
Iqro' sekarang : belum
Halaqah Ust. Lain
7. Santri Tujuh
Total hafalan : 45 halaman
Hafalan sekarang : Juz 2 baris 7
Keterangan: selesai`;
const uji = ["9 Juz 13 Halaman", "7", "2,5", "1 juz (30)", "Juz 30", "12 hal", "?", "", "belum"];
writeFileSync(new URL("../test/acuan_impor.json", import.meta.url), JSON.stringify({
  teks, baris: bacaFormatHafalan(teks), halaman: uji.map(x => [x, keHalaman(x)]),
  iqro: ["jilid 3 halaman 32", "3 jilid 3 halaman 3", "2", "jilid 9 hal 40", "-"].map(x => [x, keIqro(x)]),
  juz: ["1-5", "29,30,1,2", "30 sampai 28", "kosong"].map(x => [x, daftarJuz(x)]),
}, null, 1) + "\n");
