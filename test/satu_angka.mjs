// v25.3 satu santri contoh, satu data: angka kehadiran, ibadah, adab, dan nilai mapel harus sama di rekap, rapor, laporan, arsip, pimpinan, dan orang tua,
// untuk pekan, bulan, tengah semester, dan semester. Hanya satu santri yang dimuat, jadi rata-rata kelompok = angka santri itu.
// Jalankan: TZ=Asia/Jakarta node test/satu_angka.mjs   (harus "SALAH 0"; data contoh)
import { build } from "esbuild";
import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".satu_angka.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
const __el = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : k === Symbol.iterator ? function* () {} : __el), set: () => true, apply: () => __el, construct: () => __el });
globalThis.document ??= __el; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/", search: "", hash: "" }; globalThis.history ??= { replaceState() {}, pushState() {} };
const __FIX = new Date("2027-02-26T22:00:00+07:00").getTime(), __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [__FIX])); } static now() { return __FIX; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export { S, segarkanTampilan } from "./src/store.js"; export { nav } from "./src/ui.js"; export * as EV from "./src/evaluasi.js"; export { ringkasRekapWali } from "./src/s_rekap.js";
export { raporHTML, raporMidHTML } from "./src/s_rapor.js"; export { bangunRaporPublik } from "./src/rapor_publik.js"; export { bulanan } from "./src/laporan_ananda.js"; export { susunArsip } from "./src/arsip.js"; export { nilaiRanking } from "./src/ranking.js"; export * as YY from "./src/s_yayasan.js"; export { DATA } from "./src/data.js";`,
  resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error", loader: { ".css": "text", ".png": "dataurl", ".svg": "text" }, external: ["https://*"] });
const { L, S, segarkanTampilan, nav, EV, ringkasRekapWali, raporHTML, raporMidHTML, bangunRaporPublik, bulanan, susunArsip, nilaiRanking, YY, DATA } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8"));
const [sid, isi] = Object.entries(seed.santriEdit).find(([, v]) => v.kelas === "7" && v.asrama && v.halaqah && !v.hapus);
S.data.santriEdit = { [sid]: isi }; S.data.staffEdit = seed.staffEdit;
S.data.kalender = { setelan: { mulaiPakai: "2026-11-16", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-02-20", genapSelesai: "2027-06-19" } };
segarkanTampilan(); Object.defineProperty(nav, "user", { value: { kind: "staff", id: "kaafi" }, configurable: true });
let salah = 0; const cek = (apa, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); console.log(ok ? "ok   " : "SALAH", apa, JSON.stringify(a), ok ? "" : "harus " + JSON.stringify(b)); if (!ok) salah++; };
const s = L.santriById(sid), ps = L.pondokOfSantri(s), smt = { dari: "2027-01-04", sampai: "2027-02-26" }, adab = [...Array(DATA.adab.length).keys()];
// data contoh tetap: status berputar H H T H I H S H A H, mutaba'ah kadang kurang satu butir
const pola = "HHTHIHSHAHHHH"; let n = 0; const isiAbsen = v => ({ status: { [sid]: v === "T" ? "H" : v }, telat: { [sid]: v === "T" } });
S.data.absenHalaqah = {}; S.data.absenKelas = {}; S.data.mutabaah = {}; S.data.izin = { i1: { id: "i1", santri: sid, jenis: "Perpulangan", sebab: "biasa", alasan: "Uji", keluar: "2027-01-20T16:00:00+07:00", kembali: "2027-01-21T17:00:00+07:00", kembaliAktual: "2027-01-21T17:00:00+07:00", status: "kembali", oleh: "x", ts: 1 } };
L.hariRentang(smt.dari, smt.sampai).forEach((t, i) => { L.sesiAktif(t, ps).forEach((se, j) => { if ((i + j) % 11 === 5) return; S.data.absenHalaqah[L.halaqahKey(s.halaqah, t, se)] = { halaqah: s.halaqah, tanggal: t, sesi: se, ...isiAbsen(pola[n++ % pola.length]) }; });
  L.jadwalHari(t).filter(j => j.kelas === s.kelas).forEach((j, x) => { if ((i + x) % 9 === 4) return; S.data.absenKelas[L.absenKelasKey(j.id, t)] = { jadwal: j.id, kelas: j.kelas, mapel: j.mapel, guru: j.guru, tanggal: t, ...isiAbsen(pola[(n += j.mapel === "it" ? 3 : 1) % pola.length]) }; });
  if (L.hariAktif(t, "mutabaah", ps)) S.data.mutabaah[L.mutKey(sid, t)] = { santri: sid, tanggal: t, butir: 21, adab: adab.filter(k => (k + i) % 13), ibadah: [...Array(21).keys()].filter(k => L.ibadahBerlaku(t, k, ps) && (k + i) % 7) }; });
S.data.nilaiMapel = {}; L.mapelKelas(s.kelas).forEach((m, i) => { S.data.nilaiMapel[L.nilaiKey(m, s.kelas)] = { projek: { [sid]: 80 + i }, pts: { [sid]: 78 + i }, pas: { [sid]: 84 + i }, aspek: { [sid]: Object.fromEntries(L.mapelById(m).aspek.map((_, k) => [k, 80 + k])) } }; });
segarkanTampilan();
const pairs = L.mapelKelas(s.kelas).map(m => [m, s.kelas]), P = v => v + "%", angkaEv = (ev, k) => (ev.ringkas.filter(Boolean).find(x => x.k === k) || {}).v;
for (const jenis of ["pekanan", "bulanan", "mid", "semester"]) {
  const rg = L.periodeRange(jenis), hq = L.kehadiranHalaqah(sid, rg), kl = L.kehadiranKelas(sid, null, rg), m = L.mutPersen(sid, rg);
  console.log(`--- ${jenis} ${rg.dari} s.d. ${rg.sampai}: halaqah ${hq.pct}, kelas ${kl.pct}, ibadah ${m.ibadah}, adab ${m.adab}`);
  const o = [L.statusHalaqah, 0]; let d = 0, b = 0; L.hariAktifDalam(rg, "halaqah", ps).forEach(t => L.sesiAktif(t, ps).forEach(se => { const v = L.statusHalaqah(s, t, se), w = { H: 1, T: 0.8, I: 0.5, A: 0 }[v]; if (w != null) { d += w; b++; } })); cek("halaqah = jumlah bobot / sesi", hq.pct, Math.round(d / b * 100));
  const semuaMp = pairs.map(([x]) => x); cek("kelas: gabungan mapel = semua pertemuan", L.hadirMapel(sid, semuaMp, rg), kl.pct);
  const et = EV.evTahfidz([s], rg, { jenis }), em = EV.evMapel(pairs, rg, {}), ea = EV.evAsrama([s], rg, {}), an = EV.evAnanda(s, rg, { jenis }), bl = bulanan(s, rg);
  cek("rekap tahfidz (pimpinan, Wadir)", angkaEv(et, "kh"), hq.pct); cek("rekap mapel (Kurikulum)", angkaEv(em, "kh"), kl.pct);
  cek("rekap asrama ibadah, adab", ea.ringkas.filter(Boolean).slice(0, 4).map(x => x.v).filter(v => v === m.ibadah || v === m.adab).length >= 2, true);
  cek("orang tua: Perkembangan ananda", [angkaEv(an, "kh"), angkaEv(an, "kk"), angkaEv(an, "ib")], [hq.pct, kl.pct, m.ibadah]); cek("laporan ananda", [bl.hq, bl.kls, bl.ibadah, bl.adab], [hq.pct, kl.pct, m.ibadah, m.adab]);
  let ia = 0, ib = 0; L.hariAktifDalam(rg, "mutabaah", ps).forEach(t => { const d = S.data.mutabaah[L.mutKey(sid, t)]; if (d) L.nilaiIbadah(s, t, d).forEach(([nm, , w]) => { if (!/^Halaqah/.test(nm)) { ia += w; ib++; } }); });
  cek("Ibadah tidak memuat halaqah", m.ibadah, Math.round(ia / ib * 100));
  const kata = v => (v >= 90 ? "Sangat baik" : v >= 75 ? "Baik" : v >= 60 ? "Cukup" : "Perlu bimbingan"); cek("rekap wali (kata)", ringkasRekapWali(s, rg).baris[1][2], kata(Math.round((hq.pct + kl.pct) / 2)));
}
{ const rg = L.rgSemester(), hq = L.kehadiranHalaqah(sid, rg).pct, kl = L.kehadiranKelas(sid, null, rg).pct, m = L.mutPersen(sid, rg), rp = JSON.parse(Object.values(bangunRaporPublik())[0].d);
  cek("rapor semester: kehadiran halaqah", raporHTML(sid, "smt").includes(`>${P(hq)} · `), true); cek("website rapor: halaqah", rp.hh, hq); cek("website rapor: kelas (4 mapel rapor)", rp.hk, L.hadirMapel(sid, ["fiqih", "it", "bing", "karakter"], rg));
  const ar = susunArsip(s).sem.n || Object.values(susunArsip(s).sem).pop(); cek("arsip", [ar.hq, ar.kls, ar.ibadah, ar.adab], [hq, kl, m.ibadah, m.adab]);
  const rm = L.periodeRange("mid"), hm = L.kehadiranHalaqah(sid, rm).pct, mm = L.mutPersen(sid, rm), tx = raporMidHTML(sid); cek("rapor tengah semester: halaqah, ibadah, adab", [tx.includes(`<b>${hm}%</b>`), tx.includes(`>${mm.ibadah}%<`), tx.includes(`>${mm.adab}%<`), tx.includes("Ibadah (18 butir)")], [true, true, true, true]);
  const rk = nilaiRanking(s, "smt"); cek("Ranking: nilai mapel sama dengan rapor", rk.k.mp, Math.round(L.mapelKelas(s.kelas).reduce((a, x) => a + L.nilaiAkhir(sid, x).akhir, 0) / pairs.length)); cek("Ranking: Mutaba'ah = rata-rata halaqah, ibadah, adab yang sama", [rk.k.mt, rk.mtIsi.map(x => x[1])], [Math.round((hq + m.ibadah + m.adab) / 3), [hq, m.ibadah, m.adab]]);
  for (const j of ["pekanan", "bulanan", "semester"]) { const r = L.periodeRange(j), x = L.mutPersen(sid, r), c = YY.angkaKesantrian(ps, j); cek("Yayasan " + j, [YY.angkaTahfidz(ps, j).hadir, YY.angkaKurikulum(ps, j).hadirKelas, c.ibadah, c.adab], [L.kehadiranHalaqah(sid, r).pct, L.kehadiranKelas(sid, null, r).pct, x.ibadah, x.adab]); } }
{ // absen menyusul langsung mengubah nilai butir halaqah tanpa menyimpan ulang Mutaba'ah
  const t = "2027-02-24", k = L.halaqahKey(s.halaqah, t, "Malam"), iM = DATA.ibadah.indexOf("Halaqah Malam"), nil = () => { const x = L.nilaiIbadah(s, t, S.data.mutabaah[L.mutKey(sid, t)]).find(x => x[1] === iM); return x ? x[2] : null; };
  S.data.mutabaah[L.mutKey(sid, t)].ibadah = S.data.mutabaah[L.mutKey(sid, t)].ibadah.filter(x => x !== iM); S.data.absenHalaqah = Object.fromEntries(Object.entries(S.data.absenHalaqah).filter(([x]) => x !== k)); segarkanTampilan(); cek("lupa diabsen: tidak dihitung", nil(), null);
  S.data.absenHalaqah = { ...S.data.absenHalaqah, [k]: { halaqah: s.halaqah, tanggal: t, sesi: "Malam", ...isiAbsen("T") } }; segarkanTampilan(); cek("absen menyusul Terlambat: langsung 0,8", nil(), 0.8); }
{ // kelas tanpa absen: bagian kehadiran tidak dihitung di semester genap, semester ganjil tetap seperti dulu
  const x = { pj: 80, uts: 80, uas: 80, aspek: [80], hadir: null }; cek("kelas tanpa absen, genap", L.rumusNilai(x).akhir, 80); cek("kelas tanpa absen, ganjil (rumus lama)", L.denganSemester("2026-12-01", () => L.rumusNilai(x).akhir), 83); }
{ // musyrif lupa mengisi: mulai 4 Januari nilai tidak dipotong, cukup "data belum lengkap"; periode lama tetap dipotong. Ranking semester ganjil tetap rata-rata ibadah dan adab
  const semua = S.data.mutabaah, hr = ["2027-02-01", "2027-02-02", "2027-02-03", "2027-02-04"], penuh = t => ({ santri: sid, tanggal: t, butir: 21, adab, ibadah: [...Array(21).keys()] }), rg = { dari: hr[0], sampai: "2027-02-10" };
  S.data.mutabaah = Object.fromEntries(hr.map(t => [L.mutKey(sid, t), penuh(t)])); segarkanTampilan(); let m = L.mutPersen(sid, rg); cek("lupa mengisi, genap: tidak dipotong", [m.ibadah, m.adab, m.potong, L.mutKurang(m)], [100, 100, 1, " · data belum lengkap"]);
  S.data.mutabaah = Object.fromEntries(["2026-12-01", "2026-12-02"].map(t => [L.mutKey(sid, t), penuh(t)])); segarkanTampilan(); m = L.mutPersen(sid, { dari: "2026-12-01", sampai: "2026-12-10" }); cek("lupa mengisi, sebelum 4 Januari: tetap seperti dulu", [m.potong, m.adab], [0.6, 60]);
  const lama = L.denganSemester("2026-12-15", () => nilaiRanking(s, "smt")); cek("Ranking semester ganjil tidak memakai halaqah", lama.mtIsi, null); S.data.mutabaah = {}; segarkanTampilan(); const k = nilaiRanking(s, "smt"); cek("Ranking: Mutaba'ah belum pernah diisi = belum diberi peringkat", [k.k.mt, k.total], [null, null]); S.data.mutabaah = semua; segarkanTampilan(); }
{ // libur satu pondok: halaqah pondok itu tidak ditagih absen
  S.data.kalender = { ...S.data.kalender, l1: { nama: "Libur uji", jenis: "pondok", pondok: "29", mulai: "2027-02-26", selesai: "2027-02-26" } }; segarkanTampilan(); const b = L.halaqahBelum("2027-02-26", "Dhuha"); cek("libur Pondok 29: tidak ada halaqah 29 yang ditagih", [b.some(h => L.pondokHalaqah(h) === "29"), b.length > 0], [false, true]); }
console.log("SALAH " + salah); process.exit(salah ? 1 : 0);
