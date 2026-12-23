// Gambar untuk permainan anak (src/kuis_balita.js). Sumber: Noto Emoji karya Google, lisensi Apache-2.0, lewat paket npm @iconify-json/noto.
// Pakai: npm pack @iconify-json/noto@1.2.10 lalu ekstrak → node tools/kuis/gambar_anak.mjs <folder package> → src/gambar_anak.js
import { readFileSync, writeFileSync } from "node:fs";
const d = JSON.parse(readFileSync(process.argv[2] + "/icons.json", "utf8"));
const N = { gajah: "elephant", lebah: "honeybee", semut: "ant", labalaba: "spider", sapi: "cow", unta: "camel", burung: "bird", kuda: "horse-face", ikan: "fish", serigala: "wolf", katak: "frog", ular: "snake",
  apel: "red-apple", pisang: "banana", anggur: "grapes", semangka: "watermelon", stroberi: "strawberry", jeruk: "tangerine", kucing: "cat", kelinci: "rabbit", ayam: "hatching-chick", balon: "balloon", masjid: "mosque", bulan: "crescent-moon", bintang: "star", matahari: "sun", payung: "umbrella", bus: "bus", perahu: "sailboat" };
const isi = Object.entries(N).map(([k, v]) => { const b = d.icons[v]; if (!b) throw new Error("tidak ada: " + v); return `  ${k}: ${JSON.stringify(b.body.replace(/(\d+\.\d{2})\d+/g, "$1"))},`; });
writeFileSync(new URL("../../src/gambar_anak.js", import.meta.url), `// Dibuat tools/kuis/gambar_anak.mjs, jangan diubah tangan. Noto Emoji © Google, lisensi Apache-2.0.\nexport const GAMBAR = {\n${isi.join("\n")}\n};\n`);
