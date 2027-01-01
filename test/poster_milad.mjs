// v27: poster Milad. Tiga keadaan foto dan nama pendek/panjang; tidak boleh ada kaki situs/IG/TikTok dan tulisan tidak keluar bingkai.
// Pakai: node test/poster_milad.mjs → "MILAD SALAH 0", gambar di test/out/milad.png
import { build } from "esbuild"; import { createRequire } from "node:module"; import fs from "node:fs";
import { execSync } from "node:child_process";
const minta = createRequire(import.meta.url); let pw; // GitHub Actions hanya memasang Playwright untuk Python; isinya memuat Playwright Node yang sama
try { pw = minta("playwright"); } catch { pw = minta(execSync(`python3 -c "import playwright,os;print(os.path.dirname(playwright.__file__))"`).toString().trim() + "/driver/package"); }
const { chromium } = pw;
const r = await build({ stdin: { contents: `import "./src/paket_poster.js"; import { render } from "preact"; import { html } from "./src/ui.js"; import { PosterSvg, siapPoster, posterJPG } from "./src/poster.js"; window.jpg = async id => { const u = URL.createObjectURL(await posterJPG(id)); const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return [i.width, i.height, c.toDataURL('image/jpeg', .9)]; }; window.gambar = l => { const b = () => render(html\`<div class="g">\${l.map(x => html\`<\${PosterSvg} x=\${x} />\`)}</div>\`, document.body); b(); return siapPoster().then(b); };`, resolveDir: process.cwd() }, bundle: true, write: false, format: "iife", logLevel: "error", loader: { ".js": "js" } });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1270 } }); let salah = 0;
const cek = (ok, t) => { if (!ok) { salah++; console.log("SALAH", t); } };
p.on("pageerror", e => cek(false, e.message));
await p.setContent("<style>body{margin:0}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}svg{width:100%;display:block}</style>");
await p.addScriptTag({ content: r.outputFiles[0].text });
await p.evaluate(async () => {
  const c = (w, h, f) => { const k = document.createElement("canvas"); k.width = w; k.height = h; f(k.getContext("2d")); return k.toDataURL(); };
  const orang = (g, kulit, baju) => { g.fillStyle = baju; g.beginPath(); g.ellipse(200, 480, 170, 210, 0, 0, 7); g.fill(); g.fillStyle = kulit; g.beginPath(); g.ellipse(200, 170, 75, 95, 0, 0, 7); g.fill(); };
  const badan = c(400, 500, g => { g.fillStyle = "#99a"; g.fillRect(0, 0, 400, 500); orang(g, "#C98F65", "#fff"); g.fillStyle = "#222"; g.fillRect(130, 60, 140, 60); }), masker = c(400, 500, g => { g.fillStyle = "#000"; g.fillRect(0, 0, 400, 500); orang(g, "#fff", "#fff"); }), foto = c(400, 400, g => { g.fillStyle = "#8AB6A0"; g.fillRect(0, 0, 400, 400); orang(g, "#C98F65", "#345"); });
  const l = [["Ahmad", "santri", 13, { fotoBadan: badan, fotoMasker: masker }], ["Muhammad Zaidan Contoi", "santri", 15, { foto }], ["Fulan Contog", "santri", 0, {}], ["Ust. Contoh Satu, S.Pd", "staff", 41, { fotoBadan: badan, fotoMasker: masker }], ["Ust. Abdurrahman Contohnugraha", "staff", 28, { foto }], ["MUHAMMAD WAHYU MAWWAMAO", "staff", 33, {}]];
  await window.gambar(l.map(([nama, kind, umur, f], i) => ({ umur, jabatan: kind === "staff" && i < 5 ? "Wadir Kurikulum" : "", id: "milad-" + kind + "-u" + i + "-2026-12-31", tipe: "milad", nama, ayah: "Bapak", judul: "Milad " + nama, ...f })));
  await document.fonts.ready; await Promise.all([...document.fonts].map(f => f.load()));
});
await p.waitForTimeout(500);
const h = await p.evaluate(() => [...document.querySelectorAll("svg[data-poster]")].map(s => ({ teks: s.textContent, umur: (s.querySelector("[data-umur]") || { dataset: {} }).dataset.umur || "", luar: [...s.querySelectorAll("text")].some(t => { const q = t.getBBox(); return q.x < 40 || q.x + q.width > 1040; }) })));
cek(h.length === 6, "jumlah poster " + h.length); cek(h.map(x => x.umur).join() === "13,15,,41,28,33", "umur " + h.map(x => x.umur));
h.forEach((x, i) => { cek(!/muawanah\.|muawanahqu\.com/i.test(x.teks), "kaki masih ada " + i); cek(!x.luar, "tulisan keluar bingkai " + i); });
cek(h.every(x => /semoga/i.test(x.teks)), "doa di poster"); cek(!h.slice(3).some(x => /Kurikulum Al Muawanah|Kampung Qur/.test(x.teks)), "Al Muawanah di bawah nama ustadz");
const j = await p.evaluate(() => window.jpg("milad-santri-u0-2026-12-31")); cek(j[0] === 1080 && j[1] === 1350, "ukuran foto unduhan " + j.slice(0, 2));
fs.mkdirSync("test/out", { recursive: true }); fs.writeFileSync("test/out/milad_unduh.jpg", Buffer.from(j[2].split(",")[1], "base64")); await p.screenshot({ path: "test/out/milad.png" }); await b.close();
console.log("MILAD SALAH " + salah); process.exit(salah ? 1 : 0);
