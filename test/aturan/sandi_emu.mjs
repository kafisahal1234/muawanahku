// v28.9 Lupa kata sandi lewat email pemulihan: uji UJUNG KE UJUNG di Firebase Emulator (data fiktif, BUKAN database pondok, email tidak benar-benar terkirim).
// Jalankan: python3 build.py, (cd functions && npm install), lalu cd test/aturan && npm run sandi   (harus "gagal 0")
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, getDocs, collection } from "firebase/firestore";
import { readFileSync, existsSync, statSync, mkdirSync } from "fs";
import { createHash, randomUUID } from "crypto";
import { createServer } from "http";
import { createRequire } from "module";
import { join, extname } from "path";
import { olahSandi, pengirimFirebase } from "../../functions/src/sandi.mjs";
const require = createRequire(import.meta.url), rf = createRequire(new URL("../../functions/package.json", import.meta.url));
const { chromium } = require("playwright"), { initializeApp } = rf("firebase-admin/app"), { getFirestore } = rf("firebase-admin/firestore"), { getAuth } = rf("firebase-admin/auth");
const ROOT = new URL("../../", import.meta.url).pathname, DIST = join(ROOT, "dist"), OUT = join(ROOT, "test/out/sandi"), P = "muawanahku-15687"; mkdirSync(OUT, { recursive: true });
const seed = JSON.parse(readFileSync(join(ROOT, "test/contoh/seed.json"), "utf8")), sha = s => createHash("sha256").update(s).digest("hex");
let lulus = 0, gagal = 0; const cek = (nama, ok, info = "") => { ok ? lulus++ : gagal++; console.log((ok ? "✓ " : "✗ ") + nama + (ok ? "" : "  → " + info)); };
const env = await initializeTestEnvironment({ projectId: P, firestore: { rules: readFileSync(join(ROOT, "firestore.rules"), "utf8"), host: "127.0.0.1", port: 8085 } }); await env.clearFirestore();
const bebas = async fn => { let x; await env.withSecurityRulesDisabled(async c => { x = await fn(c.firestore()); }); return x; };
const E1 = "syamsul.contoh@example.com", ES = "server.contoh@example.com";
await bebas(async d => {
  for (const [id, v] of Object.entries(seed.akun)) await setDoc(doc(d, "mk_akun/" + id), v);
  for (const [id, v] of Object.entries(seed.staffEdit)) await setDoc(doc(d, "mk_staffEdit/" + id), JSON.parse(JSON.stringify(v, (k, x) => (Array.isArray(x) && x.some(Array.isArray) ? x.map(y => (Array.isArray(y) ? { _arr: y } : y)) : x))));
  await setDoc(doc(d, "mk_staffEdit/admin"), { nama: "Administrator", pendek: "Admin", roles: ["admin"], username: "admin123" });
  await setDoc(doc(d, "mk_staffEdit/srv"), { nama: "Akun Server", pendek: "Server", roles: ["server"], username: "server", ajar: [] }); await setDoc(doc(d, "mk_akun/server"), { hash: sha(sha("server:sandiLama123")), kuat: true, tk: "server", email: ES }); await setDoc(doc(d, "mk_server/aktif"), { oleh: "srv", ts: 1 });
  for (const [id, v] of Object.entries(seed.santriEdit)) await setDoc(doc(d, "mk_santriEdit/" + id), v);
  await setDoc(doc(d, "mk_kalender/setelan"), { mulaiPakai: "2025-01-01", tp: "2026/2027", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-27", genapSelesai: "2027-06-19" }); });
const baca = p => bebas(async d => (await getDoc(doc(d, p))).data());

process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"; process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085"; const adb = getFirestore(initializeApp({ projectId: P })), auth = getAuth(), URL_APP = "http://mq.localhost:8768/", permintaan = [], catatan = [];
const AU = "http://127.0.0.1:9099", rest = async (jalur, isi) => { const r = await fetch(`${AU}/identitytoolkit.googleapis.com/v1/accounts:${jalur}?key=x`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(isi) }), j = await r.json(); if (!r.ok) throw new Error((j.error || {}).message); return j; };
await fetch(`${AU}/emulator/v1/projects/${P}/accounts`, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
const kotakSurat = async email => ((await (await fetch(`${AU}/emulator/v1/projects/${P}/oobCodes`)).json()).oobCodes || []).filter(x => x.email === email && x.requestType === "PASSWORD_RESET");
const bukaTautan = async (email, sandi) => rest("resetPassword", { oobCode: (await kotakSurat(email)).pop().oobCode, newPassword: sandi }); // = mengetuk tautan di email lalu mengisi sandi baru di halaman Firebase
const S = { db: adb, auth, kirimEmail: email => rest("sendOobCode", { requestType: "PASSWORD_RESET", email }), log: (...a) => catatan.push(a.join(" ")) };
adb.collectionGroup("m").onSnapshot(s => s.docChanges().forEach(c => { if (c.type !== "added") return; const [, uid, , id] = c.doc.ref.path.split("/"), d = c.doc.data(); if (d.hasil || /^uji/.test(uid)) return; permintaan.push({ uid, id, d }); olahSandi({ ...S, uid, id }); }));
const olah = async (uid, d, now) => { const id = randomUUID(); await adb.doc(`mk_sandiMinta/uji${uid}/m/${id}`).set({ ts: Date.now(), ...d }); return olahSandi({ ...S, uid: "uji" + uid, id, ...(now ? { now } : {}) }); };
const token = async (email, password) => (await rest("signInWithPassword", { email, password, returnSecureToken: true })).idToken;

const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); }).listen(8768);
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


// ---------- server: penyalahgunaan ----------
const surat = async e => (await kotakSurat(e)).length, terakhir = () => catatan[catatan.length - 1];
await bebas(d => setDoc(doc(d, "mk_akun/syamsul"), { ...seed.akun.syamsul, email: E1 }));
let h = await olah(1, { aksi: "minta", email: "tidak.ada@example.com" }); const jawabTiada = JSON.stringify(h); cek("email yang tidak terpasang: jawabannya tetap ok", h.ok && /tanpa akun/.test(terakhir()), terakhir());
h = await olah(1, { aksi: "minta", email: E1 }); cek("email terpasang tetapi belum terdaftar: jawaban sama persis", JSON.stringify(h) === jawabTiada && (await surat(E1)) === 0, terakhir());
await auth.createUser({ email: E1, password: "sandiPenyerang1", emailVerified: false }); await olah(1, { aksi: "minta", email: E1 }); cek("belum diverifikasi: tidak ada email", (await surat(E1)) === 0 && /belum diverifikasi/.test(terakhir()), terakhir());
h = await olah(1, { aksi: "cari", token: await token(E1, "sandiPenyerang1") }); cek("orang lain yang mendaftarkan email itu ditolak", h.kode === "rusak", JSON.stringify(h));
await auth.updateUser((await auth.getUserByEmail(E1)).uid, { emailVerified: true }); const tokenLama = await token(E1, "sandiPenyerang1");
h = await olah(1, { aksi: "cari", token: tokenLama }); cek("terverifikasi tanpa meminta tautan: ditolak", h.kode === "basi", JSON.stringify(h));
await new Promise(r => setTimeout(r, 2100)); await olah(1, { aksi: "minta", email: " Syamsul.Contoh@example.com " }); cek("email terkirim (huruf besar dan spasi dirapikan)", (await surat(E1)) === 1 && /terkirim/.test(terakhir()), terakhir());
cek("sandi lama di Firebase langsung mati", !(await token(E1, "sandiPenyerang1").catch(() => "")) && (await auth.getUserByEmail(E1)).emailVerified === false);
h = await olah(1, { aksi: "cari", token: tokenLama }); cek("token dari sebelum tautan dikirim ditolak", !h.ok, JSON.stringify(h));
await olah(1, { aksi: "minta", email: E1 }); cek("diminta lagi sebelum 60 detik: tidak dikirim", (await surat(E1)) === 1 && /terlalu cepat/.test(terakhir()), terakhir());
for (const [n, d] of [["token palsu", { aksi: "ganti", token: "a.b.c", u: "syamsul", h: sha("x") }], ["tanpa token", { aksi: "ganti", u: "syamsul", h: sha("x") }], ["status tanpa sesi", { aksi: "status" }]]) { h = await olah(1, d); cek("ditolak: " + n, h.ok === false, JSON.stringify(h)); }
await new Promise(r => setTimeout(r, 1100)); await bukaTautan(E1, "sandiBaru2027"); const t1 = await token(E1, "sandiBaru2027");
for (const [n, d, now] of [["akun orang lain", { aksi: "ganti", token: t1, u: "admin123", h: sha("x") }], ["sidik tidak sah", { aksi: "ganti", token: t1, u: "syamsul", h: "abc" }], ["bukti lebih dari 15 menit", { aksi: "ganti", token: t1, u: "syamsul", h: sha("x") }, Date.now() + 20 * 60e3]]) { h = await olah(1, d, now); cek("ditolak: " + n, h.ok === false, JSON.stringify(h)); }
cek("sidik sandi belum berubah", (await baca("mk_akun/syamsul")).hash === seed.akun.syamsul.hash);
await adb.doc("mk_sesi/hpLama").set({ jenis: "staff", u: "syamsul", h: seed.akun.syamsul.hash, ts: 1 }); await adb.doc("mk_sesi/hpOrang").set({ jenis: "staff", u: "kaafi", h: "x", ts: 1 });
const ganti2 = await Promise.all([1, 2].map(() => olah(1, { aksi: "ganti", token: t1, u: "syamsul", h: sha("syamsul:sandiBaru2027") }))); cek("dua kali sekaligus: hanya satu yang diterima", ganti2.filter(x => x.ok).length === 1, JSON.stringify(ganti2));
h = await olah(1, { aksi: "ganti", token: t1, u: "syamsul", h: sha("syamsul:lagi") }); cek("tautan yang sama tidak bisa dipakai lagi", h.kode === "basi", JSON.stringify(h));
cek("sandi baru berlaku, kolom lain utuh", (await baca("mk_akun/syamsul")).hash === sha("syamsul:sandiBaru2027") && (await baca("mk_akun/syamsul")).email === E1);
cek("HP dengan sandi lama dikeluarkan, HP orang lain tidak", !(await baca("mk_sesi/hpLama")) && !!(await baca("mk_sesi/hpOrang")));
cek("tercatat di Riwayat perubahan", (await adb.collection("mk_log").where("id", "==", "syamsul").get()).docs.some(x => /email pemulihan/.test(x.data().ket)));
{ let n = 0, t = Date.now(); for (let i = 0; i < 8; i++) { t += 61e3; await olah(2, { aksi: "minta", email: E1 }, t); if (terakhir().includes("terkirim")) n++; } cek("paling banyak 5 email sehari", n === 4, n + " sesudah yang pertama"); }
{ let r; for (let i = 0; i < 42; i++) r = await olah(3, { aksi: "minta", email: `x${i}@example.com` }); cek("satu HP dibatasi", r.kode === "sering", JSON.stringify(r)); }
await bebas(async d => { const a = await getDoc(doc(d, "mk_akun/syamsul")); await setDoc(doc(d, "mk_akun/syamsul"), { ...a.data(), nonaktif: true }); }); await olah(4, { aksi: "minta", email: E1 }, Date.now() + 864e5); cek("akun nonaktif tidak dikirimi", /tanpa akun/.test(terakhir()), terakhir());
await bebas(async d => { const a = (await getDoc(doc(d, "mk_akun/syamsul"))).data(); delete a.nonaktif; await setDoc(doc(d, "mk_akun/syamsul"), a); });
await Promise.all((await adb.collectionGroup("c").get()).docs.map(x => x.ref.delete())); await auth.updateUser((await auth.getUserByEmail(E1)).uid, { emailVerified: true });

// pengirim email: isi permintaannya, dan jalan cadangannya
{ const p = []; await pengirimFirebase({ proyek: "x", kunci: "K", minta: async o => { p.push(o); return {}; }, ambil: async () => { throw new Error("tidak perlu"); } })(E1);
  cek("pengirim: satu permintaan PASSWORD_RESET", p.length === 1 && p[0].data.requestType === "PASSWORD_RESET" && p[0].data.email === E1 && !("returnOobLink" in p[0].data));
  const k = []; await pengirimFirebase({ proyek: "x", kunci: "K", minta: async () => { throw Object.assign(new Error("x"), { response: { status: 403 } }); }, ambil: async (u, o) => { k.push([u, JSON.parse(o.body)]); return { ok: true }; } })(E1); cek("pengirim: tanpa izin memakai kunci web", k.length === 1 && /key=K$/.test(k[0][0]) && k[0][1].email === E1); }

// ---------- layar: alur penuh seperti pengguna ----------
const tombol = (x, t) => x.pg.locator(".sheet button, [role=dialog] button", { hasText: t }).first();
const lupa = async (x, email, n) => { await layarMasuk(x); await lain(x); await x.pg.locator("button", { hasText: "Lupa kata sandi?" }).click(); await x.pg.waitForSelector("input[type=email]"); if (n) await foto(x, n + "-1-isi-email"); await x.pg.fill("input[type=email]", email); await tombol(x, /^Kirim tautan$/).click(); await x.pg.waitForSelector(".lupa-langkah", { timeout: 30000 }); if (n) await foto(x, n + "-2-periksa-email"); };
const A = await hp({ ua: AND, w: 412, h: 915 }); await lupa(A, E1, "ustadz"); await A.pg.waitForTimeout(1500);
await A.pg.locator(".lupa-langkah ~ .field input").fill("salahSalah1"); await tombol(A, "Masuk dengan sandi baru").click(); await A.pg.waitForSelector(".note.red"); await foto(A, "ustadz-3-sandi-belum-cocok");
await bukaTautan(E1, "sandiKeren2027"); await A.pg.locator(".lupa-langkah ~ .field input").fill("sandiKeren2027"); await tombol(A, "Masuk dengan sandi baru").click(); await sudah(A, "staff"); await A.pg.waitForTimeout(3000); await foto(A, "ustadz-3b-sesudah");
cek("ustadz: langsung masuk dengan sandi baru", /^staff:/.test(await akun(A)), await akun(A)); cek("ustadz: sidik sandi baru", (await baca("mk_akun/syamsul")).hash === sha("syamsul:sandiKeren2027"));
cek("bukti, sidik, dan email dihapus dari permintaan", await bebas(async d => { for (const m of permintaan) { const x = (await getDoc(doc(d, `mk_sandiMinta/${m.uid}/m/${m.id}`))).data(); if (x && (x.token || x.h || x.email)) return false; } return permintaan.length > 2; }));
await ke(A, "keamanan"); await A.pg.waitForTimeout(3000); await foto(A, "ustadz-4-keamanan"); cek("Keamanan: email Aktif", /Aktif/.test(await A.pg.locator(".wrap").last().innerText()));
await A.pg.locator("button", { hasText: "Ganti email" }).click(); await A.pg.waitForTimeout(700); await foto(A, "pasang-1-keterangan"); cek("keterangan sandi akun tampil", await A.pg.locator("text=Sandi akun MuawanahQu, bukan sandi email").count() === 1);
await A.pg.locator(".pass-in input").last().fill("sandiEmail1"); await tombol(A, "Simpan email").click(); await A.pg.waitForTimeout(800); await foto(A, "pasang-2-salah"); cek("pesan salah menyebut sandi akun", await A.pg.locator("text=Kata sandi salah. Isi sandi akun MuawanahQu, bukan sandi email.").count() === 1);
await A.pg.evaluate(() => self.__nav.back()); await A.pg.waitForTimeout(500); if (await A.pg.locator("button", { hasText: "Ganti email" }).count()) await A.pg.evaluate(() => self.__nav.back()); await keluar(A); cek("sandi lama tidak berlaku lagi", !/^staff/.test(await (async () => { await layarMasuk(A); await lain(A); await A.pg.fill("input[autocomplete=username]", "syamsul"); await A.pg.fill("input[type=password]", "syamsul-uji"); await A.pg.click(".l3-form button[type=submit]"); await A.pg.waitForTimeout(5000); return akun(A); })()));
cek("HP ustadz tanpa galat", !A.err.length, A.err.join(" | "));
// Akun Server, gelap, PC: sandi baru diketik di kotak masuk biasa
await auth.createUser({ email: ES, password: "sandiLama123", emailVerified: true }); const B = await hp({ ua: "", w: 1366, h: 860, gelap: true }); await lupa(B, ES, "server-pc-gelap"); await B.pg.waitForTimeout(1500); await bukaTautan(ES, "serverBaru2027");
await layarMasuk(B); await sandi(B, "server", "serverBaru2027"); cek("Akun Server: sandi baru dari kotak masuk biasa", (await akun(B)) === "staff:srv", await akun(B)); const sv = await baca("mk_akun/server"); cek("Akun Server: tersimpan sidik dari sidiknya", sv.hash === sha(sha("server:serverBaru2027")) && sv.kuat === true && sv.tk === "server");
cek("PC tanpa galat", !B.err.length, B.err.join(" | "));
// Admin dengan email yang belum diverifikasi: terlihat di Keamanan
const EA = "admin.contoh@example.com"; await auth.createUser({ email: EA, password: "contoh123" }); await bebas(async d => { const a = (await getDoc(doc(d, "mk_akun/admin123"))).data() || { hash: sha("admin123:contoh123") }; await setDoc(doc(d, "mk_akun/admin123"), { ...a, email: EA, tk: "admin" }); });
const C = await hp({ ua: IOS, w: 390, h: 844, gelap: true }); await layarMasuk(C); await sandi(C, "admin123", "contoh123"); await ke(C, "keamanan"); await C.pg.waitForTimeout(3000); await foto(C, "admin-gelap-keamanan"); cek("Admin: ditulis Belum diverifikasi", /Belum diverifikasi/.test(await C.pg.locator(".wrap").last().innerText()));
await auth.updateUser((await auth.getUserByEmail(EA)).uid, { emailVerified: true }); await keluar(C); await lupa(C, EA, "admin-gelap"); await C.pg.waitForTimeout(1500); await bukaTautan(EA, "adminBaru2027"); await C.pg.locator(".lupa-langkah ~ .field input").fill("adminBaru2027"); await tombol(C, "Masuk dengan sandi baru").click(); await sudah(C, "staff"); await C.pg.waitForTimeout(2500); cek("Admin: masuk dengan sandi baru, tandanya tetap", (await akun(C)) === "staff:admin" && (await baca("mk_akun/admin123")).tk === "admin", await akun(C));
console.log(`SANDI lulus ${lulus}, gagal ${gagal}`); await br.close(); srv.close(); process.exit(gagal ? 1 : 0);
