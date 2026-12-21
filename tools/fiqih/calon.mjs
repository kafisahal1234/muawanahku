// Fiqih (rencana v8.33): memeriksa calon kitab di archive.org — unduh PDF, catat jumlah halaman & ukuran,
// gambar beberapa halaman depan (judul, penerbit, tahun, keterangan hak cetak) agar status hak ciptanya bisa diperiksa.
// Hasil dititip di cabang fiqih-calon (bukan main). Masukan: CALON = JSON {item: [id archive.org], cari: [kueri]}.
import { mkdirSync, writeFileSync, createWriteStream, statSync, rmSync } from "fs";
import { execFileSync } from "child_process";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
const C = JSON.parse(process.env.CALON || "{}"), OUT = "calon";
mkdirSync(OUT, { recursive: true });
const j = async u => (await fetch(u)).json();
const ringkas = [];
const ids = new Set(C.item || []);
for (const q of C.cari || []) {
  const r = await j(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=date&fl[]=publisher&rows=25&output=json`);
  const d = (r.response && r.response.docs) || [];
  ringkas.push({ cari: q, hasil: d });
  console.log("CARI", q, d.length);
}
const MAKS = +(C.maks || 450e6);
for (const id of ids) {
  let m; try { m = await j(`https://archive.org/metadata/${id}`); } catch (e) { console.log("gagal metadata", id); continue; }
  const pdf = (m.files || []).filter(f => /\.pdf$/i.test(f.name) && !/_text\.pdf$/i.test(f.name));
  const info = { id, judul: m.metadata && m.metadata.title, tahun: m.metadata && (m.metadata.date || m.metadata.year), penerbit: m.metadata && m.metadata.publisher, lisensi: m.metadata && m.metadata.licenseurl, berkas: [] };
  for (const f of pdf) {
    const uk = +f.size || 0, b = { nama: f.name, ukuran: uk };
    info.berkas.push(b);
    if (uk > MAKS) { b.lewat = "terlalu besar"; continue; }
    const dir = `${OUT}/${id}/${info.berkas.length}`; mkdirSync(dir, { recursive: true });
    try {
      const r = await fetch(`https://archive.org/download/${id}/${encodeURIComponent(f.name)}`);
      await pipeline(Readable.fromWeb(r.body), createWriteStream("/tmp/k.pdf"));
      const pi = String(execFileSync("pdfinfo", ["/tmp/k.pdf"])); b.hal = +(pi.match(/Pages:\s+(\d+)/) || [])[1];
      const ambil = [1, 2, 3, 4, 5, 6, Math.round(b.hal * .5), b.hal - 1, b.hal].filter((x, i, a) => x >= 1 && x <= b.hal && a.indexOf(x) === i);
      for (const p of ambil) execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=70", "-f", String(p), "-l", String(p), "-singlefile", "-scale-to", "900", "/tmp/k.pdf", `${dir}/h${String(p).padStart(4, "0")}`]);
      rmSync("/tmp/k.pdf");
    } catch (e) { b.galat = String(e.message || e).slice(0, 200); }
    console.log(id, f.name, b.hal, uk);
  }
  ringkas.push(info);
}
writeFileSync(`${OUT}/ringkas.json`, JSON.stringify(ringkas, null, 1));
