// v9.49 soal dan gambar kuis dipisah dari paket harian supaya Beranda tetap ringan
import { KUIS } from "./kuis_soal.js"; // soal kuis bertingkat (tools/kuis)
import { SOAL, PASANG, KB, BANK_KUIS } from "./kuis_bank.js"; // soal dari bank tanya jawab bersumber kitab (tools/kuis/rakit_bank.mjs)
import { GAMBAR } from "./gambar_anak.js"; // gambar permainan anak
window.__P_kuis = { kuis: KUIS, bank: { soal: SOAL, pasang: PASANG, kitab: KB, tema: BANK_KUIS }, gambar: GAMBAR };
