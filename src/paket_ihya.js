// Paket Ihya' Ulumiddin, terpisah dari paket "kitab" karena besar dan terus bertambah.
import { IHYA } from "./kitab_ihya.js"; // v8.60
import { JAJAR_IHYA } from "./jajar_ihya.js"; // titik potong paragraf (tools/kitab/jajar.mjs)
window.__P_ihya = { ihya: IHYA, jajar: JAJAR_IHYA };
