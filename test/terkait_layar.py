# v9.19 Video & artikel terkait: jawaban Tanya Kitab, halaman soal, info kitab × ustadz/wali/tamu × HP/PC × terang/gelap,
# tombol "Tampilkan lagi", putar video lalu Kembali ke jawaban, tanpa sinyal → test/out/terkait/ (harus "GAGAL []" dan "ERR []")
import asyncio, sys, subprocess, time
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "terkait"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
SAMPUL = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#3E6B5A"/><circle cx="160" cy="90" r="40" fill="#C9A24B"/></svg>'
async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    def cek(n, ok, ket=""):
        print(("OK  " if ok else "GAGAL ") + n + ("" if ok else "  " + str(ket)[:300]))
        if not ok: gagal.append(n)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema, akun, lebar in [("terang", "syamsul", 390), ("gelap", "wali", 390), ("terang", "tamu", 360), ("terang", "syamsul", 1280), ("gelap", "syamsul", 1280)]:
                pc = lebar > 1000; nm = f"{akun}_{tema}_{lebar}"
                c = await b.new_context(**({"viewport": {"width": lebar, "height": 800}} if pc else {"viewport": {"width": lebar, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True}))
                await c.add_init_script("window.__AI_MOCK = async () => { throw new Error('kuota'); }")
                await c.route("**/i.ytimg.com/**", lambda r: r.fulfill(content_type="image/svg+xml", body=SAMPUL))
                await c.route("**/*youtube*/**", lambda r: r.fulfill(content_type="text/html", body="<body style='background:#111'></body>"))
                pg = await c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:300]))
                await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')")
                if akun == "tamu": await pg.evaluate("localStorage.setItem('mk_user', JSON.stringify({kind:'tamu',id:'tamu'}))")
                await pg.goto(URL); await pg.wait_for_timeout(800)
                if akun == "wali":
                    await pg.click("text=Lihat semua akun demo"); await pg.wait_for_timeout(600)
                    sid = await pg.evaluate("window.__mqS ? Object.keys(window.__mqS.data.santriEdit || {})[0] : ''")
                    await pg.evaluate("s => window.__nav.setUser({kind:'wali', id:s})", sid)
                elif akun != "tamu":
                    await pg.fill("input[autocomplete=username]", akun); await pg.fill("input[type=password]", akun + "-uji"); await pg.click("button[type=submit]")
                await pg.wait_for_timeout(3000)
                async def foto(n, el=None):
                    if el: await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(350)
                    await pg.screenshot(path=str(O / f"{nm}_{n}.png"))
                    cek(f"{nm} {n}: tidak luber", await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
                    kecil = await pg.evaluate("[...document.querySelectorAll('.tr button,.tr a')].filter(e => e.getBoundingClientRect().height < 43.5).length"); cek(f"{nm} {n}: tombol cukup besar", kecil == 0, kecil)
                # 1. jawaban Tanya Kitab
                await pg.evaluate("window.__nav.go('tanyaKitab')"); await pg.wait_for_timeout(2500)
                await pg.locator(".tk-dock textarea").fill("cara tayamum gmn"); await pg.locator(".tk-dock button[type=submit]").click()
                await pg.wait_for_function("document.querySelectorAll('.tk-j').length && !document.querySelector('.tk-j[aria-busy=true]') && !document.querySelector('.jk')", timeout=20000); await pg.wait_for_timeout(1500)
                tr = pg.locator(".tk-j .tr"); cek(f"{nm} jawaban: ada video & artikel", await tr.count() == 1 and await tr.locator(".tr-v").count() > 0 and await tr.locator(".tr-a").count() > 0)
                await foto("jawab", tr.locator("p").last)
                lagi = tr.locator(".tr-lagi")
                if await lagi.count():
                    n0 = await tr.locator(".tr-v,.tr-a").count(); await lagi.click(); await pg.wait_for_timeout(300); cek(f"{nm} jawaban: tampilkan lagi", await tr.locator(".tr-v,.tr-a").count() > n0)
                # 2. putar video lalu kembali
                judul = await tr.locator(".tr-v b").first.inner_text(); await tr.locator(".tr-v").first.click(); await pg.wait_for_timeout(1500)
                cek(f"{nm} video: judul sama", judul.strip()[:30] in await pg.inner_text("body")); await foto("video")
                await pg.locator("button:has-text('Kembali'):visible").first.click(); await pg.wait_for_timeout(1200)
                cek(f"{nm} video: Kembali ke jawaban", await pg.locator(".tk-j .tr").count() == 1); await pg.evaluate("document.querySelector('.vd-glob .x,.vd-glob [aria-label^=Tutup]')?.click()")
                # 3. halaman soal fiqih & tajwid
                for i, s in enumerate(["b-cara-mandi", "b-tj-idgham", "basmalah"]):
                    await pg.evaluate(f"window.__nav.go('fiqihMasalah', {{id:'{s}'}})"); await pg.wait_for_timeout(2200)
                    t = pg.locator(".tr:visible"); n = await t.count(); cek(f"{nm} soal {s}: ada tautan", n == 1, n)
                    if n: await foto(f"soal{i}", t.locator("p").last)
                # 4. info kitab
                await pg.evaluate("window.__nav.go('maktabahKitab', {k:'tibyan'})"); await pg.wait_for_timeout(2200)
                t = pg.locator(".tr:visible"); n = await t.count(); cek(f"{nm} kitab: ada tautan", n == 1, n)
                if n: await foto("kitab", t.locator("p").last)
                # 5. tanpa sinyal: tidak ditampilkan
                await c.set_offline(True); await pg.wait_for_timeout(600); cek(f"{nm} luring: tersembunyi", await pg.locator(".tr:visible").count() == 0)
                await c.close()
            await b.close()
    finally: srv.terminate()
    print("ERR", err); print("GAGAL", gagal)
asyncio.run(main())
