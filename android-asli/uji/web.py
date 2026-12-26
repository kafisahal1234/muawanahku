"""Gambar beranda versi web (data fiktif) sebagai contoh untuk disamakan. Server dist di :8765."""
import asyncio
from playwright.async_api import async_playwright

async def satu(b, nama, user, sandi):
    c = await b.new_context(viewport={"width": 412, "height": 915}, has_touch=True, is_mobile=True, device_scale_factor=1, timezone_id="Asia/Jakarta")
    await c.add_init_script("localStorage.setItem('mq:adzan','0');")
    pg = await c.new_page()
    await pg.goto("http://localhost:8765/")
    await pg.wait_for_selector("input[autocomplete=username]")
    await pg.fill("input[autocomplete=username]", user)
    await pg.fill("input[type=password]", sandi)
    await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin", timeout=30000)
    await pg.wait_for_timeout(5000)
    await pg.screenshot(path=f"hasil-asli/web-{nama}.png")
    await c.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await satu(b, "staf", "yudistira", "yudistira-uji")
        await satu(b, "wali", "2600001", "ibrahim040911")
        await b.close()

asyncio.run(main())
