# Laporan Berkala: daftar, isi per peran (guru halaqah, Wadir, Mudir, wali), kartu terbit di Beranda → test/out/laporan/
import asyncio, sys
sys.path.insert(0, "test")
from playwright.async_api import async_playwright
URL_DIST = "http://localhost:8765/"
import _demo; _demo.URL_DIST = _demo.URL = URL_DIST
from _demo import masuk, SEED_KEGIATAN
OUT = "test/out/laporan/"
async def main():
    err = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.goto(URL_DIST); await pg.evaluate(SEED_KEGIATAN); await pg.goto(URL_DIST)
        for u in ["jazulis", "rangga", "syamsul"]:
            await masuk(pg, u); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f"{OUT}{u}_0_beranda.png")
            await pg.evaluate("document.querySelector('.tile:has(.tile-ic) ')") 
            await pg.evaluate("__nav.go('semuaMenu')"); await pg.wait_for_timeout(700); await pg.evaluate("[...document.querySelectorAll('.tile')].reverse().find(t=>t.querySelector('.tile-lb')?.textContent==='Laporan').click()"); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f"{OUT}{u}_1_daftar.png")
            await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{OUT}{u}_2_isi.png", full_page=True)
            n = await pg.locator(".lm .lm-b").count(); print(u, "baris", n, "menghitung", await pg.locator("text=Menghitung").count()); n or err.append(u + " laporan kosong")
            for i in range(n):
                await pg.locator(".lm .lm-b").nth(i).click(); await pg.wait_for_timeout(1200); j = await pg.locator(".sub-h").last.inner_text(); print("  ->", " ".join(j.split())[:60])
                if await pg.locator("text=Halaman ini mengalami kesalahan").count(): err.append(f"{u} baris {i} galat")
                await pg.screenshot(path=f"{OUT}{u}_3_{i}.png", full_page=True); await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(900)
            await pg.locator("button:has-text('Unduh')").last.click(); await pg.wait_for_timeout(600); await pg.screenshot(path=f"{OUT}{u}_5_unduh.png"); await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(500)
        # wali (akun demo)
        await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
        await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(3).click(); await pg.wait_for_timeout(4500)
        await pg.screenshot(path=f"{OUT}wali_0_beranda.png", full_page=True)
        await pg.evaluate("__nav.go('laporan')"); await pg.wait_for_timeout(900); await pg.click('.lap-hero'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"{OUT}wali_1_baca.png", full_page=True)
        await b.close()
    print("ERR", err)
asyncio.run(main())
