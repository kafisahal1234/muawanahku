import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
O = Path("test/out/email"); O.mkdir(parents=True, exist_ok=True); S = []
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for n, w, h, tema, bhs in [("hp", 390, 844, "terang", "id"), ("hp_gelap", 390, 844, "gelap", "id"), ("pc", 1366, 860, "terang", "id"), ("kecil", 320, 640, "terang", "id")]:
            c = await b.new_context(viewport={"width": w, "height": h}, has_touch=w < 1000, device_scale_factor=2 if w < 1000 else 1, reduced_motion="reduce", service_workers="block"); g = await c.new_page()
            g.on("pageerror", lambda e: S.append(str(e)[:200]))
            await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')")
            await g.goto("http://127.0.0.1:8765/index.html"); await g.wait_for_selector("input[autocomplete=username]")
            await g.fill("input[autocomplete=username]", "yudistira"); await g.fill("input[type=password]", "yudistira-uji"); await g.click("button[type=submit]")
            await g.wait_for_selector(".ubin", timeout=20000); await g.wait_for_timeout(1500)
            await g.add_style_tag(content=".ptj,.toast,.ok-burst,.inf-pita{display:none!important}")
            await g.evaluate("()=>__nav.go('keamanan')"); await g.wait_for_timeout(800)
            await g.locator("button:has-text('Pasang email pemulihan')").click(); await g.wait_for_timeout(700)
            if await g.locator("text=Sandi akun MuawanahQu, bukan sandi email").count() < 1: S.append(n + " petunjuk tidak ada")
            await g.screenshot(path=str(O / f"web_{n}_1.png"))
            await g.fill("input[type=email]", "contoh@gmail.com"); await g.locator(".pass-in input").last.fill("sandi-email"); await g.locator("button:has-text('Simpan email')").click(); await g.wait_for_timeout(800)
            if await g.locator("text=Kata sandi salah. Isi sandi akun MuawanahQu, bukan sandi email.").count() != 1: S.append(n + " pesan salah tidak ada")
            await g.screenshot(path=str(O / f"web_{n}_2.png")); await c.close()
        await b.close()
    print("EMAIL SALAH", len(S), S)
asyncio.run(main())
