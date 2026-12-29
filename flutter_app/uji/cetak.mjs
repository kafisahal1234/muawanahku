// Menyatukan kode lembar cetak web menjadi satu folder halaman untuk aplikasi HP (hp/cetak): diunduh HP saat lembar pertama kali dibuka.
// Memakai paket yang sama dengan situs (package.json). Dipanggil oleh uji/isi.mjs.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const akar = path.resolve(import.meta.dirname, "../..");
const ganti = (s, a, b) => { if (!s.includes(a)) throw new Error("cetak: kode web berubah, tidak ada: " + a); return s.replace(a, b); };
const sulih = {
  "laporan_ananda.js": s => ganti(s, "\nfunction halaman(", "\nexport function halaman("),
  "pdf.js": s => ganti(s, '"vendor/pdfkit.js"', '"pdfkit.js"'),
  "word.js": s => ganti(s, '"vendor/docxkit.js"', '"docxkit.js"'),
};
export async function cetak() {
  const minta = createRequire(path.join(akar, "package.json"));
  let esbuild;
  try { esbuild = minta("esbuild"); } catch (e) {
    if (!process.env.CI) return null; // di luar GitHub Actions: paket situs tidak dipasang, berkas ini dilewati
    execSync("npm ci --no-audit --no-fund --ignore-scripts", { cwd: akar, stdio: "ignore" }); esbuild = minta("esbuild");
  }
  const berkas = {}, dasar = { bundle: true, minify: true, format: "iife", charset: "utf8", target: "es2019", write: false, logLevel: "error", absWorkingDir: akar };
  const buat = async (nama, asal, lain = {}) => { const r = await esbuild.build({ ...dasar, entryPoints: [path.join(akar, asal)], ...lain }); berkas[nama] = r.outputFiles[0].text; };
  await buat("isi.js", "flutter_app/uji/cetak/masuk.js", {
    define: { __PAKET__: JSON.stringify({ dok: "dok.js", poster: "poster.js" }), __BUILD__: '"hp"', __ASETV__: '""', __SUARAV__: '""', __ADEGANV__: '""' },
    plugins: [{ name: "sulih", setup(b) { b.onLoad({ filter: /[\\/]src[\\/](laporan_ananda|pdf|word)\.js$/ }, a => ({ contents: sulih[path.basename(a.path)](fs.readFileSync(a.path, "utf8")), loader: "js" })); } }],
  });
  await buat("dok.js", "src/paket_dok.js");
  await buat("poster.js", "src/paket_poster.js");
  await buat("pdfkit.js", "src/pdfkit_entry.js", { external: ["canvg", "dompurify", "html2canvas"] });
  await buat("docxkit.js", "src/docx_entry.js");
  berkas["index.html"] = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5"><style>html,body{margin:0;background:#E9ECEF}#bingkai{margin:12px auto;overflow:hidden}#lembar{width:794px;height:1123px;border:0;display:block;transform-origin:0 0;background:#E9ECEF}</style></head><body><div id="bingkai"><iframe id="lembar" title="Pratinjau"></iframe></div><script src="isi.js"></script></body></html>`;
  return { v: crypto.createHash("sha1").update(JSON.stringify(berkas)).digest("hex").slice(0, 12), berkas };
}
