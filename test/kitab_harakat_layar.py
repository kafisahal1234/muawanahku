# v11.2 kitab Fiqih "Teks Arab" berharakat + terjemah bertahap (Al-Iqna' Thaharah & Shalat): info, baca, Terjemahkan,
# Beri/Tanpa harakat di halaman tanpa terjemah, HP/PC, terang/gelap, staf/tamu → test/out/kitab_harakat/ (server :8765)
import asyncio, sys, subprocess, time
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "kitab_harakat"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
HAR = "[\u064B-\u0652]"

async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    def cek(n, ok): print(("OK  " if ok else "GAGAL ") + n); ok or gagal.append(n)
    async def buka(b, tema, akun, pc):
        c = await b.new_context(**({"viewport": {"width": 1280, "height": 800}} if pc else {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True}))
        pg = await c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:300]))
        await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(600)
        if akun == "tamu": await pg.evaluate("localStorage.setItem('mq:tamu-uji','1');localStorage.removeItem('mq:pernah-akun')"); await pg.goto(URL.replace("index.html", "")); await pg.wait_for_timeout(500)
        else: await pg.fill("input[autocomplete=username]", akun); await pg.fill("input[type=password]", akun + "-uji"); await pg.click("button[type=submit]")
        await pg.wait_for_timeout(4000); return c, pg
    luber = lambda pg: pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema, akun, pc in [("terang", "syamsul", False), ("gelap", "syamsul", False), ("terang", "tamu", True), ("gelap", "syamsul", True)]:
                c, pg = await buka(b, tema, akun, pc); nm = f"{akun}_{tema}{'_pc' if pc else ''}"
                foto = lambda n: pg.screenshot(path=str(O / f"{nm}_{n}.png"))
                await pg.evaluate("window.__nav.go('maktabah')"); await pg.wait_for_timeout(1200); await foto("rak")
                await pg.evaluate("window.__nav.go('maktabahKitab', {k:'r-iqna'})"); await pg.wait_for_timeout(900)
                cek(nm + " info Al-Iqna': harakat & terjemah bertahap", await pg.locator("text=Seluruh teksnya sudah berharakat").count() == 1 and await pg.locator("text=Kitab Thaharah, Shalat, Zakat, Puasa, dan Haji").count() >= 1)
                cek(nm + " info: tidak meluber", await luber(pg)); await foto("info_iqna")
                await pg.evaluate("window.__nav.go('maktabahBaca', {k:'r-iqna', n:19})"); await pg.wait_for_selector("#mkh-19", timeout=20000); await pg.wait_for_timeout(1000)
                h = pg.locator("#mkh-19")
                cek(nm + " hal 19 berharakat", bool(__import__("re").search(HAR, await h.locator(".mk-ar").first.inner_text())))
                await h.scroll_into_view_if_needed(); await foto("iqna19")
                await h.locator("button", has_text="Terjemahkan").click(); await pg.wait_for_timeout(800)
                cek(nm + " hal 19 terjemah tampil", await h.locator(".mk-tr").count() >= 3 and await h.locator("text=bantuan AI").count() == 1)
                cek(nm + " terjemah: tidak meluber", await luber(pg))
                await h.locator(".mk-tr").first.scroll_into_view_if_needed(); await foto("iqna19_terjemah")
                await pg.evaluate("window.__nav.go('maktabahBaca', {k:'r-iqna', n:300})"); await pg.wait_for_selector("#mkh-300", timeout=20000); await pg.wait_for_timeout(900)
                h = pg.locator("#mkh-300")
                cek(nm + " hal 300 tanpa terjemah: ada tombol harakat, tanpa Terjemahkan", await h.locator("button", has_text="Tanpa harakat").count() == 1 and await h.locator("button", has_text="Terjemahkan").count() == 0)
                await h.locator("button", has_text="Tanpa harakat").scroll_into_view_if_needed(); await foto("iqna300")
                await h.locator("button", has_text="Tanpa harakat").click(); await pg.wait_for_timeout(500)
                cek(nm + " hal 300: harakat bisa dilepas", not __import__("re").search(HAR, await h.locator(".mk-ar").first.inner_text()))
                for k, n in [("r-nihayah", 40), ("r-bidayah", 100), ("r-jaziri", 300)]:
                    await pg.evaluate(f"window.__nav.go('maktabahBaca', {{k:'{k}', n:{n}}})"); await pg.wait_for_selector(f"#mkh-{n}", timeout=20000); await pg.wait_for_timeout(900)
                    cek(f"{nm} {k} hal {n}: berharakat, tidak meluber", bool(__import__("re").search(HAR, await pg.locator(f"#mkh-{n} .mk-ar").first.inner_text())) and await luber(pg)); await foto(k + str(n))
                await c.close()
            await b.close()
    finally: srv.terminate()
    print("ERR", err, "GAGAL", gagal)
asyncio.run(main())
