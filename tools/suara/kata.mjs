// v11.1 rekam ulang: suara per tokoh cerita, pemandu dan sorakan lebih riang (dua kalimat Inggris yang tertunda ikut dilengkapi)
// v9.49 Daftar kalimat yang direkam untuk kuis (Google Cloud Text-to-Speech, suara Indonesia).
//  k = kelompok (sorak, dipilih acak di aplikasi) atau "" (kalimat tetap, dicari lewat sidik teksnya)
//  g = gaya bicara untuk suara ekspresif; tanpa g = suara biasa (pembaca soal)
import { KUIS } from "../../src/kuis_soal.js";
import { ucapanPandu, ucapanTokoh, TOKOH } from "../../src/petualang_isi.js";
import { sidikKata, idTokoh } from "../../src/kuis_kata.js";
import { kalimatAnak, kataInggris, NAMA_WARNA, NAMA_BANGUN } from "../../src/kuis_anak.js";

const RIANG = "Bicara dalam bahasa Indonesia seperti kakak pembawa acara kuis anak yang sangat riang, penuh tenaga, tersenyum lebar, dan cepat:";
const HEBOH = "Bicara dalam bahasa Indonesia seperti pembawa acara lomba yang bersorak kegirangan, suara keras, naik, dan penuh semangat:";
const HANGAT = "Bicara dalam bahasa Indonesia seperti kakak yang ceria dan hangat menyemangati adiknya, tetap riang dan cepat:";
// v11.1 (pengguna: "suaranya seru, menyenangkan, tidak kaku"): pemandu dan sorakan memakai suara yang lebih riang
export const PANDU = "Laomedeia";
const SORAK = {
  benar: [RIANG, ["Yes, benar!", "Mantap!", "Wah, keren!", "Betul sekali!", "Hebat!", "Pintar!", "Tepat!", "Asyik, benar!", "Nah, itu dia!", "Alhamdulillah, benar!"]],
  runtun: [HEBOH, ["Wow, beruntun!", "Luar biasa! Lanjut terus!", "Masya Allah, hebat banget!", "Keren banget! Jangan berhenti!", "Nggak ada yang bisa menghentikanmu!", "Wuih, jago banget!"]],
  salah: [HANGAT, ["Ups, hampir!", "Belum tepat, ayo coba lagi!", "Nggak apa-apa, semangat!", "Sedikit lagi, kamu pasti bisa!", "Yuk, kita coba lagi!"]],
  mulai: [RIANG, ["Bismillah, ayo mulai!", "Siap? Ayo main!", "Yuk, kita main! Bismillah!"]],
  menang: [HEBOH, ["Masya Allah, luar biasa! Tiga bintang!", "Yeay! Sempurna! Kamu hebat!", "Hore! Semua bintang jadi milikmu!"]],
  selesai: [RIANG, ["Alhamdulillah, bagus! Ayo tambah bintangnya!", "Hore, selesai! Main lagi, yuk!"]],
  gagal: [HANGAT, ["Nggak apa-apa! Ayo coba sekali lagi, insya Allah bisa!", "Hampir berhasil! Yuk, ulangi lagi!"]],
  naik: [HEBOH, ["Selamat! Kamu naik tingkat!"]],
  lagi: [RIANG, ["Ayo, main lagi!", "Lanjut! Semangat!"]],
  surah: [RIANG, ["Masya Allah, satu ayat selesai!", "Hafalanmu makin kuat!", "Masya Allah, lancar sekali!"]],
};
const BENDA = ["apel", "pisang", "jeruk", "stroberi", "semangka", "bintang", "balon", "ikan"], HEWAN = ["gajah", "lebah", "semut", "laba-laba", "sapi", "unta", "burung", "kuda", "ikan", "serigala", "katak", "ular"];
const TETAP = ["Mau main apa?", "Cari huruf yang sama.", "Ikuti hurufnya dengan jari.", "Ini bayangan apa?", "Buka dua kartu yang sama.", "Pilih surah, lalu dengarkan.", "Sama.", "Hebat, semua ketemu.", "Hebat, hurufnya jadi.", "Alhamdulillah, selesai.",
  "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", ...BENDA.map(b => `Ada berapa ${b}?`), ...HEWAN.map(h => `Mana ${h}?`),
  // Main bergambar: balon, warna, pola, yang beda; nama pilihan permainan
  ...NAMA_WARNA.map(w => `Pecahkan balon ${w}!`), "Mana yang beda?", "Mana yang paling banyak?", "Mana yang paling besar?", "Mana yang paling kecil?", ...[...NAMA_WARNA, ...NAMA_BANGUN].map(x => x[0].toUpperCase() + x.slice(1) + "."),
  "Semua.", "Anak.", "Remaja.", "Dewasa.", "Giliran berikutnya!", "Waktunya habis! Hebat, kamu cepat sekali!"];
const HURUF_AR = /[\u0600-\u06FF]/;
export const daftar = () => {
  const l = []; for (const [k, [g, isi]] of Object.entries(SORAK)) isi.forEach((t, i) => l.push({ id: `${k}-${i}`, k, t, g }));
  TETAP.forEach(t => l.push({ id: sidikKata(t), k: "", t, g: RIANG }));
  for (const tm of Object.values(KUIS)) for (const lv of tm) for (const q of lv) if (q.t && !HURUF_AR.test(q.t)) l.push({ id: sidikKata(q.t), k: "", t: q.t, tanya: q.k === "b" ? " Benar, atau salah?" : "" });
  ucapanPandu().forEach(t => l.push({ id: sidikKata(t), k: "", t, g: HANGAT, v: PANDU, laju: 1.04 })); // lebah pemandu di Petualangan (v11.1: suara lebih ceria)
  ucapanTokoh().forEach(([s, t]) => l.push({ id: idTokoh(s, t), k: "", t, v: TOKOH[s][1], laju: s === "narator" ? 1 : 1.03, cadang: ["ibu", "kakak", "nenek"].includes(s) ? "Leda" : "Puck" })); // v11.1 dialog cerita, satu suara per tokoh
  kalimatAnak().forEach(t => l.push({ id: sidikKata(t), k: "", t, g: RIANG }));
  kataInggris().forEach(t => l.push({ id: sidikKata("en " + t), k: "", t, en: 1 })); // dibacakan suara berbahasa Inggris
  return [...new Map(l.map(x => [x.id, x])).values()];
};
