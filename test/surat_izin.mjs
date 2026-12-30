// v25.3 surat izin Kesantrian mengisi absen halaqah, absen kelas, dan Mutaba'ah; bobot; data belum cukup. Harus "SALAH 0".
// Jalankan: TZ=Asia/Jakarta node test/halaqah_malam.mjs   (harus "SALAH 0"; data contoh)
import { build } from "esbuild";
import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".surat_izin.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
const __FIX = new Date("2027-01-15T22:00:00+07:00").getTime(), __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [__FIX])); } static now() { return __FIX; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export { S, segarkanTampilan } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
const { L, S, segarkanTampilan } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8"));
S.data.santriEdit = JSON.parse(JSON.stringify(seed.santriEdit)); S.data.staffEdit = seed.staffEdit;
S.data.kalender = { setelan: { mulaiPakai: "2026-11-16", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-11", genapMid: "2027-03-20", genapSelesai: "2027-06-19" } };

let salah = 0; const cek = (apa, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); console.log(ok ? "ok   " : "SALAH", apa, JSON.stringify(a), ok ? "" : "harus " + JSON.stringify(b)); if (!ok) salah++; };
const s = L.santriList().find(x => L.pondokOfSantri(x) === "29" && x.kelas === "7" && x.asrama), temanHq = L.santriHalaqah(s.halaqah).find(x => x.id !== s.id), ps = "29", rg = { dari: "2027-01-11", sampai: "2027-01-15" };
const sel = "2027-01-12", rab = "2027-01-13", kam = "2027-01-14", jum = "2027-01-15", hr = L.hariRentang(rg.dari, rg.sampai), penuh = [...Array(21).keys()], adab = [...Array(15).keys()];
// sepekan: semua sesi dan pertemuan diabsen Hadir; Mutaba'ah lengkap kecuali hari yang disebut
const susun = (tanpaMut = [], simpanS = true) => { S.data.absenHalaqah = {}; S.data.absenKelas = {}; S.data.mutabaah = {};
  hr.forEach(t => { L.sesiAktif(t, ps).forEach(se => { S.data.absenHalaqah[L.halaqahKey(s.halaqah, t, se)] = { halaqah: s.halaqah, tanggal: t, sesi: se, status: { [temanHq.id]: "H", ...(simpanS ? { [s.id]: "H" } : {}) } }; });
    L.jadwalHari(t).filter(j => j.kelas === s.kelas).forEach(j => { S.data.absenKelas[L.absenKelasKey(j.id, t)] = { jadwal: j.id, kelas: j.kelas, mapel: j.mapel, tanggal: t, status: simpanS ? { [s.id]: "H" } : { x: "H" } }; });
    if (!tanpaMut.includes(t)) S.data.mutabaah[L.mutKey(s.id, t)] = { santri: s.id, tanggal: t, butir: 21, adab, ibadah: penuh.filter(i => L.ibadahBerlaku(t, i, ps)) }; }); segarkanTampilan(); };
const surat = o => { S.data.izin = o ? { i1: { id: "i1", santri: s.id, jenis: "Perpulangan", alasan: "Uji", keluar: "2027-01-12T07:30:00+07:00", kembali: "2027-01-14T17:00:00+07:00", status: "aktif", oleh: "x", ts: 1, ...o } } : {}; segarkanTampilan(); };
const st = t => L.sesiAktif(t, ps).map(se => L.statusHalaqah(s, t, se)).join(""), hq = () => { const k = L.kehadiranHalaqah(s.id, rg); return [k.H, k.I, k.S, k.pct]; }, kl = () => { const k = L.kehadiranKelas(s.id, null, rg); return [k.H, k.I, k.S, k.pct]; }, mt = () => { const m = L.mutPersen(s.id, rg); return [m.ibadah, m.adab, m.kosong]; };
susun(); surat(null); const nK = L.kehadiranKelas(s.id, null, rg).tot; cek("tanpa surat: semua 100", [hq()[3], kl()[3], mt()], [100, 100, [100, 100, 0]]);
surat({}); cek("surat terbit sesudah absen disimpan: Shubuh sebelum berangkat tetap Hadir, sesudahnya Izin", [st(sel), st(rab), st(kam)], ["HII", "III", "III"]);
cek("belum dicatat kembali: tetap izin, bukan alpa", [st(jum), L.kehadiranHalaqah(s.id, rg).A], ["III", 0]);
surat({ status: "kembali", kembaliAktual: "2027-01-15T06:00:00+07:00", telat: true }); cek("dicatat kembali Jumat 06.00: Shubuh izin, Dhuha Hadir lagi", st(jum), "IHH");
cek("izin biasa: nilai 50 per sesi yang diabsen", hq(), [6, 9, 0, 70]); cek("kelas ikut surat", [kl()[1] > 0, kl()[0] + kl()[1], kl()[2]], [true, nK, 0]);
susun([sel, rab, kam]); surat({ status: "kembali", kembaliAktual: "2027-01-15T06:00:00+07:00" });
const hariPenuh = [rab, kam], ibSen = L.ibadahHari("2027-01-11", ps).length; cek("hari pulang penuh dikenali", hr.map(t => !!L.suratPenuh(s, t)), [false, false, true, true, false]);
{ const l = [...hariPenuh.flatMap(t => L.nilaiIbadah(s, t, null))]; cek("hari pulang tanpa isian: hanya 3 butir halaqah per hari, bernilai 0,5", [l.length, l.every(x => x[2] === L.BOBOT_ABSEN.I && /^Halaqah/.test(x[0]))], [6, true]); }
{ const j = L.nilaiIbadah(s, jum, S.data.mutabaah[L.mutKey(s.id, jum)]); cek("hari kembali: butir sebelum tiba tidak dihitung, halaqah Shubuh izin", [j.some(x => /Tahajjud|takbiratul ihram bersama imam/.test(x[0]) && /Shubuh|Tahajjud/.test(x[0])), j.find(x => /ba'da Shubuh/.test(x[0]))[3]], [false, "I"]); }
{ const m = mt(); cek("Mutaba'ah pekan: izin tidak menurunkan Ibadah, Adab, dan hari kosong (yang turun Kehadiran halaqah)", [m, L.mutPersen(s.id, rg).ibadahHq], [[100, 100, 0], 92]); console.log("     butir pekan Senin", ibSen); }
surat({ sebab: "sakit", status: "kembali", kembaliAktual: "2027-01-15T06:00:00+07:00" }); cek("pulang karena sakit: tercatat Sakit, tidak mengurangi", [st(rab), hq()[3], kl()[3], mt()], ["SSS", 100, 100, [100, 100, 0]]); cek("sakit 9 dari 15 sesi: data belum cukup", [L.dataCukup(L.kehadiranHalaqah(s.id, rg)), L.teksAbsen(L.kehadiranHalaqah(s.id, rg), "halaqah")], [false, "dari 15 halaqah, 9 sakit · data belum cukup"]);
susun([sel, rab, kam], false); surat({ status: "kembali", kembaliAktual: "2027-01-15T06:00:00+07:00" }); cek("ustadz tidak mengisi santri itu: tetap terisi Izin dari surat", [st(rab), hq()[1]], ["III", 9]);
S.data.absenHalaqah = {}; segarkanTampilan(); cek("sesi yang tidak diabsen sama sekali tidak dihitung", hq(), [0, 0, 0, null]);
susun(); surat({ sebab: "sakit" }); S.data.kalender = { ...S.data.kalender, l1: { jenis: "pondok", nama: "Uji", mulai: rab, selesai: rab } }; segarkanTampilan(); cek("libur pondok saat pulang: tidak dihitung", [st(rab), L.kehadiranHalaqah(s.id, rg).tot], ["", 12]); S.data.kalender = { setelan: S.data.kalender.setelan };
surat(null); cek("surat dihapus: isian ustadz berlaku lagi", [st(rab), hq()[3]], ["HHH", 100]);
surat({ keluar: "2026-12-29T07:00:00+07:00", kembali: "2027-01-02T17:00:00+07:00", status: "kembali", kembaliAktual: "2027-01-02T17:00:00+07:00" }); S.data.absenHalaqah[L.halaqahKey(s.halaqah, "2026-12-30", "Dhuha")] = { halaqah: s.halaqah, tanggal: "2026-12-30", sesi: "Dhuha", status: { [s.id]: "H" } }; segarkanTampilan(); cek("sebelum 4 Januari surat tidak mengubah absen lama", L.statusHalaqah(s, "2026-12-30", "Dhuha"), "H");
// isian otomatis dari surat gugur bila suratnya tidak berlaku lagi; isian ustadz tidak
{ susun(); surat({}); const k = L.halaqahKey(s.halaqah, rab, "Dhuha"), oto = L.tandaSurat({}, s.id, "I", rab, "08.00"); cek("tanda surat pada isian otomatis, tidak pada isian ustadz", [oto, L.tandaSurat(S.data.absenHalaqah[k], s.id, "I", rab, "08.00")], ["i1", null]);
  S.data.absenHalaqah[k].status[s.id] = "I"; S.data.absenHalaqah[k].surat = { [s.id]: "i1" }; const d = () => L.statusHalaqah(s, rab, "Dhuha"); segarkanTampilan(); const a = d(); surat({ status: "kembali", kembaliAktual: "2027-01-12T18:00:00+07:00" }); const b = d(), h = L.statusHalaqah(s, rab, "Malam"); surat({ id: "i2" }); S.data.izin = { i9: { ...S.data.izin.i1, santri: "lain" } }; segarkanTampilan();
  cek("surat masih berlaku / kembali lebih awal / surat dihapus", [a, b, h, d()], ["I", null, "H", null]); }
const ex = { santri: s.id, sebab: "sakit", alasan: "Uji demam", oleh: "x" }, mus = L.asramaById(s.asrama).musyrif, lain = L.STAFF.find(g => g.id !== mus && !(g.roles || []).some(r => ["admin", "mudir", "wadir_kesantrian"].includes(r))).id;
cek("sakit apa: wali asrama dan orang tua terbaca, guru lain tidak", [L.karenaSurat(ex, { kind: "staff", id: mus }), L.karenaSurat(ex, { kind: "wali", id: s.id }), L.karenaSurat(ex, { kind: "staff", id: lain })], ["Sakit: Uji demam", "Sakit: Uji demam", "Sakit"]);
console.log("SALAH", salah); process.exit(salah ? 1 : 0);
