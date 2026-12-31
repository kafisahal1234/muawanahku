// Aset poster Kabar dari src/poster_aset.js, src/poster_arab.js, dan src/poster_huruf.js (Milad): gambar, huruf (woff2), jalur kalimat Arab, ikon merek.
// Pakai: node uji/buat_poster.mjs <folder tujuan>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const src = path.resolve(import.meta.dirname, "../../src"), ke = process.argv[2];
const muat = async f => import(pathToFileURL(path.join(src, f)));
const [a, b, c, d] = await Promise.all([muat("poster_aset.js"), muat("poster_arab.js"), muat("ikon_sosmed.js"), muat("poster_huruf.js")]);
fs.mkdirSync(ke, { recursive: true });
for (const [k, v] of Object.entries(a.ASET)) fs.writeFileSync(path.join(ke, k + ".webp"), Buffer.from(v.split("base64,")[1], "base64"));
for (const m of (a.FONT_CSS + d.FONT_MILAD).matchAll(/font-family:'MQ (\w+)';src:url\(data:font\/woff2;base64,([A-Za-z0-9+/=]+)\)/g))
  if (!["Amiri", "Anton"].includes(m[1])) fs.writeFileSync(path.join(ke, m[1].toLowerCase() + ".woff2"), Buffer.from(m[2], "base64"));
fs.writeFileSync(path.join(ke, "jalur.json"), JSON.stringify({ arab: b.ARAB, ig: c.IKON_IG, tiktok: c.IKON_TIKTOK }));
