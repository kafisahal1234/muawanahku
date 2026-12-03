# Uji: tarik-untuk-segarkan hanya di Beranda (keputusan pengguna v5.28)
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST
from _demo import masuk
async def tarik(pg, cdp, x=200, y=400):
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    for i in range(1, 16): await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y + i * 15}]}); await pg.wait_for_timeout(16)
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); await pg.wait_for_timeout(100)
    r = await pg.evaluate("!!document.querySelector('.ptr.putar')"); await pg.wait_for_timeout(1500); return r
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); pg = await c.new_page(); cdp = await c.new_cdp_session(pg)
        await pg.goto(URL_DIST); await pg.wait_for_timeout(500); await masuk(pg, "kaafi"); await pg.wait_for_timeout(1000)
        h = {"beranda": await tarik(pg, cdp, 200, 300)}
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(600); h["kabar"] = await tarik(pg, cdp)
        await pg.locator(".bnav button:has-text('Cari')").click(); await pg.wait_for_timeout(600); h["cari"] = await tarik(pg, cdp)
        await pg.locator(".bnav button:has-text('Beranda')").click(); await pg.wait_for_timeout(500); await pg.locator(".tile").nth(4).click(); await pg.wait_for_timeout(700); h["lanjutan"] = await tarik(pg, cdp)
        print(h); ok = h["beranda"] and not (h["kabar"] or h["cari"] or h["lanjutan"]); print("ERR", [] if ok else ["tarik di luar Beranda"])
        await b.close()
asyncio.run(main())
