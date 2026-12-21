// v8.33 Teks OCR per halaman kitab Fiqih (dari berkas *_text.pdf / *_djvu.txt archive.org) → cabang fiqih-teks.
// Dipakai menyusun peta masalah → halaman kitab (src/fiqih_peta.js) dan pencarian kata di dalam kitab.
import { readFileSync, writeFileSync, mkdirSync, createWriteStream, rmSync } from "fs";
import { execFileSync } from "child_process";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
const daftar = JSON.parse(readFileSync("tools/buku/masuk.json", "utf8")).filter(x => x.menu === "fiqih" && x.url);
mkdirSync("teks", { recursive: true });
// OCR=kunci1,kunci2 | semua → PDF asli dirender per halaman lalu dibaca tesseract (ara), jauh lebih bersih dari OCR archive.org
const OCR = (process.env.OCR || "").trim();
if (OCR) {
  const pilih = OCR === "semua" ? daftar : daftar.filter(x => OCR.split(",").includes(x.kunci));
  for (const x of pilih) {
    const r = await fetch(x.url); if (!r.ok) { console.log("gagal unduh", x.kunci, r.status); continue; }
    await pipeline(Readable.fromWeb(r.body), createWriteStream("/tmp/k.pdf"));
    rmSync("/tmp/hal", { recursive: true, force: true }); mkdirSync("/tmp/hal");
    execFileSync("pdftoppm", ["-r", "150", "-gray", "-png", "/tmp/k.pdf", "/tmp/hal/p"], { maxBuffer: 1 << 26 });
    execFileSync("bash", ["-c", "ls /tmp/hal/*.png | xargs -P 4 -I{} sh -c 'tesseract {} {}.t -l ara --psm 6 >/dev/null 2>&1 || true'"], { maxBuffer: 1 << 26 });
    const fs = execFileSync("bash", ["-c", "ls /tmp/hal/*.png | sort -V"]).toString().trim().split("\n");
    const hal = fs.map(f => { try { return readFileSync(f + ".t.txt", "utf8").replace(/[ \t]+/g, " ").trim(); } catch (e) { return ""; } });
    writeFileSync(`teks/${x.kunci}.json`, JSON.stringify({ kunci: x.kunci, judul: x.judul, sumber: "tesseract", hal, nomor: null }));
    console.log(x.kunci, "tesseract", hal.length, "halaman"); rmSync("/tmp/k.pdf");
  }
  process.exit(0);
}
for (const x of daftar) {
  const m = x.url.match(/archive\.org\/download\/([^/]+)\/(.+)$/); if (!m) continue;
  const id = m[1], nama = decodeURIComponent(m[2]), dasar = nama.replace(/\.pdf$/i, "");
  const meta = await (await fetch(`https://archive.org/metadata/${id}`)).json(), files = (meta.files || []).map(f => f.name);
  const tpdf = files.find(f => f === dasar + "_text.pdf");
  let hal = [];
  if (tpdf) {
    const r = await fetch(`https://archive.org/download/${id}/${encodeURIComponent(tpdf)}`);
    await pipeline(Readable.fromWeb(r.body), createWriteStream("/tmp/t.pdf"));
    execFileSync("pdftotext", ["-enc", "UTF-8", "/tmp/t.pdf", "/tmp/t.txt"], { maxBuffer: 1 << 28 });
    hal = readFileSync("/tmp/t.txt", "utf8").split("\f"); rmSync("/tmp/t.pdf");
  } else {
    const djvu = files.find(f => f === dasar + "_djvu.txt");
    if (djvu) hal = (await (await fetch(`https://archive.org/download/${id}/${encodeURIComponent(djvu)}`)).text()).split("\f");
  }
  const pn = files.find(f => f === dasar + "_page_numbers.json");
  let nomor = null; if (pn) { try { nomor = await (await fetch(`https://archive.org/download/${id}/${encodeURIComponent(pn)}`)).json(); } catch (e) { } }
  writeFileSync(`teks/${x.kunci}.json`, JSON.stringify({ kunci: x.kunci, judul: x.judul, sumber: tpdf || "djvu", hal: hal.map(t => t.replace(/[ \t]+/g, " ").trim()), nomor }));
  console.log(x.kunci, tpdf ? "text.pdf" : "djvu", hal.length, "halaman", nomor ? "+nomor" : "");
}
