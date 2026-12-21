// v8.33 Gambar halaman tertentu kitab Fiqih (untuk memeriksa isi & menyusun peta masalah) → cabang fiqih-lihat.
// Masukan LIHAT = JSON {kunci: [halaman PDF | [awal, akhir]], lebar?}
import { readFileSync, mkdirSync, createWriteStream, rmSync } from "fs";
import { execFileSync } from "child_process";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
const L = JSON.parse(process.env.LIHAT || "{}"), lebar = String(L.lebar || 1300); delete L.lebar;
const daftar = JSON.parse(readFileSync("tools/buku/masuk.json", "utf8"));
mkdirSync("lihat", { recursive: true });
for (const [kunci, hal] of Object.entries(L)) {
  const x = daftar.find(d => d.kunci === kunci); if (!x || !x.url) { console.log("tidak ada", kunci); continue; }
  const r = await fetch(x.url); await pipeline(Readable.fromWeb(r.body), createWriteStream("/tmp/k.pdf"));
  mkdirSync(`lihat/${kunci}`, { recursive: true });
  for (const h of hal) {
    const [a, b] = Array.isArray(h) ? h : [h, h];
    execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=72", "-f", String(a), "-l", String(b), "-scale-to", lebar, "/tmp/k.pdf", `lihat/${kunci}/p`]);
  }
  rmSync("/tmp/k.pdf"); console.log(kunci, "selesai");
}
