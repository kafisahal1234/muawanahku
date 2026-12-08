// v6.27: santri dipindah kelas/halaqah/asrama oleh Admin → kehadiran halaqah, kehadiran kelas, nilai mapel & mutaba'ah TETAP sama (ikut pindah).
// Jalankan: node test/pindah_santri.mjs   (harus "BEDA 0")
import { build } from "esbuild";
import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".pindah.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
const __FIX = new Date("2026-12-08T10:00:00+07:00").getTime(), __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [__FIX])); } static now() { return __FIX; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export { S, segarkanTampilan } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
const { L, S, segarkanTampilan } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8"));
S.data.santriEdit = JSON.parse(JSON.stringify(seed.santriEdit)); S.data.staffEdit = seed.staffEdit;
S.data.kalender = { setelan: { mulaiPakai: "2026-11-16", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-20", genapSelesai: "2027-06-19" } };
S.data.absenHalaqah = {}; S.data.absenKelas = {}; S.data.nilaiMapel = {}; S.data.mutabaah = {}; segarkanTampilan();
const santri = L.santriList().filter(s => s.kelas === "8").slice(0, 6), s0 = santri[0];
let acak = 3; const r = () => ((acak = (acak * 1103515245 + 12345) % 2147483648) / 2147483648), pilih = () => (r() < 0.8 ? "H" : ["S", "I", "A"][Math.floor(r() * 3)]);
const rg = L.periodeRange("semester");
for (let t = "2026-11-16"; t <= "2026-12-07"; t = L.addDays(t, 1)) {
  L.sesiHari(t).forEach(se => { if (!L.hariAktif(t, "halaqah")) return; const st = {}; L.santriHalaqah(s0.halaqah).forEach(s => (st[s.id] = pilih())); S.data.absenHalaqah = { ...S.data.absenHalaqah, [L.halaqahKey(s0.halaqah, t, se)]: { halaqah: s0.halaqah, tanggal: t, sesi: se, status: st } }; });
  if (L.hariAktif(t, "kbm")) L.jadwalHari(t).filter(j => j.kelas === s0.kelas).forEach(j => { const st = {}; L.santriKelas(s0.kelas).forEach(s => (st[s.id] = pilih())); S.data.absenKelas = { ...S.data.absenKelas, [L.absenKelasKey(j.id, t)]: { jadwal: j.id, tanggal: t, status: st } }; });
  if (L.hariAktif(t, "mutabaah")) S.data.mutabaah = { ...S.data.mutabaah, [L.mutKey(s0.id, t)]: { santri: s0.id, tanggal: t, ibadah: [0, 1, 2], adab: [0, 1] } };
}
const mapel = L.jadwalAll().find(j => j.kelas === s0.kelas).mapel, m = L.mapelById(mapel);
S.data.nilaiMapel = { [L.nilaiKey(mapel, s0.kelas)]: { mapel, kelas: s0.kelas, projek: { [s0.id]: 84 }, pts: { [s0.id]: 78 }, pas: { [s0.id]: 81 }, aspek: { [s0.id]: Object.fromEntries(m.aspek.map((_, i) => [i, 80 + i])) }, ts: 1 } };
segarkanTampilan();
const potret = () => { const kh = L.kehadiranHalaqah(s0.id, rg), kk = L.kehadiranKelas(s0.id, mapel, rg), na = L.nilaiAkhir(s0.id, mapel), mp = L.mutPersen(s0.id, rg);
  return { halaqah: [kh.H, kh.S, kh.I, kh.A, kh.pct], kelas: [kk.H, kk.S, kk.I, kk.A, kk.pct], nilai: [na.pj, na.uts, na.uas, na.rataAspek, na.akhir], mutabaah: [mp.isi, mp.ibadah, mp.adab] }; };
const sebelum = potret();
const kelasBaru = L.KELAS_LIST ? null : null; // pindah ke kelas lain di pondok yang sama + halaqah & asrama lain
const lain = L.santriList().find(s => s.kelas !== s0.kelas && s.halaqah !== s0.halaqah && s.asrama !== s0.asrama && L.pondokOfSantri(s) === L.pondokOfSantri(s0)) || L.santriList().find(s => s.kelas !== s0.kelas && s.halaqah !== s0.halaqah);
S.data.santriEdit = { ...S.data.santriEdit, [s0.id]: { ...S.data.santriEdit[s0.id], kelas: lain.kelas, halaqah: lain.halaqah, asrama: lain.asrama } }; segarkanTampilan();
const s1 = L.santriById(s0.id), sesudah = potret();
let beda = 0; for (const k of Object.keys(sebelum)) { const a = JSON.stringify(sebelum[k]), b = JSON.stringify(sesudah[k]); console.log(k.padEnd(9), a, a === b ? "= sama" : "≠ " + b); if (a !== b) beda++; }
console.log(`dipindah: kelas ${s0.kelas}→${s1.kelas}, halaqah ${s0.halaqah}→${s1.halaqah}, asrama ${s0.asrama}→${s1.asrama}`);
console.log("BEDA", beda);
// v6.30 kasus Kenzie: di kelas baru guru mengisi sebagian aspek (A1, A3); A2 & projek/UTS/UAS masih dari kelas lama → digabung per aspek
const ap = (o) => Object.fromEntries(Object.entries(o).map(([i, v]) => [i, v]));
S.data.nilaiMapel = { ...S.data.nilaiMapel, [L.nilaiKey(mapel, s1.kelas)]: { mapel, kelas: s1.kelas, aspek: { [s0.id]: ap({ 0: 85, 1: "", 2: 84 }) }, ts: 2 } }; segarkanTampilan();
const g = L.nilaiAkhir(s0.id, mapel), harap = { 0: 85, 1: 81, 2: 84 };
const okAsp = Object.entries(harap).every(([i, v]) => i >= m.aspek.length || Number(g.aspek[i]) === v), okPas = g.pas != null && g.akhir != null;
console.log("gabung   aspek", JSON.stringify(g.aspek), "pas", g.pas, "akhir", g.akhir, okAsp && okPas ? "= benar" : "≠ SALAH");
if (!(okAsp && okPas)) beda++;
console.log("BEDA", beda);
