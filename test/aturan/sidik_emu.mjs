// v9.45 masuk dengan Face ID / sidik jari — uji UJUNG KE UJUNG di Firebase Emulator dengan alat pemindai tiruan Chromium (BUKAN database pondok).
// Jalankan: python3 build.py, (cd functions && npm install), lalu cd test/aturan && npm run sidik   (harus "gagal 0")
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, getDocs, collection, deleteDoc } from "firebase/firestore";
import { readFileSync, existsSync, statSync, mkdirSync } from "fs";
import { createHash } from "crypto";
import { createServer } from "http";
import { createRequire } from "module";
import { join, extname } from "path";
import { olahSidik } from "../../functions/src/sidik.mjs";
const require = createRequire(import.meta.url), rf = createRequire(new URL("../../functions/package.json", import.meta.url));
const { chromium } = require("playwright"), { initializeApp } = rf("firebase-admin/app"), { getFirestore } = rf("firebase-admin/firestore");
const ROOT = new URL("../../", import.meta.url).pathname, DIST = join(ROOT, "dist"), TANPA = process.argv.includes("--tanpa-aturan"), OUT = join(ROOT, "test/out/sidik"), P = "muawanahku-15687"; mkdirSync(OUT, { recursive: true });
const seed = JSON.parse(readFileSync(join(ROOT, "test/contoh/seed.json"), "utf8")), sha = s => createHash("sha256").update(s).digest("hex");
let lulus = 0, gagal = 0; const cek = (nama, ok, info = "") => { ok ? lulus++ : gagal++; console.log((ok ? "✓ " : "✗ ") + nama + (ok ? "" : "  → " + info)); };

let aturan = readFileSync(join(ROOT, "firestore.rules"), "utf8"); if (TANPA) aturan = aturan.replace("/mk_sidikMinta/", "/mk_belumada1/").replace("/mk_sidik/", "/mk_belumada2/");
const env = await initializeTestEnvironment({ projectId: P, firestore: { rules: aturan, host: "127.0.0.1", port: 8085 } }); await env.clearFirestore();
const bebas = async fn => { let x; await env.withSecurityRulesDisabled(async c => { x = await fn(c.firestore()); }); return x; };
const sid = Object.keys(seed.santriEdit)[0], NIS = "990001", KODE = NIS + "fulan010112";
await bebas(async d => {
  for (const [id, v] of Object.entries(seed.akun)) await setDoc(doc(d, "mk_akun/" + id), v);
  for (const [id, v] of Object.entries(seed.staffEdit)) await setDoc(doc(d, "mk_staffEdit/" + id), JSON.parse(JSON.stringify(v, (k, x) => (Array.isArray(x) && x.some(Array.isArray) ? x.map(y => (Array.isArray(y) ? { _arr: y } : y)) : x))));
  await setDoc(doc(d, "mk_staffEdit/admin"), { nama: "Administrator", pendek: "Admin", roles: ["admin"], username: "admin123" });
  for (const [id, v] of Object.entries(seed.santriEdit)) await setDoc(doc(d, "mk_santriEdit/" + id), id === sid ? { ...v, nis: NIS, panggilan: "Fulan", lahir: "2012-01-01" } : v);
  await setDoc(doc(d, "mk_kodeWali/" + KODE), { santri: sid });
  await setDoc(doc(d, "mk_kalender/setelan"), { mulaiPakai: "2025-01-01", tp: "2026/2027", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-27", genapSelesai: "2027-06-19" }); });
const kunci = p => bebas(async d => (await getDocs(collection(d, `mk_sidik/${p}/kunci`))).docs.map(x => ({ id: x.id, ...x.data() })));

// pengganti pemicu Cloud Functions: permintaan baru → olahSidik (kode yang sama dengan server)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085"; const adb = getFirestore(initializeApp({ projectId: P })), URL_APP = "http://mq.localhost:8767/", ASAL = "http://mq.localhost:8767", permintaan = [];
adb.collectionGroup("m").onSnapshot(s => s.docChanges().forEach(c => { if (c.type !== "added") return; const [, uid, , id] = c.doc.ref.path.split("/"), d = c.doc.data(); if (d.hasil) return; permintaan.push({ uid, id, d }); olahSidik({ db: adb, uid, id, asal: ASAL, log: console.log }); }));

const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); }).listen(8767);
const br = await chromium.launch({ args: ["--host-resolver-rules=MAP mq.localhost 127.0.0.1"] });
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", AND = "Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
async function hp({ ua = IOS, w = 390, h = 844, gelap = false, alat = true } = {}) {
  const cx = await br.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: "block", ...(ua ? { userAgent: ua } : {}) });
  await cx.addInitScript(g => { self.__MQ_EMU = { auth: "127.0.0.1:9099", fsHost: "127.0.0.1", fsPort: 8085 }; try { localStorage.setItem("mq:panduan-lewati", "1"); localStorage.setItem("mq:adzan", "0"); if (g) localStorage.setItem("mk_tema", "gelap"); localStorage.setItem("mq:baru-lihat", "v99"); } catch (e) { } }, gelap);
  await cx.route(/^https:\/\/[^/]*(googleapis\.com|firebaseinstallations|firebaselogging|recaptcha|google\.com)/, rt => rt.abort()); // jangan pernah menyentuh database pondok yang asli
  await cx.route(/www\.gstatic\.com\/firebasejs\//, rt => { const f = join(ROOT, "test/aturan/node_modules/firebase", rt.request().url().split("/").pop().split("?")[0]);
    existsSync(f) ? rt.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: readFileSync(f, "utf8").replace(/firebasejs\/[\d.]+\//g, rt.request().url().match(/firebasejs\/[\d.]+\//)[0]) }) : rt.abort(); });
  const pg = await cx.newPage(), err = []; pg.on("pageerror", e => err.push(String(e)));
  let cdp, aid; if (alat) { cdp = await cx.newCDPSession(pg); await cdp.send("WebAuthn.enable"); aid = (await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } })).authenticatorId; }
  return { cx, pg, err, kenal: v => cdp.send("WebAuthn.setUserVerified", { authenticatorId: aid, isUserVerified: v }), simpanan: async () => (await cdp.send("WebAuthn.getCredentials", { authenticatorId: aid })).credentials };
}
const tunggu = async (pg, fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await pg.evaluate(fn)) return true; } catch (e) { } await pg.waitForTimeout(200); } return false; };
const foto = (x, n) => x.pg.waitForTimeout(700).then(() => x.pg.screenshot({ path: join(OUT, n + ".png") }));
const layarMasuk = async x => { await x.pg.goto("about:blank"); await x.pg.goto(URL_APP + "#masuk"); await x.pg.waitForSelector(".l3-panel", { timeout: 30000 }); await tunggu(x.pg, () => self.__mqS && self.__mqS.mode === "db" && self.__mqS.perluMasuk); await x.pg.waitForTimeout(500); };
const akun = x => x.pg.evaluate(() => (self.__nav.user ? self.__nav.user.kind + ":" + self.__nav.user.id : ""));
const sudah = (x, jenis) => tunggu(x.pg, `self.__mqS.ready && self.__mqS.sesi && self.__nav.user && self.__nav.user.kind === "${jenis}"`);
const lain = async x => { if (await x.pg.locator(".l3-buka").count() && !(await x.pg.locator(".l3-form").count())) await x.pg.click(".l3-buka"); const g = x.pg.locator("button", { hasText: /^Ganti akun$/ }); if (await g.count()) await g.click(); }; // akun terakhir teringat → kosongkan dulu
const sandi = async (x, u, p, jenis = "staff") => { await lain(x); await x.pg.fill("input[autocomplete=username]", u); await x.pg.fill("input[type=password]", p); await x.pg.click(".l3-form button[type=submit]"); await sudah(x, jenis); await x.pg.waitForTimeout(3500); return akun(x); };
const keluar = async x => { await x.pg.evaluate(() => { self.__nav.unwind && self.__nav.unwind(); self.__nav.setTab("akun"); }); await x.pg.click(".akun-keluar"); await x.pg.locator("button", { hasText: /^Keluar$/ }).last().click(); await tunggu(x.pg, () => !self.__nav.user); await x.pg.waitForTimeout(600); };
const ke = async (x, l) => { await x.pg.evaluate(l => self.__nav.go(l), l); await x.pg.waitForTimeout(900); };
const isiErr = x => x.pg.locator(".l3-panel .note.red").innerText({ timeout: 30000 }).catch(() => "(tanpa pesan)");
const uidHP = x => x.pg.evaluate(() => self.__mqS.sesi && 1).then(() => bebas(async d => (await getDocs(collection(d, "mk_sesi"))).docs.map(y => ({ id: y.id, ...y.data() }))));

const A = await hp(); await layarMasuk(A);
if (TANPA) {
  await sandi(A, "syamsul", "syamsul-uji"); cek("aturan lama: tidak ada ajakan", !(await A.pg.locator(".sd-ajak").count()));
  await ke(A, "sidikJari"); await A.pg.waitForTimeout(1500); const t = await A.pg.locator(".sd-atas").innerText(); cek("aturan lama: keterangan jujur, tanpa tombol", /aturan database/.test(t) && !(await A.pg.locator(".sd .btn").count()), t);
  await A.pg.evaluate(() => self.__nav.back()); await keluar(A); await A.pg.click(".l3-sidik"); await A.pg.click("text=Coba sekarang"); cek("aturan lama: masuk ditolak dengan pesan", /./.test(await isiErr(A)), ""); cek("aturan lama: akun tetap aman", !(await akun(A)), await akun(A)); cek("tanpa galat", !A.err.length, A.err.join(" | "));
} else {
  // 1) staf: belum aktif → cara, aktifkan, keluar, masuk dengan Face ID
  await A.pg.click(".l3-sidik"); await foto(A, "1-cara"); await A.pg.click("text=Coba sekarang"); const e0 = await isiErr(A); cek("belum pernah aktif: pesan mengarahkan", /menu Akun/.test(e0), e0); await foto(A, "2-belum");
  const p = (await sandi(A, "syamsul", "syamsul-uji")).split(":")[1]; cek("ajakan tampil di Beranda", (await A.pg.locator(".sd-ajak").count()) === 1);
  await A.pg.locator(".sd-ajak").scrollIntoViewIfNeeded(); await foto(A, "3-ajakan"); await ke(A, "sidikJari"); await foto(A, "4-layar-mati");
  await A.pg.click("text=Aktifkan Face ID"); await A.pg.waitForSelector(".sd-atas.on", { timeout: 30000 }).catch(() => { }); cek("aktif di HP ini", (await A.pg.locator(".sd-atas.on").count()) === 1, await A.pg.locator(".sd").innerText()); await foto(A, "5-layar-aktif");
  let k = await kunci(p); cek("server menyimpan kunci umum saja", k.length === 1 && k[0].pub && k[0].uid && !Object.values(k[0]).includes(seed.akun.syamsul.hash), JSON.stringify(k));
  await A.pg.evaluate(() => self.__nav.back()); cek("ajakan hilang setelah aktif", !(await A.pg.locator(".sd-ajak").count())); await keluar(A); await layarMasuk(A); await foto(A, "6-masuk");
  for (const [w, h] of [[360, 640], [320, 568]]) { await A.pg.setViewportSize({ width: w, height: h }); await A.pg.waitForTimeout(500); await A.pg.screenshot({ path: join(OUT, `6-masuk-${w}.png`) }); const b = await A.pg.evaluate(() => { const r = document.querySelector(".l3-panel").getBoundingClientRect(), t = document.querySelector(".l3-merek").getBoundingClientRect(); return [Math.round(t.top), Math.round(r.bottom), innerHeight]; }); cek(`layar masuk muat di ${w}x${h}`, b[0] >= 0 && b[1] <= b[2], b.join()); } await A.pg.setViewportSize({ width: 390, height: 844 });
  cek("sesi terhapus setelah keluar", !(await uidHP(A)).length); await A.pg.click(".l3-sidik"); await sudah(A, "staff"); cek("masuk dengan Face ID", (await akun(A)) === "staff:" + p, (await akun(A)) + " " + (await A.pg.evaluate(() => document.body.innerText.slice(0, 200))));
  const ss = (await uidHP(A))[0]; cek("sesi dari server sah", ss.jenis === "staff" && ss.sid === p && ss.h === seed.akun.syamsul.hash, JSON.stringify(ss));
  await A.pg.waitForTimeout(3500);
  // 2) serangan: jawaban lama dipakai ulang / dipindah ke HP lain / wajah tidak dikenali / alamat palsu
  const m = permintaan.filter(x => x.d.aksi === "masuk").pop(), coba = async (uid, id, d, asal = ASAL) => { await adb.doc(`mk_sidikMinta/${uid}/m/${id}`).set({ ...d, hasil: { tahan: 1 } }); await adb.doc(`mk_sidikMinta/${uid}/m/${id}`).set(d); return olahSidik({ db: adb, uid, id, asal }); };
  const bersih = d => { const { hasil, ...x } = d; return x; };
  for (const [n, f] of [["jawaban lama dipakai ulang", () => coba(m.uid, "ulang1", bersih(m.d))], ["jawaban dipindah ke HP lain", () => coba("uidjahat", m.id, bersih(m.d))], ["pemilik diganti ke Admin", () => coba("uidjahat2", m.id, { ...bersih(m.d), pemilik: "admin" })],
    ["alamat lain", () => coba(m.uid, m.id + "x", bersih(m.d), "https://palsu.example")], ["permintaan basi", () => coba(m.uid, "basi1", { ...bersih(m.d), ts: m.d.ts - 3600e3 })]]) { const h = await f(); cek("ditolak: " + n, h && !h.ok, JSON.stringify(h)); }
  cek("HP jahat tidak mendapat sesi", !(await uidHP(A)).some(x => /jahat/.test(x.id)));
  { const { d } = m, id = "tanpauv", ad = Buffer.from(d.ad, "base64url"); ad[32] &= ~4; const ts = d.ts, cd = JSON.parse(Buffer.from(d.cd, "base64url")); const h = await coba(m.uid, m.id, { ...bersih(d), ad: ad.toString("base64url") }); cek("ditolak: tanpa pemeriksaan wajah", h && !h.ok, JSON.stringify(h)); }
  { const h = await coba(m.uid, m.id, { ...bersih(m.d), sig: m.d.sig.slice(0, -6) + "AAAAAA" }); cek("ditolak: tanda tangan diubah", h && !h.ok, JSON.stringify(h)); }
  { const h = await olahSidik({ db: adb, uid: m.uid, id: m.id, asal: ASAL }); cek("permintaan yang sudah dijawab tidak diolah lagi", h === null, JSON.stringify(h)); }
  // 3) kunci aplikasi
  await ke(A, "sidikJari"); await A.pg.click("text=Kunci aplikasi"); await A.pg.waitForTimeout(1200); cek("kunci aplikasi menyala", (await A.pg.locator('.sd-kunci [aria-checked="true"]').count()) === 1);
  await A.pg.reload(); await sudah(A, "staff"); cek("muat ulang tidak meminta wajah lagi", !(await A.pg.locator(".sd-tutup").count())); await A.kenal(false); await A.pg.evaluate(() => sessionStorage.removeItem("mq:app-terbuka")); await A.pg.reload(); await A.pg.waitForSelector(".sd-tutup", { timeout: 20000 }).catch(() => { }); await sudah(A, "staff"); await A.pg.waitForTimeout(4000);
  cek("dibuka lagi: terkunci & isi tidak bisa disentuh", (await A.pg.locator(".sd-tutup").count()) === 1 && (await A.pg.evaluate(() => document.querySelector(".app>.scr").inert))); await foto(A, "7-terkunci");
  await A.pg.click(".sd-buka").catch(() => { }); await A.pg.waitForTimeout(1500); cek("wajah tidak dikenali: tetap terkunci", (await A.pg.locator(".sd-tutup").count()) === 1); await A.kenal(true); await A.cx.setOffline(true); await A.pg.waitForSelector(".sd-buka:not([disabled])", { timeout: 70000 }); await A.pg.click(".sd-buka"); cek("terbuka lagi tanpa internet", await tunggu(A.pg, () => !document.querySelector(".sd-tutup") && !document.querySelector(".app>.scr").inert, 8000)); await A.cx.setOffline(false);
  // 4) kata sandi diganti Admin → wajah ditolak sampai masuk sekali dengan sandi baru
  await A.pg.waitForTimeout(1500); await keluar(A); await bebas(d => setDoc(doc(d, "mk_akun/syamsul"), { ...seed.akun.syamsul, hash: sha("syamsul:baru2026") })); await layarMasuk(A); await A.pg.click(".l3-sidik"); const e1 = await isiErr(A); cek("sandi diganti: wajah ditolak dengan pesan", /sudah diganti/.test(e1) && !(await uidHP(A)).length, e1); await foto(A, "8-sandi-diganti");
  await sandi(A, "syamsul", "baru2026"); await A.pg.waitForTimeout(6000); cek("masuk sandi baru: tidak langsung terkunci", !(await A.pg.locator(".sd-tutup").count())); await keluar(A); await layarMasuk(A); await A.pg.click(".l3-sidik"); await sudah(A, "staff"); cek("sesudah itu wajah bisa dipakai lagi", (await akun(A)) === "staff:" + p, await isiErr(A)); await A.pg.waitForTimeout(3500);
  // 5) akun dinonaktifkan
  await keluar(A); await bebas(d => setDoc(doc(d, "mk_akun/syamsul"), { ...seed.akun.syamsul, hash: sha("syamsul:baru2026"), nonaktif: true })); await layarMasuk(A); await A.pg.click(".l3-sidik"); const e2 = await isiErr(A); cek("akun nonaktif ditolak", /tidak aktif/.test(e2), e2); await bebas(d => setDoc(doc(d, "mk_akun/syamsul"), seed.akun.syamsul));
  // 6) wali, di HP yang sama (dua akun satu HP), lalu tidak bisa melihat kunci orang lain
  const w = await sandi(A, NIS, "fulan010112", "wali"); cek("wali masuk dengan NIS", w === "wali:" + sid, w); await A.pg.locator(".sd-ajak").scrollIntoViewIfNeeded().catch(() => { }); await foto(A, "9-wali-ajakan"); await ke(A, "sidikJari"); await A.pg.click("text=Aktifkan Face ID"); await A.pg.waitForSelector(".sd-atas.on", { timeout: 30000 }).catch(() => { }); await foto(A, "10-wali-aktif");
  cek("kunci wali tersimpan", (await kunci("w_" + sid)).length === 1); cek("kunci ustadz di HP yang sama tidak terhapus", (await kunci(p)).length === 1);
  // 7) HP lain (Android): wali masuk, melihat daftar, menghapus HP pertama
  const B = await hp({ ua: AND, w: 412, h: 915, gelap: true }); await layarMasuk(B); await foto(B, "11-android-gelap"); await sandi(B, NIS, "fulan010112", "wali"); await B.pg.locator(".sd-ajak").scrollIntoViewIfNeeded().catch(() => { }); await foto(B, "12-android-ajakan"); await ke(B, "sidikJari"); await B.pg.click("text=Aktifkan sidik jari"); await B.pg.waitForSelector(".sd-atas.on", { timeout: 30000 }).catch(() => { }); await foto(B, "13-android-aktif");
  cek("dua HP terdaftar", (await B.pg.locator(".sd-hp").count()) === 2); await B.pg.locator(".sd-hp", { hasText: "iOS" }).locator("button").click(); await foto(B, "14-hapus"); await B.pg.locator("button", { hasText: /^Hapus$/ }).last().click(); await B.pg.waitForTimeout(1500); cek("HP pertama dihapus dari daftar", (await kunci("w_" + sid)).length === 1);
  await keluar(B); await layarMasuk(B); await foto(B, "15-android-masuk"); await B.pg.click(".l3-sidik"); await sudah(B, "wali"); cek("wali masuk dengan sidik jari", (await akun(B)) === "wali:" + sid, await akun(B)); const sw = (await uidHP(B)).filter(x => x.jenis === "wali"); cek("sesi wali memakai kode yang sah", sw.every(x => x.kode === KODE), JSON.stringify(sw));
  // 8) PC & perangkat tanpa pemindai
  const C = await hp({ ua: "", w: 1440, h: 900 }); await layarMasuk(C); await sandi(C, "admin123", "contoh123"); await foto(C, "16-pc-beranda"); await ke(C, "sidikJari"); await foto(C, "17-pc"); await C.pg.locator(".sd .btn").first().click(); await C.pg.waitForSelector(".sd-atas.on", { timeout: 30000 }).catch(() => { }); cek("Admin mengaktifkan di laptop", (await kunci("admin")).length === 1); await foto(C, "17-pc-aktif");
  await keluar(C); await layarMasuk(C); await C.pg.waitForTimeout(800); await foto(C, "17-pc-masuk"); await C.pg.click(".l3-sidik"); await sudah(C, "staff"); cek("Admin masuk tanpa kata sandi", (await akun(C)) === "staff:admin", await akun(C));
  const D = await hp({ alat: false }); await layarMasuk(D); cek("tanpa pemindai: tidak ada tombol di layar masuk", !(await D.pg.locator(".l3-sidik").count())); await foto(D, "18-tanpa-alat"); await sandi(D, "syamsul", "syamsul-uji"); await ke(D, "sidikJari"); await foto(D, "19-tanpa-alat-layar"); cek("tanpa pemindai: tanpa tombol aktifkan", !(await D.pg.locator(".sd .btn").count()));
  for (const [n, x] of [["A", A], ["B", B], ["C", C], ["D", D]]) cek("HP " + n + " tanpa galat", !x.err.length, x.err.join(" | "));
}
console.log(`lulus ${lulus}, gagal ${gagal}`); await br.close(); srv.close(); process.exit(gagal ? 1 : 0);
