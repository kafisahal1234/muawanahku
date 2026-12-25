// v8.41 Paket kitab (dimuat saat dibutuhkan): Safinatun Najah (Fiqih) + v8.43 Muqaddimah Al-Jazariyah (Tajwid).
import { SAFINAH } from "./kitab_safinah.js";
import { JAZARIYAH } from "./kitab_jazariyah.js";
import { TUHFAH } from "./kitab_tuhfah.js"; // v19.10
import { ABISYUJA } from "./kitab_abisyuja.js"; // v8.48
import { TALIM } from "./kitab_talim.js"; // v8.49
import { JALALAIN } from "./kitab_jalalain.js"; // v8.54
import { FATHULQARIB } from "./kitab_fathulqarib.js"; // v8.56
// Bulughul Maram & Riyadhus Shalihin: paket "hadits" (src/paket_hadits.js, v8.67)
// Ihya' Ulumiddin: paket "ihya" (src/paket_ihya.js)
import { KASYIFAH } from "./kitab_kasyifah.js"; // v8.62
import { TIBYAN } from "./kitab_tibyan.js"; // v8.61
import { AQIDATULAWAM } from "./kitab_aqidah.js"; // v9.52
import { BAIQUNIYAH } from "./kitab_baiquniyah.js";
import { WARAQAT } from "./kitab_waraqat.js";
import { NUKHBAH } from "./kitab_nukhbah.js";
import { AJURUMIYAH } from "./kitab_ajurumiyah.js";
import { TASHRIF } from "./kitab_tashrif.js";
import { AYYUHALWALAD } from "./kitab_ayyuhal.js";
import { HIKAM } from "./kitab_hikam.js";
import { HIDAYAH } from "./kitab_hidayah.js";
import { NASHAIH } from "./kitab_nashaih.js";
import { LUBB } from "./kitab_lubb.js";
import { FUTUHAT } from "./kitab_futuhat.js";
import { ADAB } from "./kitab_adabdunya.js";
import { NAWABIGH } from "./kitab_nawabigh.js";
import { MINHAJUL } from "./kitab_minhajul.js";
import { BANK } from "./bank/semua.js"; // v8.61 tanya jawab
import { JAJAR_KITAB } from "./jajar_kitab.js"; // v8.74
import { SOAL_KITAB } from "./soal_kitab.js"; // v9.23 kuis tiap bab (tools/kuis/rakit_kitab.mjs)
window.__P_kitab = { safinah: SAFINAH, jazariyah: JAZARIYAH, tuhfah: TUHFAH, abisyuja: ABISYUJA, talim: TALIM, jalalain: JALALAIN, fathulqarib: FATHULQARIB, kasyifah: KASYIFAH, tibyan: TIBYAN, aqidah: AQIDATULAWAM, baiquniyah: BAIQUNIYAH, waraqat: WARAQAT, nukhbah: NUKHBAH, ajurumiyah: AJURUMIYAH, tashrif: TASHRIF, ayyuhal: AYYUHALWALAD, hikam: HIKAM, hidayah: HIDAYAH, nashaih: NASHAIH, futuhat: FUTUHAT, lubb: LUBB, adabdunya: ADAB, nawabigh: NAWABIGH, minhajul: MINHAJUL, bank: BANK, jajar: JAJAR_KITAB, soal: SOAL_KITAB };
