// v6.85 Halaman buku sebagai gambar (laporan pengguna: membuka "Dasar-Dasar Tilawah Shahihah" membuat aplikasi refresh sendiri —
// iPhone kehabisan memori saat pdf.js membuka PDF ber-85 huruf & 1.300 gambar). Tiap halaman PDF dirender di server (GitHub Actions)
// jadi JPEG (sisi terpanjang 1600 px) → Cloud Storage buku/<id>/<n>.jpg, satu token unduh bersama per buku. Pembaca di HP cukup
// menampilkan gambar (tanpa pdf.js) → ringan, cepat, tidak membuat aplikasi refresh. Berkas PDF asli tetap (Unduh PDF).
// Daftar: kalender/setelan.bukuPdf[].gambar = {tok, w, h, n, v}. Buku yang sudah punya gambar dilewati (PAKSA=1 untuk ulang).
import { readFileSync, readdirSync, mkdirSync, rmSync } from "fs";
import { execFileSync } from "child_process";
import { randomUUID } from "crypto";
const { initializeApp, applicationDefault } = await import("firebase-admin/app");
const { getFirestore } = await import("firebase-admin/firestore");
const { getStorage } = await import("firebase-admin/storage");
const BUCKET = "muawanahku-15687.firebasestorage.app", VERSI = 1, PANJANG = 1600;
initializeApp({ credential: applicationDefault(), projectId: "muawanahku-15687", storageBucket: BUCKET });
const db = getFirestore(), bucket = getStorage().bucket(BUCKET), ref = db.doc("mk_kalender/setelan");
const paksa = process.env.PAKSA === "1";
const daftar = ((await ref.get()).data() || {}).bukuPdf || [];
let jadi = 0;
for (const b of daftar) {
  if (!paksa && b.gambar && b.gambar.v === VERSI) { console.log("sudah ada:", b.judul); continue; }
  rmSync("/tmp/hal", { recursive: true, force: true }); mkdirSync("/tmp/hal", { recursive: true });
  try { await bucket.file(`buku/${b.id}.pdf`).download({ destination: "/tmp/hal/b.pdf" }); }
  catch (e) { console.log("PDF tidak ada di Storage:", b.judul, e.message); continue; }
  const info = String(execFileSync("pdfinfo", ["/tmp/hal/b.pdf"]));
  const n = +info.match(/Pages:\s+(\d+)/)[1], [, w, h] = info.match(/Page size:\s+([\d.]+) x ([\d.]+)/).map(Number);
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=80,progressive=y", "-scale-to", String(PANJANG), "/tmp/hal/b.pdf", "/tmp/hal/p"], { maxBuffer: 1 << 26 });
  const berkas = readdirSync("/tmp/hal").filter(f => /^p-\d+\.jpg$/.test(f)).sort((a, c) => parseInt(a.slice(2)) - parseInt(c.slice(2)));
  if (berkas.length !== n) throw new Error(`jumlah halaman beda ${b.judul}: ${berkas.length}/${n}`);
  const tok = randomUUID(); let total = 0;
  for (let i = 0; i < berkas.length; i += 8) {
    await Promise.all(berkas.slice(i, i + 8).map((f, j) => { const isi = readFileSync("/tmp/hal/" + f); total += isi.length;
      return bucket.file(`buku/${b.id}/${i + j + 1}.jpg`).save(isi, { resumable: false, contentType: "image/jpeg", metadata: { cacheControl: "public, max-age=31536000, immutable", metadata: { firebaseStorageDownloadTokens: tok } } }); }));
  }
  await db.runTransaction(async t => { const kini = ((await t.get(ref)).data() || {}).bukuPdf || [];
    t.set(ref, { bukuPdf: kini.map(x => (x.id === b.id ? { ...x, gambar: { tok, w, h, n, v: VERSI } } : x)) }, { merge: true }); });
  jadi++; console.log("gambar:", b.judul, n, "hal,", Math.round(total / 1024), "KB");
}
console.log("selesai:", jadi, "buku diubah jadi gambar");
