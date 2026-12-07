# Uji v6.16: mode tamu (tanpa akun) → test/out/tamu/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"
O = OUT / "tamu"; O.mkdir(parents=True, exist_ok=True)
async def buka(pg, tema="terang"):
    await pg.goto(URL); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
    await pg.evaluate(f"sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mk_tema','{tema}'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(2600)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); err = []
        for (w, h, tema) in [(390, 844, "terang"), (390, 844, "gelap"), (1440, 900, "terang")]:
            ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 900 else 1, has_touch=w < 900, is_mobile=w < 900); pg = await ctx.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:300])); pg.on("console", lambda m: m.type == "error" and err.append("console: " + m.text[:200]))
            await buka(pg, tema); n = f"{w}_{tema}"
            await pg.screenshot(path=str(O / f"{n}_0_masuk.png"))
            await pg.click(".l3-tamu"); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=str(O / f"{n}_1_beranda.png"))
            await pg.screenshot(path=str(O / f"{n}_1b_beranda_penuh.png"), full_page=True)
            await pg.click(".tm-nav button:nth-child(2)"); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=str(O / f"{n}_2_kabar.png"))
            ko = pg.locator(".tm-kabar .ig-komen").first
            if await ko.count(): await ko.click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / f"{n}_3_komen.png")); await pg.click(".sheet-h .icon-btn"); await pg.wait_for_timeout(400)
            hb = pg.locator(".tm-kabar .ig-aksi .ig-ib").first
            if await hb.count():
                await hb.click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / f"{n}_4_ajak.png"))
                await pg.locator(".tm-ajak .btn.ghost").click(); await pg.wait_for_timeout(400)
            await pg.click(".tm-nav button:nth-child(3)"); await pg.wait_for_timeout(800)
            await pg.screenshot(path=str(O / f"{n}_5_info.png"), full_page=True)
            await pg.click(".tm-nav button:nth-child(1)"); await pg.wait_for_timeout(600)
            for i, lay in enumerate(["quran", "dzikir", "sholat"]):
                await pg.locator(".pintas-b").nth([0, 1, 2][i]).click(); await pg.wait_for_timeout(1500)
                await pg.screenshot(path=str(O / f"{n}_6_{lay}.png")); await pg.go_back(); await pg.wait_for_timeout(700)
            print(n, "user:", await pg.evaluate("localStorage.getItem('mk_user')"), "meluber:", await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
            # muat ulang → tetap tamu
            await pg.reload(); await pg.wait_for_timeout(4500); print(n, "setelah muat ulang tamu:", await pg.locator(".tm-nav").count())
            await pg.click(".tm-nav button:nth-child(4)"); await pg.wait_for_timeout(1500); print(n, "tombol Masuk → layar masuk:", await pg.locator(".l3-form").count())
            await ctx.close()
        await b.close(); print("ERR", err)
asyncio.run(main())
