# Uji v6.9: kartu Tugas hari ini (Beranda staf), absen ramah jempol (ketuk nama, geser), kerangka memuat → test/out/v69/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
from _demo import SEED_KEGIATAN
URL = "http://localhost:8765/"
O = OUT / "v69"; O.mkdir(parents=True, exist_ok=True)
async def masuk(pg, u):
    await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(1500)
    await pg.fill(".l3-form input.in", u); await pg.fill(".l3-form input[type=password]", u + "-uji"); await pg.click(".l3-masuk"); await pg.wait_for_timeout(3800)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); err = []
        for tema in ["terang", "gelap"]:
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:200]))
            await pg.goto(URL); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
            await pg.evaluate(SEED_KEGIATAN); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')")
            for u in ["kaafi", "yudistira", "ridho"]:
                await masuk(pg, u); await pg.evaluate("window.scrollTo(0,0)")
                n = await pg.locator(".tg-row").count(); print(tema, u, "baris tugas:", n, await pg.locator(".tg-kepala").inner_text() if n else "-")
                if n: await pg.locator(".tg-kartu").scroll_into_view_if_needed(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / f"{tema}_{u}_tugas.png"))
            # absen halaqah (kaafi)
            await masuk(pg, "kaafi")
            row = pg.locator(".tg-row", has_text="Absen halaqah")
            if await row.count(): await row.first.click()
            else: await pg.evaluate("document.querySelector('.home-menu-more')?.click()"); await pg.wait_for_timeout(300); await pg.evaluate("[...document.querySelectorAll('.tile')].find(x=>x.textContent.includes('Absen'))?.click()")
            await pg.wait_for_timeout(900)
            if await pg.locator(".ab9").count():
                await pg.locator(".ab9-nm").nth(1).click(); await pg.wait_for_timeout(200)
                box = await pg.locator(".ab9").nth(3).bounding_box()
                if box:
                    y = box["y"] + box["height"] / 2; await pg.mouse.move(box["x"] + 300, y); await pg.mouse.down(); 
                    for dx in range(0, 160, 20): await pg.mouse.move(box["x"] + 300 - dx, y); await pg.wait_for_timeout(16)
                    await pg.screenshot(path=str(O / f"{tema}_absen_geser.png")); await pg.mouse.up(); await pg.wait_for_timeout(300)
                await pg.screenshot(path=str(O / f"{tema}_absen.png"))
                print(tema, "status:", await pg.evaluate("[...document.querySelectorAll('.ab9')].slice(0,5).map(x=>[...x.classList].find(c=>c.startsWith('v-')))"), "| tombol:", await pg.locator(".sticky-act button").inner_text())
            else: print(tema, "absen sudah diisi / tidak ada")
            await ctx.close()
        await b.close(); print("ERR", err)
asyncio.run(main())
