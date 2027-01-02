// v8.97 Jejak perubahan: siapa mengubah data apa dan kapan, lengkap dengan isi sebelum → sesudah.
// Dicatat OTOMATIS dari put()/del() di store.js (lewat S.jejak), jadi layar baru tidak perlu ingat memanggil logUbah.
// logUbah tetap dipakai layar untuk memberi judul yang lebih jelas; rincian perubahannya diambil dari sini.
// mk_log/<id> {aksi, col, id, ket, oleh, ts, beda: [{k, a, b}] (≤40), nBeda, n (jumlah data bila sekaligus banyak), pemilik, santri, pondok, data (hanya saat dihapus)}
import { S, put, get, uid } from "./store.js";
import * as L from "./logic.js";
import { nav } from "./ui.js";
import { me } from "./common.js";
import { entriRiwayat } from "./s_koreksi.js";

// koleksi yang dijaga. Bernilai 1 = penambahan data baru ikut dicatat (data induk); 0 = hanya perubahan & penghapusan (input harian sudah menyimpan pencatatnya)
const JAGA = { santriEdit: 1, staffEdit: 1, akun: 1, asramaEdit: 1, halaqahEdit: 1, dataAwal: 1, tahsinAwal: 1, target: 1, jadwal: 1, kalender: 1, alumni: 1, pengumuman: 1, dokumen: 1, slide: 1, profil: 0, ttd: 0,
  setoran: 0, tahsin: 0, absenHalaqah: 0, absenKelas: 0, nilaiMapel: 0, nilaiTahfidz: 0, raporCatatan: 0, mutabaah: 0, motd: 0, mutLibur: 0, izin: 0, bap: 0, izinGuru: 0, absenGuru: 0, absenGuruAtur: 1, kesehatan: 0, prestasi: 0 };
const ISIAN = new Set(["absenKelas", "absenHalaqah", "mutabaah", "motd", "raporCatatan"]); // melengkapi kolom kosong di sini = mengisi, bukan mengubah
// tidak pernah ikut tercatat: sidik sandi, kode akses, gambar, dan penanda teknis
const BUANG = /^(ts|id|ubah|diubah|diubahMusyrif|hash|sandiHash|kode|img|w|h|cara|hitam|foto|fotoBadan|fotoMasker|fotoBaru|posterGagal|file|poster|lampiran|sampul|token|vapid|v2|oleh|menungguReset|menyusul|butir|projek|tambahan)$/;
const kosong = v => v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length);
const polos = v => { const t = typeof v === "string" ? v : typeof v === "object" ? JSON.stringify(v) : String(v); return /^data:|^https?:\/\/firebasestorage/.test(t) ? "(berkas)" : t.length > 160 ? t.slice(0, 158) + "…" : t; };
const teks = v => (kosong(v) ? "" : v === true ? "ya" : v === false ? "tidak" : Array.isArray(v) ? (v.some(x => x && typeof x === "object") ? `${v.length} isi` : v.join(", ").slice(0, 160)) : polos(v));
export function bandingkan(a, b, col, jalur = "", out = []) {
  const kunci = [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])];
  for (const k of kunci) {
    if (!jalur && (BUANG.test(k) || (k === "guru" && col !== "halaqahEdit"))) continue;
    const x = (a || {})[k], y = (b || {})[k]; if ((kosong(x) && kosong(y)) || JSON.stringify(x) === JSON.stringify(y)) continue;
    const p = jalur ? jalur + "." + k : k, objek = v => v && typeof v === "object" && !Array.isArray(v);
    if ((objek(x) || objek(y)) && (objek(x) || kosong(x)) && (objek(y) || kosong(y)) && p.split(".").length < 4) bandingkan(x, y, col, p, out);
    else { const tx = teks(x), ty = teks(y); out.push({ k: p, a: tx, b: tx === ty ? ty + " (isi diubah)" : ty }); }
  }
  return out;
}
// salinan data yang dihapus, tanpa gambar & rahasia
function salinan(d) { const o = {}; Object.entries(d || {}).forEach(([k, v]) => { if (/^(ts|oleh|guru|diubah)$/.test(k) || !BUANG.test(k)) o[k] = v; }); const t = JSON.stringify(o, (k, v) => (typeof v === "string" && v.length > 2000 ? "(terlalu panjang)" : v)); return t.length < 40000 ? JSON.parse(t) : null; }
const pondokDari = (r, sid) => (sid && L.santriById(sid) ? L.pondokOfSantri(L.santriById(sid)) : r.pondok && /^(29|21)$/.test(r.pondok) ? r.pondok : r.kelas && typeof r.kelas === "string" ? L.pondokKelas(r.kelas) : r.asrama ? L.pondokAsrama(r.asrama) : r.halaqah ? L.pondokHalaqah(L.halaqahById(r.halaqah)) : null) || "";
export const santriDariData = (col, id, r) => (r && r.santri && typeof r.santri === "string" ? r.santri : ["santriEdit", "dataAwal", "tahsinAwal"].includes(col) ? id : col === "profil" && /^s_/.test(id) ? id.slice(2) : "");

const nama = id => (L.santriById(id) || {}).nama;
function judul(col, id, r) {
  const s = nama(santriDariData(col, id, r));
  if (col === "santriEdit") return `Data santri ${s || r.nama || ""}`;
  if (col === "staffEdit") return `Akun ${r.nama || (L.staffById(id) || {}).nama || id}`;
  if (col === "akun") return `Akun masuk ${id}`;
  if (col === "asramaEdit") return `Asrama ${(L.asramaById(id) || r).nama || ""}`;
  if (col === "halaqahEdit") return `${r.nama || "Halaqah"}`;
  if (col === "dataAwal") return `Data awal hafalan ${s || ""}`;
  if (col === "tahsinAwal") return `Posisi tahsin ${s || ""}`;
  if (col === "target") return "Target hafalan semester";
  if (col === "jadwal") return `Jadwal mengajar ${r.kelas ? "kelas " + r.kelas : ""}`.trim();
  if (col === "absenGuru") return `Absen guru ${(L.staffById(r.guru) || {}).pendek || ""}`.trim();
  if (col === "absenGuruAtur") return "Pengaturan absen guru";
  if (col === "kalender") return id === "setelan" ? "Setelan kalender" : `Libur: ${r.nama || ""}`;
  if (col === "alumni") return `Alumni ${r.nama || ""}`;
  if (col === "pengumuman") return `Pengumuman: ${r.judul || ""}`;
  if (col === "dokumen") return `Info Pondok: ${r.judul || ""}`;
  if (col === "slide") return `Poster tamu ${r.judul ? ": " + r.judul : ""}`.replace(" :", ":");
  if (col === "profil") return `Profil ${s || (L.staffById(id) || {}).nama || ""}`;
  if (col === "ttd") return `Tanda tangan ${(L.staffById(id) || {}).pendek || ""}`;
  if (col === "nilaiTahfidz") return `Nilai ujian tahfidz ${s || ""}`;
  if (col === "raporCatatan") return `Catatan rapor ${s || ""}`;
  if (col === "kesehatan") return `Catatan kesehatan ${s || ""}`;
  if (col === "bap") return `Berita acara pelanggaran ${s || ""}`;
  if (col === "cekSehat") return `Cek kesehatan ${s || ""}`;
  if (col === "prestasi") return `Prestasi ${s || ""}`;
  if (col === "mutLibur") return "Hari mutaba'ah tidak dinilai";
  const e = entriRiwayat(col, [r]); return `${e.jud}${e.det ? " · " + e.det : ""}`;
}
const pelaku = () => { const m = me(), u = nav.user; return m ? m.id : u && u.kind === "wali" ? "w:" + u.id : ""; };

let antre = [], jam = 0; const barusan = new Map(); // perubahan menunggu judul dari logUbah; "col/id" → waktu logUbah terakhir (hapus: logUbah dipanggil sebelum del)
const kunci = (c, i) => c + "/" + i;
S.jejak = (aksi, col, id, lama, baru) => {
  if (!(col in JAGA) || !pelaku() || (nav.user.kind === "wali" && col !== "santriEdit")) return;
  const ur = !!S.sedangUrung; if (antre.length && !!antre[0].ur !== ur) kosongkan(); // tombol Urungkan selalu tercatat, terpisah dari perubahan asalnya
  if (!lama && !JAGA[col] && !ur) return;
  const t = barusan.get(kunci(col, id)); if (aksi === "hapus" && !ur && t && Date.now() - t < 8000) { barusan.delete(kunci(col, id)); return; }
  const beda = aksi === "hapus" ? [] : bandingkan(lama, baru, col); if (aksi !== "hapus" && !beda.length) return;
  if (!ur && lama && ISIAN.has(col) && aksi !== "hapus" && beda.every(x => x.a === "")) return;
  if (baru && baru.hapus && !(lama && lama.hapus)) aksi = "hapus";
  antre.push({ aksi, col, id, lama, r: { ...(lama || {}), ...(baru || {}) }, beda, ur });
  clearTimeout(jam); jam = setTimeout(kosongkan, 900);
};
// v19.8 riwayat perubahan bisa dibaca semua staf: untuk data sensitif hanya dicatat SIAPA mengubah APA (nama kolom), tanpa isi
// (keluhan, obat, kronologi pelanggaran), dan salinan data yang dihapus tidak disimpan.
const RAHASIA = new Set(["kesehatan", "bap", "cekSehat"]);
const samarkan = o => { if (!RAHASIA.has(o.col)) return o; const { data, ...x } = o;
  return { ...x, ket: (o.n ? `${o.n} ` : "") + judul(o.col, o.id, { santri: o.santri }), beda: (o.beda || []).map(b => ({ k: String(b.k).replace(/^@[^|]*\|/, ""), a: "(dirahasiakan)", b: "(dirahasiakan)" })) }; };
const tulis = o => put("log", uid("l"), { ...samarkan(o), oleh: pelaku() || "?", ts: Date.now() });
const pokok = x => { const sid = santriDariData(x.col, x.id, x.r); return { pemilik: x.r.guru || x.r.pencatat || (x.lama && x.lama.oleh) || "", santri: sid, pondok: pondokDari(x.r, sid) }; };
const potong = b => ({ beda: b.slice(0, 40), nBeda: b.length });
const tanda = x => (x.ur ? "Diurungkan: " : "");
function kosongkan() {
  clearTimeout(jam); const l = antre; antre = []; const g = {}; l.forEach(x => (g[x.col] = g[x.col] || []).push(x));
  Object.values(g).forEach(xs => {
    if (xs.length <= 3) return xs.forEach(x => tulis({ aksi: x.aksi, col: x.col, id: x.id, ket: (tanda(x) + judul(x.col, x.id, x.r)).slice(0, 200), ...pokok(x), ...potong(x.beda), ...(x.aksi === "hapus" ? { data: salinan(x.lama) } : {}) }));
    const p = [...new Set(xs.map(x => pokok(x).pondok))];
    tulis({ aksi: xs[0].aksi, col: xs[0].col, id: "banyak", n: xs.length, ket: `${tanda(xs[0])}${xs.length} data sekaligus: ${judul(xs[0].col, xs[0].id, xs[0].r)}, dan lainnya`.slice(0, 200), pondok: p.length === 1 ? p[0] : "", ...potong(gabung(xs)) });
  });
}
const gabung = xs => xs.flatMap(x => x.beda.map(b => ({ ...b, k: `@${judul(x.col, x.id, x.r).slice(0, 70)}|${b.k}` })));
if (typeof addEventListener === "function") addEventListener("pagehide", kosongkan);

export function logUbah(aksi, col, id, ket, data) {
  const ambil = antre.filter(x => x.col === col); if (ambil.length) antre = antre.filter(x => x.col !== col); else barusan.set(kunci(col, id), Date.now());
  const x = ambil.find(y => y.id === id) || ambil[0], r = (x && x.r) || data || get(col, id) || {};
  const beda = ambil.length > 1 ? gabung(ambil) : x ? x.beda : [], sid = santriDariData(col, id, r);
  return tulis({ aksi, col, id, ket: String(ket || "").slice(0, 200), ...(ambil.length > 1 ? { n: ambil.length } : {}), ...(x ? pokok(x) : { pemilik: r.guru || r.oleh || "", santri: sid, pondok: pondokDari(r, sid) }), ...potong(beda), ...(aksi === "hapus" ? { data: salinan(data || (x && x.lama)) } : {}) });
}

// ---------- membaca jejak ----------
export const BIDANG = {
  santri: { n: "Santri & akun", cols: ["santriEdit", "staffEdit", "akun", "profil", "ttd", "alumni", "asramaEdit", "halaqahEdit"], w: ["wadir_tahfidz", "wadir_kesantrian"] },
  tahfidz: { n: "Tahfidz", cols: ["setoran", "tahsin", "tahsinAwal", "dataAwal", "target", "absenHalaqah", "nilaiTahfidz"], w: ["wadir_tahfidz"] },
  mapel: { n: "Mapel & jadwal", cols: ["absenKelas", "nilaiMapel", "jadwal", "izinGuru", "silabus"], w: ["wadir_kurikulum"] },
  asrama: { n: "Asrama & kesantrian", cols: ["mutabaah", "motd", "mutLibur", "izin", "bap", "raporCatatan", "kesehatan", "prestasi"], w: ["wadir_kesantrian"] },
  info: { n: "Kalender & info", cols: ["kalender", "pengumuman", "dokumen", "slide"], w: ["wadir_kurikulum"] },
};
// Wadir di bidang santri hanya melihat yang menyangkut bidangnya, bukan urusan akun
const COL_WADIR = { wadir_tahfidz: ["halaqahEdit", "santriEdit"], wadir_kesantrian: ["asramaEdit", "santriEdit"] };
export const bidangCol = c => Object.keys(BIDANG).find(k => BIDANG[k].cols.includes(c)) || "info";
export function lihatSemua(m) { return !!m && (m.roles || []).some(r => ["server", "admin", "mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].includes(r)); }
// saringan hak lihat: Admin & Mudir umum = semua; Mudir pondok = pondoknya; Wadir = bidangnya (Kesantrian: pondoknya)
export function bolehLihat(m) {
  const R = m.roles || [], mp = L.mudirPondok(m);
  if (L.akunTinggi(m) || (mp && mp.length > 1)) return () => true;
  const cols = new Set(); ["wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].filter(r => R.includes(r)).forEach(r => { Object.values(BIDANG).forEach(b => { if (b.w.includes(r) && b !== BIDANG.santri) b.cols.forEach(c => cols.add(c)); }); (COL_WADIR[r] || []).forEach(c => cols.add(c)); });
  const pks = R.includes("wadir_kesantrian") && !R.includes("wadir_tahfidz") && !R.includes("wadir_kurikulum") ? m.pondok : "";
  const pd = x => x.pondok || pondokDari({ ...(x.data || {}), ...(x.santri ? { santri: x.santri } : {}) }, x.santri || santriDariData(x.col, x.id, x.data)) || "";
  return x => (mp && pd(x) === mp[0]) || (cols.has(x.col) && (!pks || pd(x) === pks));
}
const NAMA = { nama: "Nama", panggilan: "Panggilan", nis: "NIS", lahir: "Tanggal lahir", hpWali: "No. WA wali", kelas: "Kelas", asrama: "Asrama", halaqah: "Halaqah", ayah: "Ayah", ibu: "Ibu", musyrif: "Wali asrama", guru: "Guru", roles: "Peran", username: "Username", pendek: "Nama pendek", ajar: "Mapel yang diajar", pondok: "Pondok", mudirPondok: "Mudir pondok", hapus: "Dihapus", nonaktif: "Dinonaktifkan", email: "Email",
  tanggal: "Tanggal", jenis: "Jenis", juz: "Juz", baris: "Baris", nilai: "Nilai", lulus: "Lulus", salah: "Kesalahan", sebelum: "Baris sebelum", sesudah: "Baris sesudah", halDari: "Dari halaman", halSampai: "Sampai halaman", status: "Kehadiran", materi: "Materi", target: "Target", catatan: "Catatan", teks: "Catatan", sesi: "Sesi", jilid: "Jilid", dari: "Dari", sampai: "Sampai", tingkat: "Tingkat", posisi: "Posisi", selesai: "Juz selesai", aktif: "Juz berjalan", awalSemHal: "Hafalan awal semester (hal)",
  pts: "Nilai UTS", pas: "Nilai UAS", projekNilai: "Nilai projek", projekList: "Daftar projek", aspek: "Aspek", mapel: "Mapel", ibadah: "Ibadah", adab: "Adab", waktu: "Waktu", mulai: "Mulai", selesaiTgl: "Selesai", keluar: "Keluar", kembali: "Kembali", kembaliAktual: "Kembali sebenarnya", telat: "Terlambat", keperluan: "Keperluan", sebab: "Karena", alasan: "Alasan", penjemput: "Penjemput", pelanggaran: "Pelanggaran", pelanggaranNama: "Pelanggaran", poin: "Poin", tindakan: "Tindakan", kronologi: "Kronologi",
  judul: "Judul", isi: "Isi", link: "Tautan", lulus_: "Lulus", lanjut: "Melanjutkan ke", kota: "Kota", hp: "No. HP", hafalan: "Hafalan", alamat: "Alamat", hari: "Hari", jam: "Jam", untuk: "Untuk", kategori: "Kategori", slogan: "Slogan", bukuPdf: "Buku PDF", bukuVideo: "Video tajwid", pengetahuan: "Pengetahuan AI", jamHalaqah: "Jam halaqah", jamMutabaah: "Jam mutaba'ah", kbmTunda: "Jeda pengingat KBM", hijriAwal: "Awal bulan Hijriah", ganjilMulai: "Ganjil mulai", ganjilSelesai: "Ganjil selesai", genapMulai: "Genap mulai", genapSelesai: "Genap selesai", mid: "Tengah semester", smt: "Akhir semester", privatKabar: "Sembunyi dari wali", tglLahir: "Tanggal lahir" };
const ST = { H: "Hadir", S: "Sakit", I: "Izin", A: "Alpa", M: "Masbuq" }; // terlambat halaqah tersimpan di `telat` (Ya/Tidak), lihat L.statusAbsen
const rapi = k => String(k).replace(/_/g, " ").replace(/([a-z])([A-Z])/g, (_, a, b) => a + " " + b.toLowerCase()).replace(/^./, c => c.toUpperCase());
const namaNilai = (akhir, v, col) => { if (v === "" || v == null) return "kosong"; if (["asrama"].includes(akhir)) return (L.asramaById(v) || {}).nama || v; if (akhir === "halaqah") return (L.halaqahById(v) || {}).nama || v; if (["musyrif", "guru"].includes(akhir)) return (L.staffById(v) || {}).nama || v; if (akhir === "mapel") return (L.mapelById(v) || {}).nama || v; if (akhir === "santri") return nama(v) || v;
  if (akhir === "roles") return String(v).split(", ").map(r => L.ROLE_LABEL[r] || r).join(", ");
  if (/^(H|S|I|A|M)$/.test(v) && /absen|motd/.test(col)) return ST[v]; if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return L.fmtTgl(v, false); if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return L.fmtDT(v); return v; };
// satu perubahan → {label, dari, ke} dalam bahasa sehari-hari
export function bacaBeda(x, b) {
  let k = b.k, dpn = ""; const m = /^@(.*?)\|(.*)$/.exec(k); if (m) { dpn = m[1]; k = m[2]; }
  const bag = k.split("."), akhir = bag.length === 1 ? bag[0] : "", mp = L.mapelById(((x.data || {}).mapel) || String(x.id).split("_")[0]);
  const lb = bag.map((p, i) => (nama(p) ? nama(p) : i && bag[0] === "aspek" && /^\d+$/.test(p) ? (mp && mp.aspek && mp.aspek[p] ? L.namaAspekPendek(mp.aspek[p]) : "aspek " + (Number(p) + 1)) : bag[0] === "projekNilai" && i === 1 ? "projek " + p.replace("p", "") : i === 0 && x.col === "alumni" && p === "lulus" ? "Tahun lulus" : i === 0 && x.col === "izin" && p === "status" ? "Status" : i === 0 ? NAMA[p] || rapi(p) : (L.staffById(p) || {}).pendek || rapi(p)));
  return { label: [dpn, lb.join(" · ")].filter(Boolean).join(": "), dari: namaNilai(akhir, b.a, x.col), ke: namaNilai(akhir, b.b, x.col) };
}
