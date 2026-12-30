// Menyiapkan isi berat aplikasi HP dari sumber web: tiap kitab satu berkas, diunduh HP sendiri di belakang layar (uji/bekal.mjs), atau langsung saat kitabnya dibuka.
// Teks tidak diubah; susunan halamannya memakai fungsi web yang sama (src/maktabah_isi.js).
// Pakai: node uji/isi.mjs <folder hasil> — dijalankan dari flutter_app/ oleh uji/siapkan.sh dan GitHub Actions.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { pathToFileURL } from "node:url";
import { isiFiqih } from "./isi_fiqih.mjs";
import { isiKajian } from "./isi_kajian.mjs";
import { isiTajwid } from "./isi_tajwid.mjs";
import { isiKuis } from "./isi_kuis.mjs";
import { isiPetualang } from "./isi_petualang.mjs";
import { isiMain } from "./isi_main.mjs";
import { isiFilm } from "./isi_film.mjs";
import { cetak } from "./cetak.mjs";
import { isiKamus } from "./isi_kamus.mjs";
import { bekal } from "./bekal.mjs";

const akar = path.resolve(import.meta.dirname, "../.."), src = path.join(akar, "src"), keluar = path.resolve(process.argv[2] || path.join(akar, "isi-hp"));
fs.mkdirSync(keluar, { recursive: true });
const muat = f => import(pathToFileURL(path.join(src, f + ".js")).href);
const json = f => JSON.parse(fs.readFileSync(path.join(akar, f), "utf8"));
const tulis = (nama, isi) => { const b = zlib.gzipSync(Buffer.from(JSON.stringify(isi)), { level: 9 }); fs.writeFileSync(path.join(keluar, nama + ".json.gz"), b); return b.length; };
// Kitab: daftar halaman di depan, teksnya dalam potongan kecil yang dimampatkan sendiri-sendiri, supaya HP hanya membuka halaman yang dibaca.
// Bentuk: "MQ1\0", panjang berkas, panjang daftar, daftar (gzip JSON), lalu potongan (deflate). z = [potongan, urutan di dalamnya].
const tulisBuku = (nama, isi) => {
  const potong = []; let kini = [], besar = 0;
  const tutup = () => { if (kini.length) potong.push(zlib.deflateRawSync(Buffer.from(JSON.stringify(kini)), { level: 9 })); kini = []; besar = 0; };
  const simpan = blok => { const t = JSON.stringify(blok).length; if (besar && besar + t > 40000) tutup(); kini.push(blok); besar += t; return [potong.length, kini.length - 1]; };
  const hal = isi.hal.map(({ blok, ...h }) => ({ ...h, z: simpan(blok) })); tutup();
  const cet = isi.cet && isi.cet.map(({ blok, ...h }) => ({ ...h, o: blok.map(b => b.o), ...(blok.some(b => Object.keys(b).length > 1) ? { z: simpan(blok.map(b => (Object.keys(b).length > 1 ? b : null))) } : null) })); tutup();
  const daftar = zlib.gzipSync(Buffer.from(JSON.stringify({ ...isi, hal, ...(cet ? { cet } : null), potong: potong.map(b => b.length) })), { level: 9 });
  const kepala = Buffer.alloc(12); kepala.write("MQ1\0", 0, "latin1"); kepala.writeUInt32LE(daftar.length, 8);
  const b = Buffer.concat([kepala, daftar, ...potong]); b.writeUInt32LE(b.length, 4);
  fs.writeFileSync(path.join(keluar, nama + ".bin"), b); return b.length;
};

const { KITAB, FAN, PENGARANG, STATUS } = await muat("maktabah_data"), { halamanDari } = await muat("maktabah_isi"), { paragraf } = await muat("paragraf"), { cetakan, halamanCetak } = await muat("halaman_cetak"), { GESER_CETAK } = await muat("halaman_cetak_isi"), { KITAB_TEKS } = await muat("kitab_teks");

// doa yang ditambahkan dari kitab tidak menyentuh Arba'in, jadi dzikir.json saja cukup
const dzikir = json("aset_dzikir/dzikir.json");
const { PENGANTAR } = await muat("pengantar_kitab");
// kitab sebidang sewarna, terang-gelapnya bergantian (sama dengan src/sampul.js)
const campur = (w, p, ke) => "#" + [1, 3, 5].map(i => Math.round(parseInt(w.slice(i, i + 2), 16) * p + ke * (1 - p)).toString(16).padStart(2, "0")).join("");
const warna = m => { const i = KITAB.filter(x => x.fan === m.fan).findIndex(x => x.k === m.k) % 3, w = FAN.find(f => f.id === m.fan).w; return i ? campur(w, i === 1 ? .82 : .93, i === 1 ? 0 : 255) : w; };
// nomor halaman lama yang bergeser (dipakai menyatukan coretan akun, src/coret_gabung.js)
const tk = fs.readFileSync(path.join(src, "maktabah.js"), "utf8"), a0 = tk.indexOf("pasangGeser([[") + 12, GESER = new Function("GESER_CETAK", "return " + tk.slice(a0, tk.indexOf("]);", a0) + 1))(GESER_CETAK);
// soal kuis: tulisan tangan (soal_kitab.js) dan Kuis Islami yang dasarnya ada di halaman kitab itu
const { SOAL_KITAB } = await muat("soal_kitab"), { KUIS } = await muat("kuis_soal"), { masalahFq, pasangBank } = await muat("fiqih_peta"), { KITAB_BANK } = await muat("bank_tanya");
pasangBank((await muat("bank/semua")).BANK);
const bankSoal = {};
Object.values(KUIS).flat(2).forEach(q => { if (q.k !== "p" && q.k !== "b") return; const m = masalahFq(q.id); ((m && m.src) || []).forEach(([kd, n]) => { const k = KITAB_BANK[kd]; if (k) (bankSoal[k] = bankSoal[k] || []).push(q.k === "b" ? [n, "Benar atau salah? " + q.t, q.y ? ["Benar", "Salah"] : ["Salah", "Benar"], q.j || "", 1] : [n, q.t, q.o, q.j || ""]); }); });
const bagi = b => { if (!b.ar || !b.tr) return b; const p = paragraf(b.ar, b.tr), { ar, tr, ...sisa } = b; return p.length > 1 ? { ...sisa, p: p.map(x => [x.ar, x.tr]) } : b; };
const ringkas = [];
for (const m of KITAB) {
  let d = null;
  if (m.src === "paket") d = Object.values(await muat("kitab_" + m.k)).find(x => x && x.id === m.k) || Object.values(await muat("kitab_" + m.k))[0];
  else if (m.src === "teks") d = json(`aset_kitab/${m.teks}.json`);
  else if (m.src === "arbain") d = dzikir;
  const hal = d ? halamanDari(m, d) : null;
  if (!hal || !hal.length) { ringkas.push({ ...m, w: warna(m), n: 0 }); if (m.src !== "layar") throw new Error("kitab kosong: " + m.k); continue; }
  // kitab yang halamannya mengikuti cetakan (src/halaman_cetak.js): paragraf utuh cukup ditunjuk, yang terpotong ditulis
  const cet = cetakan(m.k), hc = cet && halamanCetak(m.k, hal).map(h => ({ n: h.n, hlm: h.hlm, sat: h.sat, ke: h.ke, sumber: h.sumber, di: h.di.map(u => hal.indexOf(u)), mulai: h.mulai, selesai: h.selesai,
    blok: h.blok.map(({ asal, kpl, ...b }) => { const u = hal[asal[0]].blok[asal[1]]; return b.bait || (b.ar === u.ar && (b.tr || "") === (u.tr || "")) ? { o: asal } : { o: asal, ...bagi(b) }; }) }));
  for (const h of hal) h.blok = h.blok.map(bagi);
  const byte = tulisBuku("buku-" + m.k, { k: m.k, hal, ...(hc ? { cet: hc } : null), pengantar: PENGANTAR[m.k] || null, geser: GESER.filter(g => g[0] === m.k).map(g => g.slice(1)), soal: SOAL_KITAB[m.k] || [], bank: bankSoal[m.k] || [] });
  // "Penjelasan lengkap" per fasal (src/kitab_baca.js): Safinah dan dua nazham tajwid
  if (hal.some(h => h.jelas)) tulis("fasal-" + m.k, { satuan: d.satuan || "Fasal", catatan: d.catatan || "", fasal: d.bagian.flatMap(b => b.fasal.map(n => { const f = d.fasal.find(x => x.n === n); return !f || !(f.ar || (f.bait && f.bait.length)) ? null
    : { n: f.n, j: f.j, lbl: f.lbl || "", bag: b.j, bab: f.bab || "", p: f.bait || !f.ar ? [] : paragraf(f.ar, f.tr || "").map(x => [x.ar, x.tr]), bait: (f.bait || []).map(x => ({ no: x.no, a: x.a, t: x.t, j: x.j || "" })), jelas: f.jelas || [], poin: f.poin || [], ingat: f.ingat || [], m: f.m || [], v: f.v || "", tj: f.tj || "" }; }).filter(Boolean)) });
  const isi = []; hal.forEach((h, i) => { if (h.ke) return; const t = isi[isi.length - 1]; if (!t || t.b !== h.bab) isi.push({ b: h.bab, ar: h.babAr || "", l: [[i, h.judul, h.judulAr || ""]] }); else t.l.push([i, h.judul, h.judulAr || ""]); });
  ringkas.push({ ...m, w: warna(m), n: hal.length, byte, ...(cet ? { cet: [cet.ed, cet.hal[0][0], cet.hal[cet.hal.length - 1][0], cet.hal.length] } : null) });
  tulis("isi-" + m.k, isi);
}
tulis("katalog", { kitab: ringkas, fan: FAN, pengarang: PENGARANG, status: STATUS });
const fq = await isiFiqih({ akar, muat, json, tulis });
console.log(`fiqih ${fq.ringkas.length} soal, tanpa dalil: ${fq.kosong.length} ${fq.kosong.slice(0, 5).join(" ")}`);
await isiKajian({ muat, tulis });
const tj = await isiTajwid({ muat, tulis });
const kz = await isiKuis({ muat, tulis });
console.log(`kuis ${kz.soal} soal ${Math.round(kz.byte / 1024)} KB`);
const pt = await isiPetualang({ akar, muat, tulis });
console.log(`petualangan dan ${pt.cerita} cerita ${Math.round(pt.byte / 1024)} KB`);
// tab Belajar: kelompok topik dan kata kunci lembar kerja (src/arena_belajar.js, lk_kata.js); video dan artikel terkait (src/bank/terkait.js)
{
  const ab = fs.readFileSync(path.join(src, "arena_belajar.js"), "utf8"), a = ab.indexOf("export const KELOMPOK = ") + 24, kelompok = (0, eval)(ab.slice(a, ab.indexOf("]]];", a) + 3));
  const { KATA_LK } = await muat("lk_kata"), { PETA } = await muat("petualang_isi"), { CHANNEL, TERKAIT } = await muat("bank/terkait");
  if (kelompok.flatMap(x => x[1]).length !== PETA.length || PETA.some(p => !KATA_LK[p.id])) throw new Error("topik belajar tidak lengkap");
  const { UMUM } = await muat("lk_kata");
  tulis("belajar", { kelompok, kata: KATA_LK, umum: UMUM.map(({ id, n, w, gb, g }) => ({ id, n, w, gb, g })) });
  console.log(`belajar ${kelompok.length} kelompok, terkait ${Object.keys(TERKAIT).length} soal ${Math.round(tulis("terkait", { c: CHANNEL, t: TERKAIT }) / 1024)} KB`);
}
const gm = await isiMain({ akar, muat, tulis });
console.log(`${gm.main} permainan ${Math.round(gm.byte / 1024)} KB`);
const fl = await isiFilm({ akar, muat, tulis });
console.log(`${fl.film} film ${Math.round(fl.byte / 1024)} KB`);
const km = await isiKamus({ akar, muat, tulis, keluar });
console.log(`kamus ${km.n} kalimat (${km.hp} khusus HP) ${Math.round(km.byte / 1024)} KB`);
const ct = await cetak();
console.log(ct ? `lembar cetak ${Object.entries(ct).map(([n, x]) => `${n} ${Math.round(tulis(n, x) / 1024)} KB`).join(", ")}` : "lembar cetak dilewati (paket situs belum dipasang)");
const RIWAYAT = riwayatTeks();
tulis("yang-baru", RIWAYAT.map(({ v, tgl, staf, wali, penting, cara }) => ({ v, tgl, staf: staf || [], wali: wali || [], ...(penting ? { penting: true } : {}), ...(cara ? { cara: true } : {}) })));
console.log(`tajwid ${tj.bab} bab ${Math.round(tj.byte / 1024)} KB`);
console.log(ringkas.map(m => `${m.k} ${m.n} hal ${Math.round((m.byte || 0) / 1024)} KB`).join("\n"));
const bk = bekal({ akar, keluar }); // terakhir: mendata semua berkas di atas
console.log(`bekal luring ${bk.n} berkas ${(bk.byte / 1e6).toFixed(1)} MB`);
// src/yangbaru.js memuat komponen layar; di luar browser hanya daftar RIWAYAT yang diambil
function riwayatTeks() { const t = fs.readFileSync(path.join(src, "yangbaru.js"), "utf8"), i = t.indexOf("export const RIWAYAT = [") + 23; return (0, eval)(t.slice(i, t.indexOf("\n];", i) + 2)); }
