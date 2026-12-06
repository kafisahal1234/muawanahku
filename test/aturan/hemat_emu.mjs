// v5.97 hemat kuota tahap 2 — uji UJUNG KE UJUNG di Firebase Emulator (BUKAN database pondok):
// aplikasi (dist) dibuka di alamat bukan-localhost (mq.localhost: konteks aman, bukan "localhost") agar memakai jalur database sungguhan, lalu diperiksa:
// setoran & catatan harian hanya diunduh sejak batas, hafalan tetap benar dari titik awal, data lama bisa dimuat, wali juga, tanpa titik → unduh penuh.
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
  await setDoc(doc(d, "mk_kodeWali/ibrahim040911"), { santri: "t001" });
  await setDoc(doc(d, "mk_setoran/L1"), TITIK.t001.titik[B].prestasi[0]);
  await setDoc(doc(d, "mk_setoran/L2"), TITIK.t001.titik[B].prestasi[1]);
  await setDoc(doc(d, "mk_setoran/N1"), { santri: "t001", jenis: "ziyadah", juz: 2, tanggal: "2026-11-20", ts: Date.parse("2026-11-20T08:00:00+07:00"), sebelum: 0, sesudah: 30, lulus: true, nilai: 85 });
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
    existsSync(f) ? rt.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: readFileSync(f) }) : rt.abort(); });
  const pg = await cx.newPage(); const err = []; pg.on("pageerror", e => err.push(String(e))); pg._err = err; return { cx, pg };
}
const tunggu = async (pg, fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await pg.evaluate(fn)) return true; } catch (e) { } await pg.waitForTimeout(300); } return false; };
const st = pg => pg.evaluate(() => { const U = self.__mqUji, S = U.S, s = U.santriById("t001"), h = s ? U.hafalan(s) : {};
  return { mode: S.mode, cloud: S.cloud, sesi: !!S.sesi, perlu: S.perluMasuk, err: S.cloudErr, ready: S.ready, setoran: Object.keys(S.data.setoran || {}).sort(), absen: Object.keys(S.data.absenHalaqah || {}).sort(), batasSetoran: S.batasSetoran, batasData: S.batasData,
    h: { selesai: h.selesai, aktif: h.aktif, baris: h.baris }, nz: s ? U.jumlahZiyadahLulus(s) : null, lama: U.prestasiLama().map(x => x.id).sort(), titikOk: localStorage.getItem("mk_titik_ok") }; });
const hafalBenar = x => JSON.stringify(x.h) === JSON.stringify({ selesai: [30, 29, 1], aktif: 2, baris: 30 });

// 3) staf
{ const { cx, pg } = await konteks();
  await pg.goto(URL_APP); await pg.waitForSelector("input[autocomplete=username]", { timeout: 30000 }); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.mode === "db" && self.__mqUji.S.perluMasuk); await pg.waitForTimeout(800);
  await pg.fill("input[autocomplete=username]", "syamsul"); await pg.fill("input[type=password]", "syamsul-uji"); await pg.click("button[type=submit]"); 
  await tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && Object.keys(self.__mqUji.S.data.hafalanTitik || {}).length && localStorage.getItem("mk_titik_ok"));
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

// 4) wali
{ const { cx, pg } = await konteks();
  await pg.goto(URL_APP); await pg.waitForSelector("input[autocomplete=username]", { timeout: 30000 }); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.mode === "db" && self.__mqUji.S.perluMasuk); await pg.waitForTimeout(800);
  await pg.getByText("Wali Santri", { exact: true }).click(); await pg.waitForTimeout(300);
  const LOGW = []; pg.on("console", m => LOGW.push(m.type() + ": " + m.text().slice(0, 200)));
  await pg.fill("form input.in", "ibrahim040911"); await pg.click("button[type=submit]");
  await pg.waitForTimeout(8000);
  console.log("DEBUG login wali:", JSON.stringify(await pg.evaluate(() => ({ user: localStorage.getItem("mk_user"), habis: self.__mqUji.S.sesiHabis, err: self.__mqUji.S.cloudErr, siap: self.__mqUji.S.santriKuSiap, ed: Object.keys(self.__mqUji.S.data.santriEdit || {}), note: [...document.querySelectorAll(".note")].map(x => x.innerText).join("|"), body: document.body.innerText.slice(0, 160) }))), LOGW.slice(-15).join(" ## "));
  await tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && self.__mqUji.S.sesi && localStorage.getItem("mk_titik_ok"));
  await pg.reload(); await tunggu(pg, () => self.__mqUji && self.__mqUji.S.ready && self.__mqUji.S.data.setoran && self.__mqUji.S.data.setoran.N1 && self.__mqUji.S.data.hafalanTitik.t001);
  // tangkapan layar: tab Hafalan wali dengan tombol "Tampilkan catatan sebelum …"
  try { await pg.getByText("Hafalan", { exact: true }).last().click(); await pg.waitForTimeout(1200); await pg.evaluate(() => { const b = document.querySelector(".data-lama"); b && b.scrollIntoView({ block: "center" }); }); await pg.waitForTimeout(400);
    cek("wali: tombol catatan lama tampil di tab Hafalan", await pg.evaluate(() => !!document.querySelector(".data-lama")), "tidak ada .data-lama");
    await pg.screenshot({ path: join(ROOT, "test/out/hemat_wali_hafalan.png") }); } catch (e) { cek("wali: tab Hafalan", false, String(e)); }
  console.log("DEBUG wali:", JSON.stringify(await pg.evaluate(() => ({ user: localStorage.getItem("mk_user"), sesi: self.__mqUji.S.sesi, ed: Object.keys(self.__mqUji.S.data.santriEdit || {}), ready: self.__mqUji.S.ready, err: self.__mqUji.S.cloudErr, habis: self.__mqUji.S.sesiHabis, body: document.body.innerText.slice(0, 300) }))), pg._err.slice(0, 5));
  let x = await st(pg);
  cek("wali buka lagi: setoran lama tidak diunduh", !x.setoran.includes("L1") && x.setoran.includes("N1"), x.setoran);
  cek("wali: hafalan ananda benar dari titik awal", hafalBenar(x), JSON.stringify(x.h));
  for (let i = 0; i < 3 && !(await pg.evaluate(() => !!self.__mqUji.S.data.setoran.L1)); i++) { await tunggu(pg, () => !self.__mqUji.S.memuatLama, 10000); await pg.evaluate(() => self.__mqUjiMinta && self.__mqUjiMinta("2025-01-01")); await tunggu(pg, () => self.__mqUji.S.data.setoran.L1 && !self.__mqUji.S.memuatLama, 10000); }
  x = await st(pg);
  cek("wali: riwayat lama ananda dimuat saat diminta", x.setoran.includes("L1") && x.setoran.includes("L2"), JSON.stringify([x.setoran, x.batasData, x.batasSetoran, await pg.evaluate(() => [self.__mqUji.S.memuatLama, self.__mqUji.S.lamaGalat || ""])]));
  cek("wali: tanpa galat JS", !pg._err.length, pg._err.join(" | "));
  await cx.close(); }
await br.close(); srv.close(); await env.cleanup();
console.log(`lulus ${lulus}, gagal ${gagal}`);
process.exit(gagal ? 1 : 0);
