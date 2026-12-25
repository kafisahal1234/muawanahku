import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".rekap_pimpinan.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
globalThis.__JAM = new Date("2026-12-18T10:00:00+07:00").getTime(); const __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [globalThis.__JAM])); } static now() { return globalThis.__JAM; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export * as R from "./src/rekap_pimpinan.js"; export { evKesantrian } from "./src/evaluasi.js"; export { S, segarkanTampilan, all } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
let salah = 0; const cek = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) { salah++; console.log("SALAH", n, "→", JSON.stringify(a), "harap", JSON.stringify(b)); } };
const { L, R, evKesantrian, S, segarkanTampilan } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
globalThis.__JAM = new Date("2026-12-24T10:00:00+07:00").getTime();
S.data.santriEdit = { s1: { nama: "Ahmad", kelas: "8", asrama: "a1" }, s2: { nama: "Budi", kelas: "7", asrama: "a2" }, s3: { nama: "Citra", kelas: "9A", asrama: "a7" } };
S.data.staffEdit = { w1: { nama: "Wadir", roles: ["wadir_kesantrian"] }, m1: { nama: "Mudir", roles: ["mudir"] } };
S.data.rekapPimpinan = {};
S.data.bap = { b1: { santri: "s1", tanggal: "2026-12-02", tingkat: "Ringan", poin: 5 }, b2: { santri: "s1", tanggal: "2026-12-10", tingkat: "Berat", poin: 20 }, b3: { santri: "s2", tanggal: "2026-12-10", tingkat: "Sedang", poin: 10 },
  b4: { santri: "s3", tanggal: "2026-12-11", tingkat: "Sedang", poin: 10 }, b5: { santri: "s2", tanggal: "2026-11-30", tingkat: "Sedang", poin: 8 } };
segarkanTampilan();
const pakai = r => { S.peranStaf = () => r; };
// Wadir Kesantrian: memegang rincian
pakai(["wadir_kesantrian"]);
cek("wadir akses BAP", R.aksesBap(), true);
const r29 = R.susunRekap("29", "2026-12");
cek("rekap 29 hari", r29.bap.hari, { "2026-12-02": [1, 0, 0, 5], "2026-12-10": [0, 1, 1, 30] });
cek("rekap 29 asrama", r29.bap.asrama, { a1: [2, 25], a2: [1, 10] });
cek("rekap 29 santri", r29.bap.santri, 2);
cek("rekap 29 akhir", r29.akhir, { spDekat: 1, p50: 0 }); // s1 25 poin (batas berikut 50, selisih 25); s2 18 poin (batas 25, selisih 7)
cek("tanpa nama santri", JSON.stringify(r29).includes("Ahmad") || JSON.stringify(r29).includes("s1"), false);
const rg = { dari: "2026-12-01", sampai: "2026-12-31", label: "Des" };
const evW = evKesantrian(L.santriList().filter(s => L.pondokOfSantri(s) === "29"), rg);
// simpan rekap seperti yang ditulis otomatis
S.data.rekapPimpinan = { "29_2026-12": { ...r29, ts: 1 }, "29_2026-11": { ...R.susunRekap("29", "2026-11"), ts: 1 } };
// Mudir: tidak memuat BAP (data BAP di HP-nya kosong), hanya rekap
pakai(["mudir"]); const simpanBap = S.data.bap; S.data.bap = {}; segarkanTampilan();
cek("mudir akses BAP", R.aksesBap(), false);
cek("bapRentang sebulan", R.bapRentang(["29"], { dari: "2026-12-01", sampai: "2026-12-31" }), { ringan: 1, sedang: 1, berat: 1, poin: 35, n: 3 });
cek("bapRentang sebagian", R.bapRentang(["29"], { dari: "2026-12-05", sampai: "2026-12-31" }), { ringan: 0, sedang: 1, berat: 1, poin: 30, n: 2 });
cek("bapRentang lintas bulan", R.bapRentang(["29"], { dari: "2026-11-15", sampai: "2026-12-05" }).n, 2);
const evM = evKesantrian(L.santriList().filter(s => L.pondokOfSantri(s) === "29"), rg);
const angka = (ev, k) => ev.ringkas.find(x => x.k === k).v;
cek("pelanggaran Mudir = Wadir", angka(evM, "pl"), angka(evW, "pl"));
cek("poin Mudir = Wadir", angka(evM, "po"), angka(evW, "po"));
cek("Mudir tanpa rincian", evM.rinci, null);
cek("Mudir tanpa nama di perhatian BAP", evM.perhatian.some(p => p.isu.some(i => /pelanggaran|poin/i.test(i))), false);
cek("Mudir kesimpulan SP tanpa nama", evM.kesimpulan.some(k => /1 santri poinnya tinggal 10/.test(k) && !/Ahmad|Budi/.test(k)), true);
cek("Mudir tidak diberi kabar baik palsu", evM.baik.some(b => /Tidak ada pelanggaran/.test(b.t)), false);
S.data.bap = simpanBap;
console.log("SALAH " + salah);
process.exit(0);
