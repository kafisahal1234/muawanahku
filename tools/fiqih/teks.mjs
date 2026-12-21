// v8.33 Teks OCR per halaman kitab Fiqih (dari berkas *_text.pdf / *_djvu.txt archive.org) → cabang fiqih-teks.
// Dipakai menyusun peta masalah → halaman kitab (src/fiqih_peta.js) dan pencarian kata di dalam kitab.
import { readFileSync, writeFileSync, mkdirSync, createWriteStream, rmSync } from "fs";
import { execFileSync } from "child_process";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
const daftar = JSON.parse(readFileSync("tools/buku/masuk.json", "utf8")).filter(x => x.menu === "fiqih" && x.url);
mkdirSync("teks", { recursive: true });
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
