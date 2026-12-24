# Uji v6.18: galat aplikasi tercatat otomatis → Admin melihatnya di Laporan Galat → test/out/galat/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; O = OUT / "galat"; O.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); err = []
        for tema in ["terang", "gelap"]:
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg = await ctx.new_page()
            await pg.goto(URL); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
            await pg.evaluate(f"localStorage.removeItem('mk_user'); localStorage.removeItem('mq:galat-lokal'); localStorage.setItem('mk_tema','{tema}'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(2500)
            await pg.fill(".l3-form input.in", "admin123"); await pg.fill(".l3-form input[type=password]", "contoh123"); await pg.click(".l3-masuk"); await pg.wait_for_timeout(5000)
            await pg.evaluate("setTimeout(() => { null.isiBiodata(); }, 0); Promise.reject(new Error('Uji galat janji')); setTimeout(() => { throw new Error('Failed to fetch') }, 0)"); await pg.wait_for_timeout(800)
            await pg.evaluate("setTimeout(() => { null.isiBiodata(); }, 0)"); await pg.wait_for_timeout(500)
            n = await pg.evaluate("JSON.parse(localStorage.getItem('mq:galat-lokal')||'[]').length"); print(tema, "galat tercatat (harus 2):", n)
            await pg.locator(".bnav button:has-text('Data Master'), .tile:has(.tile-lb:text-is('Data Master'))").first.click(); await pg.wait_for_timeout(800)  # v6.31: Laporan Galat di dalam Data Master
            await pg.locator("button:visible", has_text="Laporan Galat").first.click(); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=str(O / f"{tema}_1_daftar.png"))
            await pg.locator(".gl-item").first.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=str(O / f"{tema}_2_rinci.png"))
            await pg.locator(".gl-aksi .btn.primary").click(); await pg.wait_for_timeout(400); await pg.locator(".dialog button", has_text="Tandai selesai").click(); await pg.wait_for_timeout(800)
            print(tema, "sisa jenis galat (harus 1):", await pg.locator(".gl-item").count())
            await ctx.close()
        await b.close()
asyncio.run(main())
