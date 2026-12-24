// v8.67 Paket kitab hadits, terpisah dari paket "kitab" karena besar (Riyadhus Shalihin lengkap): pembaru satu paket tidak mengunduh ulang yang lain.
import { BULUGH } from "./kitab_bulugh.js"; // v8.57
import { RIYADH } from "./kitab_riyadh.js"; // v8.58
import { JAJAR_HADITS } from "./jajar_hadits.js"; // v8.74 titik potong paragraf Arab ↔ terjemah (tools/kitab/jajar.mjs)
import { UMDAH } from "./kitab_umdah.js";
window.__P_hadits = { bulugh: BULUGH, riyadh: RIYADH, umdah: UMDAH, jajar: JAJAR_HADITS };
