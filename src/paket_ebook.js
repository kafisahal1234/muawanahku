// v10.1 paket "ebook": bacaan yang menggantikan PDF Tajwid & Iqro' (dimuat saat dibuka, tersimpan di HP)
import dasar from "./ebook_dasar.js";
import tilawah from "./ebook_tilawah.js";
import huruf, { SIFAT } from "./ebook_huruf.js";
import { mengajar, konsep } from "./ebook_iqro.js";
import { LATIH } from "./ebook_latihan.js";
window.__P_ebook = { buku: { dasar, tilawah, huruf, mengajar, konsep }, SIFAT, LATIH };
