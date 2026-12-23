// v9.42 (keputusan pengguna): setiap jawaban agama selalu diberi pengingat bahwa itu bukan fatwa, bisa keliru,
// dan perlu dikonsultasikan. Satu teks untuk layar, WhatsApp, Salin, PDF, dan Asisten AI: ubah di sini saja.
export const PENGINGAT = {
  judul: "Bukan fatwa",
  isi: "Jawaban ini disusun dengan bantuan AI dari kitab, jadi bisa saja keliru. Sebelum diamalkan, cek kembali kitabnya dan konsultasikan kepada yang berwenang.",
  singkat: "Bukan fatwa. Bisa keliru, konsultasikan kepada yang berwenang.",
};
// pesan minta dicek: pengguna sendiri yang memilih kontaknya di WhatsApp
export const mintaCek = teks => `Assalamu'alaikum. Mohon dicek, apakah jawaban dari aplikasi ini sudah benar?\n\n${teks}`;
