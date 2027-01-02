// Absen guru mapel berbasis lokasi: jarak, batas waktu, masa saklar, rekap. Jalankan: TZ=Asia/Jakarta node test/absen_guru.mjs (harus "ABSEN GURU SALAH 0").
import { build } from "esbuild";
import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".absen_guru.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
const __el = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : k === Symbol.iterator ? function* () {} : __el), set: () => true, apply: () => __el, construct: () => __el });
globalThis.document ??= __el; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.location ??= { hostname: "localhost", protocol: "http:", origin: "", pathname: "/", search: "", hash: "" }; globalThis.history ??= { replaceState() {}, pushState() {} };
globalThis.__T = new Date("2027-01-02T10:00:00+07:00").getTime(); const __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [globalThis.__T])); } static now() { return globalThis.__T; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export { S, segarkanTampilan } from "./src/store.js"; export * as G from "./src/absen_guru_inti.js"; export { nav } from "./src/ui.js";`, resolveDir: join(DIR, ".."), loader: "js" },
  bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error", loader: { ".css": "text", ".png": "dataurl", ".svg": "text" }, external: ["https://*"] });
const { L, S, segarkanTampilan, G, nav } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8")), T = "2027-01-04", ke = (t, j) => { globalThis.__T = Date.parse(`${t}T${j}+07:00`); segarkanTampilan(); };
S.data.santriEdit = seed.santriEdit; S.data.staffEdit = seed.staffEdit; S.data.kalender = {}; S.data.jadwal = {}; S.data.izinGuru = {}; S.data.absenGuru = {}; S.data.absenGuruAtur = {};
Object.defineProperty(nav, "user", { value: { kind: "staff", id: "syamsul" }, configurable: true });
let salah = 0; const cek = (apa, a, b = true) => { const ok = JSON.stringify(a) === JSON.stringify(b); console.log(ok ? "ok   " : "SALAH", apa, ok ? "" : `${JSON.stringify(a)} harus ${JSON.stringify(b)}`); if (!ok) salah++; };
ke(T, "09:00:00");
cek("awal mati, dua lokasi tanpa titik", [G.aktif(), G.lokasiSemua().map(x => x.nama), G.lokasiSemua().some(G.adaTitik)], [false, ["Pondok 29", "Pondok 21"], false]);
cek("baca titik", ["-5.1, 105.3", "https://www.google.com/maps/@-5.123456,105.3,17z", "https://www.google.com/maps/place/X/@-5.9,105.9,17z/data=!3d-5.2!4d105.4", "https://maps.app.goo.gl/abc", "1.5, 2.5", "100%, -5.1, 105.3"].map(x => { const t = G.bacaTitik(x); return t && [t.lat, t.lng]; }), [[-5.1, 105.3], [-5.123456, 105.3], [-5.2, 105.4], null, null, [-5.1, 105.3]]);
const A = { lat: -5.1, lng: 105.3 }; cek("jarak 0,001 derajat lintang = 111 m", G.jarakMeter(A, { lat: -5.101, lng: 105.3 }), 111);
const at = { ...G.AWAL, aktif: true, lokasi: { p29: { nama: "Pondok 29", jarak: 100, urut: 1, ...A }, p21: { nama: "Pondok 21", jarak: 300, urut: 2, lat: -5.103, lng: 105.3 } }, masa: G.masaBaru([], true, Date.parse(T + "T06:00+07:00")) };
S.data.absenGuruAtur = { atur: at }; segarkanTampilan();
cek("boleh di lokasi mana pun; di luar semua ditolak", [[-5.1005], [-5.1015], [-5.11]].map(([lat]) => { const x = G.terdekat({ lat, lng: 105.3 }); return [x.nama, x.dalam]; }), [["Pondok 29", true], ["Pondok 21", true], ["Pondok 21", false]]);
const j = L.jadwalHari(T).find(x => x.guru === "syamsul"), k = jam => { ke(T, jam); return G.keadaan(j, T).k; }; cek("pelajaran 10.15", [j.mulai, j.selesai], ["10.15", "11.45"]);
cek("dibuka 10.00, ditutup sesudah 11.45", ["09:59:59", "10:00:00", "11:45:59", "11:46:00"].map(k), ["nanti", "buka", "buka", "A"]);
cek("terlambat mulai 10.31", ["10:15:00", "10:30:59", "10:31:00"].map(x => G.statusJam(j, T, Date.parse(`${T}T${x}+07:00`))), ["H", "H", "T"]);
const rg = { dari: "2026-12-28", sampai: "2027-01-10" }, mulai = L.setelan().mulaiPakai; ke(T, "12:00:00");
const r = () => G.rekap(rg, x => x.guru === "syamsul")[0]; cek("sebelum dinyalakan tidak dihitung, hari ini tidak hadir", (x => [x.n, x.A, x.pct])(r()), [1, 1, 0]);
S.data.absenGuru = { [G.idAbsen(j, T)]: { guru: "syamsul", status: "T", cara: "lokasi", lokasi: "Pondok 29", ts: 1 } }; segarkanTampilan(); cek("terlambat termasuk hadir", (x => [x.hadir, x.T, x.A, x.pct])(r()), [1, 1, 0, 100]);
S.data.absenGuru = {}; S.data.izinGuru = { a: { guru: "syamsul", tanggal: T, jenis: "Izin" } }; segarkanTampilan(); cek("izin guru berlaku untuk kedua pelajarannya", (x => [x.izin, x.A])(r()), [2, 0]);
S.data.izinGuru = { a: { ...S.data.izinGuru.a, pengganti: "ridho" } }; segarkanTampilan(); cek("digantikan", G.keadaan(j, T).k, "G"); S.data.izinGuru = {};
const m = G.masaBaru(at.masa, false, Date.parse(T + "T12:00+07:00")); cek("dimatikan lalu dinyalakan: masa bertambah", [m.length, !!m[0].sampai, G.masaBaru(m, true, 9).length, G.masaBaru(m, false, 9).length], [1, true, 2, 1]);
S.data.absenGuruAtur = { atur: { ...at, aktif: false, masa: m } }; ke("2027-01-10", "12:00:00"); cek("selama mati tidak dihitung", r().n, 1); cek("tugas Beranda hanya saat menyala", G.tugasAbsen({ id: "syamsul" }, T), []);
S.data.absenGuruAtur = { atur: at }; ke(T, "10:05:00"); cek("tugas Beranda", (x => [x.length, x[0].jam, x[0].ok])(G.tugasAbsen({ id: "syamsul" }, T)), [2, "10.00", false]);
S.data.kalender = { x: { jenis: "pondok", mulai: T, selesai: T, nama: "Libur" } }; segarkanTampilan(); cek("libur: tanpa absen", G.tugasAbsen({ id: "syamsul" }, T).length, 0);
console.log("ABSEN GURU SALAH", salah); process.exit(salah ? 1 : 0);
