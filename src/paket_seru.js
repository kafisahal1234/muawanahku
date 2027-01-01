// Permainan bergerak Games Islami (src/seru/): dimuat saat dibuka supaya aplikasi tetap ringan
import { pasang } from "./seru/mesin.js";
import Lari from "./seru/lari.js";
import Ketapel from "./seru/ketapel.js";
import Gelembung from "./seru/gelembung.js";
import Menara from "./seru/menara.js";
window.__P_seru = { pasang, G: { lari: Lari, ketapel: Ketapel, gelembung: Gelembung, menara: Menara } };
