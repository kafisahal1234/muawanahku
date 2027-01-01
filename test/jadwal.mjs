// v29.2 jadwal mengajar: jam bebas per pelajaran, bentrok menurut jam, dan jadwal lama tetap dipakai untuk tanggal yang sudah lewat.
// Jalankan: TZ=Asia/Jakarta node test/jadwal.mjs   (harus "JADWAL SALAH 0"; data contoh, tidak menulis ke server)
import { build } from "esbuild";
import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".jadwal.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
const __el = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : k === Symbol.iterator ? function* () {} : __el), set: () => true, apply: () => __el, construct: () => __el });
globalThis.document ??= __el; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.location ??= { hostname: "localhost", protocol: "http:", origin: "", pathname: "/", search: "", hash: "" }; globalThis.history ??= { replaceState() {}, pushState() {} };
globalThis.__T = new Date("2027-01-02T10:00:00+07:00").getTime(); const __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [globalThis.__T])); } static now() { return globalThis.__T; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export { S, segarkanTampilan } from "./src/store.js"; export * as J from "./src/jadwal.js"; export { nav } from "./src/ui.js";`, resolveDir: join(DIR, ".."), loader: "js" },
  bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error", loader: { ".css": "text", ".png": "dataurl", ".svg": "text" }, external: ["https://*"] });
const { L, S, segarkanTampilan, J, nav } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8")), jam = t => { globalThis.__T = new Date(t + "T10:00:00+07:00").getTime(); segarkanTampilan(); };
S.data.santriEdit = seed.santriEdit; S.data.staffEdit = seed.staffEdit; S.data.kalender = {}; S.data.jadwal = {}; S.data.absenKelas = {};
Object.defineProperty(nav, "user", { value: { kind: "staff", id: "kaafi" }, configurable: true }); segarkanTampilan();
let salah = 0; const cek = (apa, a, b = true) => { const ok = JSON.stringify(a) === JSON.stringify(b); console.log(ok ? "ok   " : "SALAH", apa, ok ? "" : `${JSON.stringify(a)} harus ${JSON.stringify(b)}`); if (!ok) salah++; };
cek("jam dirapikan", ["7", "730", "7:5", "10.15", "1015", " 7.30 ", "24.00", "abc", "9.75"].map(L.rapikanJam), ["07.00", "07.30", "07.50", "10.15", "10.15", "07.30", "", "", ""]);
cek("jadwal bawaan tetap 28 pelajaran dengan jam lama", [L.jadwalAll().length, [...new Set(L.jadwalAll().map(L.teksJam))].sort()], [28, ["10.15–11.45", "13.00–14.30"]]);
// kehadiran semester ganjil: absen pada jadwal lama
const s = L.santriList().find(x => x.kelas === "7"), rg = { dari: "2026-07-13", sampai: "2026-12-19" };
L.hariAktifDalam(rg, "kbm").forEach((t, i) => L.jadwalHari(t).filter(j => j.kelas === "7").forEach((j, k) => { if ((i + k) % 5) S.data.absenKelas[L.absenKelasKey(j.id, t)] = { jadwal: j.id, kelas: "7", mapel: j.mapel, guru: j.guru, tanggal: t, materi: "x", status: { [s.id]: (i + k) % 7 ? "H" : "A" } }; })); segarkanTampilan();
const foto = () => JSON.stringify([L.kehadiranKelas(s.id, null, rg), L.mapelKelas("7").map(m => L.kehadiranKelas(s.id, m, rg)), L.STAFF.map(g => L.kinerjaMapel(g.id, rg)), L.mapelKelas("7")]), lama = foto();
cek("ada absen untuk dibandingkan", L.kehadiranKelas(s.id, null, rg).tot > 20);
// ubah jam dan guru satu pelajaran
const a = L.jadwalAll().find(j => j.hari === "Senin" && j.kelas === "7" && j.mapel === "fiqih");
await J.simpanJadwal(a, { mulai: "07.30", selesai: "09.00", guru: "ridho" });
const b = L.jadwalAll().find(j => j.hari === "Senin" && j.kelas === "7" && j.mapel === "fiqih");
cek("jam baru berlaku", [b.mulai, b.selesai, b.guru, b.dari, b.id !== a.id, L.jadwalAll().length], ["07.30", "09.00", "ridho", "2027-01-02", true, 28]);
cek("rekap semester lalu tidak berubah", foto() === lama); cek("absen lama tetap menemukan jamnya", L.teksJam(L.jadwalById(a.id)), "10.15–11.45");
jam("2027-01-04"); cek("hari Senin memakai jadwal baru", L.jadwalHari("2027-01-04").filter(j => j.kelas === "7" && j.mapel === "fiqih").map(j => [j.id, j.mulai]), [[b.id, "07.30"]]); cek("Senin yang lalu memakai jadwal lama", L.jadwalHari("2026-12-14").filter(j => j.kelas === "7" && j.mapel === "fiqih").map(j => j.id), [a.id]);
cek("guru baru otomatis pengampu", [L.staffById("ridho").ajar.some(x => x.join() === "fiqih,7"), L.staffById("ridho").ajarAkun.some(x => x.join() === "fiqih,7")], [true, false]);
// diubah lagi sebelum pernah berjalan: tidak menambah jadwal lama
const n0 = Object.keys(S.data.jadwal).length; await J.simpanJadwal(b, { mulai: "07.45" }); cek("belum pernah berjalan: diubah di tempat", [Object.keys(S.data.jadwal).length, L.jadwalById(b.id).mulai], [n0, "07.45"]);
// sudah diabsen hari ini: perubahan mulai besok
S.data.absenKelas = { ...S.data.absenKelas, [L.absenKelasKey(b.id, "2027-01-04")]: { jadwal: b.id, kelas: "7", mapel: "fiqih", guru: "ridho", tanggal: "2027-01-04", status: { [s.id]: "H" } } }; segarkanTampilan();
await J.simpanJadwal(L.jadwalById(b.id), { mulai: "08.00", selesai: "09.15" }); const c = L.jadwalAll().find(j => j.hari === "Senin" && j.kelas === "7" && j.mapel === "fiqih");
cek("sudah diabsen: hari ini tetap, baru mulai besok", [c.dari, L.jadwalHari("2027-01-04").filter(j => j.kelas === "7" && j.mapel === "fiqih").map(j => j.id)], ["2027-01-05", [b.id]]);
// tambah di luar jam biasa, beberapa pelajaran di paruh hari yang sama
await J.simpanJadwal(null, { hari: "Senin", kelas: "7", mapel: "it", guru: "rangga", mulai: "16.00", selesai: "16.45" }); cek("tiga pelajaran atau lebih dalam sehari", L.jadwalAll().filter(j => j.hari === "Senin" && j.kelas === "7").sort(L.urutJadwal).map(L.teksJam), ["08.00–09.15", "13.00–14.30", "16.00–16.45"]);
const sl = { hari: "Senin", kelas: "7", guru: "x" }; cek("bentrok menurut jam, bersambung boleh", [["09.15", "10.00"], ["09.00", "10.00"], ["14.30", "16.00"], ["07.00", "17.00"]].map(([mulai, selesai]) => L.bentrok({ ...sl, mulai, selesai }).length), [0, 1, 0, 3]);
cek("guru yang sama di kelas lain bentrok", L.bentrok({ hari: "Senin", kelas: "9B", guru: "rangga", mulai: "16.30", selesai: "17.00" }).length, 1);
// libur sebagian: pagi dan siang
S.data.kalender = { l1: { nama: "Ujian", jenis: "atur", mulai: "2027-01-11", selesai: "2027-01-11", jam: ["j1"] } }; segarkanTampilan(); cek("KBM pagi libur", L.jadwalHari("2027-01-11").every(j => j.mulai >= "12.00") && L.jadwalHari("2027-01-11").length > 0); cek("tulisannya", L.teksLiburSebagian({ jam: ["j1"] }), "Libur KBM pagi");
// kosongkan semua
for (const j of L.jadwalAll()) await J.hapusJadwal(j); cek("dikosongkan", L.jadwalAll().length, 0); cek("rekap lama tetap sesudah dikosongkan", JSON.stringify(L.kehadiranKelas(s.id, null, rg)) === JSON.stringify(JSON.parse(lama)[0]));
cek("aplikasi versi lama tidak melihat jadwal yang sudah diganti", Object.values(S.data.jadwal).every(v => v.hapus));
console.log(`JADWAL SALAH ${salah}`); process.exit(salah ? 1 : 0);
