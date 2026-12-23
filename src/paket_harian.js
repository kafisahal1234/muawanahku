import { HARIAN } from "./harian_data.js";
import { KUIS } from "./kuis_soal.js"; // v8.92 soal kuis bertingkat (tools/kuis)
import { GAMBAR } from "./gambar_anak.js"; // v9.30 gambar permainan balita
window.__P_harian = { ...HARIAN, kuis: KUIS, gambar: GAMBAR };
