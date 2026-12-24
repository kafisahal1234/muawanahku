# v8.97 kitab besar (teks Arab): info, baca, daftar isi, cari, tanpa sinyal, HP/PC, terang/gelap, staf/wali/tamu → test/out/kitab_teks/
import asyncio, sys, subprocess, time
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "kitab_teks"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"

async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    def cek(n, ok): print(("OK  " if ok else "GAGAL ") + n); ok or gagal.append(n)
    async def buka(b, tema, akun, pc):
        c = await b.new_context(**({"viewport": {"width": 1280, "height": 800}} if pc else {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True}))
        pg = await c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:300]))
        await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(600)
        if akun == "tamu": await pg.evaluate("localStorage.setItem('mq:tamu-uji','1');localStorage.removeItem('mq:pernah-akun')"); await pg.goto(URL.replace("index.html", "")); await pg.wait_for_timeout(500)
        elif akun == "wali": await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300); await pg.locator(".demo-acc").nth(3).click()
        else: await pg.fill("input[autocomplete=username]", akun); await pg.fill("input[type=password]", akun + "-uji"); await pg.click("button[type=submit]")
        await pg.wait_for_timeout(4000); return c, pg
    luber = lambda pg: pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema, akun, pc in [("terang", "syamsul", False), ("gelap", "wali", False), ("terang", "tamu", True)]:
                c, pg = await buka(b, tema, akun, pc); nm = f"{akun}_{tema}{'_pc' if pc else ''}"
                foto = lambda n: pg.screenshot(path=str(O / f"{nm}_{n}.png"))
                minta = []; pg.on("request", lambda r: "/kitab/" in r.url and minta.append(r.url))
                await pg.evaluate("window.__nav.go('fiqihBab', {id:'zakat'})"); await pg.wait_for_timeout(1200)
                cek(nm + " topik: kitab besar", all([await pg.locator(".fq-fasal-j", has_text=x).count() == 1 for x in ("Nihayatuz Zain", "Hasyiyah Al-Bajuri", "Al-Iqna'", "Al-Madzahib")]))
                await pg.locator(".bt-label", has_text="Kitab besar").scroll_into_view_if_needed(); await foto("topik")
                await pg.evaluate("window.__nav.go('maktabahKitab', {k:'r-ianah'})"); await pg.wait_for_timeout(900)
                cek(nm + " info tanpa mengunduh kitab", not minta and await pg.locator(".mk-di button").count() == 22); await foto("info")
                await pg.locator(".mk-btn", has_text="Baca kitab").click(); await pg.wait_for_selector(".mk-hal:not(.mk-kr)", timeout=15000); await pg.wait_for_timeout(700)
                cek(nm + " terbaca, tanpa tombol terjemah", await pg.locator(".mk-blok").count() > 2 and await pg.locator("text=Terjemahkan").count() == 0); await foto("baca0")
                for k, n in [("r-bajuri", 0), ("r-bajuri", 60), ("r-ianah", 543), ("r-nihayah", 112), ("r-iqna", 208), ("r-jaziri", 299), ("r-jaziri", 300), ("r-bidayah", 164)]:
                    await pg.evaluate(f"window.__nav.go('maktabahBaca', {{k:'{k}', n:{n}}})"); await pg.wait_for_selector(f"#mkh-{n}", timeout=15000); await pg.wait_for_timeout(900)
                    cek(f"{nm} {k} hal {n}: tidak meluber", await luber(pg)); await foto(k + str(n))
                await pg.locator("[aria-label='Daftar isi']").first.click(); await pg.wait_for_timeout(500); await foto("isi")
                cek(nm + " daftar isi", await pg.locator(".mk-isi .mk-isi-r").count() > 300); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
                await pg.locator("[aria-label='Cari ibarat']").click(); await pg.wait_for_timeout(400); await pg.locator(".mk-cari-l input").fill("زكاة الفطر"); await pg.wait_for_timeout(900)
                cek(nm + " cari ibarat Arab", await pg.locator(".mk-cari-l .mk-isi-r").count() == 4); await foto("cari")
                await pg.locator(".mk-cari-l .mk-isi-r").nth(3).click(); await pg.wait_for_timeout(700); cek(nm + " buka hasil cari", await pg.locator(".mk-hal").count() > 1)
                await c.close()
            # tanpa sinyal
            c, pg = await buka(b, "terang", "syamsul", False); await pg.evaluate("navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready)"); await pg.wait_for_timeout(2500); await pg.reload(); await pg.wait_for_timeout(2500)
            await pg.evaluate("window.__nav.go('maktabahBaca', {k:'r-nihayah', n:0})"); await pg.wait_for_selector(".mk-blok", timeout=15000); await pg.wait_for_timeout(800)
            await c.set_offline(True); await pg.reload(); await pg.wait_for_timeout(3000)
            await pg.evaluate("window.__nav.go('maktabahBaca', {k:'r-nihayah', n:3})"); await pg.wait_for_timeout(1500); cek("tanpa sinyal: kitab yang pernah dibuka", await pg.locator(".mk-blok").count() > 2)
            await pg.evaluate("window.__nav.go('maktabahBaca', {k:'r-bidayah', n:3})"); await pg.wait_for_timeout(1500); cek("tanpa sinyal: kitab yang belum dibuka diberi tahu", await pg.locator("text=belum tersimpan di HP").count() == 1)
            await b.close()
    finally: srv.terminate()
    print("ERR", err, "GAGAL", gagal)
asyncio.run(main())
