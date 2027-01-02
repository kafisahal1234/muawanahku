// Angka acuan warna tajwid web untuk test/quran_test.dart (jejak seluruh 6.236 ayat). Jalankan dari akar repo: node flutter_app/uji/acuan_tajwid.mjs
import { readFileSync } from "node:fs";
import { build } from "esbuild";
const r = await build({ entryPoints: ["src/tajwid.js"], bundle: true, write: false, format: "esm", logLevel: "error" });
const { tajwidAyat } = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const D = JSON.parse(readFileSync("aset_quran/arab.json", "utf8")), HURUF = /(?!\u06D5)\p{L}/u;
const kelompok = (s, a) => { const g = []; for (const x of D.a[s - 1][a - 1].split(/\s+/)) { if (!x) continue; if (HURUF.test(x) && !(g.length && !HURUF.test(g[g.length - 1]))) g.push(x); else if (g.length) g[g.length - 1] += " " + x; else g.push(x); } return g; };
let h = 7, warna = 0, kata = 0; const tiap = {}, tambah = t => { for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000000007; }, semua = [];
for (let s = 1; s <= 114; s++) { for (let a = 1; a <= D.a[s - 1].length; a++) { const g = kelompok(s, a); kata += g.length; const w = tajwidAyat(s, a, g); semua.push(`${s}:${a} ` + JSON.stringify(w)); for (const k of w) for (const [t, q] of k) { tambah(t); tambah(`|${q};`); if (q) warna++; } } tiap[s] = h; }
if (process.argv[2]) (await import("node:fs")).writeFileSync(process.argv[2], semua.join("\n"));
console.log([tiap[1], tiap[2], tiap[36]], [h, warna, kata]);
