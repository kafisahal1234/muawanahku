// Menyatukan kode lembar cetak web menjadi paket halaman untuk aplikasi HP (hp/cetak*): diunduh HP saat lembar pertama kali dibuka.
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
  "huruf_kitab.js": s => ganti(s, 'url("huruf/${f}-${w}.woff2?v=${V}")', 'url("${globalThis.__HURUF[f + "-" + w] || "data:,"}")'),
  "quran.js": s => ganti(s, `url("quran/lpmq.woff2?v=' + __ASETV__ + '")`, `url("' + globalThis.__HURUF.lpmq + '")`),
};
const huruf = (...l) => `window.__HURUF=${JSON.stringify(Object.fromEntries(l.map(n => [n, "data:font/woff2;base64," + fs.readFileSync(path.join(akar, n === "lpmq" ? "aset_quran/lpmq.woff2" : `aset_huruf/${n}.woff2`)).toString("base64")])))};`;
const halaman = (...skrip) => `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5"><style>html,body{margin:0;background:#E9ECEF}#bingkai{margin:12px auto;overflow:hidden}#lembar{width:794px;height:1123px;border:0;display:block;transform-origin:0 0;background:#E9ECEF}.kartu{margin:40px 16px;padding:28px 20px;background:#fff;border-radius:22px;text-align:center;font-family:Montserrat,sans-serif;color:#17181A}.kartu i{display:inline-block;font-style:normal;font-weight:800;color:#fff;background:#A3262A;border-radius:12px;padding:16px 14px;margin-bottom:16px}.kartu b{display:block;font-size:18px;line-height:1.4}.kartu small{display:block;font-size:14px;margin-top:8px;color:#4F5966}</style></head><body><div id="bingkai"><iframe id="lembar" title="Pratinjau"></iframe></div>${skrip.map(x => `<script src="${x}"></script>`).join("")}</body></html>`;
export async function cetak() {
  const minta = createRequire(path.join(akar, "package.json"));
  let esbuild;
  try { esbuild = minta("esbuild"); } catch (e) {
    if (!process.env.CI) return null; // di luar GitHub Actions: paket situs tidak dipasang, berkas ini dilewati
    execSync("npm ci --no-audit --no-fund --ignore-scripts", { cwd: akar, stdio: "ignore" }); esbuild = minta("esbuild");
  }
  const dasar = { bundle: true, minify: true, format: "iife", charset: "utf8", target: "es2019", write: false, logLevel: "error", absWorkingDir: akar };
  const saring = new RegExp(`[\\\\/]src[\\\\/](${Object.keys(sulih).map(x => x.slice(0, -3)).join("|")})\\.js$`);
  const bundel = async (asal, lain = {}) => (await esbuild.build({ ...dasar, entryPoints: [path.join(akar, asal)], ...lain })).outputFiles[0].text;
  // dok_ebook.js di HP: PDF dari paket ini sendiri, tanpa AI
  const tiruan = { name: "tiruan", setup(b) {
    b.onResolve({ filter: /^\.\/(berkas|ai)\.js$/ }, a => /dok_ebook\.js$/.test(a.importer) ? { path: a.path, namespace: "tiruan" } : null);
    b.onLoad({ filter: /.*/, namespace: "tiruan" }, a => ({ loader: "js", contents: a.path.includes("ai") ? "export const tanyaAI = async () => { throw new Error('tanpa AI'); };" : "export const muatPDF = async () => globalThis.__pdfHp; export const keBase64 = () => ''; export const bacaBerkas = async () => { throw new Error('bukan di sini'); };" }));
  } };
  const adegan = path.join(akar, "aset_adegan"), muka = Object.fromEntries(fs.readdirSync(adegan).filter(n => /^muka_.*\.json$/.test(n)).sort().map(n => [n.slice(5, -5), JSON.parse(fs.readFileSync(path.join(adegan, n), "utf8"))])); // letak wajah, sama dengan build.py
  const layar = asal => bundel(asal, {
    define: { __PAKET__: JSON.stringify({ dok: "dok.js", poster: "poster.js", kuis: "kuis.js" }), __BUILD__: '"hp"', __ASETV__: '""', __SUARAV__: '""', __ADEGANV__: '""', __MUKA__: JSON.stringify(muka) },
    plugins: [{ name: "sulih", setup(b) { b.onLoad({ filter: saring }, a => ({ contents: sulih[path.basename(a.path)](fs.readFileSync(a.path, "utf8")), loader: "js" })); } }],
  });
  // tiap paket dibuka ke folder yang sama di HP; "cetak-pdf" dipakai bersama
  const paket = {
    "cetak-pdf": { "pdfkit.js": await bundel("src/pdfkit_entry.js", { external: ["canvg", "dompurify", "html2canvas"] }) },
    cetak: { "index.html": halaman("isi.js"), "isi.js": await layar("flutter_app/uji/cetak/masuk.js"), "dok.js": await bundel("src/paket_dok.js"), "poster.js": await bundel("src/paket_poster.js"), "docxkit.js": await bundel("src/docx_entry.js") },
    "cetak-jawab": { "jawab.html": halaman("huruf-jawab.js", "jawab.js"), "huruf-jawab.js": huruf("naskh-400", "naskh-700", "lpmq"), "jawab.js": await layar("flutter_app/uji/cetak/jawab.js") },
    // permainan bergerak: mesin web yang sama, gambarnya ikut di dalam paket
    seru: { "seru.html": `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body,#isi{margin:0;height:100%;overflow:hidden;background:#BFE3F2}#isi{position:relative}</style></head><body><div id="isi"></div><script src="gambar-seru.js"></script><script src="seru.js"></script></body></html>`, "gambar-seru.js": `window.__G=${JSON.stringify(Object.fromEntries(["main", "lari_adik", "lari_putri"].map(n => [n, "data:image/webp;base64," + fs.readFileSync(path.join(adegan, n + ".webp")).toString("base64")])))};`, "seru.js": await bundel("flutter_app/uji/seru/masuk.js") },
    "baca-pdf": { "baca.html": `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=6"><style>html,body{margin:0;background:#E9ECEF}.hal{background:#fff;margin:0 0 8px;width:100%;overflow:hidden}.hal canvas{display:block;width:100%;height:auto}</style></head><body><div id="halaman"></div><script src="baca.js"></script></body></html>`, "baca.js": await bundel("flutter_app/uji/cetak/baca.js", { target: "es2022", plugins: [tiruan] }) },
  };
  return Object.fromEntries(Object.entries(paket).map(([n, berkas]) => [n, { v: crypto.createHash("sha1").update(JSON.stringify(berkas)).digest("hex").slice(0, 12), berkas }]));
}
