// Uji ujung-ke-ujung dengan Firebase Emulator (data FIKTIF): login wali & staf, wali tidak menerima data pribadi santri lain.
// Jalankan: cd test/emu && npm install && npx playwright install chromium && npm test  (butuh dist/ hasil build.py)
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";
import { chromium } from "playwright";
import { createServer } from "http";
import { readFileSync, existsSync } from "fs";
import { createHash } from "crypto";
import { join, extname } from "path";
const H = (u, p) => createHash("sha256").update(u + ":" + p).digest("hex");
const DIST = new URL("../../dist/", import.meta.url).pathname;
const env = await initializeTestEnvironment({ projectId: "muawanahku-15687", firestore: { rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8085 } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
  await setDoc(doc(d, "mk_akun/kafi"), { hash: H("kafi", "kafi123") });
  await setDoc(doc(d, "mk_staffEdit/kaafi"), { username: "kafi", roles: ["guru_tahfidz", "wadir_kurikulum"], nama: "Ust. Kafi Uji" });
  await setDoc(doc(d, "mk_kodeWali/fulan010112"), { santri: "s001" });
  await setDoc(doc(d, "mk_santriEdit/s001"), { nama: "Fulan Uji", panggilan: "fulan", lahir: "2012-01-01", kelas: "7", asrama: "a1", hpWali: "0800000001" });
  await setDoc(doc(d, "mk_santriEdit/s002"), { nama: "Budi Uji", panggilan: "budi", lahir: "2012-02-02", kelas: "7", asrama: "a1", hpWali: "0800000002", alamat: "Jalan Rahasia 1" });
  await setDoc(doc(d, "mk_santriUmum/s002"), { nama: "Budi Uji", panggilan: "budi", kelas: "7", asrama: "a1" });
  await setDoc(doc(d, "mk_bap/b1"), { santri: "s002", tanggal: "2026-12-01", jenis: "Uji" });
});
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(DIST, p);
  if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); }).listen(8080);
const br = await chromium.launch({ args: ["--host-resolver-rules=MAP mq.uji 127.0.0.1", "--unsafely-treat-insecure-origin-as-secure=http://mq.uji:8080"] });
let gagal = 0; const cek = (nama, ok, info = "") => { console.log((ok ? "LULUS " : "GAGAL ") + nama + (info ? " — " + info : "")); if (!ok) gagal++; };
async function buka(akun) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { self.__MQ_EMU = { auth: "127.0.0.1:9099", fsHost: "127.0.0.1", fsPort: 8085 }; try { localStorage.setItem("mq:panduan-lewati", "1"); } catch (e) { } });
  const pg = await ctx.newPage(), log = []; pg.on("console", m => log.push(m.text())); pg.on("pageerror", e => log.push("PAGEERROR " + e.message));
  await pg.goto("http://localhost:8080/"); await pg.waitForTimeout(6000);
  if (akun === "wali") { await pg.getByText("Wali Santri").first().click(); await pg.fill("input[placeholder=namatanggallahir]", "fulan010112"); }
  else { await pg.fill("input[autocomplete=username]", "kafi"); await pg.fill("input[type=password]", "kafi123"); }
  await pg.locator("button[type=submit]").click(); await pg.waitForTimeout(9000);
  return { ctx, pg, log };
}
{ const { ctx, pg, log } = await buka("wali");
  const teks = await pg.locator("body").innerText();
  cek("wali masuk & Beranda tampil", /Assalamu/.test(teks) && /fulan/i.test(teks), teks.slice(0, 120).replace(/\s+/g, " "));
  const bocor = await pg.evaluate(() => JSON.stringify(localStorage)).catch(() => "");
  cek("data pribadi santri lain tidak sampai ke HP wali", !/Jalan Rahasia|0800000002|2012-02-02/.test(bocor + teks));
  await pg.waitForTimeout(4000);
  cek("wali tetap masuk (tidak dikeluarkan)", !(await pg.locator("input[placeholder=namatanggallahir]").count()));
  const ditolak = log.filter(x => /permission|insufficient/i.test(x)); cek("tanpa penolakan izin baca", !ditolak.length, ditolak.slice(0, 3).join(" | "));
  await ctx.close(); }
{ const { ctx, pg, log } = await buka("staf");
  const teks = await pg.locator("body").innerText();
  cek("staf masuk & Beranda tampil", /Assalamu/.test(teks), (await pg.locator(".note").allInnerTexts().catch(() => [])).join(" | ") + " || " + log.slice(-6).join(" | "));
  await pg.locator(".bnav button").filter({ hasText: "Cari" }).first().click().catch(() => { }); await pg.waitForTimeout(1500);
  const cari = await pg.locator("body").innerText(); cek("staf melihat semua santri", /Fulan Uji/.test(cari) && /Budi Uji/.test(cari));
  const ditolak = log.filter(x => /permission|insufficient/i.test(x)); cek("staf tanpa penolakan izin baca", !ditolak.length, ditolak.slice(0, 3).join(" | "));
  await ctx.close(); }
await br.close(); srv.close(); await env.cleanup();
console.log(gagal ? `HASIL: gagal ${gagal}` : "HASIL: semua lulus"); process.exit(gagal ? 1 : 0);
