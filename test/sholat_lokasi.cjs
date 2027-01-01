// Uji v27.7: pengingat 15 menit sebelum sholat dan lokasi HP di Jadwal Sholat, tamu. Harus "SHOLAT SALAH 0". Server dist :8765. Jalankan: node test/sholat_lokasi.cjs
const { chromium } = require("playwright"), fs = require("fs"); let salah = 0; const cek = (ok, t, x) => { if (!ok) { salah++; console.log("SALAH", t, x || ""); } };
fs.mkdirSync("test/out/sholat", { recursive: true });
const satu = async (b, [w, h, tema]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, timezoneId: "Asia/Jakarta", geolocation: { latitude: -7.2575, longitude: 112.7521 }, permissions: ["geolocation"] }), p = await c.newPage(), n = `${w}_${tema}`;
  p.on("pageerror", e => cek(false, n + " galat", e.message));
  await p.route(u => !u.href.startsWith("http://localhost"), r => r.abort()); await p.route("**/manifest.webmanifest?jam=*", r => r.abort()); // jam uji, bukan jam server
  await p.addInitScript(`localStorage.setItem('mk_tema','${tema}');localStorage.setItem('mq:tj-sambut','1');localStorage.setItem('mq:adzan','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname)`);
  await p.clock.install({ time: new Date("2027-01-12T15:20:02+07:00") }); await p.goto("http://localhost:8765/"); // Ashar di Metro 15.35
  try { await p.getByText("15 menit lagi masuk waktu Ashar").first().waitFor({ timeout: 15000 }); } catch (e) { cek(false, n + " pengingat tidak tampil"); }
  await p.waitForTimeout(900); await p.screenshot({ path: `test/out/sholat/${n}_1.png` }); await p.locator(".adz-segera").click(); cek(await p.locator(".adz-segera").count() === 0, n + " pita ditutup");
  await p.evaluate("__nav.go('sholat')"); await p.waitForSelector(".shj-ajak"); await p.waitForTimeout(600); await p.screenshot({ path: `test/out/sholat/${n}_2.png` });
  await p.locator(".shj-ajak button").first().click(); await p.waitForFunction("/Surabaya/.test(document.querySelector('.shj-lok').textContent)", null, { timeout: 15000 }).catch(() => cek(false, n + " nama tempat"));
  const l = await p.evaluate("JSON.parse(localStorage.getItem('muawanahqu:lokasi-sholat:v2'))"); cek(l.zona === 7 && l.id === "gps", n + " zona Surabaya harus WIB", JSON.stringify(l)); cek(await p.locator(".shj-ajak").count() === 0, n + " ajakan hilang");
  await p.waitForTimeout(3500); await p.screenshot({ path: `test/out/sholat/${n}_3.png` });
  await p.locator(".shj-lok").click(); await p.locator("input[type=search]").fill("metro pusat"); await p.getByText("Metro Pusat, Kota Metro").waitFor({ timeout: 8000 }).catch(() => cek(false, n + " cari kecamatan")); await p.waitForTimeout(500); await p.screenshot({ path: `test/out/sholat/${n}_4.png` });
  await p.getByText("Metro Pusat, Kota Metro").click(); await p.waitForTimeout(500); cek(/Metro Pusat/.test(await p.locator(".shj-lok").textContent()), n + " pilihan terpasang");
  cek(await p.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, n + " meluber"); await c.close();
};
(async () => { const b = await chromium.launch(); await Promise.all([[390, 844, "terang"], [390, 844, "gelap"], [1280, 800, "terang"]].map(x => satu(b, x))); await b.close(); console.log("SHOLAT SALAH", salah); })();
