# Uji: tarik-untuk-segarkan di Beranda, Kabar, dan layar daftar; TIDAK di layar isian (29 Des 2026, menggantikan v5.28)
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
URL_DIST = "http://localhost:8765/index.html"; import _jalur; _jalur.URL_DIST = URL_DIST
from _demo import masuk
async def tarik(pg, cdp, x=200, y=400):
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    for i in range(1, 16): await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y + i * 15}]}); await pg.wait_for_timeout(16)
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); await pg.wait_for_timeout(100)
    r = await pg.evaluate("!!document.querySelector('.ptr.putar')"); await pg.wait_for_timeout(1500); return r
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); await c.add_init_script("localStorage.setItem('mq:adzan','0')"); pg = await c.new_page(); cdp = await c.new_cdp_session(pg)
        await pg.goto(URL_DIST); await pg.wait_for_timeout(500); await masuk(pg, "kaafi"); await pg.wait_for_timeout(1000)
        h = {"beranda": await tarik(pg, cdp, 200, 300)}
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(600); h["kabar"] = await tarik(pg, cdp)
        async def layar(n, prm="{}"): await pg.evaluate(f"window.__nav.go('{n}', {prm})"); await pg.wait_for_timeout(700); r = await tarik(pg, cdp); await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(500); return r
        h["daftar"] = await layar("setorList"); h["isian"] = await layar("ubahSandi")
        print(h); ok = h["beranda"] and h["kabar"] and h["daftar"] and not h["isian"]; print("ERR", [] if ok else ["tarik tidak sesuai"])
        await b.close()
asyncio.run(main())
