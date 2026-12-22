// v8.41 Paket kitab (dimuat saat dibutuhkan): Safinatun Najah (Fiqih) + v8.43 Muqaddimah Al-Jazariyah (Tajwid).
import { SAFINAH } from "./kitab_safinah.js";
import { JAZARIYAH } from "./kitab_jazariyah.js";
import { ABISYUJA } from "./kitab_abisyuja.js"; // v8.48
import { TALIM } from "./kitab_talim.js"; // v8.49
import { JALALAIN } from "./kitab_jalalain.js"; // v8.54
import { FATHULQARIB } from "./kitab_fathulqarib.js"; // v8.56
// Bulughul Maram & Riyadhus Shalihin: paket "hadits" (src/paket_hadits.js, v8.67)
import { IHYA } from "./kitab_ihya.js"; // v8.60
import { KASYIFAH } from "./kitab_kasyifah.js"; // v8.62
import { TIBYAN } from "./kitab_tibyan.js"; // v8.61
import { BANK } from "./bank/semua.js"; // v8.61 tanya jawab
import { JAJAR_KITAB } from "./jajar_kitab.js"; // v8.74
window.__P_kitab = { safinah: SAFINAH, jazariyah: JAZARIYAH, abisyuja: ABISYUJA, talim: TALIM, jalalain: JALALAIN, fathulqarib: FATHULQARIB, ihya: IHYA, kasyifah: KASYIFAH, tibyan: TIBYAN, bank: BANK, jajar: JAJAR_KITAB };
