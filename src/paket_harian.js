import { HARIAN } from "./harian_data.js";
import { KUIS } from "./kuis_soal.js"; // v8.92 soal kuis bertingkat (tools/kuis)
window.__P_harian = { ...HARIAN, kuis: KUIS };
