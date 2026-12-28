// Mencetak isi kitab per satuan aplikasi (fasal/bab) sebagai JSON, untuk rakit.py
import { halamanDari } from "../../../src/maktabah_isi.js";
import { kitabById } from "../../../src/maktabah_data.js";
const k = process.argv[2], d = (await import(`../../../src/kitab_${k}.js`))[k === "ayyuhal" ? "AYYUHALWALAD" : k.toUpperCase()];
console.log(JSON.stringify(halamanDari(kitabById(k), d).map(h => ({ n: h.n, judul: h.judul, blok: h.blok.map(b => ({ ar: b.ar, bait: b.bait, tr: b.tr })) }))));
