// v18.6 tambahan: tebakan anak ayam yang menetas
// v18.5 tambahan: naskah film dan sirah yang lebih panjang, soal benar atau salah dan mengurutkan
// v18.4 tambahan: ajakan Belajar menggambar, Bikin komik, Tulis cerita, dan Kaligrafi
// v11.3b tambahan: ide menggambar, abjad, pilihan jawaban film dan cuaca hati
// v11.3 Tiap kalimat punya tokoh (s, daftar TOKOH di src/gi_isi.js) supaya suaranya beragam dan berlagak.
// v9.49 Daftar kalimat yang direkam untuk kuis (Google Cloud Text-to-Speech, suara Indonesia).
//  k = kelompok (sorak, dipilih acak di aplikasi) atau "" (kalimat tetap, dicari lewat sidik teksnya)
import { KUIS } from "../../src/kuis_soal.js";
import { ucapanPandu, ucapanTokoh, PETA, CERITA } from "../../src/petualang_isi.js";
import { ucapanGi } from "../../src/gi_isi.js";
import { sidikKata, idTokoh } from "../../src/kuis_kata.js";
import { kalimatAnak, kataInggris, NAMA_WARNA, NAMA_BANGUN } from "../../src/kuis_anak.js";

const SORAK = {
  benar: ["Yes, benar!", "Mantap!", "Wah, keren!", "Betul sekali!", "Hebat!", "Pintar!", "Tepat!", "Asyik, benar!", "Nah, itu dia!", "Alhamdulillah, benar!"],
  runtun: ["Wow, beruntun!", "Luar biasa! Lanjut terus!", "Masya Allah, hebat banget!", "Keren banget! Jangan berhenti!", "Nggak ada yang bisa menghentikanmu!", "Wuih, jago banget!"],
  salah: ["Ups, hampir!", "Belum tepat, ayo coba lagi!", "Nggak apa-apa, semangat!", "Sedikit lagi, kamu pasti bisa!", "Yuk, kita coba lagi!"],
  mulai: ["Bismillah, ayo mulai!", "Siap? Ayo main!", "Yuk, kita main! Bismillah!"],
  menang: ["Masya Allah, luar biasa! Tiga bintang!", "Yeay! Sempurna! Kamu hebat!", "Hore! Semua bintang jadi milikmu!"],
  selesai: ["Alhamdulillah, bagus! Ayo tambah bintangnya!", "Hore, selesai! Main lagi, yuk!"],
  gagal: ["Nggak apa-apa! Ayo coba sekali lagi, insya Allah bisa!", "Hampir berhasil! Yuk, ulangi lagi!"],
  naik: ["Selamat! Kamu naik tingkat!"],
  lagi: ["Ayo, main lagi!", "Lanjut! Semangat!"],
  surah: ["Masya Allah, satu ayat selesai!", "Hafalanmu makin kuat!", "Masya Allah, lancar sekali!"],
};
const BENDA = ["apel", "pisang", "jeruk", "stroberi", "semangka", "bintang", "balon", "ikan"], HEWAN = ["gajah", "lebah", "semut", "laba-laba", "sapi", "unta", "burung", "kuda", "ikan", "serigala", "katak", "ular"];
const TETAP = ["Mau main apa?", "Cari huruf yang sama.", "Ikuti hurufnya dengan jari.", "Ini bayangan apa?", "Buka dua kartu yang sama.", "Pilih surah, lalu dengarkan.", "Sama.", "Hebat, semua ketemu.", "Hebat, hurufnya jadi.", "Alhamdulillah, selesai.",
  "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", ...BENDA.map(b => `Ada berapa ${b}?`), ...HEWAN.map(h => `Mana ${h}?`),
  // Main bergambar: balon, warna, pola, yang beda; nama pilihan permainan
  ...NAMA_WARNA.map(w => `Pecahkan balon ${w}!`), "Mana yang beda?", "Mana yang paling banyak?", "Mana yang paling besar?", "Mana yang paling kecil?", ...[...NAMA_WARNA, ...NAMA_BANGUN].map(x => x[0].toUpperCase() + x.slice(1) + "."),
  "Balita.", "Anak-anak.", "Remaja.", "Dewasa.", "Siapa yang mau main hari ini?", "Giliran berikutnya!", "Waktunya habis! Hebat, kamu cepat sekali!"];
const HURUF_AR = /[\u0600-\u06FF]/;
// pembaca soal tiap tema; tema untuk anak ikut membacakan pilihan jawabannya
const PEMBACA = { fiqih: "cerita3", tajwid: "cerita4", adab: "kakak", rukun: "kakak", sholatku: "ibu", adabku: "kakak", pergaulan: "muda", harian: "dewasa", bekal: "cerita1", hewanku: "teman", tahukah: "cerita2" }, ADIK = ["rukun", "sholatku", "adabku", "hewanku", "tahukah"];
const BERGILIR = ["cerita1", "kakak", "cerita2", "ayah", "cerita3", "ibu"], KAKAK = ["lebah", "kakak", "teman"];
/** kalimat umum untuk soal yang isinya tulisan Arab atau nama yang tidak direkam satu per satu */
export const UMUM_SOAL = ["Apa lanjutan ayat ini?", "Apa arti nama Allah ini?", "Yang mana nama Allah dengan arti ini?", "Urutkan surah sesuai mushaf.", "Pasangkan surah dengan arti namanya.", "Surah yang mana, ya?", "Doa apa ini?", "Huruf apa ini?", "Pilih jawaban yang tepat."];
export const daftar = () => {
  const l = [], masuk = (t, s, lain = {}) => { if (t && !HURUF_AR.test(t) && /[a-z0-9]/i.test(t)) l.push({ id: sidikKata(t), k: "", t, s, ...lain }); };
  for (const [k, isi] of Object.entries(SORAK)) isi.forEach((t, i) => l.push({ id: `${k}-${i}`, k, t, s: "sorak" + (1 + (i + k.length) % 5) }));
  TETAP.forEach(t => masuk(t, "lebah")); UMUM_SOAL.forEach(t => masuk(t, "cerita2")); ucapanGi().forEach(([t, s]) => masuk(t, s));
  for (const [tm, lvs] of Object.entries(KUIS)) for (const lv of lvs) for (const q of lv) {
    masuk(q.t, PEMBACA[tm] || "cerita1", { tanya: q.k === "b" ? " Benar, atau salah?" : "" });
    if (ADIK.includes(tm) && q.k === "p") q.o.forEach(o => masuk(o.replace(/^#/, "") + ".", PEMBACA[tm]));
  }
  ucapanPandu().forEach(t => masuk(t, "lebah")); // lebah pemandu di Petualangan
  [...PETA, ...CERITA].forEach((p, i) => p.l.forEach(x => x.k !== "adegan" && masuk(x.x, BERGILIR[i % BERGILIR.length])));
  ucapanTokoh().forEach(([s, t]) => l.push({ id: idTokoh(s, t), k: "", t, s: "t_" + s })); // dialog cerita, satu suara per tokoh
  kalimatAnak().forEach((t, i) => masuk(t, KAKAK[i % KAKAK.length]));
  kataInggris().forEach(t => l.push({ id: sidikKata("en " + t), k: "", t, en: 1, s: "kakak" })); // dibacakan suara berbahasa Inggris
  return [...new Map(l.map(x => [x.id, x])).values()];
};
