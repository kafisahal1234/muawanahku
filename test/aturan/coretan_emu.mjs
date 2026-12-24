// v9.21 coretan kitab ikut akun — uji UJUNG KE UJUNG dua HP di Firebase Emulator (BUKAN database pondok).
// Jalankan: python3 build.py, lalu cd test/aturan && npm run coretan   (harus "gagal 0")
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { readFileSync, existsSync, statSync } from "fs";
import { createServer } from "http";
import { createRequire } from "module";
import { join, extname } from "path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = new URL("../../", import.meta.url).pathname, DIST = join(ROOT, "dist"), TANPA = process.argv.includes("--tanpa-aturan"); // aturan lama yang belum memuat mk_coretan
const seed = JSON.parse(readFileSync(join(ROOT, "test/contoh/seed.json"), "utf8"));
let lulus = 0, gagal = 0; const cek = (nama, ok, info = "") => { ok ? lulus++ : gagal++; console.log((ok ? "✓ " : "✗ ") + nama + (ok ? "" : "  → " + info)); };

// 1) data contoh di emulator
let aturan = readFileSync(join(ROOT, "firestore.rules"), "utf8"); if (TANPA) aturan = aturan.replace("/mk_coretan/", "/mk_belumada/");
const env = await initializeTestEnvironment({ projectId: "muawanahku-15687", firestore: { rules: aturan, host: "127.0.0.1", port: 8085 } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
  for (const [id, v] of Object.entries(seed.akun)) await setDoc(doc(d, "mk_akun/" + id), v);
  for (const [id, v] of Object.entries(seed.staffEdit)) await setDoc(doc(d, "mk_staffEdit/" + id), JSON.parse(JSON.stringify(v, (k, x) => (Array.isArray(x) && x.some(Array.isArray) ? x.map(y => (Array.isArray(y) ? { _arr: y } : y)) : x))));
  for (const [id, v] of Object.entries(seed.santriEdit)) await setDoc(doc(d, "mk_santriEdit/" + id), v);
  await setDoc(doc(d, "mk_kalender/setelan"), { mulaiPakai: "2025-01-01", tp: "2026/2027", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-27", genapSelesai: "2027-06-19" }); });
const diAkun = async (p, k) => { let x; await env.withSecurityRulesDisabled(async c => { const s = await getDoc(doc(c.firestore(), `mk_coretan/${p}/kitab/${k}`)); x = s.exists() ? s.data() : null; }); return x && { v: x.v, stb: JSON.parse(x.stb), pena: JSON.parse(x.pena), tanda: JSON.parse(x.tanda), catat: JSON.parse(x.catat), belajar: x.belajar }; };

// 2) server berkas dist + peramban
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ttf": "font/ttf" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); }).listen(8767);
const br = await chromium.launch({ args: ["--host-resolver-rules=MAP mq.localhost 127.0.0.1"] });
const URL_APP = "http://mq.localhost:8767/";
async function konteks(awal) {
  const cx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: "block" });
  await cx.addInitScript(() => { self.__MQ_EMU = { auth: "127.0.0.1:9099", fsHost: "127.0.0.1", fsPort: 8085 }; try { localStorage.setItem("mq:panduan-lewati", "1"); localStorage.setItem("mq:adzan", "0"); } catch (e) { } });
  // pengaman: jangan pernah menyentuh database/akun pondok yang asli
  await cx.route(/^https:\/\/[^/]*(googleapis\.com|firebaseinstallations|firebaselogging|recaptcha|google\.com)/, rt => rt.abort());
  // pustaka Firebase (gstatic) dilayani dari paket npm "firebase" di test/aturan (versi sama, tanpa internet)
  await cx.route(/www\.gstatic\.com\/firebasejs\//, rt => { const f = join(ROOT, "test/aturan/node_modules/firebase", rt.request().url().split("/").pop().split("?")[0]);
    existsSync(f) ? rt.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: readFileSync(f, "utf8").replace(/firebasejs\/[\d.]+\//g, rt.request().url().match(/firebasejs\/[\d.]+\//)[0]) }) : rt.abort(); }); // nomor versi disamakan supaya modulnya tidak dimuat dua kali
  if (awal) await cx.addInitScript(awal);
  const pg = await cx.newPage(); const err = []; pg.on("pageerror", e => err.push(String(e))); pg._err = err; return { cx, pg };
}
const tunggu = async (pg, fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await pg.evaluate(fn)) return true; } catch (e) { } await pg.waitForTimeout(300); } return false; };

const masuk = async (pg, u) => { await pg.goto(URL_APP + "#masuk"); await pg.waitForSelector(".l3-panel", { timeout: 30000 }); await tunggu(pg, () => self.__mqS && self.__mqS.mode === "db" && self.__mqS.perluMasuk); await pg.waitForTimeout(600);
  if (await pg.locator(".l3-buka").count()) await pg.click(".l3-buka"); await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await tunggu(pg, () => self.__mqS.ready && self.__mqS.sesi && self.__nav.user && self.__nav.user.kind === "staff"); if (process.env.LIHAT) { await pg.screenshot({ path: process.env.LIHAT }); console.log(await pg.evaluate(() => JSON.stringify({ mode: self.__mqS.mode, ready: self.__mqS.ready, sesi: !!self.__mqS.sesi, err: self.__mqS.cloudErr, u: self.__nav && self.__nav.user, teks: document.body.innerText.slice(0, 300) })), pg._err); }
  return pg.evaluate(() => self.__nav.user.id); };
const buka = async (pg, k, n) => { await pg.evaluate(([k, n]) => self.__nav.go("maktabahBaca", { k, n }), [k, n]); await pg.waitForSelector(".mk-hal .mk-ar", { timeout: 30000 }); await pg.waitForTimeout(900); };
const kembali = async pg => { await pg.evaluate(() => self.__nav.back()); await pg.waitForTimeout(500); };
const HP = (pg, f, k, p) => pg.evaluate(([f, k, p]) => JSON.parse(localStorage.getItem(`mq:mk-${f}:${k}${p ? "@" + p : ""}`) || "{}"), [f, k, p]);
const kali = o => Object.keys(o).length;
const sampai = async (fn, ms = 12000) => { const t0 = Date.now(); let x; while (Date.now() - t0 < ms) { x = await fn(); if (x) return x; await new Promise(r => setTimeout(r, 250)); } return x; };
const stabilo = async pg => { await pg.click(".mk-fab:not(.putih)"); await pg.waitForSelector(".mk-coret .mk-w"); const w = pg.locator(".mk-hal .mk-w"), i = await pg.evaluate(() => [...document.querySelectorAll(".mk-hal .mk-w")].findIndex(e => { const r = e.getBoundingClientRect(); return r.top > 160 && r.bottom < innerHeight - 260; }));
  const a = await w.nth(i).boundingBox(), b = await w.nth(i + 1).boundingBox(); await pg.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await pg.mouse.down(); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(200); };

const K = "safinah";
const A = await konteks(() => { if (!localStorage.getItem("uji")) { localStorage.setItem("uji", "1"); localStorage.setItem("mq:mk-stb:safinah", JSON.stringify({ "2-0": { 0: 1 } })); localStorage.setItem("mq:mk-geser", JSON.stringify({ riyadh: 1, bulugh: 1, ihya: 4 })); } });
const p = await masuk(A.pg, "syamsul");
await buka(A.pg, K, 1); await stabilo(A.pg);
cek("HP A: coretan lama (sebelum ikut akun) menjadi milik akun ini", kali(await HP(A.pg, "stb", K)) === 0 && (await HP(A.pg, "stb", K, p))["2-0"], JSON.stringify(await HP(A.pg, "stb", K, p)));
await A.pg.click("text=Selesai"); await A.pg.locator(".mk-tanda").nth(1).click(); await A.pg.waitForTimeout(200);
if (TANPA) {
  await A.pg.waitForTimeout(7000); const s = await HP(A.pg, "stb", K, p); cek("aturan lama: coretan tetap ada di HP", kali(s) === 2, JSON.stringify(s)); cek("aturan lama: tidak ada di database", !(await diAkun(p, K)));
  await A.pg.locator(".mk-lain button", { hasText: "Tulis catatan" }).first().click(); cek("aturan lama: keterangan jujur", (await A.pg.locator(".mk-catat-l .mk-atur-ket").innerText()).includes("Tersimpan di perangkat ini."), await A.pg.locator(".mk-catat-l .mk-atur-ket").innerText());
  cek("aturan lama: tanpa galat", !A.pg._err.length, A.pg._err.join(" | "));
} else {
  let d = await sampai(async () => { const x = await diAkun(p, K); return x && kali(x.stb) === 2 && kali(x.tanda) === 1 && x; });
  cek("HP A: stabilo & tanda sampai di akun", !!d, JSON.stringify(await diAkun(p, K)));
  // HP B: akun sama, HP baru
  const Bk = await konteks(); await masuk(Bk.pg, "syamsul"); await buka(Bk.pg, K, 1);
  cek("HP B (baru): coretan muncul", !!(await sampai(async () => kali(await HP(Bk.pg, "stb", K, p)) === 2)), JSON.stringify(await HP(Bk.pg, "stb", K, p)));
  cek("HP B: stabilo tergambar di halaman", await tunggu(Bk.pg, () => document.querySelectorAll(".mk-hal .mk-w.hl").length >= 3, 6000), String(await Bk.pg.locator(".mk-w.hl").count()));
  // B menulis catatan & menghapus tanda; A menstabilo di saat yang sama
  await Bk.pg.locator(".mk-tanda").nth(1).click(); await Bk.pg.locator(".mk-lain button", { hasText: "Tulis catatan" }).first().click(); await Bk.pg.fill(".mk-catat-l textarea", "Faedah dari HP B");
  const ket = await Bk.pg.locator(".mk-catat-l .mk-atur-ket").innerText(); await Bk.pg.locator(".mk-catat-l button", { hasText: "Simpan" }).click();
  cek("keterangan catatan menyebut akun atau menunggu sinyal", /akun Anda/.test(ket), ket);
  await stabilo(A.pg); await A.pg.click("text=Selesai");
  d = await sampai(async () => { const x = await diAkun(p, K); return x && kali(x.catat) === 1 && kali(x.tanda) === 0 && x; }, 15000);
  cek("dua HP bersamaan: catatan B masuk, tanda yang dihapus ikut hilang", !!d, JSON.stringify(await diAkun(p, K)));
  // tanpa sinyal: tetap tersimpan, menyusul saat sinyal kembali
  // (HP A boleh saja belum mengambil hapusan dari HP B sebelum sinyal putus; yang diperiksa hanya tanda baru)
  const sebelum = await HP(A.pg, "tanda", K, p); await A.cx.setOffline(true); await A.pg.locator(".mk-tanda").nth(0).click(); await A.pg.waitForTimeout(5500);
  const t1 = await HP(A.pg, "tanda", K, p), baru = Object.keys(t1).filter(i => !(i in sebelum));
  cek("tanpa sinyal: tanda ada di HP, belum di akun", baru.length === 1 && kali((await diAkun(p, K)).tanda) === 0, JSON.stringify({ sebelum, t1, akun: (await diAkun(p, K)).tanda }));
  await A.cx.setOffline(false); d = await sampai(async () => { const x = await diAkun(p, K); return x && kali(x.tanda) === 1 && x.tanda[baru[0]] && kali(x.catat) === 1 && x; }, 25000);
  console.log("  (HP A saat sinyal putus: " + (kali(sebelum) ? "belum" : "sudah") + " mengambil hapusan dari HP B)");
  cek("sinyal kembali: menyusul sendiri", !!d, JSON.stringify(await diAkun(p, K)));
  cek("HP A menerima catatan dari HP B", (await HP(A.pg, "catat", K, p))[Object.keys(d ? d.catat : { x: 1 })[0]] === "Faedah dari HP B", JSON.stringify(await HP(A.pg, "catat", K, p)));
  // v9.23 belajar kitab tiap hari: target & bacaan dari HP A tampil di HP D (baru) tanpa membuka kitabnya dulu
  await A.pg.evaluate(() => self.__nav.go("belajarKitab", { k: "talim" })); await A.pg.click(".bjr-mulai .mk-btn", { timeout: 20000 }); await A.pg.click(".bjr-hari .mk-btn"); await A.pg.click(".mk-sudah", { timeout: 20000 });
  d = await sampai(async () => { const x = await diAkun(p, "talim"); return x && x.belajar && Object.keys(JSON.parse(x.belajar)).some(k => k[0] === "b") && x; });
  cek("belajar: target & bacaan sampai di akun", !!d, JSON.stringify(await diAkun(p, "talim")));
  const D = await konteks(); await masuk(D.pg, "syamsul"); await D.pg.evaluate(() => self.__nav.go("belajarKitab"));
  cek("belajar: tampil di HP baru", await tunggu(D.pg, () => /Target hari ini selesai/.test((document.querySelector(".bjr") || {}).innerText || ""), 15000), JSON.stringify(await HP(D.pg, "belajar", "talim", p))); cek("HP D tanpa galat", !D.pg._err.length, D.pg._err.join(" | "));
  // akun lain di HP yang sama
  const lain = Object.values(seed.staffEdit).find(s => s.username && s.username !== "syamsul" && seed.akun[s.username] && !(s.roles || []).includes("admin")).username;
  await A.pg.evaluate(() => { localStorage.setItem("mq:mk-stb:uji", "{}"); }); const C = await konteks(); const p2 = await masuk(C.pg, lain); await buka(C.pg, K, 1); await C.pg.waitForTimeout(3000);
  cek("akun lain tidak melihat coretan syamsul", p2 !== p && kali(await HP(C.pg, "stb", K, p2)) === 0 && !(await C.pg.locator(".mk-w.hl").count()));
  // nomor halaman bergeser: coretan di akun dari tahap lama disesuaikan
  await env.withSecurityRulesDisabled(async c => setDoc(doc(c.firestore(), `mk_coretan/${p}/kitab/bulugh`), { stb: '{"3-0":{"0":2}}', pena: "{}", tanda: '{"3":5}', catat: "{}", v: 0, ts: 1 }));
  await kembali(Bk.pg); await buka(Bk.pg, "bulugh", 0); const t = await sampai(async () => { const x = await HP(Bk.pg, "tanda", "bulugh", p); return kali(x) && x; });
  cek("coretan dari nomor halaman lama digeser", t && t[4] === 5, JSON.stringify(t)); cek("tahap di akun ikut diperbarui", !!(await sampai(async () => { const x = await diAkun(p, "bulugh"); return x.v === 1 && x.tanda[4] === 5; })), JSON.stringify(await diAkun(p, "bulugh")));
  for (const [n, x] of [["A", A], ["B", Bk], ["C", C]]) cek("HP " + n + " tanpa galat", !x.pg._err.length, x.pg._err.join(" | "));
}
console.log(`lulus ${lulus}, gagal ${gagal}`); await br.close(); srv.close(); await env.cleanup(); process.exit(gagal ? 1 : 0);
