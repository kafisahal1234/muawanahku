// v5.97 hemat kuota tahap 2: hitungan hafalan dari TITIK AWAL + setoran sejak batas harus SAMA dengan hitungan dari seluruh setoran.
// Data contoh fiktif (test/contoh/seed.json) + setoran acak (ziyadah, tasmi' lulus/ulang, lewati tasmi', tasmi' susulan) Nov 2026 – Jul 2027.
// Jalankan: node test/titik_hafalan.mjs   (harus "BEDA 0")
import { build } from "esbuild";
import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".titik.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
const __FIX = new Date("2027-08-02T10:00:00+07:00").getTime(), __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [__FIX])); } static now() { return __FIX; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export { S, segarkanTampilan } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
const { L, S, segarkanTampilan } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());

const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8"));
let acak = 7; const r = () => ((acak = (acak * 1103515245 + 12345) % 2147483648) / 2147483648);
S.data.santriEdit = seed.santriEdit; S.data.staffEdit = seed.staffEdit;
S.data.kalender = { setelan: { mulaiPakai: "2026-11-16", tp: "2027/2028", ganjilMulai: "2027-07-12", ganjilMid: "2027-09-25", ganjilSelesai: "2027-12-18", genapMulai: "2028-01-03", genapMid: "2028-03-25", genapSelesai: "2028-06-17" } };
S.data.setoran = {}; S.data.dataAwal = {}; segarkanTampilan();
const santri = L.santriList().slice(0, 30);
let n = 0; const tambah = rec => { const id = "z" + (++n); rec.ts = new Date(rec.tanggal + "T08:00:00+07:00").getTime() + n; S.data.setoran = { ...S.data.setoran, [id]: rec }; };
// satu santri diberi data awal yang diisi ulang di tengah jalan (Maret 2027)
const sAw = santri[3]; let awDiisi = false;
for (let t = "2026-11-16"; t <= "2027-07-31"; t = L.addDays(t, 1)) {
  const w = new Date(t + "T12:00:00Z").getUTCDay(); if (w === 0) continue;
  if (!awDiisi && t >= "2027-03-01") { awDiisi = true; S.data.dataAwal = { [sAw.id]: { selesai: [30, 29, 1], aktif: 2, baris: 40, ts: new Date("2027-03-01T07:00:00+07:00").getTime() } }; }
  for (const s of santri) {
    if (r() < 0.2) continue;
    const h = L.hafalan(s); if (h.khatam) continue;
    if (h.belumTasmi.length && r() < 0.15) { tambah({ santri: s.id, jenis: "tasmi", tanggal: t, juz: h.belumTasmi[0], lulus: r() < 0.7, nilai: 85 }); continue; }
    if (h.siapTasmi) { const x = r(); if (x < 0.4) tambah({ santri: s.id, jenis: "tasmi", tanggal: t, juz: h.aktif, lulus: true, nilai: 88, penguji: "Ust. Contoh" }); else if (x < 0.6) tambah({ santri: s.id, jenis: "tasmi", tanggal: t, juz: h.aktif, lulus: false, nilai: 60 }); else if (x < 0.8) tambah({ santri: s.id, jenis: "lewatiTasmi", tanggal: t, juz: h.aktif }); continue; }
    const k = 5 + Math.floor(r() * 40), lulus = r() < 0.85;
    tambah({ santri: s.id, jenis: "ziyadah", tanggal: t, juz: h.aktif, sebelum: h.baris, sesudah: lulus ? Math.min(h.total, h.baris + k) : h.baris, baris: k, lulus, nilai: 80 });
    if (r() < 0.3) tambah({ santri: s.id, jenis: "murojaah", tanggal: t, juz: 30, lulus: true, nilai: 90 });
  }
}
segarkanTampilan();
const B = L.batasUnduh(), TG = L.tanggalTitik();
console.log("setoran:", n, "| batas unduh:", B, "| tanggal titik:", TG.join(", "));
if (!B || !TG.length) { console.log("BEDA 1 (batas kosong)"); process.exit(1); }
const ringkas = s => { const h = L.hafalan(s); return JSON.stringify({ selesai: h.selesai, aktif: h.aktif, baris: h.baris, khatam: h.khatam, belumTasmi: h.belumTasmi, siap: h.siapTasmi, nz: L.jumlahZiyadahLulus(s), ist: L.istiqamahSantri(s), za: L.ziyadahTerakhir(s), mid: L.materiUjian ? JSON.stringify(L.materiUjian(s, "mid")) : "" }); };
const prestasi = () => [...Object.entries(S.data.setoran).map(([id, x]) => ({ id, ...x })), ...L.prestasiLama()].filter(x => x.lulus === true && (x.jenis === "tasmi" || (x.jenis === "ziyadah" && Number(x.sesudah) >= L.juzLines(x.juz) && Number(x.sebelum) < L.juzLines(x.juz)))).map(x => x.id).sort().join(",");
const penuh = new Map(santri.map(s => [s.id, ringkas(s)])), presPenuh = prestasi();
// titik dari server (seluruh setoran), lalu aplikasi: setoran sejak batas saja
const titik = {}; santri.forEach(s => { const t = {}; TG.forEach(b => { t[b] = JSON.parse(JSON.stringify(L.hitungTitik(s, b))); }); titik[s.id] = { titik: t, ts: Date.now() }; });
const semua = S.data.setoran, sisa = Object.fromEntries(Object.entries(semua).filter(([, x]) => x.tanggal >= B));
S.data.setoran = sisa; S.data.hafalanTitik = titik; S.batasSetoran = B; segarkanTampilan();
let beda = 0;
santri.forEach(s => { const a = ringkas(s), p = penuh.get(s.id); if (a !== p) { beda++; console.log("BEDA", s.id, "\n  penuh:", p, "\n  titik:", a); } });
// titik yang lebih baru dari batas (mis. hanya titik awal semester berjalan) juga harus menghasilkan angka sama
const satu = Object.fromEntries(Object.entries(titik).map(([id, d]) => [id, { ...d, titik: { [TG[TG.length - 1]]: d.titik[TG[TG.length - 1]] } }]));
S.data.hafalanTitik = satu; segarkanTampilan();
santri.forEach(s => { const a = ringkas(s), p = penuh.get(s.id); if (a !== p) { beda++; console.log("BEDA (titik " + TG[TG.length - 1] + ")", s.id, "\n  penuh:", p, "\n  titik:", a); } });
if (prestasi() !== presPenuh) { beda++; console.log("BEDA prestasi (titik terbaru)"); }
S.data.hafalanTitik = titik; segarkanTampilan();
const presTitik = prestasi(); if (presTitik !== presPenuh) { beda++; console.log("BEDA prestasi (Kabar)", presPenuh.split(",").length, presTitik.split(",").length); }
console.log(`unduhan setoran: ${Object.keys(sisa).length} dari ${Object.keys(semua).length} (${Math.round(100 - 100 * Object.keys(sisa).length / Object.keys(semua).length)}% lebih hemat)`);
// tanpa titik (server belum menulis) tapi aplikasi tetap membatasi → harus terdeteksi berbeda (alasan store mengunduh penuh bila titik belum ada)
S.data.hafalanTitik = {}; segarkanTampilan();
const tanpa = santri.filter(s => ringkas(s) !== penuh.get(s.id)).length;
console.log("tanpa titik, santri yang hitungannya salah:", tanpa, "(harus > 0 → store wajib mengunduh penuh)");
// v24.3 di bawah KKM: yang mengulang dihitung, yang lulus dan tasmi' yang dilewati tidak
const kkm = [{ jenis: "ziyadah", lulus: false, nilai: 60 }, { jenis: "murojaah", lulus: false, nilai: 55 }, { jenis: "tasmi", lulus: false, nilai: 60 }, { jenis: "tasmi", lulus: true, nilai: 90 }, { jenis: "lewatiTasmi", juz: 30 }].map(L.dibawahKkm).join();
if (kkm !== "true,true,true,false,false") { beda++; console.log("BEDA di bawah KKM", kkm); }
console.log("BEDA", beda);
process.exit(beda ? 1 : 0);
