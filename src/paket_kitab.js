// v8.41 Paket kitab (dimuat saat dibutuhkan): Safinatun Najah (Fiqih) + v8.43 Muqaddimah Al-Jazariyah (Tajwid).
import { SAFINAH } from "./kitab_safinah.js";
import { JAZARIYAH } from "./kitab_jazariyah.js";
import { ABISYUJA } from "./kitab_abisyuja.js"; // v8.48
import { TALIM } from "./kitab_talim.js"; // v8.49
import { JALALAIN } from "./kitab_jalalain.js"; // v8.54
import { FATHULQARIB } from "./kitab_fathulqarib.js"; // v8.56
import { BULUGH } from "./kitab_bulugh.js"; // v8.57
import { RIYADH } from "./kitab_riyadh.js"; // v8.58
import { TIBYAN } from "./kitab_tibyan.js"; // v8.60
import { BANK } from "./bank/semua.js"; // v8.60 tanya jawab
window.__P_kitab = { safinah: SAFINAH, jazariyah: JAZARIYAH, abisyuja: ABISYUJA, talim: TALIM, jalalain: JALALAIN, fathulqarib: FATHULQARIB, bulugh: BULUGH, riyadh: RIYADH, tibyan: TIBYAN, bank: BANK };
