import fs from "fs";
const repo = process.argv[2] || new URL("../..", import.meta.url).pathname;
let s = fs.readFileSync(repo + "/src/ikon.js", "utf8");
s = s.split("export function Ikon")[0].replace(/^import .*$/gm, "").replace(/const html = .*$/m, "").replace(/export /g, "");
const after = fs.readFileSync(repo + "/src/ikon.js", "utf8");
const { DUO, PETA, WARNA } = new Function(s + "\nreturn {DUO, PETA: typeof PETA!=='undefined'?PETA:null, WARNA: typeof WARNA!=='undefined'?WARNA:null}")();
const ambil = n => new Function("return " + after.match(new RegExp("export const " + n + " = (\\{[\\s\\S]*?\\});"))[1])();
const peta = PETA || ambil("PETA"), warna = WARNA || ambil("WARNA");
const pakai = ["quranI","tafsirI","doaI","jamI","tajwidI","fiqihI","bookopen","calendar","shield","users","award","sliders","sehat","grid","home","cal2","grafik","target","artikelI","videoI","bintang","hati","pintu","lainnya"];
const q = x => JSON.stringify(x);
let o = "// DIBUAT OTOMATIS dari src/ikon.js oleh android-asli/uji/ikon.mjs. Jangan diubah dengan tangan.\npackage com.muawanahqu.asli\n\n/** jenis: a = warna utama, b = warna gelap, w = garis putih, s = garis gelap, gs = garis emas, g = emas, ~#hex = garis, #hex = isi */\ndata class Lapis(val jenis: String, val d: String, val tebal: Float = 1.9f)\n\nval IKON: Map<String, List<Lapis>> = mapOf(\n";
for (const n of pakai) { const L = DUO[peta[n] || n]; if (!L) { console.error("tidak ada ikon", n); continue; }
  o += `    ${q(n)} to listOf(\n` + L.map(([k, d, w]) => `        Lapis(${q(k)}, ${q(d)}${w ? `, ${Number(w)}f` : ""}),\n`).join("") + "    ),\n"; }
o += ")\n\n/** warna: [utama, gelap, latar muda] */\nval WARNA: Map<String, LongArray> = mapOf(\n" + Object.entries(warna).map(([k, v]) => `    ${q(k)} to longArrayOf(${v.map(x => "0xFF" + x.slice(1)).join(", ")}),\n`).join("") + ")\n";
fs.writeFileSync(repo + "/android-asli/app/src/main/java/com/muawanahqu/asli/IkonData.kt", o);
