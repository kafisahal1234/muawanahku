// Daftar Video Islami: jatah channel, batas siaran langsung, kategori, pilihan pondok. Harus "VIDEO SALAH 0". Jalankan: node test/video_daftar.mjs
import { gabung, tandaiPilihan, kategoriV, CHANNEL } from "../tools/artikel/video.mjs";
let salah = 0; const cek = (n, ok) => { if (!ok) { salah++; console.log("SALAH", n); } };
const H = 864e5, now = Date.parse("2026-12-31T12:00:00Z"), v = (s, n, t, x = {}) => ({ i: s + n, j: `Judul kajian ${s} ${n}`, s, k: "hikmah", t: now - t * H, d: 600, ...x });
const banyak = Array.from({ length: 80 }, (_, n) => v("buya", n, n / 4)), jarang = [v("qs", 1, 290), v("qs", 2, 300), v("halimah", 1, 372)];
const live = Array.from({ length: 9 }, (_, n) => v("uah", n, n, { l: 1, d: 5400 })), sedang = Array.from({ length: 12 }, (_, n) => v("khalid", n, n, { d: 3000 }));
const g = gabung([], [...banyak, ...jarang, ...live, ...sedang], now), n = s => g.filter(x => x.s === s).length;
cek("channel rajin dibatasi", n("buya") === 45); cek("channel jarang tetap ada", n("qs") === 2 && n("halimah") === 1);
cek("siaran langsung paling banyak 2", n("uah") === 2); cek("30-60 menit paling banyak 6", n("khalid") === 6);
cek("urut terbaru", g.every((x, i) => !i || g[i - 1].t >= x.t));
const p = tandaiPilihan(g, [{ i: "qs1" }, v("nu", 5, 900)]); cek("pilihan bertanda dan tidak dobel", p.filter(x => x.p).length === 2 && p.length === g.length + 1);
const ramai = CHANNEL.filter(c => c.k !== "tajwid").flatMap((c, k) => Array.from({ length: 60 }, (_, n) => v(c.id, n, n + k / 50)));
const r = gabung([], ramai, now); cek("total 500", r.length === 500); cek("semua channel ada", CHANNEL.filter(c => c.k !== "tajwid" && c.id !== "gontor2").every(c => r.filter(x => x.s === c.id).length >= 16 || c.id === "gontor"));
const c = id => CHANNEL.find(x => x.id === id);
for (const [j, id, k] of [["BERDAMAILAH DENGAN SAUDARA | Tausiyah Buya Yahya di Maulid Akbar Al-Bahjah", "buya", "hikmah"], ["Ngaji Kitab Riyadhusshalihin 202 | Masjid Hajjah Rohana", "uas", "quran"],
  ["Pengenalan Kepribadian & Pendidikan di Keluarga", "uah", "keluarga"], ["Hukum Ustadz Menerima Imbalan", "buya", "fiqih"], ["Utang dan Akad Jual Beli", "buya", "muamalah"], ["Kesunnahan Dalam Sholat", "buya", "ibadah"]])
  { const h = kategoriV(j, c(id)); cek(`${j} → ${h}, seharusnya ${k}`, h === k); }
console.log("VIDEO SALAH " + salah); process.exit(salah ? 1 : 0);
