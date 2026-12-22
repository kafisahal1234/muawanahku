// v8.67 Paket kitab hadits, terpisah dari paket "kitab" karena besar (Riyadhus Shalihin lengkap): pembaru satu paket tidak mengunduh ulang yang lain.
import { BULUGH } from "./kitab_bulugh.js"; // v8.57
import { RIYADH } from "./kitab_riyadh.js"; // v8.58
window.__P_hadits = { bulugh: BULUGH, riyadh: RIYADH };
