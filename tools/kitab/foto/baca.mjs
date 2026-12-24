// Mengubah foto halaman kitab cetakan lama menjadi teks (Google Cloud Vision di proyek pondok) → folder foto/.
// Dijalankan alur baca_foto.yml bila minta.json berubah: {kunci buku di tools/buku/masuk.json: [[awal, akhir], …]}.
// Vision gratis 1.000 halaman per bulan; BATAS menjaga supaya satu kali jalan tidak pernah melewatinya. Halaman yang sudah
// ada di folder foto/ tidak dibaca ulang.
import { readFileSync, writeFileSync, mkdirSync, createWriteStream, existsSync, readdirSync } from "fs";
import { execFileSync } from "child_process";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
const BATAS = 850, NOMOR = "520791575014", H = { Authorization: `Bearer ${process.env.TOKEN}`, "Content-Type": "application/json", "x-goog-user-project": NOMOR };
const minta = JSON.parse(readFileSync("tools/kitab/foto/minta.json", "utf8")), daftar = JSON.parse(readFileSync("tools/buku/masuk.json", "utf8"));
const tidur = ms => new Promise(r => setTimeout(r, ms));
mkdirSync("foto", { recursive: true });
const api = `https://serviceusage.googleapis.com/v1/projects/${NOMOR}/services/vision.googleapis.com`;
if ((await (await fetch(api, { headers: H })).json()).state !== "ENABLED") { console.log("mengaktifkan Vision", (await fetch(api + ":enable", { method: "POST", headers: H })).status); await tidur(45000); }
let dipakai = 0;
for (const [kunci, rentang] of Object.entries(minta)) {
  const x = daftar.find(d => d.kunci === kunci); if (!x || !x.url) { console.log("tidak ada", kunci); continue; }
  const dir = `foto/${kunci}`; mkdirSync(dir, { recursive: true });
  const perlu = rentang.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)).filter(h => !existsSync(`${dir}/${h}.json`));
  if (!perlu.length) continue;
  const r = await fetch(x.url); await pipeline(Readable.fromWeb(r.body), createWriteStream("/tmp/k.pdf"));
  const satu = async h => {
    if (dipakai >= BATAS) return;
    dipakai++;
    execFileSync("pdftoppm", ["-gray", "-jpeg", "-jpegopt", "quality=85", "-singlefile", "-f", String(h), "-l", String(h), "-scale-to", "3000", "/tmp/k.pdf", `/tmp/h${h}`]);
    const isi = JSON.stringify({ requests: [{ image: { content: readFileSync(`/tmp/h${h}.jpg`).toString("base64") }, features: [{ type: "DOCUMENT_TEXT_DETECTION" }], imageContext: { languageHints: ["ar"] } }] });
    let j;
    for (let k = 0; k < 3; k++) {
      const a = await fetch("https://vision.googleapis.com/v1/images:annotate", { method: "POST", headers: H, body: isi });
      j = await a.json(); if (a.ok) break;
      console.log(h, a.status, j.error && j.error.message); if (a.status < 429) return;
      await tidur(4000 * (k + 1));
    }
    const p = (((j.responses || [])[0] || {}).fullTextAnnotation || {}).pages;
    if (!p) { console.log("kosong", h); if (j.responses) writeFileSync(`${dir}/${h}.json`, "[]"); return; }
    // satu kata = [teks, x, y, lebar, tinggi, keyakinan, jeda sesudahnya], dikelompokkan per paragraf
    const kata = p.flatMap(q => q.blocks.map(b => b.paragraphs.map(g => g.words.map(w => {
      const v = w.boundingBox.vertices, X = v.map(t => t.x || 0), Y = v.map(t => t.y || 0), d = (((w.symbols[w.symbols.length - 1].property || {}).detectedBreak) || {}).type || "";
      return [w.symbols.map(t => t.text).join(""), Math.min(...X), Math.min(...Y), Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y), Math.round((w.confidence || 0) * 100), d === "SPACE" ? " " : /LINE|SURE/.test(d) ? "\n" : ""];
    }))));
    writeFileSync(`${dir}/${h}.json`, JSON.stringify(kata));
  };
  // contoh gambar untuk memeriksa hasil baca (tidak ikut digabung ke main)
  mkdirSync("foto/lihat", { recursive: true });
  for (const h of [8, 20, 21, 57, 133, 211, 304, 387, 388, 430, 512, 566, 640, 719, 795]) execFileSync("pdftoppm", ["-gray", "-jpeg", "-jpegopt", "quality=60", "-singlefile", "-f", String(h), "-l", String(h), "-scale-to", "2000", "/tmp/k.pdf", `foto/lihat/${kunci}-${h}`]);
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < perlu.length) await satu(perlu[i++]); }));
  console.log(kunci, readdirSync(dir).length, "halaman; dipakai", dipakai);
}
