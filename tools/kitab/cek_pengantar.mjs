// Periksa warna sampul per bidang dan src/pengantar_kitab.js: tiap kitab punya pengantar, halaman rujukan ada, dan kutipan sama persis dengan terjemah di halaman itu.
// Pakai: node tools/kitab/cek_pengantar.mjs → harus "SALAH 0".
import fs from "fs";
import { fileURLToPath } from "url";
const AKAR = fileURLToPath(new URL("../../", import.meta.url));
const { PENGANTAR } = await import(AKAR + "src/pengantar_kitab.js"), { KITAB, FAN } = await import(AKAR + "src/maktabah_data.js"), { halamanDari } = await import(AKAR + "src/maktabah_isi.js");
let salah = 0; const lapor = (k, x) => { salah++; console.log("✗", k, x); };
const baca = async m => {
  if (m.src === "arbain") return JSON.parse(fs.readFileSync(AKAR + "aset_dzikir/dzikir.json"));
  if (m.src === "teks") return JSON.parse(fs.readFileSync(`${AKAR}aset_kitab/${m.teks}.json`));
  return Object.values(await import(`${AKAR}src/kitab_${m.k}.js`)).find(x => x && (x.bagian || x.fasal));
};
for (const f of FAN) if (!/^#[0-9A-F]{6}$/i.test(f.w || "")) lapor(f.id, "bidang belum punya warna sampul");
for (const m of KITAB) {
  if (m.w) lapor(m.k, "warna kitab ikut bidangnya, jangan ditulis per kitab");
  if (!["paket", "arbain", "teks"].includes(m.src)) continue;
  const g = PENGANTAR[m.k]; if (!g || !g.a) { lapor(m.k, "belum ada pengantar"); continue; }
  if (/[—–]|disusun tim|berwenang/.test(g.a + (g.b || ""))) lapor(m.k, "ada kata atau tanda yang tidak dipakai");
  if (!g.b) continue;
  const hal = halamanDari(m, await baca(m)), h = g.jns ? hal.find(x => x.jns === g.jns) : hal.find(x => x.n === g.n);
  if (!h) { lapor(m.k, "halaman rujukan tidak ada"); continue; }
  if (g.q && !h.blok.some(b => (b.tr || "").includes(g.q))) lapor(m.k, "kutipan tidak sama dengan terjemah: " + g.q);
}
for (const k of Object.keys(PENGANTAR)) if (!KITAB.some(m => m.k === k)) lapor(k, "kitab tidak dikenal");
console.log("PENGANTAR", Object.keys(PENGANTAR).length, "SALAH", salah);
