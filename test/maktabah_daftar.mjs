// Tiap kitab yang isinya ada di paket harus tercantum di daftar Maktabah (dulu entri Al-Baiquniyah hilang saat gabung).
import { readFileSync } from "node:fs";
const baca = p => readFileSync(p, "utf8");
const paket = baca("src/paket_kitab.js").match(/window\.__P_kitab = \{(.*)\};/)[1].split(",").map(x => x.split(":")[0].trim())
  .filter(k => !["bank", "jajar", "soal"].includes(k));
const daftar = new Set([...baca("src/maktabah_data.js").matchAll(/\{ k: "([^"]+)"/g)].map(m => m[1]));
const hilang = paket.filter(k => !daftar.has(k));
console.log(`kitab di paket ${paket.length}, hilang dari daftar: ${hilang.join(", ") || "-"} · HILANG ${hilang.length}`);
process.exit(hilang.length ? 1 : 0);
