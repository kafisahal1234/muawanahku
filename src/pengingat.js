// v9.42 (keputusan pengguna): setiap jawaban agama diberi pengingat bukan fatwa. v9.49: kalimatnya dipilih pengguna
// sendiri (jangan membuat ragu; jangan pakai "berwenang", "ahli", atau "makin mantap"). Satu teks untuk layar,
// WhatsApp, Salin, PDF, dan Asisten AI: ubah di sini saja.
export const PENGINGAT = {
  judul: "Untuk diketahui",
  isi: "Jawaban ini disusun dari kitab dengan bantuan AI, dan dalilnya dapat Anda periksa langsung. Ini bukan fatwa. Jika ada yang keliru atau belum jelas, silakan tanyakan kepada orang yang lebih paham, seperti guru, ustadz, ulama, atau kiai yang Anda percaya. Semoga bermanfaat.",
  tanpaKitab: "Jawaban ini disusun dengan bantuan AI dan tidak merujuk kitab di aplikasi. Ini bukan fatwa. Jika ada yang keliru atau belum jelas, silakan tanyakan kepada orang yang lebih paham, seperti guru, ustadz, ulama, atau kiai yang Anda percaya. Semoga bermanfaat.",
  singkat: "Bukan fatwa. Jika ada yang keliru atau belum jelas, silakan tanyakan kepada orang yang lebih paham.",
};
// jawaban tanpa rujukan kitab tidak boleh disebut "disusun dari kitab"
export const isiPengingat = sumber => (sumber && !sumber.length ? PENGINGAT.tanpaKitab : PENGINGAT.isi);
// pesan minta dicek: pengguna sendiri yang memilih kontaknya di WhatsApp
export const mintaCek = teks => `Assalamu'alaikum. Mohon dicek, apakah jawaban dari aplikasi ini sudah benar?\n\n${teks}`;
