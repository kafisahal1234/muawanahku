// Acuan pembaca berkas silabus: hasil web (src/silabus_berkas.js dan src/silabus_baca.js) untuk contoh fiktif di test/contoh/silabus,
// dibandingkan dengan aplikasi HP oleh test/silabus_berkas_test.dart. Perlu jsdom dan esbuild.
// Jalankan: node uji/acuan_silabus.mjs [folder modul berisi jsdom] [folder contoh] [berkas hasil]
import { readFileSync, writeFileSync, readdirSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const DIR = dirname(fileURLToPath(import.meta.url)), AKAR = resolve(DIR, "../.."), modul = resolve(process.argv[2] || AKAR), contoh = resolve(process.argv[3] || join(AKAR, "test/contoh/silabus")), hasil = resolve(process.argv[4] || join(DIR, "../test/acuan_silabus.json"));
const { JSDOM } = createRequire(join(modul, "x.js"))("jsdom"), { build } = createRequire(join(AKAR, "x.js"))("esbuild");
const dom = new JSDOM("<!doctype html><body></body>", { url: "https://contoh.uji/" }), w = dom.window;
Object.assign(globalThis, { window: globalThis, document: w.document, DOMParser: w.DOMParser, localStorage: w.localStorage, location: w.location, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, history: w.history, HTMLElement: w.HTMLElement });
if (!globalThis.DOMMatrix) globalThis.DOMMatrix = class { constructor() { Object.assign(this, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); } };
// fungsi JavaScript baru yang dipakai pdf.js dan belum ada di Node ini
Promise.try ??= (f, ...a) => new Promise(r => r(f(...a)));
Uint8Array.prototype.toHex ??= function () { return Buffer.from(this).toString("hex"); };
Uint8Array.prototype.toBase64 ??= function () { return Buffer.from(this).toString("base64"); };
Uint8Array.fromBase64 ??= t => new Uint8Array(Buffer.from(t, "base64"));
Map.prototype.getOrInsertComputed ??= function (k, f) { if (!this.has(k)) this.set(k, f(k)); return this.get(k); };
Map.prototype.getOrInsert ??= function (k, v) { if (!this.has(k)) this.set(k, v); return this.get(k); };
Math.sumPrecise ??= l => { let n = 0; for (const x of l) n += x; return n; };
if (!globalThis.Path2D) globalThis.Path2D = class {};
const V = f => pathToFileURL(join(AKAR, "vendor", f)).href;
globalThis.mammoth = createRequire(import.meta.url)(join(AKAR, "vendor/mammoth.browser.min.js"));
const ganti = { name: "vendor", setup(b) { b.onLoad({ filter: /src[\\/]berkas\.js$/ }, a => ({ contents: readFileSync(a.path, "utf8").replace(/const urlLokal = .*/, `const urlLokal = p => ${JSON.stringify(V(""))} + "/" + p.replace("vendor/", "");`).replace('import { imp } from "./cloud.js";', "const imp = u => import(u);"), loader: "js" })); } };
const OUT = join(modul, ".acuan_silabus.mjs");
await build({ stdin: { contents: `export { bacaSilabus } from "./src/silabus_berkas.js"; export * from "./src/silabus_baca.js";`, resolveDir: AKAR, loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, plugins: [ganti], define: { __PAKET__: "{}", __BUILD__: '"uji"', __ASETV__: '"uji"', __SUARAV__: '"uji"', __ADEGANV__: '"uji"', __MUKA__: "{}" }, logLevel: "error" });
const M = await import(pathToFileURL(OUT).href), keluar = {};
// sel gabungan = objek yang sama, jadi petaknya ditulis sebagai nomor sel
const petak = b => { if (b.jenis === "teks") return b; const sel = [], no = new Map(); const g = b.baris.map(r => r.map(s => { if (!s) return -1; if (!no.has(s)) { no.set(s, sel.length); sel.push(s.t); } return no.get(s); })); return { ...b, baris: g, sel }; };
for (const f of readdirSync(contoh).filter(f => /\.(docx?|xlsx|pdf|csv|tsv|txt)$/.test(f)).sort()) {
  const isi = readFileSync(join(contoh, f)), berkas = { name: f, size: isi.length, type: "", arrayBuffer: async () => new Uint8Array(isi).buffer, text: async () => isi.toString("utf8") };
  try {
    const b = await M.bacaSilabus(berkas), h = M.bacaBlok(b.blok), o = { sebagian: b.sebagian, terpotong: b.terpotong, blok: b.blok.map(petak), jenis: h.jenis, mapel: h.mapel, kelas: h.kelas, smt: h.smt };
    o.bagian = h.bagian.map(x => ({ id: x.id, nama: x.nama, judul: x.judul, peta: x.peta, kolom: x.kolom, awal: x.awal, tingkat: x.tingkat }));
    o.susun = [["7", { smt: "genap" }], ["8", { smt: "ganjil", jpPer: 2, pecah: true, pekan: "otomatis" }], ["9A", { jpPer: 1, tingkat: 1 }], ["7", { jpPer: -1, smt: "semua", pecahBaris: [0, 2] }]].map(([kelas, x]) => { const pakai = M.pilihAwal(h, kelas); return { kelas, opsi: x, pakai, hasil: M.susunMateriBerkas(h, { pakai, jumlahPekan: 25, ...x }) }; });
    keluar[f] = o;
  } catch (e) { keluar[f] = e.saran ? { galat: e.message, saran: e.saran } : { rusak: String((e && e.stack) || e).slice(0, 400) }; }
}
writeFileSync(hasil, JSON.stringify(keluar) + "\n");
for (const [f, o] of Object.entries(keluar)) console.log(f.padEnd(24), o.galat || o.rusak || `${o.blok.length} blok, ${o.susun[0].hasil.butir.length} materi`);
process.exit(0);
