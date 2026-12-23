// Periksa bank tanya jawab (src/bank/*): id unik, bab dikenal, dan setiap penunjuk dasar benar-benar ada di kitabnya.
// Pakai: node tools/bank/cek.mjs [--panjang]
import fs from "fs";
import { fileURLToPath } from "url";
const AKAR = fileURLToPath(new URL("../../", import.meta.url));
const { BANK, RINCI } = await import(AKAR + "src/bank/semua.js");
const { KITAB_BANK, dasarBank } = await import(AKAR + "src/bank_tanya.js");
const { halamanDari } = await import(AKAR + "src/maktabah_isi.js");
const { KITAB } = await import(AKAR + "src/maktabah_data.js");
const { BAB_FQ } = await import(AKAR + "src/fiqih_peta.js");
for (const g of ["hadits", "kitab", "ihya"]) globalThis["__P_" + g] = { jajar: (await import(`${AKAR}src/jajar_${g}.js`))["JAJAR_" + g.toUpperCase()] };   // titik potong paragraf, sama dengan di aplikasi
const HAL = {};
for (const [kode, k] of Object.entries(KITAB_BANK)) {
  const d = k === "arbain" ? JSON.parse(fs.readFileSync(AKAR + "aset_dzikir/dzikir.json")) : (await import(`${AKAR}src/kitab_${k}.js`))[k.toUpperCase()];
  HAL[kode] = halamanDari(KITAB.find(m => m.k === k), d);
}
let galat = 0; const lapor = (id, x) => { galat++; console.log("✗", id, x); };
const id = new Set(), hitung = {}, panjang = process.argv.includes("--panjang");
for (const e of BANK) {
  if (id.has(e.id)) lapor(e.id, "id kembar"); id.add(e.id);
  if (!BAB_FQ.some(b => b.id === e.bab)) lapor(e.id, "bab tidak dikenal: " + e.bab);
  if (!e.t || !e.ringkas || !e.sub || !(e.src?.length || e.indo?.length)) // tanpa pembahasan di kitab aplikasi → wajib ada keputusan lembaga resmi
    lapor(e.id, "kolom wajib kosong");
  if (typeof e.alias !== "string") lapor(e.id, "alias harus teks dipisah |");
  if (JSON.stringify(e).includes("@@")) lapor(e.id, "masih ada tanda @@");
  for (const [j, isi] of e.poin || []) if (typeof j !== "string" || !Array.isArray(isi)) lapor(e.id, "poin salah bentuk");
  for (const s of e.src || []) {
    const d = HAL[s[0]] && dasarBank(s, HAL[s[0]]);
    if (!d) lapor(e.id, "dasar tidak ketemu: " + JSON.stringify(s));
    else if (panjang && d.ar && d.ar.split(/\s+/).length > 90) console.log("~", e.id, s[0], s[1], d.ar.split(/\s+/).length, "kata Arab");
  }
  hitung[e.bab] = (hitung[e.bab] || 0) + 1;
}
for (const r of Object.keys(RINCI)) if (!id.has(r)) lapor(r, "rincian tanpa soal");
console.log(BANK.length, "tanya jawab", hitung, "GALAT", galat);
process.exit(galat ? 1 : 0);
