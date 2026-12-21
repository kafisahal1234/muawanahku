// v6.81 Memasukkan PDF Buku Iqra/Tajwid ke aplikasi tanpa lewat repo publik: berkas dititipkan sementara di Google Drive pemilik
// (dibagikan HANYA ke akun layanan Firebase), lalu tugas ini (GitHub Actions, masuk tanpa kunci lewat WIF) mengunduhnya,
// membuat sampul + menghitung halaman, mengunggah ke Cloud Storage buku/<id>.pdf|jpg, dan menambahkan ke kalender/setelan.bukuPdf.
// Buku yang judul+menunya sudah ada dilewati (aman dijalankan ulang). Daftar berkas: tools/buku/masuk.json.
// v6.82: tiap buku diberi `kunci` (peta isi & rujukan silang di src/buku_peta.js); buku lama yang belum punya kunci dilengkapi.
import { readFileSync, writeFileSync } from "fs";
import { execFileSync } from "child_process";
import { randomUUID } from "crypto";
const { initializeApp, applicationDefault } = await import("firebase-admin/app");
const { getFirestore } = await import("firebase-admin/firestore");
const { getStorage } = await import("firebase-admin/storage");
const BUCKET = "muawanahku-15687.firebasestorage.app", NOMOR = "520791575014", TOKEN = process.env.TOKEN;
initializeApp({ credential: applicationDefault(), projectId: "muawanahku-15687", storageBucket: BUCKET });
const db = getFirestore(), bucket = getStorage().bucket(BUCKET), tidur = ms => new Promise(r => setTimeout(r, ms));
const H = { Authorization: "Bearer " + TOKEN };

async function pastikanDrive() {
  const r = await fetch(`https://serviceusage.googleapis.com/v1/projects/${NOMOR}/services/drive.googleapis.com`, { headers: H }), j = await r.json();
  console.log("Drive API:", j.state || JSON.stringify(j).slice(0, 300));
  if (j.state === "ENABLED") return;
  const e = await fetch(`https://serviceusage.googleapis.com/v1/projects/${NOMOR}/services/drive.googleapis.com:enable`, { method: "POST", headers: H });
  console.log("mengaktifkan Drive API:", e.status, (await e.text()).slice(0, 300)); await tidur(60000);
}
async function unduhDrive(id) {
  for (let i = 0; i < 8; i++) {
    const r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`, { headers: H });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    const t = await r.text(); console.log("Drive", id, r.status, t.slice(0, 300));
    if (r.status === 403 || r.status === 429 || r.status >= 500) await tidur(20000); else break;
  }
  throw new Error("Gagal mengunduh " + id);
}
// v8.33 sumber kedua: tautan unduh langsung (kitab cetakan lama di archive.org, bebas hak cipta)
async function unduhUrl(u) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, { redirect: "follow" });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    console.log("unduh", u.slice(0, 120), r.status); await tidur(15000);
  }
  throw new Error("Gagal mengunduh " + u);
}
async function simpan(jalur, data, jenis) {
  const tok = randomUUID();
  await bucket.file(jalur).save(data, { resumable: false, contentType: jenis, metadata: { cacheControl: "public, max-age=31536000, immutable", metadata: { firebaseStorageDownloadTokens: tok } } });
  return `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(jalur)}?alt=media&token=${tok}`;
}

const daftar = JSON.parse(readFileSync("tools/buku/masuk.json", "utf8"));
const ref = db.doc("mk_kalender/setelan"), awal = ((await ref.get()).data() || {}).bukuPdf || [];
const ada = new Set(awal.map(b => b.menu + "|" + b.judul)), baru = [];
if (daftar.some(x => x.drive && !ada.has(x.menu + "|" + x.judul))) await pastikanDrive();
for (const x of daftar) {
  if (ada.has(x.menu + "|" + x.judul)) { console.log("sudah ada:", x.judul); continue; }
  const buf = x.url ? await unduhUrl(x.url) : await unduhDrive(x.drive); writeFileSync("/tmp/b.pdf", buf);
  const hal = +String(execFileSync("pdfinfo", ["/tmp/b.pdf"])).match(/Pages:\s+(\d+)/)[1];
  execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78", "-f", "1", "-l", "1", "-singlefile", "-scale-to-x", "360", "-scale-to-y", "-1", "/tmp/b.pdf", "/tmp/b"]);
  const id = x.drive ? "bk" + x.drive.slice(-10).replace(/[^A-Za-z0-9]/g, "") : "bk" + (x.kunci || x.judul).replace(/[^A-Za-z0-9]/g, "").slice(-14);
  const url = await simpan(`buku/${id}.pdf`, buf, "application/pdf"), sampul = await simpan(`buku/${id}.jpg`, readFileSync("/tmp/b.jpg"), "image/jpeg");
  baru.push({ id, ...(x.kunci ? { kunci: x.kunci } : {}), menu: x.menu, judul: x.judul, url, sampul, b: buf.length, hal, oleh: "sistem", ts: Date.now(), ...(x.url ? { asal: x.url } : {}) });
  console.log("masuk:", x.judul, hal, "hal,", buf.length, "byte");
}
const kunciDari = new Map(daftar.filter(x => x.kunci).map(x => [x.menu + "|" + x.judul, x.kunci]));
const perluKunci = awal.some(b => !b.kunci && kunciDari.has(b.menu + "|" + b.judul));
if (baru.length || perluKunci) {
  await db.runTransaction(async t => { const kini = ((await t.get(ref)).data() || {}).bukuPdf || [], k = new Set(kini.map(b => b.menu + "|" + b.judul));
    const lengkap = kini.map(b => (!b.kunci && kunciDari.has(b.menu + "|" + b.judul) ? { ...b, kunci: kunciDari.get(b.menu + "|" + b.judul) } : b));
    t.set(ref, { bukuPdf: [...lengkap, ...baru.filter(b => !k.has(b.menu + "|" + b.judul))] }, { merge: true }); });
}
console.log("selesai:", baru.length, "buku baru", perluKunci ? "+ kunci dilengkapi" : "");
