// v25.3 Halaqah Malam di Mutaba'ah: catatan lama tidak turun nilainya, catatan baru dihitung 21 butir, libur sesi Malam dikeluarkan.
// Jalankan: TZ=Asia/Jakarta node test/halaqah_malam.mjs   (harus "SALAH 0"; data contoh)
import { build } from "esbuild";
import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".malam.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
const __FIX = new Date("2027-01-08T10:00:00+07:00").getTime(), __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [__FIX])); } static now() { return __FIX; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export { S, segarkanTampilan } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
const { L, S, segarkanTampilan } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8"));
S.data.santriEdit = JSON.parse(JSON.stringify(seed.santriEdit)); S.data.staffEdit = seed.staffEdit;
S.data.kalender = { setelan: { mulaiPakai: "2026-11-16", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-20", genapSelesai: "2027-06-19" } };

let salah = 0; const cek = (apa, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); console.log(ok ? "ok   " : "SALAH", apa, JSON.stringify(a), ok ? "" : "harus " + JSON.stringify(b)); if (!ok) salah++; };
const semuaIb = (await import("../src/data.js")).DATA?.ibadah || [];
const s0 = L.santriList().find(s => L.pondokOfSantri(s) === "29"), p = "29", lama = [...Array(20).keys()], M = L.IB_MALAM, adab = [...Array(15).keys()];
const isi = l => { S.data.mutabaah = Object.fromEntries(l.map(([t, o]) => [L.mutKey(s0.id, t), { santri: s0.id, tanggal: t, adab, ...o }])); segarkanTampilan(); };
const nilai = t => ((l = L.nilaiIbadah(s0, t, S.data.mutabaah[L.mutKey(s0.id, t)])) => Math.round(l.reduce((a, x) => a + x[2], 0) / l.length * 100))(), /* dengan butir halaqah; persen Ibadah sendiri tidak memuatnya sejak 4 Januari 2027 */ ibd = t => L.mutPersen(s0.id, { dari: t, sampai: t }).ibadah, butir = t => L.mutPerButir(s0.id, { dari: t, sampai: t }).ibadah[M], nama = l => l.map(([n]) => n);
S.data.absenHalaqah = {}; S.data.mutabaah = {}; segarkanTampilan();
const kam = "2026-12-31", rabu = "2026-12-30", sen = "2027-01-04";
cek("indeks", M, 20); cek("mulai", L.MALAM_MULAI, kam);
cek("formulir 30 Des tanpa Halaqah Malam", nama(L.ibadahHari(rabu, p)).includes("Halaqah Malam"), false);
const f = nama(L.ibadahHari(sen, p)); cek("letaknya sesudah Ba'diyah Isya", f[f.indexOf("Sholat Ba'diyah Isya") + 1], "Halaqah Malam"); cek("jumlah butir Senin", f.length, 21);
isi([[rabu, { ibadah: lama }]]); cek("catatan lama tetap 100", [nilai(rabu), butir(rabu)], [100, null]);
isi([[sen, { ibadah: lama }]]); cek("aplikasi belum diperbarui tetap 100", [nilai(sen), butir(sen)], [100, null]); cek("rapor tetap 20 butir", L.butirRapor(L.mutPerButir(s0.id, { dari: sen, sampai: sen }).ibadah).length, 20);
isi([[sen, { ibadah: [...lama, M], butir: 21 }]]); cek("catatan baru lengkap 100", [nilai(sen), butir(sen)], [100, 100]); cek("rapor 21 butir", L.butirRapor(L.mutPerButir(s0.id, { dari: sen, sampai: sen }).ibadah).length, 21);
isi([[sen, { ibadah: lama, butir: 21 }]]); cek("tidak dicentang dan tidak diabsen: tidak dihitung", [nilai(sen), butir(sen)], [100, null]);
const kunci = L.halaqahKey(s0.halaqah, sen, "Malam"), absen = st => { S.data.absenHalaqah = { [kunci]: { halaqah: s0.halaqah, tanggal: sen, sesi: "Malam", status: { [s0.id]: st } } }; segarkanTampilan(); return L.mutAuto(s0, sen)[M]; };
cek("otomatis dari absen: hadir, alpa", [absen("H"), absen("A")], [true, false]); S.data.absenHalaqah = {}; segarkanTampilan(); cek("belum diabsen", L.mutAuto(s0, sen)[M], null);
S.data.kalender = { ...S.data.kalender, l1: { jenis: "atur", nama: "Uji", mulai: sen, selesai: sen, halaqah: ["Malam"], hari: [], jam: [] } }; segarkanTampilan();
cek("sesi Malam libur: tidak tampil dan tidak dihitung", [nama(L.ibadahHari(sen, p)).includes("Halaqah Malam"), nilai(sen)], [false, 100]);
// libur di Kalender: Mutaba'ah tidak boleh menghitung halaqah yang libur sebagai kosong
const HAL = /^Halaqah /, tanpaHal = [...lama, M].filter(i => !HAL.test(semuaIb[i]));
const liburkan = (o, pd = p) => { S.data.kalender = { setelan: S.data.kalender.setelan, l1: { nama: "Uji", mulai: sen, selesai: sen, ...o } }; segarkanTampilan(); return nama(L.ibadahHari(sen, pd)).filter(n => HAL.test(n)); };
isi([[sen, { ibadah: tanpaHal, butir: 21 }]]);
const hadirkan = o => { S.data.absenHalaqah = Object.fromEntries(Object.entries(o).map(([se, st]) => [L.halaqahKey(s0.halaqah, sen, se), { halaqah: s0.halaqah, tanggal: sen, sesi: se, status: { [s0.id]: st === "T" ? "H" : st }, ...(st === "T" ? { telat: { [s0.id]: true } } : {}) }])); segarkanTampilan(); };
hadirkan({ Shubuh: "A", Dhuha: "A", Malam: "A" });
cek("tanpa libur, alpa tiga halaqah: nilai turun", [liburkan({ jenis: "atur", halaqah: [], hari: [], jam: [], pondok: "21" }).length, nilai(sen)], [3, 86]);
S.data.kalender = { setelan: S.data.kalender.setelan }; segarkanTampilan();
// v25.3 bobot absen halaqah (hadir 100, terlambat 80, izin 50, sakit tidak dihitung, alpa 0), berlaku untuk kehadiran dan Mutaba'ah
const B = L.BOBOT_ABSEN, kh = t => { const k = L.kehadiranHalaqah(s0.id, { dari: t, sampai: t }); return [k.pct, k.T, k.tot]; }, hr = B.T;
hadirkan({ Shubuh: "H", Dhuha: "H", Malam: "T" }); cek("terlambat: kehadiran, Mutaba'ah, status", [kh(sen), butir(sen), nilai(sen), L.statusHalaqah(s0, sen, "Malam")], [[Math.round((2 + hr) / 3 * 100), 1, 3], hr * 100, Math.round((20 + hr) / 21 * 100), "T"]);
hadirkan({ Shubuh: "H", Dhuha: "H", Malam: "I" }); cek("persen Ibadah tidak ikut terpotong halaqah", ibd(sen), 100); cek("izin tetap mengurangi", [kh(sen)[0], butir(sen), nilai(sen)], [Math.round((2 + B.I) / 3 * 100), B.I * 100, Math.round((20 + B.I) / 21 * 100)]);
hadirkan({ Shubuh: "H", Dhuha: "H", Malam: "S" }); cek("sakit tidak dihitung", [kh(sen)[0], butir(sen), nilai(sen)], [100, null, 100]);
hadirkan({ Shubuh: "H", Dhuha: "H", Malam: "A" }); cek("alpa", [kh(sen)[0], butir(sen)], [67, 0]);
hadirkan({ Shubuh: "S", Dhuha: "S", Malam: "S" }); cek("sakit semua sesi: kehadiran kosong, bukan 0", kh(sen), [null, 0, 3]);
hadirkan({ Shubuh: "H", Dhuha: "H", Malam: "H" }); cek("diabsen setelah Mutaba'ah disimpan: ikut absen", [butir(sen), nilai(sen)], [100, 100]);
// hari sebelum 31 Desember memakai hitungan lama
S.data.absenHalaqah = { [L.halaqahKey(s0.halaqah, rabu, "Dhuha")]: { halaqah: s0.halaqah, tanggal: rabu, sesi: "Dhuha", status: { [s0.id]: "I" } } }; isi([[rabu, { ibadah: lama }]]); cek("30 Des: izin tetap seperti dulu, centang tersimpan dipakai", [kh(rabu)[0], nilai(rabu)], [0, 100]);
S.data.absenHalaqah = {}; isi([[sen, { ibadah: tanpaHal, butir: 21 }]]);
cek("semua halaqah libur: butirnya hilang, nilai tetap 100", [liburkan({ jenis: "atur", halaqah: ["Shubuh", "Dhuha", "Malam"], hari: [], jam: [] }), nilai(sen)], [[], 100]);
console.log("SALAH", salah);
