// v9.42 (keputusan pengguna): setiap jawaban agama diberi pengingat bahwa itu bukan fatwa, bisa keliru, dan perlu
// dikonsultasikan. v9.49: nadanya memantapkan, jangan sampai pengguna jadi ragu. Satu teks untuk layar, WhatsApp,
// Salin, PDF, dan Asisten AI: ubah di sini saja.
export const PENGINGAT = {
  judul: "Untuk diketahui",
  isi: "Jawaban ini disusun dari kitab dengan bantuan AI, dan dalilnya bisa Anda cek langsung. Agar makin mantap, tanyakan juga kepada ahlinya, sebab ini bukan fatwa dan bisa saja ada yang keliru.",
  tanpaKitab: "Jawaban ini disusun dengan bantuan AI tanpa rujukan kitab di aplikasi. Agar mantap, tanyakan kepada ahlinya, sebab ini bukan fatwa dan bisa saja ada yang keliru.",
  singkat: "Agar makin mantap, tanyakan kepada ahlinya. Bukan fatwa, bisa saja keliru.",
};
// jawaban tanpa rujukan kitab tidak boleh disebut "disusun dari kitab"
export const isiPengingat = sumber => (sumber && !sumber.length ? PENGINGAT.tanpaKitab : PENGINGAT.isi);
// pesan minta dicek: pengguna sendiri yang memilih kontaknya di WhatsApp
export const mintaCek = teks => `Assalamu'alaikum. Mohon dicek, apakah jawaban dari aplikasi ini sudah benar?\n\n${teks}`;
