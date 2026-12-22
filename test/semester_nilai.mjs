// v9.7: nilai & catatan rapor dipisah per semester. Nilai ganjil tidak hilang saat genap dimulai, isian genap mulai kosong,
// rapor ganjil masih bisa dibuka, dan target hafalan dihitung dari awal semester itu.
// Jalankan: TZ=Asia/Jakarta node test/semester_nilai.mjs   (harus "SALAH 0")
import { build } from "esbuild";
import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".semester.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
globalThis.__JAM = new Date("2026-12-18T10:00:00+07:00").getTime(); const __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [globalThis.__JAM])); } static now() { return globalThis.__JAM; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export * as EV from "./src/evaluasi.js"; export { S, segarkanTampilan } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
const { L, EV, S, segarkanTampilan } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8"));
Object.assign(S.data, { santriEdit: seed.santriEdit, staffEdit: seed.staffEdit, absenHalaqah: {}, absenKelas: {}, mutabaah: {}, nilaiTahfidz: {}, setoran: {}, dataAwal: {} });
S.data.kalender = { setelan: { mulaiPakai: "2026-11-16", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-20", genapSelesai: "2027-06-19" } };
const jam = t => { globalThis.__JAM = new Date(t + "T10:00:00+07:00").getTime(); segarkanTampilan(); };
let salah = 0; const cek = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) salah++; console.log(ok ? "benar" : "SALAH", "·", n, JSON.stringify(a), ok ? "" : "harusnya " + JSON.stringify(b)); };
const s = L.santriList().find(x => x.kelas === "8"), mp = L.jadwalAll().find(j => j.kelas === "8").mapel, m = L.mapelById(mp);
const nilai = v => ({ mapel: mp, kelas: "8", projek: { [s.id]: v }, pts: { [s.id]: v }, pas: { [s.id]: v }, aspek: { [s.id]: Object.fromEntries(m.aspek.map((_, i) => [i, v])) }, ts: v });
const set = (r, tgl, sb, ss) => ({ id: r, santri: s.id, jenis: "ziyadah", juz: 1, sebelum: sb, sesudah: ss, nilai: 80, lulus: true, tanggal: tgl, ts: new Date(tgl + "T09:00:00+07:00").getTime() });
S.data.dataAwal = { [s.id]: { selesai: [30, 29], aktif: 1, baris: 0, awalSemHal: 30, ts: 1, tgl: "2026-11-16" } };
S.data.setoran = { a: set("a", "2026-12-01", 0, 60), b: set("b", "2027-01-12", 60, 105) };
jam("2026-12-18");
cek("kunci ganjil 2026/2027 = kunci lama", [L.nilaiKey(mp, "8"), L.idUjian(s.id), L.idCatatan(s.id, "smt")], [`${mp}_8`, s.id, `${s.id}_smt`]);
S.data.nilaiMapel = { [L.nilaiKey(mp, "8")]: nilai(80) }; S.data.nilaiTahfidz = { [L.idUjian(s.id)]: { smt: { 30: 90 } } }; segarkanTampilan();
const g = () => L.nilaiAkhir(s.id, mp).akhir, akhirGanjil = g();
cek("nilai akhir ganjil terisi", akhirGanjil != null, true);
S.data.setoran = { a: S.data.setoran.a }; segarkanTampilan(); const halGanjil = L.halSemester(s); S.data.setoran = { ...S.data.setoran, b: set("b", "2027-01-12", 60, 105) };
cek("hafalan baru semester ganjil", halGanjil, 14);
jam("2027-01-03"); cek("libur antar semester masih ganjil", [L.semesterKini().nama, g()], ["Ganjil", akhirGanjil]);
jam("2027-01-15");
cek("kunci genap", [L.nilaiKey(mp, "8"), L.idUjian(s.id)], [`${mp}_8~20262`, `${s.id}~20262`]);
cek("nilai genap mulai kosong", [L.nilaiAkhir(s.id, mp).pas, Object.keys(L.nilaiUjian(s.id)).length], [null, 0]);
S.data.nilaiMapel = { ...S.data.nilaiMapel, [L.nilaiKey(mp, "8")]: nilai(70) }; segarkanTampilan();
const akhirGenap = g(), lalu = f => L.denganSemester("2026-12-19", f);
cek("nilai genap berdiri sendiri", akhirGenap < akhirGanjil, true);
cek("rapor ganjil tetap", lalu(() => [L.semesterKini().nama, g(), L.nilaiUjian(s.id).smt[30], L.halSemester(s), L.hafalan(s).baris]), ["Ganjil", akhirGanjil, 90, 14, 60]);
cek("hafalan baru semester genap", [L.halSemester(s), L.capaianSemester(s).setor, L.hafalan(s).baris], [3, 1, 105]);
const ev = rg => EV.evMapel([[mp, "8"]], rg, { nilai: true });
const isi = JSON.stringify(ev({ dari: "2026-12-01", sampai: "2026-12-31", label: "Desember" })) !== JSON.stringify(ev({ dari: "2027-01-01", sampai: "2027-01-31", label: "Desember" }));
cek("laporan bulan lalu memakai nilai semesternya", isi, true);
// santri pindah kelas di tengah genap: nilai lama yang diambil hanya dari semester yang sama
S.data.santriEdit = { ...S.data.santriEdit, [s.id]: { ...S.data.santriEdit[s.id], kelas: "7" } }; segarkanTampilan();
cek("pindah kelas mengambil nilai genap, bukan ganjil", g(), akhirGenap);
// tahun pelajaran berikutnya
S.data.kalender = { setelan: { ...S.data.kalender.setelan, ganjilMulai: "2027-07-12", ganjilMid: "2027-09-25", ganjilSelesai: "2027-12-18", genapMulai: "2028-01-03", genapMid: "2028-03-18", genapSelesai: "2028-06-17" } }; jam("2027-07-20");
cek("tahun berikutnya kosong lagi", [L.nilaiKey(mp, "7"), L.nilaiAkhir(s.id, mp).pas], [`${mp}_7~20271`, null]);
console.log("SALAH", salah); process.exit(salah ? 1 : 0);
