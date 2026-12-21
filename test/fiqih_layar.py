# Uji v8.33 menu Fiqih: tab Cari/Belajar/Kitab/Saya, bab, masalah (terang & gelap), tanpa galat. Server http dist :8765.
import asyncio, sys, subprocess, time
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
from _demo import masuk, buka_menu
O = Path(__file__).parent / "out" / "fiqih"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    cek = lambda n, ok: (print(("OK  " if ok else "GAGAL ") + n), None if ok else gagal.append(n))
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema in ["terang", "gelap"]:
                c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await c.new_page()
                pg.on("pageerror", lambda e: err.append(str(e)[:300]))
                await pg.goto(URL); await pg.wait_for_timeout(500); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')")
                await masuk(pg, "syamsul"); await pg.wait_for_timeout(700)
                await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')"); await pg.reload(); await pg.wait_for_timeout(2500)
                await buka_menu(pg, "Fiqih"); await pg.wait_for_timeout(700)
                cek(f"{tema}: layar Fiqih terbuka", await pg.locator(".fq .tja-top").count() == 1)
                await pg.screenshot(path=str(O / f"{tema}_cari.png"))
                n = await pg.locator(".fq-baris").count(); cek(f"{tema}: daftar masalah ({n})", n >= 10)
                await pg.locator(".fq-cari input").fill("qunut"); await pg.wait_for_timeout(300)
                cek(f"{tema}: cari qunut", await pg.locator(".fq-baris").count() == 1)
                await pg.locator(".fq-baris").first.click(); await pg.wait_for_timeout(700)
                await pg.screenshot(path=str(O / f"{tema}_masalah.png"), full_page=True)
                cek(f"{tema}: masalah 4 mazhab", await pg.locator(".fq-mz").count() == 4)
                cek(f"{tema}: praktik Indonesia", await pg.locator(".fq-indo-r").count() == 2)
                await pg.go_back(); await pg.wait_for_timeout(500)
                for t in ["Belajar", "Kitab", "Saya"]:
                    await pg.locator(f".tja-nav button:has-text('{t}')").click(); await pg.wait_for_timeout(500)
                    await pg.screenshot(path=str(O / f"{tema}_{t.lower()}.png"), full_page=True)
                await pg.locator(".tja-nav button:has-text('Belajar')").click(); await pg.wait_for_timeout(400)
                await pg.locator(".fq-bab").nth(1).click(); await pg.wait_for_timeout(600)
                await pg.screenshot(path=str(O / f"{tema}_bab.png"), full_page=True)
                cek(f"{tema}: bab sholat berisi masalah", await pg.locator(".fq-baris").count() >= 5)
                await c.close()
            # wali: menu Fiqih lewat "Lainnya" di Beranda wali
            c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await c.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:300]))
            from _jalur import URL_DIST
            await pg.goto(URL_DIST); await pg.evaluate("localStorage.clear()"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
            await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
            await pg.locator(".demo-acc").nth(3).click(); await pg.wait_for_timeout(4500)
            ada = await pg.evaluate("[...document.querySelectorAll('.tile-lb')].some(x=>x.textContent.trim()==='Fiqih')")
            if not ada:
                await pg.locator(".home-menu-more").first.click(); await pg.wait_for_timeout(600)
            await pg.locator(".tile:has(.tile-lb:text-is('Fiqih'))").first.click(); await pg.wait_for_timeout(800)
            cek("wali: layar Fiqih terbuka", await pg.locator(".fq .tja-top").count() == 1)
            await pg.locator(".fq-baris").first.click(); await pg.wait_for_timeout(700)
            await pg.screenshot(path=str(O / "wali_masalah.png"), full_page=True)
            cek("wali: masalah tampil", await pg.locator(".fq-jawab").count() == 1)
            await c.close(); await b.close()
    finally:
        srv.terminate()
    print("ERR", err); print("GAGAL", gagal)
asyncio.run(main())
