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
globalThis.window = globalThis; globalThis.__ASETV__ = "x"; globalThis.__PAKET__ = {}; // pengganti lingkungan aplikasi
globalThis.document = { hidden: true, addEventListener() { }, documentElement: { classList: { add() { }, remove() { } } } }; globalThis.localStorage = { getItem() { return null; }, setItem() { } };
for (const p of ["kitab", "hadits", "ihya"]) await import(`${AKAR}src/paket_${p}.js`); // paket yang sama dengan di aplikasi, termasuk titik potong paragrafnya
const SEMUA = { ...window.__P_kitab, ...window.__P_hadits, ...window.__P_ihya }, baca = f => JSON.parse(fs.readFileSync(AKAR + f));
const HAL = {};
for (const [kode, k] of Object.entries(KITAB_BANK)) { const m = KITAB.find(x => x.k === k); HAL[kode] = halamanDari(m, m.src === "arbain" ? baca("aset_dzikir/dzikir.json") : m.src === "teks" ? baca(`aset_kitab/${m.teks}.json`) : SEMUA[k]); }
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
const { PADANAN } = await import(AKAR + "src/bank/padanan.js");
for (const p of Object.keys(PADANAN)) if (!id.has(p)) lapor(p, "padanan tanpa soal");
const { LUAS } = await import(AKAR + "src/bank/luas.js"); // keterangan dari kitab lain
for (const [i, l] of Object.entries(LUAS)) { if (!id.has(i)) lapor(i, "keterangan kitab lain tanpa soal");
  const m = BANK.find(e => e.id === i) || {}, pokok = (m.src || []).map(s => HAL[s[0]] && dasarBank(s, HAL[s[0]])).filter(Boolean).map(d => `${d.k}|${d.n}|${d.tr}`);
  for (const s of l) { const d = HAL[s[0]] && dasarBank(s, HAL[s[0]]); if (!d) lapor(i, "keterangan kitab lain tidak ketemu: " + JSON.stringify(s)); else if (pokok.includes(`${d.k}|${d.n}|${d.tr}`)) lapor(i, "keterangan kitab lain sama dengan dasarnya: " + JSON.stringify(s)); else if (panjang) console.log("≈", i, "·", m.t, "·", s[0], s[1], "·", d.tr); } }
console.log(BANK.length, "tanya jawab", hitung, "GALAT", galat);
process.exit(galat ? 1 : 0);
