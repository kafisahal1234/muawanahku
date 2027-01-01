// v5.97 hemat kuota tahap 2 — uji UJUNG KE UJUNG di Firebase Emulator (BUKAN database pondok):
// aplikasi (dist) dibuka di alamat bukan-localhost (mq.localhost: konteks aman, bukan "localhost") agar memakai jalur database sungguhan, lalu diperiksa:
// setoran & catatan harian hanya diunduh sejak batas, hafalan tetap benar dari titik awal, data lama bisa dimuat, wali hanya setoran ananda (dan kabar santri lain), tanpa titik → unduh penuh.
// Jalankan (perlu internet untuk pustaka Firebase dari gstatic):  cd test/aturan && npm run hemat   (harus "gagal 0")
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { readFileSync, existsSync, statSync } from "fs";
import { createServer } from "http";
import { createRequire } from "module";
import { join, extname } from "path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = new URL("../../", import.meta.url).pathname, DIST = join(ROOT, "dist");
const seed = JSON.parse(readFileSync(join(ROOT, "test/contoh/seed.json"), "utf8"));
let lulus = 0, gagal = 0; const cek = (nama, ok, info = "") => { ok ? lulus++ : gagal++; console.log((ok ? "✓ " : "✗ ") + nama + (ok ? "" : "  → " + info)); };

// 1) data contoh di emulator
const env = await initializeTestEnvironment({ projectId: "muawanahku-15687", firestore: { rules: readFileSync(join(ROOT, "firestore.rules"), "utf8"), host: "127.0.0.1", port: 8085 } });
await env.clearFirestore();
const B = "2026-01-01";
const TITIK = { t001: { titik: { [B]: { selesai: [30, 29, 1], aktif: 2, baris: 0, khatam: false, belumTasmi: [], nZiyadah: 1, zAkhir: "2025-12-10", ist: { best: 1, cur: 1, akhir: "2025-12-10" },
  prestasi: [{ id: "L1", santri: "t001", jenis: "ziyadah", juz: 1, tanggal: "2025-12-10", ts: Date.parse("2025-12-10T08:00:00+07:00"), sebelum: 275, sesudah: 300, lulus: true },
    { id: "L2", santri: "t001", jenis: "tasmi", juz: 1, tanggal: "2025-12-15", ts: Date.parse("2025-12-15T08:00:00+07:00"), nilai: 90, lulus: true }], dibuat: Date.now() } }, ts: Date.now() } };
await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
  for (const [id, v] of Object.entries(seed.akun)) await setDoc(doc(d, "mk_akun/" + id), v);
  for (const [id, v] of Object.entries(seed.staffEdit)) await setDoc(doc(d, "mk_staffEdit/" + id), JSON.parse(JSON.stringify(v, (k, x) => (Array.isArray(x) && x.some(Array.isArray) ? x.map(y => (Array.isArray(y) ? { _arr: y } : y)) : x))));
  for (const [id, v] of Object.entries(seed.santriEdit)) await setDoc(doc(d, "mk_santriEdit/" + id), v);
  await setDoc(doc(d, "mk_kalender/setelan"), { mulaiPakai: "2025-01-01", tp: "2026/2027", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-27", genapSelesai: "2027-06-19" });
  await setDoc(doc(d, "mk_kodeWali/ibrahim040911275"), { santri: "t001" });
  await setDoc(doc(d, "mk_setoran/L1"), TITIK.t001.titik[B].prestasi[0]);
  await setDoc(doc(d, "mk_setoran/L2"), TITIK.t001.titik[B].prestasi[1]);
  await setDoc(doc(d, "mk_setoran/N1"), { santri: "t001", jenis: "ziyadah", juz: 2, tanggal: "2026-11-20", ts: Date.parse("2026-11-20T08:00:00+07:00"), sebelum: 0, sesudah: 30, lulus: true, nilai: 85 });
  // v28.4 setoran santri lain: harian (tidak boleh terunduh wali), tasmi' dan selesai juz (tampil di Kabar)
  await setDoc(doc(d, "mk_setoran/X1"), { santri: "t002", jenis: "ziyadah", juz: 30, tanggal: "2026-11-20", ts: Date.parse("2026-11-20T08:00:00+07:00"), sebelum: 0, sesudah: 30, lulus: true, nilai: 85 });
  await setDoc(doc(d, "mk_setoran/X2"), { santri: "t002", jenis: "ziyadah", juz: 30, tanggal: "2026-12-28", ts: Date.parse("2026-12-28T08:00:00+07:00"), sebelum: 320, sesudah: 345, lulus: true, nilai: 85 });
  await setDoc(doc(d, "mk_setoran/X3"), { santri: "t002", jenis: "tasmi", juz: 30, tanggal: "2026-12-29", ts: Date.parse("2026-12-29T08:00:00+07:00"), nilai: 90, lulus: true });
  await setDoc(doc(d, "mk_dataAwal/t001"), { selesai: [30, 29], aktif: 1, baris: 275 });
  await setDoc(doc(d, "mk_santriRingkas/t002"), { nama: "Santri Contoh Dua", panggilan: "Dua", kelas: "7", asrama: "a1", halaqah: "h1", ayah: "Ayah Dua", ts: Date.now() });
  await setDoc(doc(d, "mk_dataAwal/t002"), { selesai: [], aktif: 30, baris: 0 });
  await setDoc(doc(d, "mk_absenHalaqah/lama"), { halaqah: "h1", tanggal: "2025-12-10", sesi: "Shubuh", status: { t001: "H" } });
  await setDoc(doc(d, "mk_absenHalaqah/baru"), { halaqah: "h1", tanggal: "2026-11-20", sesi: "Shubuh", status: { t001: "H" } });
  await setDoc(doc(d, "mk_hafalanTitik/t001"), TITIK.t001);
});

// 2) server berkas dist + peramban
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ttf": "font/ttf" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); }).listen(8766);
const br = await chromium.launch({ args: ["--host-resolver-rules=MAP mq.localhost 127.0.0.1"] });
const URL_APP = "http://mq.localhost:8766/";
async function konteks() {
  const cx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: "block" });
  await cx.addInitScript(() => { self.__MQ_EMU = { auth: "127.0.0.1:9099", fsHost: "127.0.0.1", fsPort: 8085 }; try { localStorage.setItem("mq:panduan-lewati", "1"); localStorage.setItem("mq:adzan", "0"); } catch (e) { } });
  // pengaman: jangan pernah menyentuh database/akun pondok yang asli
  await cx.route(/^https:\/\/[^/]*(googleapis\.com|firebaseinstallations|firebaselogging|recaptcha|google\.com)/, rt => rt.abort());
  // pustaka Firebase (gstatic) dilayani dari paket npm "firebase" di test/aturan (versi sama, tanpa internet)
  await cx.route(/www\.gstatic\.com\/firebasejs\//, rt => { const f = join(ROOT, "test/aturan/node_modules/firebase", rt.request().url().split("/").pop().split("?")[0]);
    existsSync(f) ? rt.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: readFileSync(f, "utf8").replace(/firebasejs\/[\d.]+\//g, rt.request().url().match(/firebasejs\/[\d.]+\//)[0]) }) : rt.abort(); }); // nomor versi disamakan supaya modulnya tidak dimuat dua kali
  const pg = await cx.newPage(); const err = []; pg.on("pageerror", e => err.push(String(e))); pg._err = err; return { cx, pg };
}
const tunggu = async (pg, fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await pg.evaluate(fn)) return true; } catch (e) { } await pg.waitForTimeout(300); } return false; };
const st = pg => pg.evaluate(() => { const U = self.__mqUji, S = U.S, s = U.santriById("t001"), h = s ? U.hafalan(s) : {};
  return { mode: S.mode, cloud: S.cloud, sesi: !!S.sesi, perlu: S.perluMasuk, err: S.cloudErr, ready: S.ready, setoran: Object.keys(S.data.setoran || {}).sort(), absen: Object.keys(S.data.absenHalaqah || {}).sort(), batasSetoran: S.batasSetoran, batasData: S.batasData,
    h: { selesai: h.selesai, aktif: h.aktif, baris: h.baris }, nz: s ? U.jumlahZiyadahLulus(s) : null, lama: U.prestasiLama().map(x => x.id).sort(), titikOk: localStorage.getItem("mk_titik_ok") }; });
const hafalBenar = x => JSON.stringify(x.h) === JSON.stringify({ selesai: [30, 29, 1], aktif: 2, baris: 30 });

// 3) staf
{ const { cx, pg } = await konteks();
  await pg.goto(URL_APP + "#masuk"); await pg.waitForSelector(".l3-panel", { timeout: 30000 }); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.mode === "db" && self.__mqUji.S.perluMasuk); await pg.waitForTimeout(800);
  if (await pg.locator(".l3-buka").count()) await pg.click(".l3-buka"); await pg.fill("input[autocomplete=username]", "syamsul"); await pg.fill("input[type=password]", "syamsul-uji"); await pg.click("button[type=submit]"); 
  await tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && self.__mqUji.santriById("t001") && self.__mqUji.S.data.setoran.N1 && Object.keys(self.__mqUji.S.data.hafalanTitik || {}).length && localStorage.getItem("mk_titik_ok"));
  let x = await st(pg);
  cek("staf masuk pertama: batas unduh " + B, x.batasData === B, JSON.stringify(x));
  cek("staf masuk pertama: titik belum dikenal → setoran penuh", x.setoran.includes("L1") && x.setoran.includes("N1"), x.setoran);
  cek("staf: absen halaqah lama tidak diunduh", x.absen.join() === "baru", x.absen);
  cek("staf: titik awal dikenali untuk pembukaan berikutnya", x.titikOk === B, x.titikOk);
  cek("staf: hafalan benar (setoran penuh)", hafalBenar(x), JSON.stringify(x.h));
  await pg.reload(); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && self.__mqUji.S.data.setoran && self.__mqUji.S.data.setoran.N1 && self.__mqUji.S.data.hafalanTitik.t001);
  x = await st(pg);
  cek("staf buka lagi: setoran lama TIDAK diunduh", !x.setoran.includes("L1") && !x.setoran.includes("L2") && x.setoran.includes("N1"), x.setoran);
  cek("staf buka lagi: setoran dibatasi sejak " + B, x.batasSetoran === B, x.batasSetoran);
  cek("staf buka lagi: hafalan tetap benar dari titik awal", hafalBenar(x), JSON.stringify(x.h));
  cek("staf: jumlah setoran (lencana) ikut titik", x.nz === 2, x.nz);
  cek("staf: tasmi'/selesai juz lama tetap ada untuk Kabar", x.lama.join() === "L1,L2", x.lama);
  // muat data lama (seperti membuka rekap periode lama)
  await pg.evaluate(() => self.__mqUji.rentangHitung({ dari: "2025-12-01", sampai: "2025-12-31" })); // seperti membuka rekap Desember 2025
  await tunggu(pg, () => self.__mqUji.S.data.setoran.L1 && !self.__mqUji.S.memuatLama, 15000);
  x = await st(pg);
  cek("staf: rekap periode lama memuat data lama otomatis", x.setoran.includes("L1") && x.absen.includes("lama"), JSON.stringify([x.setoran, x.absen]));
  cek("staf: hafalan tetap benar setelah data lama dimuat", hafalBenar(x) && x.nz === 2, JSON.stringify([x.h, x.nz]));
  cek("staf: tanpa galat JS", !pg._err.length, pg._err.join(" | "));
  // titik hilang (server belum menulis) → aplikasi kembali mengunduh setoran penuh
  await env.withSecurityRulesDisabled(async c => { await deleteDoc(doc(c.firestore(), "mk_hafalanTitik/t001")); });
  await pg.reload(); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && self.__mqUji.S.data.setoran && self.__mqUji.S.data.setoran.L1, 20000);
  x = await st(pg);
  cek("tanpa titik: setoran diunduh penuh lagi", x.setoran.includes("L1") && x.batasSetoran === "", JSON.stringify([x.setoran, x.batasSetoran]));
  cek("tanpa titik: hafalan tetap benar", hafalBenar(x), JSON.stringify(x.h));
  await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), "mk_hafalanTitik/t001"), TITIK.t001); });
  await cx.close(); }

// 3b) v28.4 catatan lama disimpan di HP ustadz: dibuka lagi = hanya sepekan terakhir yang diunduh, isi dan hitungan tetap sama
{ const hari = n => new Date(Date.now() + 7 * 3600e3 - n * 864e5).toISOString().slice(0, 10), kini = Date.now();
  const tulis = o => env.withSecurityRulesDisabled(async c => { const d = c.firestore(); for (const [k, v] of Object.entries(o)) v === null ? await deleteDoc(doc(d, k)) : await setDoc(doc(d, k), v); });
  await tulis({ "mk_setoran/N1": { santri: "t001", jenis: "ziyadah", juz: 2, tanggal: hari(20), ts: kini - 20 * 864e5, sebelum: 0, sesudah: 30, lulus: true, nilai: 85 },
    "mk_setoran/N3": { santri: "t001", jenis: "murojaah", juz: 1, tanggal: hari(1), ts: kini - 864e5, nilai: 80, lulus: true },
    "mk_setoran/H1": { santri: "t001", jenis: "murojaah", juz: 1, tanggal: hari(15), ts: kini - 15 * 864e5, nilai: 80, lulus: true },
    "mk_izin/Z1": { santri: "t001", jenis: "Pulang", ts: kini - 12 * 864e5, keluar: hari(12) + "T08:00", kembali: hari(11) + "T08:00" },
    "mk_log/R1": { aksi: "ubah", col: "setoran", id: "N1", ket: "Riwayat lama", oleh: "syamsul", ts: kini - 20 * 864e5 }, "mk_log/R2": { aksi: "ubah", col: "setoran", id: "N3", ket: "Riwayat baru", oleh: "syamsul", ts: kini - 864e5 } });
  const { cx, pg } = await konteks(), siap = () => tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && self.__mqUji.santriById("t001") && (self.__mqUji.S.data.setoran || {}).N3);
  const arsip = () => pg.evaluate(() => new Promise(ok => { const r = indexedDB.open("mq-arsip", 1); r.onupgradeneeded = () => r.result.createObjectStore("a", { keyPath: "kol" }); r.onsuccess = () => { const q = r.result.transaction("a").objectStore("a").getAll(); q.onsuccess = () => { r.result.close(); ok(Object.fromEntries(q.result.map(x => [x.kol, { ...x, isi: Object.keys(x.isi).sort() }]))); }; }; }));
  const isi = () => pg.evaluate(() => { const S = self.__mqUji.S; return { set: Object.keys(S.data.setoran).sort().join(), izin: Object.keys(S.data.izin).join(), log: Object.keys(S.data.log).filter(k => /^R/.test(k)).sort().join(), nilaiH1: (S.data.setoran.H1 || {}).nilai }; });
  await pg.goto(URL_APP + "#masuk"); await pg.waitForSelector(".l3-panel", { timeout: 30000 }); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.mode === "db" && self.__mqUji.S.perluMasuk); await pg.waitForTimeout(800);
  if (await pg.locator(".l3-buka").count()) await pg.click(".l3-buka"); await pg.fill("input[autocomplete=username]", "syamsul"); await pg.fill("input[type=password]", "syamsul-uji"); await pg.click("button[type=submit]");
  await siap(); await pg.waitForTimeout(4000);
  cek("arsip: pemicu server belum terbukti berjalan → tidak menyimpan di HP", !Object.keys(await arsip()).length, JSON.stringify(await arsip()));
  await tulis({ "mk_ubahLama/_aktif": { ts: kini } });
  await pg.reload(); await siap(); await tunggu(pg, () => localStorage.getItem("mk_titik_ok")); await pg.waitForTimeout(4000); let a = await arsip(), x = await st(pg);
  const penuh = await isi(), h0 = JSON.stringify(x.h);
  cek("arsip: catatan lebih dari sepekan disimpan, yang baru tidak", a.setoran && a.setoran.isi.includes("N1") && a.setoran.isi.includes("H1") && !a.setoran.isi.includes("N3") && a.izin.isi.join() === "Z1" && a.setoran.sampai === hari(7), JSON.stringify(a.setoran));
  cek("arsip: riwayat hanya 7 hari terakhir yang diunduh", penuh.log === "R2", penuh.log);
  // bukti tidak diunduh ulang: catatan lama diubah TANPA penanda → HP masih memakai simpanannya
  await tulis({ "mk_setoran/H1": { santri: "t001", jenis: "murojaah", juz: 1, tanggal: hari(15), ts: kini - 15 * 864e5, nilai: 99, lulus: true } });
  await pg.reload(); await siap(); await pg.waitForTimeout(2500); x = await st(pg); let y = await isi();
  cek("arsip: dibuka lagi, catatan lama tidak diunduh ulang dan tetap lengkap", y.set === penuh.set && y.izin === "Z1" && y.nilaiH1 === 80, JSON.stringify([y, penuh]));
  cek("arsip: hafalan tetap sama", JSON.stringify(x.h) === h0 && hafalBenar(x), JSON.stringify(x.h));
  // penanda datang saat aplikasi terbuka: diubah, ditambah susulan, dihapus
  await tulis({ "mk_ubahLama/setoran~H1": { kol: "setoran", id: "H1", ts: Date.now() } });
  cek("arsip: catatan lama yang dikoreksi langsung ikut berubah", await tunggu(pg, () => self.__mqUji.S.data.setoran.H1.nilai === 99, 8000));
  // penanda datang saat aplikasi tertutup
  await pg.goto("about:blank");
  await tulis({ "mk_setoran/H2": { santri: "t001", jenis: "ziyadah", juz: 2, tanggal: hari(14), ts: kini - 14 * 864e5, sebelum: 30, sesudah: 45, lulus: true, nilai: 90 }, "mk_ubahLama/setoran~H2": { kol: "setoran", id: "H2", ts: Date.now() },
    "mk_izin/Z1": null, "mk_ubahLama/izin~Z1": { kol: "izin", id: "Z1", ts: Date.now() } });
  await pg.goto(URL_APP); await siap(); await pg.waitForTimeout(1500); x = await st(pg); y = await isi();
  cek("arsip: susulan dan penghapusan saat aplikasi tertutup ikut terbaca", y.set.includes("H2") && y.izin === "" && x.h.baris === 45 && y.nilaiH1 === 99, JSON.stringify([y, x.h]));
  a = await arsip(); cek("arsip: perubahan tersimpan di HP", a.setoran.isi.includes("H2") && !a.izin.isi.length, JSON.stringify([a.setoran.isi, a.izin.isi]));
  await pg.evaluate(() => self.__mqUjiLog("")); y = await isi(); cek("arsip: riwayat lama dimuat saat diminta", y.log === "R1,R2", y.log);
  await pg.evaluate(() => self.__mqUjiKeluar()); await pg.waitForTimeout(1500); cek("arsip: keluar akun menghapus simpanan di HP", !Object.keys(await arsip()).length);
  cek("arsip: tanpa galat JS", !pg._err.length, pg._err.join(" | "));
  await cx.close();
  await tulis({ "mk_setoran/N3": null, "mk_setoran/H1": null, "mk_setoran/H2": null, "mk_setoran/N1": { santri: "t001", jenis: "ziyadah", juz: 2, tanggal: "2026-11-20", ts: Date.parse("2026-11-20T08:00:00+07:00"), sebelum: 0, sesudah: 30, lulus: true, nilai: 85 } }); }

// 4) wali (v28.4): seluruh setoran ananda + tasmi' dan selesai juz santri lain untuk Kabar; setoran harian santri lain tidak diunduh
{ const { cx, pg } = await konteks();
  const benar = async (ket) => { const x = await st(pg), y = await pg.evaluate(() => { const S = self.__mqUji.S; return { da: Object.keys(S.data.dataAwal || {}), tt: Object.keys(S.data.hafalanTitik || {}).length }; });
    cek(ket + ": setoran ananda lengkap + kabar santri lain, tanpa setoran harian santri lain", x.setoran.join() === "L1,L2,N1,X2,X3", x.setoran);
    cek(ket + ": hafalan ananda benar", hafalBenar(x), JSON.stringify(x.h));
    cek(ket + ": data awal hanya ananda, titik tidak diunduh", y.da.join() === "t001" && !y.tt, JSON.stringify(y));
    cek(ket + ": tanpa batas tanggal", x.batasData === "" && x.batasSetoran === "", JSON.stringify([x.batasData, x.batasSetoran])); };
  await pg.goto(URL_APP + "#masuk"); await pg.waitForSelector(".l3-panel", { timeout: 30000 }); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.mode === "db" && self.__mqUji.S.perluMasuk); await pg.waitForTimeout(800);
  // catat angka hafalan pada tiap gambar Beranda: sesudah Beranda tampil tidak boleh mulai dari angka lain
  await pg.evaluate(() => { self.__angka = []; setInterval(() => { const e = document.querySelector(".khw-t, .hf-main"); if (e) { const t = e.innerText.replace(/\s+/g, " "); if (self.__angka.at(-1) !== t) self.__angka.push(t); } }, 30); });
  if (await pg.locator(".l3-buka").count()) await pg.click(".l3-buka"); await pg.fill("form input.in", "ibrahim040911275"); await pg.click("button[type=submit]");
  await tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && self.__mqUji.S.sesi && localStorage.getItem("mk_user") && self.__mqUji.S.data.setoran && self.__mqUji.S.data.setoran.N1); await pg.waitForTimeout(2500);
  await benar("wali masuk pertama");
  const angka = await pg.evaluate(() => self.__angka); cek("wali masuk pertama: angka hafalan tidak meloncat", angka.length <= 1, JSON.stringify(angka));
  await pg.reload(); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && self.__mqUji.S.data.setoran && self.__mqUji.S.data.setoran.N1); await pg.waitForTimeout(2500);
  await benar("wali buka lagi");
  await pg.screenshot({ path: join(ROOT, "test/out/hemat_wali_beranda.png") });
  // setoran baru ananda langsung sampai; setoran harian santri lain tidak
  await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
    await setDoc(doc(d, "mk_setoran/N2"), { santri: "t001", jenis: "ziyadah", juz: 2, tanggal: "2026-11-21", ts: Date.parse("2026-11-21T08:00:00+07:00"), sebelum: 30, sesudah: 45, lulus: true, nilai: 88 });
    await setDoc(doc(d, "mk_setoran/X4"), { santri: "t002", jenis: "ziyadah", juz: 29, tanggal: "2026-11-30", ts: Date.parse("2026-11-30T08:00:00+07:00"), sebelum: 0, sesudah: 15, lulus: true, nilai: 88 }); });
  cek("wali: setoran baru ananda langsung tampil", await tunggu(pg, () => self.__mqUji.S.data.setoran.N2 && self.__mqUji.hafalan(self.__mqUji.santriById("t001")).baris === 45, 8000));
  cek("wali: setoran harian baru santri lain tidak terunduh", !(await st(pg)).setoran.includes("X4"));
  // Kabar: tasmi' dan selesai juz santri lain tetap ada, jumlah hafalannya tidak ditulis
  const kb = await pg.evaluate(() => (self.__mqKabar ? self.__mqKabar().filter(x => ["tasmi", "khatam"].includes(x.tipe)).map(x => [x.id, x.sid, x.totalHafalan]) : null));
  cek("wali: Kabar santri lain tetap tampil tanpa jumlah hafalan", !!kb && kb.some(x => x[0] === "tasmi-X3" && !x[2]) && kb.some(x => x[0] === "khatam-X2" && !x[2]), JSON.stringify(kb));
  try { await pg.getByText("Kabar", { exact: true }).last().click(); await pg.waitForTimeout(1800); await pg.screenshot({ path: join(ROOT, "test/out/hemat_wali_kabar.png") }); } catch (e) { cek("wali: tab Kabar", false, String(e)); }
  cek("wali: tanpa galat JS", !pg._err.length, pg._err.join(" | "));
  await cx.close(); }
await br.close(); srv.close(); await env.cleanup();
console.log(`lulus ${lulus}, gagal ${gagal}`);
process.exit(gagal ? 1 : 0);
