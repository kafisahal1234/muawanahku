// v22.9 masuk dengan akun Google: uji UJUNG KE UJUNG di Firebase Emulator dengan akun Google tiruan (BUKAN database pondok; jendela Google asli tidak ikut diuji).
// Jalankan: python3 build.py, (cd functions && npm install), lalu cd test/aturan && npm run google   (harus "gagal 0")
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, getDocs, collection, deleteDoc } from "firebase/firestore";
import { readFileSync, existsSync, statSync, mkdirSync } from "fs";
import { createHash } from "crypto";
import { createServer } from "http";
import { createRequire } from "module";
import { join, extname } from "path";
import { execSync } from "child_process";
import { olahGoogle } from "../../functions/src/google.mjs";
const require = createRequire(import.meta.url), rf = createRequire(new URL("../../functions/package.json", import.meta.url));
const { chromium } = require("playwright"), { initializeApp } = rf("firebase-admin/app"), { getFirestore } = rf("firebase-admin/firestore"), { getAuth } = rf("firebase-admin/auth");
const ROOT = new URL("../../", import.meta.url).pathname, DIST = join(ROOT, "dist"), TANPA = process.argv.includes("--tanpa-aturan"), OUT = join(ROOT, "test/out/google"), P = "muawanahku-15687"; mkdirSync(OUT, { recursive: true });
const seed = JSON.parse(readFileSync(join(ROOT, "test/contoh/seed.json"), "utf8")), sha = s => createHash("sha256").update(s).digest("hex");
let lulus = 0, gagal = 0; const cek = (nama, ok, info = "") => { ok ? lulus++ : gagal++; console.log((ok ? "✓ " : "✗ ") + nama + (ok ? "" : "  → " + info)); };

let aturan = readFileSync(join(ROOT, "firestore.rules"), "utf8"); if (TANPA) aturan = execSync("git show 642bb02:firestore.rules", { cwd: ROOT, maxBuffer: 1e8 }).toString();
const env = await initializeTestEnvironment({ projectId: P, firestore: { rules: aturan, host: "127.0.0.1", port: 8085 } }); await env.clearFirestore();
const bebas = async fn => { let x; await env.withSecurityRulesDisabled(async c => { x = await fn(c.firestore()); }); return x; };
const sid = Object.keys(seed.santriEdit)[0], NIS = "990001", KODE = NIS + "fulan010112";
await bebas(async d => {
  for (const [id, v] of Object.entries(seed.akun)) await setDoc(doc(d, "mk_akun/" + id), v);
  for (const [id, v] of Object.entries(seed.staffEdit)) await setDoc(doc(d, "mk_staffEdit/" + id), JSON.parse(JSON.stringify(v, (k, x) => (Array.isArray(x) && x.some(Array.isArray) ? x.map(y => (Array.isArray(y) ? { _arr: y } : y)) : x))));
  await setDoc(doc(d, "mk_staffEdit/admin"), { nama: "Administrator", pendek: "Admin", roles: ["admin"], username: "admin123" });
  for (const [id, v] of Object.entries(seed.santriEdit)) await setDoc(doc(d, "mk_santriEdit/" + id), id === sid ? { ...v, nis: NIS, panggilan: "Fulan", lahir: "2012-01-01" } : v);
  await setDoc(doc(d, "mk_kodeWali/" + KODE), { santri: sid });
  await setDoc(doc(d, "mk_setelanMasuk/google"), { wajib: false, mulai: 0, ts: 1 });
  await setDoc(doc(d, "mk_kalender/setelan"), { mulaiPakai: "2025-01-01", tp: "2026/2027", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-27", genapSelesai: "2027-06-19" }); });
const taut = p => bebas(async d => (await getDoc(doc(d, "mk_google/" + p))).data());

// pengganti pemicu Cloud Functions: permintaan baru → olahGoogle (kode yang sama dengan server)
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"; process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085"; const adb = getFirestore(initializeApp({ projectId: P })), URL_APP = "http://mq.localhost:8767/", ASAL = "http://mq.localhost:8767", permintaan = [];
adb.collectionGroup("m").onSnapshot(s => s.docChanges().forEach(c => { if (c.type !== "added") return; const [, uid, , id] = c.doc.ref.path.split("/"), d = c.doc.data(); if (d.hasil) return; permintaan.push({ uid, id, d }); olahGoogle({ db: adb, uid, id, periksaToken: t => getAuth().verifyIdToken(t), log: console.log }); }));

const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); }).listen(8767);
const br = await chromium.launch({ args: ["--host-resolver-rules=MAP mq.localhost 127.0.0.1"] });
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", AND = "Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
async function hp({ ua = IOS, w = 390, h = 844, gelap = false, alat = false, google = "" } = {}) {
  const cx = await br.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: "block", ...(ua ? { userAgent: ua } : {}) });
  await cx.addInitScript(g => { self.__MQ_GOOGLE = g[1]; self.__MQ_EMU = { auth: "127.0.0.1:9099", fsHost: "127.0.0.1", fsPort: 8085 }; try { localStorage.setItem("mq:panduan-lewati", "1"); localStorage.setItem("mq:adzan", "0"); if (g[0]) localStorage.setItem("mk_tema", "gelap"); localStorage.setItem("mq:baru-lihat", "v99"); } catch (e) { } }, [gelap, google]);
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


const G = (sub, email, nama, sah = true) => JSON.stringify({ sub, email, name: nama, email_verified: sah, iss: "https://accounts.google.com", aud: "x" });
const ganti = (x, g) => x.pg.evaluate(g => { self.__MQ_GOOGLE = g; }, g), klikG = async x => { await x.pg.waitForSelector(".l3-google:not([disabled])", { timeout: 20000 }); await x.pg.click(".l3-google"); };
const tautkan = async x => { await ke(x, "akunGoogle"); await x.pg.waitForSelector(".gg-b:not([disabled])", { timeout: 20000 }); await x.pg.click(".gg-b"); return tunggu(x.pg, () => !!document.querySelector(".gg-lepas")); };
const g1 = G("g-1", "syamsul.contoh@gmail.com", "Syamsul Contoh"), g2 = G("g-2", "wali.contoh@gmail.com", "Bapak Contoh"), g3 = G("g-3", "tamu.contoh@gmail.com", "Tamu Contoh"), g4 = G("g-4", "admin.contoh@gmail.com", "Admin Contoh");
const muat = async (x, n) => { for (const [w, h] of [[390, 844], [360, 640], [320, 568]]) { await x.pg.setViewportSize({ width: w, height: h }); await x.pg.waitForTimeout(500); await x.pg.screenshot({ path: join(OUT, `${n}-${w}.png`) }); const b = await x.pg.evaluate(() => { const r = document.querySelector(".l3-panel").getBoundingClientRect(), t = document.querySelector(".l3-merek").getBoundingClientRect(); return [Math.round(t.top), Math.round(r.bottom), innerHeight]; }); cek(`layar masuk muat di ${w}x${h}`, b[0] >= 0 && b[1] <= b[2], b.join()); } await x.pg.setViewportSize({ width: 390, height: 844 }); };

if (TANPA) {
  const A = await hp({ google: g1 }); await layarMasuk(A); await klikG(A); const e = await isiErr(A); cek("aturan lama: ditolak dengan pesan", /belum dibuka/.test(e) && !(await akun(A)), e);
  await sandi(A, "syamsul", "syamsul123"); cek("aturan lama: tidak ada ajakan", !(await A.pg.locator(".gg-ajak").count())); await ke(A, "akunGoogle"); await A.pg.waitForTimeout(1500); const t = await A.pg.locator(".sd").innerText(); cek("aturan lama: keterangan jujur, tanpa tombol", /aturan database/.test(t) && !(await A.pg.locator(".gg-b").count()), t); cek("aturan lama: staf tidak terhalang layar wajib", !(await A.pg.locator(".gg-wajib").count()) && !(await A.pg.evaluate(() => document.querySelector(".app>.scr").inert))); cek("tanpa galat", !A.err.length, A.err.join(" | "));
} else {
  // dua bagian berdiri sendiri, dijalankan bersamaan

  let lainSelesai; const lainBeres = new Promise(r => (lainSelesai = r));
  const staf = async () => {
    const A = await hp({ google: g1 }); await layarMasuk(A); await muat(A, "1-masuk");
    await klikG(A); await A.pg.waitForSelector(".gg-lembar"); cek("belum tertaut: ditawari pilihan, tanpa sesi", !(await akun(A)) && /belum tertaut/.test(await A.pg.locator(".gg-lembar").innerText())); await foto(A, "2-belum-tertaut");
    await A.pg.click("text=Saya punya akun pondok"); await A.pg.waitForSelector(".gg-tunda"); await foto(A, "3-akan-ditautkan");
    const p = (await sandi(A, "syamsul", "syamsul123")).split(":")[1]; let t = await taut(p); cek("ditautkan otomatis setelah masuk dengan sandi", t && t.email === "syamsul.contoh@gmail.com" && t.sub === "g-1", JSON.stringify(t));
    cek("token dihapus dari permintaan", await bebas(async d => { for (const m of permintaan) { const x = (await getDoc(doc(d, `mk_googleMinta/${m.uid}/m/${m.id}`))).data(); if (x && x.token) return false; } return permintaan.length > 0; }));
    await ke(A, "akunGoogle"); await foto(A, "4-tertaut"); await A.pg.evaluate(() => self.__nav.back()); await keluar(A); await layarMasuk(A); await klikG(A); await sudah(A, "staff"); cek("masuk dengan Google", (await akun(A)) === "staff:" + p, await akun(A)); await A.pg.waitForTimeout(3500);
    // serangan
    const m = permintaan.filter(x => x.d.aksi === "masuk").pop(), olah = async (uid, d, now) => { const id = "u" + Math.random().toString(36).slice(2), r = adb.doc(`mk_googleMinta/${uid}/m/${id}`); await r.set({ ...d, hasil: { tahan: 1 } }); await r.set(d); return olahGoogle({ db: adb, uid, id, periksaToken: t => getAuth().verifyIdToken(t), ...(now ? { now } : {}) }); };
    const bersih = d => { const { hasil, ...x } = d; return x; };
    for (const [n, f] of [["token palsu", () => olah("jahat1", { ...bersih(m.d), token: "abc.def.ghi" })], ["tanpa token", () => olah("jahat1", { aksi: "masuk", ts: 1 })], ["token lama", () => olah("jahat1", bersih(m.d), Date.now() + 20 * 60e3)], ["memilih akun yang bukan tautannya", () => olah("jahat1", { ...bersih(m.d), pemilik: "admin" })], ["menautkan tanpa sesi", () => olah("jahat1", { ...bersih(m.d), aksi: "tautkan" })]]) { const h = await f(); cek("ditolak: " + n, h && !h.ok, JSON.stringify(h)); }
    { const id = "bukangoogle", r = adb.doc("mk_googleMinta/jahat1/m/" + id); await r.set({ aksi: "masuk", ts: 1, token: "x", hasil: { tahan: 1 } }); await r.set({ aksi: "masuk", ts: 1, token: "x" }); const dasar = { email: "syamsul.contoh@gmail.com", email_verified: true, auth_time: Date.now() / 1000 };
      for (const [n, k] of [["masuk lewat email, bukan Google", { ...dasar, firebase: { sign_in_provider: "password", identities: { "google.com": ["g-1"] } } }], ["email belum terverifikasi", { ...dasar, email_verified: false, firebase: { sign_in_provider: "google.com", identities: { "google.com": ["g-1"] } } }]]) { await r.set({ aksi: "masuk", ts: 1, token: "x" }); const h = await olahGoogle({ db: adb, uid: "jahat1", id, periksaToken: async () => k }); cek("ditolak: " + n, !h || !h.ok, JSON.stringify(h)); } }
    cek("HP jahat tidak mendapat sesi", !(await uidHP(A)).some(x => /jahat/.test(x.id)));
    // sandi diganti Admin
    await keluar(A); await bebas(d => setDoc(doc(d, "mk_akun/syamsul"), { ...seed.akun.syamsul, hash: sha("syamsul:baru2026") })); await layarMasuk(A); await klikG(A); const e1 = await isiErr(A); cek("sandi diganti: ditolak dengan pesan", /sudah diganti/.test(e1) && !(await akun(A)), e1);
    await sandi(A, "syamsul", "baru2026"); await A.pg.waitForTimeout(6000); await keluar(A); await layarMasuk(A); await klikG(A); await sudah(A, "staff"); cek("sesudah masuk sandi baru: Google berlaku lagi", (await akun(A)) === "staff:" + p, await akun(A)); await A.pg.waitForTimeout(3500);
    await keluar(A); await bebas(d => setDoc(doc(d, "mk_akun/syamsul"), { ...seed.akun.syamsul, hash: sha("syamsul:baru2026"), nonaktif: true })); await layarMasuk(A); await klikG(A); const e2 = await isiErr(A); cek("akun nonaktif ditolak", /tidak aktif/.test(e2), e2); await bebas(d => setDoc(doc(d, "mk_akun/syamsul"), { ...seed.akun.syamsul, hash: sha("syamsul:baru2026") }));
    // Admin di PC
    const C = await hp({ ua: "", w: 1440, h: 900, google: g4 }); await layarMasuk(C); await foto(C, "5-pc-masuk"); await sandi(C, "admin123", "contoh123"); await ke(C, "pemakaianAkun"); await C.pg.waitForTimeout(1500); await C.pg.fill(".wrap.ph input", "syamsul.contoh"); await C.pg.waitForTimeout(500); await foto(C, "6-pc-pemakaian"); cek("Admin melihat email Google ustadz", (await C.pg.locator(".pa-gg").allInnerTexts()).join().includes("syamsul.contoh@gmail.com"));
    await lainBeres;
    // wajib Google: Admin menautkan dirinya, menyalakan; ustadz tertaut tidak bisa memakai sandi saja, yang belum tertaut diminta menautkan
    await C.pg.click(".gg-atur .menu-row"); cek("wajib: Admin harus menautkan dulu", await tunggu(C.pg, () => /Tautkan akun saya/.test(document.querySelector(".gg-lembar").innerText), 5000)); await C.pg.click("text=Tautkan akun saya"); await C.pg.waitForSelector(".gg-b:not([disabled])"); await C.pg.click(".gg-b"); await C.pg.waitForSelector(".gg-lepas"); await C.pg.evaluate(() => self.__nav.back()); await C.pg.waitForTimeout(800);
    await C.pg.click(".gg-atur .menu-row"); await C.pg.waitForSelector("#gg-tgl"); await foto(C, "16-pc-wajib"); await C.pg.fill("#gg-tgl", new Date(Date.now() + 252e5).toISOString().slice(0, 10)); await C.pg.click(".gg-lembar .btn"); await C.pg.waitForTimeout(1500); await foto(C, "17-pc-pemakaian");
    await layarMasuk(A); await lain(A); await A.pg.fill("input[autocomplete=username]", "syamsul"); await A.pg.fill("input[type=password]", "baru2026"); await A.pg.click(".l3-form button[type=submit]"); const e3 = await isiErr(A); cek("wajib: sandi saja ditolak untuk akun tertaut", /ketuk Masuk dengan Google/.test(e3) && !(await akun(A)), e3); await klikG(A); await sudah(A, "staff"); cek("wajib: masuk dengan Google", (await akun(A)) === "staff:" + p); cek("wajib: yang tertaut tidak terhalang", !(await A.pg.locator(".gg-wajib").count()));
    const F = await hp({ google: G("g-6", "wali.tiga@gmail.com", "Wali Tiga") }), sid3 = Object.keys(seed.santriEdit)[2]; await bebas(async d => { await setDoc(doc(d, "mk_kodeWali/990003fulani030312"), { santri: sid3 }); await setDoc(doc(d, "mk_santriEdit/" + sid3), { ...seed.santriEdit[sid3], nis: "990003", panggilan: "Fulani", lahir: "2012-03-03" }); });
    await bebas(d => deleteDoc(doc(d, "mk_setelanMasuk/google"))); // dokumen kosong = wajib
    await layarMasuk(F); await sandi(F, "990003", "fulani030312", "wali"); await F.pg.waitForSelector(".gg-wajib"); await foto(F, "18-wajib"); cek("wajib: yang belum tertaut terhalang", await F.pg.evaluate(() => document.querySelector(".app>.scr").inert)); await F.pg.click(".gg-wajib .sd-buka"); cek("wajib: terbuka setelah menautkan", await tunggu(F.pg, () => !document.querySelector(".gg-wajib") && !document.querySelector(".app>.scr").inert)); cek("HP F tanpa galat", !F.err.length, F.err.join(" | ")); 
    const T = await hp({ google: G("g-7", "tamu.tiga@gmail.com", "Tamu Tiga") }); await T.pg.goto(URL_APP); await T.pg.waitForSelector(".gg-wajib", { timeout: 30000 }); await foto(T, "19-tamu-wajib"); cek("wajib: tamu terhalang", await T.pg.evaluate(() => [...document.querySelectorAll(".app>.scr")].every(x => x.inert)));
    await T.pg.click("text=Punya akun pondok? Masuk"); await T.pg.waitForSelector(".l3-form"); cek("wajib: tamu bisa ke layar masuk", !(await T.pg.locator(".gg-wajib").count()) && !(await T.pg.evaluate(() => [...document.querySelectorAll("*")].some(x => x.inert && x.querySelector(".l3-form"))))); await foto(T, "20-tamu-masuk"); await T.pg.locator("button", { hasText: "Lanjut tanpa akun" }).click(); await T.pg.waitForSelector(".gg-wajib .sd-buka:not([disabled])"); await T.pg.click(".gg-wajib .sd-buka"); cek("wajib: tamu terbuka setelah memilih Google", await tunggu(T.pg, () => !document.querySelector(".gg-wajib") && ![...document.querySelectorAll(".app>*")].some(x => x.inert)));
    cek("wajib: tamu tercatat", (await bebas(async d => (await getDocs(collection(d, "mk_tamu"))).docs.map(x => x.data()))).some(x => x.email === "tamu.tiga@gmail.com" && x.nama === "Tamu Tiga")); await T.pg.reload(); await T.pg.waitForTimeout(5000); cek("wajib: dibuka lagi tidak ditanya lagi", !(await T.pg.locator(".gg-wajib").count())); cek("HP T tanpa galat", !T.err.length, T.err.join(" | "));
    await C.pg.fill(".wrap.ph input", "syamsul.contoh"); await C.pg.waitForTimeout(500);
    await C.pg.locator(".pa-br .ph-nm").first().click(); await foto(C, "7-pc-rinci"); await C.pg.locator(".pa-hp button", { hasText: "Lepas" }).click(); await C.pg.locator("button", { hasText: /^Lepas$/ }).last().click(); await C.pg.waitForTimeout(1500); cek("Admin melepas akun Google", !(await taut(p)));
    for (const [n, x] of [["A", A], ["C", C]]) cek("HP " + n + " tanpa galat", !x.err.length, x.err.join(" | "));
  };
  const wali = async () => {
    // wali (Android, gelap): ajakan, menautkan, dua anak dengan satu akun Google
    const sid2 = Object.keys(seed.santriEdit)[1], KODE2 = "990002fulana020212"; await bebas(async d => { await setDoc(doc(d, "mk_kodeWali/" + KODE2), { santri: sid2 }); await setDoc(doc(d, "mk_santriEdit/" + sid2), { ...seed.santriEdit[sid2], nis: "990002", panggilan: "Fulana", lahir: "2012-02-02" }); });
    const B = await hp({ ua: AND, w: 412, h: 915, gelap: true, google: g2 }); await layarMasuk(B); await foto(B, "8-gelap-masuk"); await sandi(B, NIS, "fulan010112", "wali"); await B.pg.waitForSelector(".gg-ajak", { timeout: 15000 }).catch(() => { }); cek("ajakan tampil, satu kartu saja", (await B.pg.locator(".sd-ajak").count()) === 1 && (await B.pg.locator(".gg-ajak").count()) === 1); await B.pg.locator(".gg-ajak").scrollIntoViewIfNeeded().catch(() => { }); await foto(B, "9-gelap-ajakan");
    await ke(B, "akunGoogle"); await foto(B, "10-gelap-belum"); await B.pg.evaluate(() => self.__nav.back()); cek("wali menautkan", await tautkan(B)); await foto(B, "11-gelap-tertaut"); await B.pg.evaluate(() => self.__nav.back()); await keluar(B); await layarMasuk(B); await klikG(B); await sudah(B, "wali"); cek("wali masuk dengan Google", (await akun(B)) === "wali:" + sid, await akun(B)); await B.pg.waitForTimeout(3500); await keluar(B);
    await layarMasuk(B); await sandi(B, "990002", "fulana020212", "wali"); cek("anak kedua ditautkan ke akun yang sama", await tautkan(B)); await B.pg.evaluate(() => self.__nav.back()); await keluar(B); await layarMasuk(B); await klikG(B); await B.pg.waitForSelector(".gg-lembar .menu-row"); await foto(B, "12-gelap-pilih"); cek("diminta memilih ananda", (await B.pg.locator(".gg-lembar .menu-row").count()) === 2);
    await B.pg.locator(".gg-lembar .menu-row", { hasText: seed.santriEdit[sid2].nama }).first().click(); await sudah(B, "wali"); cek("masuk ke akun yang dipilih", (await akun(B)) === "wali:" + sid2, await akun(B)); await B.pg.waitForTimeout(2500);
    await tunggu(B.pg, () => !self.__nav.top); await ke(B, "akunGoogle"); await B.pg.click(".gg-lepas"); await B.pg.locator("button", { hasText: /^Lepas$/ }).last().click(); await B.pg.waitForTimeout(1500); cek("wali melepas tautan sendiri", !(await taut("w_" + sid2)) && !!(await taut("w_" + sid)));
    cek("HP B tanpa galat", !B.err.length, B.err.join(" | "));
  };
  const tamu = async () => {
    const isi = () => bebas(async d => (await getDocs(collection(d, "mk_tamu"))).docs.map(x => x.data()));
    const ada = async (e, n) => { for (let i = 0; i < 40; i++) { if ((await isi()).filter(x => x.email === e).length >= n) return true; await new Promise(r => setTimeout(r, 300)); } return false; };
    const D = await hp({ google: g3 }); await layarMasuk(D); await klikG(D); await D.pg.waitForSelector(".gg-lembar"); await D.pg.click("text=Lanjut sebagai tamu"); cek("lanjut sebagai tamu: nama dan email tercatat", await ada("tamu.contoh@gmail.com", 1), JSON.stringify(await isi())); cek("nama dari akun Google", (await isi()).some(x => x.nama === "Tamu Contoh")); await D.pg.waitForTimeout(2500); await foto(D, "13-tamu"); cek("tersimpan permanen", (await bebas(async d => (await getDocs(collection(d, "mk_tamuSimpan"))).size)) === 1);
    const E = await hp({ google: G("g-5", "tamu.dua@gmail.com", "Tamu Dua") }); await E.pg.goto(URL_APP); await E.pg.waitForSelector(".ps-ajak .ti-ic", { timeout: 30000 }); await E.pg.locator(".ps-ajak", { hasText: "Masuk dengan Google" }).scrollIntoViewIfNeeded(); await foto(E, "14-tamu-ajakan"); await E.pg.locator(".ps-ajak", { hasText: "Masuk dengan Google" }).locator(".ps-b").click(); await E.pg.waitForSelector(".ti .ti-g:not([disabled])"); await foto(E, "15-tamu-lembar"); await E.pg.click(".ti .ti-g"); cek("tamu dari Beranda tercatat", await ada("tamu.dua@gmail.com", 1), JSON.stringify(await isi()));
    for (const [n, x] of [["D", D], ["E", E]]) cek("HP " + n + " tanpa galat", !x.err.length, x.err.join(" | "));
  };
  const hasil = await Promise.allSettled([Promise.all([wali(), tamu()]).finally(lainSelesai), staf()]); hasil.forEach((r, i) => r.status === "rejected" && cek("bagian " + ["wali & tamu", "staf"][i] + " selesai", false, String(r.reason).slice(0, 600)));
}
console.log(`lulus ${lulus}, gagal ${gagal}`); await br.close(); srv.close(); process.exit(gagal ? 1 : 0);
