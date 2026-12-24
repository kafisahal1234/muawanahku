// Langkah praktik = rukun/fardhu dari Safinatun Najah yang sudah ada di aplikasi (kitab_safinah.js, fasal 6, 16, 24, 54); teksnya tidak dikarang ulang.
// Di sini hanya urutan gerak dan gambar mana yang tampil. poin = nomor butir di fasalnya (mulai 0).
export const MODUL = [
  { id: "wudhu", n: "Wudhu", fasal: 6, w: "#1F6E9E", depan: 1, ket: "Rukun wudhu dari niat sampai kaki",
    langkah: [{ poin: 0, g: "niat" }, { poin: 1, g: "wajah" }, { poin: 2, g: "siku" }, { poin: 3, g: "kepala" }, { poin: 4, g: "kaki" }], tertib: 5 },
  { id: "tayammum", n: "Tayammum", fasal: 16, w: "#8A5A12", depan: 1, debu: 1, ket: "Bersuci dengan debu saat tidak bisa memakai air",
    langkah: [{ poin: 0, g: "tepuk" }, { poin: 1, g: "niat" }, { poin: 2, g: "wajah" }, { poin: 3, g: "siku" }], tertib: 4 },
  { id: "sholat", n: "Gerakan sholat", fasal: 24, w: "#0E6B5D", ket: "Rukun sholat, satu gerakan demi satu gerakan",
    langkah: [{ poin: 0, g: "berdiri" }, { poin: 1, g: "takbir" }, { poin: 2, g: "berdiri" }, { poin: 3, g: "berdiri" }, { poin: 4, g: "ruku" }, { poin: 6, g: "itidal" }, { poin: 7, g: "sujud", n: "Sujud pertama" }, { poin: 8, g: "duduk" },
      { poin: 7, g: "sujud", n: "Sujud yang kedua", j: "Sujud dilakukan dua kali di setiap rakaat." }, { poin: 9, g: "duduk" }, { poin: 10, g: "duduk" }, { poin: 11, g: "duduk" }], tertib: 12,
    catatan: "Ini rukun (yang wajib) saja, diperagakan satu rakaat. Thuma'ninah (diam sejenak) wajib pada ruku', i'tidal, sujud, dan duduk di antara dua sujud." },
  { id: "jenazah", n: "Sholat jenazah", fasal: 54, w: "#54683A", ket: "Empat takbir, tanpa ruku' dan sujud",
    langkah: [{ poin: 0, g: "berdiri" }, { poin: 1, g: "takbir", n: "Takbir pertama" }, { poin: 3, g: "berdiri" }, { poin: 1, g: "takbir", n: "Takbir kedua" }, { poin: 4, g: "berdiri" }, { poin: 1, g: "takbir", n: "Takbir ketiga" }, { poin: 5, g: "berdiri" }, { poin: 1, g: "takbir", n: "Takbir keempat" }, { poin: 6, g: "berdiri", n: "Salam" }] },
];
export const modul = id => MODUL.find(m => m.id === id) || null;
// gabungkan dengan teks kitab: {n nama, ar, j penjelasan, g gambar}
export function susunLangkah(m, fasal) {
  return m.langkah.map(x => { const p = fasal.poin[x.poin]; return { g: x.g, ar: p[0], n: x.n || p[1], j: x.j || p[2] }; });
}
// misi nyata harian: dikerjakan di luar layar, ditandai sendiri. buka = layar aplikasi yang membantu
export const MISI_NYATA = [
  { id: "mulk", t: "Baca Surah Al-Mulk malam ini", buka: ["quranAyat", { s: 67, a: 1 }], b: "Buka surahnya" },
  { id: "dhuha", t: "Baca Surah Ad-Dhuha, lalu baca juga artinya", buka: ["quranAyat", { s: 93, a: 1 }], b: "Buka surahnya" },
  { id: "doa", t: "Hafalkan satu doa harian, lalu setorkan kepada orang tua atau guru", buka: ["dzikirBaca", { k: "doa", s: "keseharian", i: 0 }], b: "Buka doa" },
  { id: "asma", t: "Baca sepuluh Asmaul Husna beserta artinya", buka: ["dzikirBaca", { k: "asmaul-husna" }], b: "Buka daftarnya" },
  { id: "wudhu", t: "Berwudhu pelan-pelan, minta teman atau orang tua memeriksa urutannya", buka: ["kuisPraktik", { id: "wudhu" }], b: "Lihat praktiknya" },
  { id: "salam", t: "Ucapkan salam lebih dulu kepada tiga orang" },
  { id: "bantu", t: "Bantu satu pekerjaan di rumah atau asrama tanpa disuruh" },
  { id: "ortu", t: "Doakan kedua orang tua setelah sholat" },
  { id: "rapi", t: "Rapikan tempat tidur atau lemarimu" },
  { id: "murojaah", t: "Ulangi hafalan satu surah tanpa melihat, lalu periksa di mushaf", buka: ["quran", {}], b: "Buka Al-Qur'an" },
];
