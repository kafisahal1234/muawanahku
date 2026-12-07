# Uji v6.7: satu portal masuk (username / NIS), sandi wali = panggilan + DDMMYY, kode lama tetap bisa. → test/out/masuk67/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"
O = OUT / "masuk67"; O.mkdir(parents=True, exist_ok=True)
async def buka(pg, tema="terang"):
    await pg.goto(URL); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
    await pg.evaluate(f"sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mk_tema','{tema}'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(2600)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); err = []
        for (w, h, tema) in [(390, 844, "terang"), (375, 667, "terang"), (390, 844, "gelap"), (1440, 900, "terang")]:
            ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 900 else 1, has_touch=w < 900, is_mobile=w < 900); pg = await ctx.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:200]))
            await buka(pg, tema); n = f"{w}x{h}_{tema}"
            await pg.screenshot(path=str(O / f"{n}_1.png"))
            sc = await pg.evaluate("getComputedStyle(document.documentElement).overflow+'/'+getComputedStyle(document.body).overflow"); print(n, "gulir dikunci:", sc)
            ov = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); print(n, "meluber:", ov)
            await pg.fill(".login input.in", "2600001"); await pg.wait_for_timeout(500); await pg.screenshot(path=str(O / f"{n}_2_nis.png"))
            print(n, "chip:", await pg.locator(".l3-tanda").inner_text())
            await pg.fill(".login input[type=password]", "salah"); await pg.click(".l3-masuk"); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / f"{n}_3_salah.png"))
            await ctx.close()
        # fungsi masuk
        ctx = await b.new_context(viewport={"width": 390, "height": 844}); pg = await ctx.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        async def coba(u, pw, ket):
            await buka(pg); await pg.fill(".login input.in", u)
            if pw: await pg.fill(".login input[type=password]", pw)
            await pg.click(".l3-masuk"); await pg.wait_for_timeout(3500)
            ok = await pg.evaluate("!!localStorage.getItem('mk_user')"); print(ket, "→", "MASUK" if ok else "tidak masuk", await pg.evaluate("localStorage.getItem('mk_user')"))
        await coba("2600001", "ibrahim040911", "NIS + sandi (harus MASUK)")
        await coba("2600001", "Ibrahim 04092011", "NIS + sandi tahun 4 angka (harus MASUK)")
        await coba("2600001", "ismail030112", "NIS + sandi santri lain (harus tidak)")
        await coba("ibrahim040911", "", "kode lama tanpa sandi (harus MASUK)")
        await coba("kaafi", "kaafi-uji", "ustadz (harus MASUK)")
        await b.close(); print("ERR", err)
asyncio.run(main())
