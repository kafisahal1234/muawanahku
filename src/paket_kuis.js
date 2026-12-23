// v9.49 soal dan gambar kuis dipisah dari paket harian supaya Beranda tetap ringan
import { KUIS } from "./kuis_soal.js"; // soal kuis bertingkat (tools/kuis)
import { GAMBAR } from "./gambar_anak.js"; // gambar permainan anak
window.__P_kuis = { kuis: KUIS, gambar: GAMBAR };
