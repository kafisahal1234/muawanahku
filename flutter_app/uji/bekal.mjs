// Bekal luring: daftar semua isi yang diunduh HP sendiri di belakang layar, dan berkas-berkas kecil (tafsir, gambar, suara Games)
// yang disatukan menjadi beberapa paket supaya tidak ribuan kali meminta ke server. Dibaca lib/bekal.dart.
// Bentuk paket: "MQP1", panjang daftar (LE), daftar (gzip JSON [[folder, nama, besar]]), lalu isinya berurutan.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";

const sidik = b => crypto.createHash("sha256").update(b).digest("hex");
export function bekal({ akar, keluar }) {
  for (const f of fs.readdirSync(keluar)) if (f.startsWith("bekal")) fs.rmSync(path.join(keluar, f));
  const baca = f => fs.readFileSync(path.join(akar, f)), gz = b => zlib.gzipSync(b, { level: 9 });
  const semua = d => fs.readdirSync(path.join(akar, d), { recursive: true }).map(String).filter(f => fs.statSync(path.join(akar, d, f)).isFile()).sort();
  const daftar = [];
  const catat = (nama, b) => daftar.push([nama, b.length, sidik(b).slice(0, 32)]);
  const paket = (nama, isi) => {
    const d = gz(Buffer.from(JSON.stringify(isi.map(([f, n, b]) => [f, n, b.length])))), k = Buffer.alloc(8);
    k.write("MQP1", 0, "latin1"); k.writeUInt32LE(d.length, 4);
    const b = Buffer.concat([k, d, ...isi.map(x => x[2])]);
    fs.writeFileSync(path.join(keluar, `bekal-${nama}.bin`), b); catat(`bekal-${nama}.bin`, b);
  };
  // berkas yang sama selalu masuk paket yang sama, jadi menambah satu suara hanya mengganti satu paket
  const bagi = (nama, isi, n) => { const l = Array.from({ length: n }, () => []); for (const x of isi) l[parseInt(sidik(Buffer.from(x[1])).slice(0, 6), 16) % n].push(x); l.forEach((x, i) => paket(`${nama}-${i + 1}`, x)); };
  const teks = (asal, situs, l) => l.map(f => ["isi", `${situs}_${f}`, gz(baca(`${asal}/${f}`))]);
  // urutan = yang paling sering dibuka lebih dulu
  paket("quran", [...teks("aset_quran", "quran", ["arab.json", "baris.json", "terjemah.json", "catatan.json"]), ...teks("aset_dzikir", "dzikir", ["dzikir.json", "kitab.json"]), ...teks("aset_suara", "suara", ["kata.json"])]);
  const hp = fs.readdirSync(keluar).filter(f => /\.(json\.gz|bin)$/.test(f) && !/^(kitab-|bekal)/.test(f)).map(f => [f, fs.readFileSync(path.join(keluar, f))]);
  const ringan = hp.filter(([f]) => !f.startsWith("buku-")), buku = hp.filter(([f]) => f.startsWith("buku-"));
  for (const l of [ringan, buku]) l.sort((a, b) => a[1].length - b[1].length || (a[0] < b[0] ? -1 : 1)).forEach(([f, b]) => catat(f, b));
  paket("tafsir", teks("aset_tafsir", "tafsir", semua("aset_tafsir").filter(f => /^\d+\.json$/.test(f))));
  bagi("gambar", [...semua("aset_adegan").filter(f => f.endsWith(".webp")).map(f => ["gambar", `adegan_${f}`, baca(`aset_adegan/${f}`)]), ...semua("aset_artikel").filter(f => f.endsWith(".webp")).map(f => ["gambar", `artikel_${f}`, baca(`aset_artikel/${f}`)])], 3);
  bagi("suara", semua("aset_suara").filter(f => f.endsWith(".mp3")).map(f => ["suara-kuis", f.replaceAll("/", "_"), baca(`aset_suara/${f}`)]), 10);
  fs.writeFileSync(path.join(keluar, "bekal.json.gz"), gz(Buffer.from(JSON.stringify({ v: 1, isi: daftar }))));
  return { n: daftar.length, byte: daftar.reduce((n, x) => n + x[1], 0) };
}
