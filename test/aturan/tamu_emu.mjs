// v9.32 identitas tamu & Simpan permanen — uji UJUNG KE UJUNG dua HP di Firebase Emulator (BUKAN database pondok).
// Jalankan: python3 build.py, lalu cd test/aturan && npm run tamu   (harus "gagal 0")
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDocs, collection } from "firebase/firestore";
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
const aturan = readFileSync(join(ROOT, "firestore.rules"), "utf8");
const env = await initializeTestEnvironment({ projectId: "muawanahku-15687", firestore: { rules: aturan, host: "127.0.0.1", port: 8085 } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
  for (const [id, v] of Object.entries(seed.akun)) await setDoc(doc(d, "mk_akun/" + id), v);
  for (const [id, v] of Object.entries(seed.staffEdit)) await setDoc(doc(d, "mk_staffEdit/" + id), JSON.parse(JSON.stringify(v, (k, x) => (Array.isArray(x) && x.some(Array.isArray) ? x.map(y => (Array.isArray(y) ? { _arr: y } : y)) : x))));
  for (const [id, v] of Object.entries(seed.santriEdit)) await setDoc(doc(d, "mk_santriEdit/" + id), v);
  await setDoc(doc(d, "mk_kalender/setelan"), { mulaiPakai: "2025-01-01", tp: "2026/2027", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-27", genapSelesai: "2027-06-19" }); });
const isiServer = async col => { let x; await env.withSecurityRulesDisabled(async c => { x = (await getDocs(collection(c.firestore(), col))).docs.map(d => ({ id: d.id, ...d.data() })); }); return x; };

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

const sampai = async (fn, ms = 15000) => { const t0 = Date.now(); let x; while (Date.now() - t0 < ms) { x = await fn(); if (x) return x; await new Promise(r => setTimeout(r, 300)); } return x; };
const buka = async pg => { await pg.goto(URL_APP); await pg.waitForSelector(".tm-ubin .tile", { timeout: 30000 }); await tunggu(pg, () => self.__mqS && self.__mqS.cloud); await pg.waitForTimeout(3800); };
const LS = (pg, k) => pg.evaluate(k => localStorage.getItem(k), k);

const A = await konteks();
await buka(A.pg); await A.pg.locator(".tm-ubin .tile").first().click(); await A.pg.waitForSelector("#ti-nama");
await A.pg.fill("#ti-nama", "Fulan Contoh"); await A.pg.locator(".ti-u button").nth(1).click(); await A.pg.click(".ti button[type=submit]");
let t = await sampai(async () => { const x = await isiServer("mk_tamu"); return x.length && x; });
cek("HP A: nama & umur tercatat di server", !!t && t.length === 1 && t[0].nama === "Fulan Contoh" && t[0].gol === "remaja" && !t[0].email, JSON.stringify(t));
await A.pg.evaluate(() => { localStorage.setItem("mq:kuis-main", JSON.stringify({ poin: 50, b: { fiqih: { 1: 3 } } })); localStorage.setItem("mq:mk-tanda:safinah", JSON.stringify({ 3: 1 })); localStorage.setItem("mq:mk-tanda:safinah@syamsul", JSON.stringify({ 9: 1 })); localStorage.setItem("mq:kuis-main:syamsul", "{}"); });
await A.pg.evaluate(() => self.__nav.home()); await A.pg.waitForSelector(".ps-ajak .ps-b"); await A.pg.locator(".ps-ajak", { hasText: "Simpan permanen" }).locator(".ps-b").click(); await A.pg.waitForSelector("#ti-em");
await A.pg.waitForFunction(() => !document.querySelector(".ti button[type=submit]").disabled); await A.pg.fill("#ti-em", "tamu@contoh.id"); await A.pg.fill("#ti-sd", "123"); await A.pg.click(".ti button[type=submit]");
cek("kata sandi pendek: pesan jelas", (await A.pg.locator(".ti-e").innerText({ timeout: 8000 })).includes("minimal 6"));
await A.pg.screenshot({ path: "/tmp/simpan.png" }); await A.pg.fill("#ti-sd", "rahasia123"); await A.pg.click(".ti button[type=submit]");
let s = await sampai(async () => { const x = await isiServer("mk_tamuSimpan"); return x.length && x; }); const isi = s && s[0] ? JSON.parse(s[0].isi) : {};
cek("Simpan permanen: kemajuan tersalin", !!isi["mq:kuis-main"] && !!isi["mq:mk-tanda:safinah"], JSON.stringify(Object.keys(isi)));
cek("Simpan permanen: catatan akun pondok tidak ikut", !isi["mq:mk-tanda:safinah@syamsul"] && !isi["mq:kuis-main:syamsul"], JSON.stringify(Object.keys(isi)));
cek("email tercatat di daftar tamu", await sampai(async () => (await isiServer("mk_tamu")).some(x => x.email === "tamu@contoh.id")));

const B = await konteks(() => { if (!localStorage.getItem("uji")) { localStorage.setItem("uji", "1"); localStorage.setItem("mq:kuis-main", JSON.stringify({ poin: 10, b: { fiqih: { 2: 2 } } })); } });
await buka(B.pg); await B.pg.locator(".tm-ubin .tile").first().click(); await B.pg.locator(".ti-t", { hasText: "Ambil kembali" }).click(); await B.pg.waitForSelector("#ti-em");
await B.pg.waitForFunction(() => !document.querySelector(".ti button[type=submit]").disabled); await B.pg.fill("#ti-em", "tamu@contoh.id"); await B.pg.fill("#ti-sd", "salah999"); await B.pg.click(".ti button[type=submit]");
cek("kata sandi salah: pesan jelas", (await B.pg.locator(".ti-e").innerText({ timeout: 8000 })).includes("salah"));
await B.pg.fill("#ti-sd", "rahasia123"); await B.pg.click(".ti button[type=submit]");
await sampai(async () => { try { return await LS(B.pg, "mq:mk-tanda:safinah"); } catch (e) { return null; } }); await B.pg.waitForTimeout(3500); await B.pg.screenshot({ path: "/tmp/hpb.png" }); await B.pg.waitForSelector(".tmh", { timeout: 20000 });
const k = JSON.parse(await LS(B.pg, "mq:kuis-main") || "{}"), id = JSON.parse(await LS(B.pg, "mq:tamu-id") || "{}");
cek("HP B: kemajuan kembali dan digabung", k.poin === 50 && k.b.fiqih[1] === 3 && k.b.fiqih[2] === 2, JSON.stringify(k)); cek("HP B: nama & umur kembali", id.nama === "Fulan Contoh" && id.gol === "remaja", JSON.stringify(id));
await B.pg.waitForTimeout(3800); await B.pg.evaluate(() => self.__nav.setTab("info")); await B.pg.locator(".tm-baris", { hasText: "Fulan Contoh" }).click(); await B.pg.locator(".ti-t.merah").click(); await B.pg.getByRole("button", { name: "Hapus", exact: true }).click(); await B.pg.waitForSelector("#ti-em"); await B.pg.waitForFunction(() => !document.querySelector(".ti button[type=submit]").disabled); await B.pg.fill("#ti-em", "tamu@contoh.id"); await B.pg.fill("#ti-sd", "rahasia123"); await B.pg.screenshot({ path: "/tmp/hpb.png" }); await B.pg.click(".ti button[type=submit]");
cek("Hapus data: simpanan di server hilang", await sampai(async () => !(await isiServer("mk_tamuSimpan")).length)); cek("Hapus data: HP B hilang dari daftar tamu", await sampai(async () => (await isiServer("mk_tamu")).length === 1), JSON.stringify(await isiServer("mk_tamu")));
await B.pg.waitForTimeout(1500); const rs = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "tamu@contoh.id", password: "rahasia123" }) });
cek("Hapus data: akunnya ikut terhapus", rs.status === 400, String(rs.status)); cek("Hapus data: lembar tertutup, data di HP bersih", (await B.pg.locator(".ti").count()) === 0 && !(await LS(B.pg, "mq:tamu-id")) && !(await LS(B.pg, "mq:tamu-akun")));
cek("tanpa galat", !A.pg._err.length && !B.pg._err.length, [...A.pg._err, ...B.pg._err].join(" | "));
console.log(`lulus ${lulus}, gagal ${gagal}`); await br.close(); srv.close(); await env.cleanup(); process.exit(gagal ? 1 : 0);
