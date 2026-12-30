// Acuan ebook Info Pondok: hasil src/dok_ebook.js untuk PDF contoh (isi fiktif) → test/acuan_ebook.json.
// Dijalankan saat kode ebook web berubah, bukan di CI: npm ci, lalu node flutter_app/uji/acuan_ebook.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const akar = path.resolve(import.meta.dirname, "../.."), { build } = createRequire(path.join(akar, "package.json"))("esbuild");
const hasil = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ebook")), "e.mjs");
const tiruan = { name: "tiruan", setup(b) {
  b.onResolve({ filter: /^\.\/(berkas|ai)\.js$/ }, a => ({ path: a.path, namespace: "tiruan" }));
  b.onLoad({ filter: /.*/, namespace: "tiruan" }, a => ({ contents: a.path.includes("ai") ? "export const tanyaAI = 0;" : "export const muatPDF = async () => globalThis.__pdf, keBase64 = 0, bacaBerkas = 0;" }));
} };
await build({ entryPoints: [path.join(akar, "src/dok_ebook.js")], bundle: true, format: "esm", outfile: hasil, plugins: [tiruan], logLevel: "error" });
await import("./cetak/tambal.js");
globalThis.DOMMatrix ??= class {}; globalThis.Path2D ??= class {}; globalThis.ImageData ??= class {};
globalThis.pdfjsWorker = await import(pathToFileURL(path.join(akar, "vendor/pdf.worker.min.mjs")));
globalThis.__pdf = await import(pathToFileURL(path.join(akar, "vendor/pdf.min.mjs")));
const e = await import(pathToFileURL(hasil)), baca = async n => { const { teks, kurang } = await e.teksPdf(new Uint8Array(fs.readFileSync(path.join(akar, "test/contoh/dokumen", n))), { ai: false }); return { teks, kurang }; };
const adart = await baca("AD_ART_Contoh.pdf"), pindai = await baca("Pindai.pdf");
const lain = "TATA TERTIB\nSantri datang tepat waktu\nuntuk sholat berjamaah.\n\n1. Rapi\n(2) Bersih\na) Tertib\n- Disiplin\nSanksi:\nTeguran lisan\n# Penutup\nBAB II\nHAK DAN KEWAJIBAN\nPasal 3: Kehadiran\nSetiap santri hadir.";
const susun = t => { const blok = e.susunBlok(t); return { teks: t, blok: blok.map(b => [b[0], b[1], b[2] || ""]), daftar: e.daftarIsi(blok).map(x => [x.i, x.t, x.s, x.utama]) }; };
fs.writeFileSync(path.join(akar, "flutter_app/test/acuan_ebook.json"), JSON.stringify({ pdf: adart, pindai, susun: [susun(adart.teks), susun(lain)], bagi: [400, 1500, 60000].map(n => [n, e.bagiIsi(adart.teks, n)]) }));
console.log("huruf", adart.teks.length, "bagian", e.susunBlok(adart.teks).length, "pindai kurang", pindai.kurang);
