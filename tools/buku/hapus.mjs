// v10.0 Menghapus PDF buku/kitab yang sudah menjadi bacaan teks (permintaan pengguna 24 Des 2026: "biar enteng").
// Daftar kunci: tools/buku/hapus.json. Tiap kunci: buku/<id>.pdf, buku/<id>.jpg, folder buku/<id>/, dan entrinya di kalender/setelan.bukuPdf.
// Hanya berkas yang dimasukkan otomatis (oleh "sistem"). Berkas yang diunggah orang lewat tombol "Tambah PDF" tidak disentuh, hanya dihitung.
// LIHAT=1 → hanya menampilkan jumlah berkas & ukuran (log Actions terbuka untuk umum: tidak mencetak nama pengunggah atau judul unggahan).
import { readFileSync } from "fs";
const { initializeApp, applicationDefault } = await import("firebase-admin/app");
const { getFirestore } = await import("firebase-admin/firestore");
const { getStorage } = await import("firebase-admin/storage");
const BUCKET = "muawanahku-15687.firebasestorage.app", LIHAT = process.env.LIHAT === "1";
initializeApp({ credential: applicationDefault(), projectId: "muawanahku-15687", storageBucket: BUCKET });
const ref = getFirestore().doc("mk_kalender/setelan"), bucket = getStorage().bucket(BUCKET);
const mb = n => (n / 1048576).toFixed(1) + " MB";

const daftar = new Set(JSON.parse(readFileSync("tools/buku/hapus.json", "utf8")).kunci);
const buku = ((await ref.get()).data() || {}).bukuPdf || [];
const sah = b => /^[A-Za-z0-9_-]{4,}$/.test(b.id || ""); // id kosong/aneh jangan pernah jadi awalan penghapusan
const sasaran = buku.filter(b => b.kunci && daftar.has(b.kunci) && b.oleh === "sistem" && sah(b));
const orang = buku.filter(b => b.oleh !== "sistem");

const berkas = async b => [
  ...(await bucket.getFiles({ prefix: `buku/${b.id}/` }))[0],
  ...(await bucket.getFiles({ prefix: `buku/${b.id}.` }))[0].filter(f => /\.(pdf|jpg)$/.test(f.name)),
];
let total = 0;
for (const b of buku) {
  const f = await berkas(b), n = f.reduce((a, x) => a + Number(x.metadata.size || 0), 0), kena = sasaran.includes(b);
  if (kena) total += n;
  console.log(kena ? "HAPUS " : "tetap ", b.oleh === "sistem" ? b.kunci || "(tanpa kunci)" : "(unggahan dari aplikasi)" + (b.kunci ? " " + b.kunci : ""), "|", f.length, "berkas |", mb(n));
}
console.log(`${buku.length} buku terdaftar, ${orang.length} unggahan dari aplikasi (tidak disentuh), ${sasaran.length} akan dihapus (${mb(total)})`);
if (LIHAT || !sasaran.length) { console.log(LIHAT ? "mode lihat: tidak ada yang dihapus" : "tidak ada yang perlu dihapus"); process.exit(0); }

// Entri dibuang dulu supaya aplikasi tidak menampilkan buku yang berkasnya sedang dihapus.
const id = new Set(sasaran.map(b => b.id));
await getFirestore().runTransaction(async t => {
  const kini = ((await t.get(ref)).data() || {}).bukuPdf || [];
  t.set(ref, { bukuPdf: kini.filter(b => !id.has(b.id)) }, { merge: true });
});
let gagal = 0;
for (const b of sasaran) {
  try { for (const f of await berkas(b)) await f.delete({ ignoreNotFound: true }); console.log("dihapus:", b.kunci); }
  catch (e) { gagal++; console.log("gagal:", b.kunci, b.id, e.message); }
}
console.log("selesai:", sasaran.length - gagal, "buku dihapus,", gagal, "gagal");
if (gagal) process.exit(1);
