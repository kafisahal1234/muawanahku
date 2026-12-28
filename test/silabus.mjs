// Hitungan silabus (v22.2): semester yang dibuka, pekan menurut Kalender, rencana, kemajuan dari jurnal, salin, tempel, status.
// Jalankan: TZ=Asia/Jakarta node test/silabus.mjs   (harus "SALAH 0")
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".silabus.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
globalThis.__JAM = new Date("2026-12-29T10:00:00+07:00").getTime(); const __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [globalThis.__JAM])); } static now() { return globalThis.__JAM; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export * as SL from "./src/silabus_hitung.js"; export { S, segarkanTampilan } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
let salah = 0; const cek = (n, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) { salah++; console.log("SALAH", n, "→", JSON.stringify(a), "harap", JSON.stringify(b)); } };
const { L, SL, S, segarkanTampilan } = await import(pathToFileURL(OUT).href + "?v=" + Date.now()), jam = t => (globalThis.__JAM = new Date(t + "T10:00:00+07:00").getTime());
S.data.silabus = {}; S.data.absenKelas = {}; S.data.kalender = {}; segarkanTampilan();
// semester
cek("libur akhir tahun → genap", SL.smtKerja(), "genap"); cek("jurnal tetap menurut tanggal", SL.smtKode("2026-12-18"), "ganjil"); cek("masih ganjil", SL.smtKerja("2026-12-10"), "ganjil"); cek("kunci", SL.silabusId("fiqih", "7"), "2026-2027_genap_fiqih_7");
// pekan & Kalender
let pk = SL.pekanSilabus("fiqih", "7", "genap"); const temu0 = pk.reduce((a, p) => a + p.temu.length, 0);
cek("pekan 1", [pk[0].dari, pk[0].sampai, pk[0].temu], ["2027-01-04", "2027-01-10", ["2027-01-04", "2027-01-08"]]);
S.data.kalender = { x: { nama: "Libur uji", mulai: "2027-01-11", selesai: "2027-01-17", jenis: "pondok", pondok: "29" } }; segarkanTampilan();
pk = SL.pekanSilabus("fiqih", "7", "genap"); cek("libur Pondok 29", [pk[1].temu.length, pk[1].libur.includes("Libur uji")], [0, true]); cek("Pondok 21 tetap masuk", SL.pekanSilabus("fiqih", "9A", "genap")[1].temu.length > 0, true); cek("pertemuan berkurang", temu0 - pk.reduce((a, p) => a + p.temu.length, 0), 2);
// rencana: melewati pekan libur, patokan pekan, urut, tidak ada yang keluar batas
const b = (id, jp = 1, pekan = "") => ({ id, bab: "", materi: "Materi " + id, tujuan: "", jp, pekan });
const r = SL.susunRencana([b("a", 1, 1), b("b", 2, 2), b("c")], pk); cek("patokan pekan 2 (libur) → pekan 3", r.map(x => x.pekan).slice(0, 2), [1, 3]); cek("2 pertemuan", [r[1].dari, r[1].sampai], pk[2].temu);
const rr = SL.susunRencana(Array.from({ length: 10 }, (_, i) => b("m" + i)), pk); cek("urut", rr.every((x, i) => !i || x.dari >= rr[i - 1].dari), true); cek("sampai akhir semester", rr[9].sampai, pk.flatMap(p => p.temu).pop()); cek("tidak di pekan libur", rr.some(x => x.pekan === 2), false);
cek("materi lebih banyak dari pertemuan", SL.susunRencana(Array.from({ length: 90 }, (_, i) => b("z" + i)), pk).every(x => x.dari && x.sampai), true);
// kemajuan
const id = SL.silabusId("fiqih", "7", "genap"), butir = [b("a", 1, 1), b("b", 2, 3), b("c", 1, 4), b("d", 1, 10)];
S.data.silabus = { [id]: { mapel: "fiqih", kelas: "7", tp: "2026-2027", smt: "genap", v: 2, status: "disetujui", butir } };
const jur = (tanggal, o) => ({ mapel: "fiqih", kelas: "7", tanggal, materi: "x", status: {}, ...o });
S.data.absenKelas = { 1: jur("2027-01-04", { silabus: ["a"], capai: "tuntas" }), 2: jur("2027-01-18", { silabus: ["b"], capai: "sebagian", capaiPer: { b: "sebagian" } }), 3: jur("2027-01-25", { materi: "materi C" }), 4: jur("2027-01-29", { materi: "Lain sekali" }) };
jam("2027-02-03"); segarkanTampilan(); let p = SL.progresSilabus("fiqih", "7");
cek("tuntas: jurnal lama + diketik sama", [...p.tuntas], ["a", "c"]); cek("sebagian", p.sebagian, 1); cek("tertinggal", [...p.telat], ["b"]); cek("jurnal di luar silabus", p.luar, 1); cek("kata", SL.kataProgres(p), ["Tertinggal 1 materi", "merah"]);
cek("per tanggal lalu", SL.progresSilabus("fiqih", "7", { smt: "genap", tgl: "2027-01-10" }).selesai, 1);
S.data.silabus = { [id]: { ...S.data.silabus[id], butir: butir.map(x => (x.id === "b" ? { ...x, selesai: "2027-02-01" } : x)) } }; p = SL.progresSilabus("fiqih", "7"); cek("ditandai manual", [p.selesai, p.tertinggal], [3, 0]);
const rk = SL.ringkasSilabus([["fiqih", "7"], ["it", "7"]], "2027-02-03"); cek("ringkas", [rk.total, rk.setuju, rk.belum, rk.pct], [2, 1, 1, 100]);
// sebelum aplikasi dipakai tidak disebut tertinggal
const idg = SL.silabusId("fiqih", "7", "ganjil"); S.data.silabus = { ...S.data.silabus, [idg]: { mapel: "fiqih", kelas: "7", tp: "2026-2027", smt: "ganjil", status: "draf", butir: [b("g1", 1, 1), b("g2", 1, 21)] } }; segarkanTampilan();
cek("sebelum mulai pakai", [...SL.progresSilabus("fiqih", "7", { smt: "ganjil" }).telat], ["g2"]); cek("dokumen lama draf = menunggu diperiksa", SL.statusSilabus(S.data.silabus[idg]), "diajukan");
// status
cek("guru mengubah yang disetujui", SL.statusUbah(S.data.silabus[id], false), "diajukan"); cek("wadir mengubah yang disetujui", SL.statusUbah(S.data.silabus[id], true), "disetujui"); cek("baru", SL.statusUbah(null, false), "draf"); cek("revisi tetap", SL.statusUbah({ v: 2, status: "revisi", butir }, false), "revisi");
// tempel, ganti, salin
const t = SL.uraiTempel("Bab\tMateri\tTujuan\n1. Tayammum\nBab 2 | Wudhu | Bisa wudhu | 3 | 4\n\tAir suci\n\n"); cek("tempel", t.map(x => [x.bab, x.materi, x.jp, x.pekan]), [["", "Tayammum", 1, ""], ["Bab 2", "Wudhu", 3, 4], ["", "Air suci", 1, ""]]);
cek("ganti semua mempertahankan id", SL.gantiButir(butir, SL.uraiTempel("MATERI A\nBaru")).map(x => x.id === "a"), [true, false]);
const sl = SL.salinButir([{ ...b("a", 2, 5), selesai: "2027-01-01" }], false)[0]; cek("salin", [sl.id !== "a", sl.selesai, sl.pekan, sl.jp], [true, undefined, "", 2]); cek("sumber salin tanpa dirinya", SL.sumberSalin("fiqih", "7", "genap").map(x => x.smt), ["ganjil"]); cek("sumber untuk 9A", SL.sumberSalin("fiqih", "9A", "genap").length, 2);
console.log("SALAH", salah); process.exit(salah ? 1 : 0);
