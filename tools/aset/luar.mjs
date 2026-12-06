// v5.96: data besar yang jarang dipakai (kamus bahasa, gambar poster, latar rapor & surat) dikeluarkan dari bundel utama
// menjadi berkas JSON terpisah bernama versi (dist/aset/<nama>.json?v=<hash isi>) → dimuat hanya saat dibutuhkan,
// disimpan permanen di HP oleh service worker, dan TIDAK ikut diunduh ulang setiap rilis (isinya jarang berubah).
// Dipanggil build.py; mencetak {nama: hash} untuk --define:__ASET_LUAR__.
import { buildSync } from "esbuild";
import fs from "fs";
import crypto from "crypto";
export const PAKET = {
  kamus: { "src/kamus.js": ["KAMUS"], "src/kamus2.js": ["KAMUS2"] },
  poster: { "src/poster_aset.js": ["ASET", "FONT_CSS"], "src/poster_arab.js": ["ARAB"] },
  rapor: { "src/rapor_assets.js": ["RP_BG"] },
  surat: { "src/surat_assets.js": ["SURAT_HEAD", "SURAT_FOOT"] },
};
fs.mkdirSync("dist/aset", { recursive: true });
const versi = {};
for (const [nama, berkas] of Object.entries(PAKET)) {
  const data = {};
  for (const [f, ekspor] of Object.entries(berkas)) {
    const kode = buildSync({ entryPoints: [f], bundle: true, format: "cjs", write: false, logLevel: "silent" }).outputFiles[0].text;
    const m = { exports: {} }; new Function("module", "exports", kode)(m, m.exports);
    for (const e of ekspor) { if (m.exports[e] === undefined) throw new Error(`${f} tidak mengekspor ${e}`); data[e] = m.exports[e]; }
  }
  const isi = JSON.stringify(data);
  versi[nama] = crypto.createHash("sha1").update(isi).digest("hex").slice(0, 10);
  fs.writeFileSync(`dist/aset/${nama}.json`, isi);
}
// gambar yang dipakai sebagai <img> (logo aplikasi, foto gedung Beranda): jadi berkas gambar biasa (bukan teks base64 di dalam kode)
export const GAMBAR = { logo: ["src/logo_app.js", "APP_LOGO"], hero: ["src/hero_aset.js", "HERO_GEDUNG"] };
const url = {};
for (const [nama, [f, e]] of Object.entries(GAMBAR)) {
  const kode = buildSync({ entryPoints: [f], bundle: true, format: "cjs", write: false, logLevel: "silent" }).outputFiles[0].text;
  const m = { exports: {} }; new Function("module", "exports", kode)(m, m.exports);
  const [kepala, b64] = String(m.exports[e]).split(","), ext = kepala.match(/image\/(\w+)/)[1].replace("jpeg", "jpg"), buf = Buffer.from(b64, "base64");
  fs.writeFileSync(`dist/aset/${nama}.${ext}`, buf);
  url[nama] = `aset/${nama}.${ext}?v=` + crypto.createHash("sha1").update(buf).digest("hex").slice(0, 10);
}
process.stdout.write(JSON.stringify({ luar: versi, url }));
