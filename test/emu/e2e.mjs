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
  // situs uji http://mq.uji bukan "konteks aman" → crypto.subtle tidak ada; pasang SHA-256 sederhana khusus uji
  await ctx.addInitScript(() => { if (!(self.crypto && self.crypto.subtle)) { const K = [1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298];
    const sha = b => { const m = new Uint8Array(b), l = m.length, n = ((l + 9 + 63) >> 6) << 6, p = new Uint8Array(n); p.set(m); p[l] = 128; const dv = new DataView(p.buffer); dv.setUint32(n - 4, l * 8); let h = [1779033703,3144134277,1013904242,2773480762,1359893119,2600822924,528734635,1541459225]; const w = new Uint32Array(64), r = (x, y) => (x >>> y) | (x << (32 - y));
      for (let o = 0; o < n; o += 64) { for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4); for (let i = 16; i < 64; i++) { const s0 = r(w[i-15],7) ^ r(w[i-15],18) ^ (w[i-15] >>> 3), s1 = r(w[i-2],17) ^ r(w[i-2],19) ^ (w[i-2] >>> 10); w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0; }
        let [a, bb, c, d, e, f, g, hh] = h; for (let i = 0; i < 64; i++) { const t1 = (hh + (r(e,6) ^ r(e,11) ^ r(e,25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((r(a,2) ^ r(a,13) ^ r(a,22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0; hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0; }
        h = [h[0]+a, h[1]+bb, h[2]+c, h[3]+d, h[4]+e, h[5]+f, h[6]+g, h[7]+hh].map(x => x | 0); }
      const out = new DataView(new ArrayBuffer(32)); h.forEach((x, i) => out.setUint32(i * 4, x >>> 0)); return out.buffer; };
    Object.defineProperty(self.crypto, "subtle", { value: { digest: async (alg, data) => sha(data instanceof ArrayBuffer ? data : data.buffer) } }); } });
  await ctx.addInitScript(() => { self.__MQ_EMU = { auth: "127.0.0.1:9099", fsHost: "127.0.0.1", fsPort: 8085 }; try { localStorage.setItem("mq:panduan-lewati", "1"); } catch (e) { } });
  const pg = await ctx.newPage(), log = []; pg.on("console", m => log.push(m.text())); pg.on("pageerror", e => log.push("PAGEERROR " + e.message));
  await pg.goto("http://mq.uji:8080/"); await pg.waitForTimeout(6000);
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
