# Gambar layar web sebagai acuan tampilan aplikasi Flutter (data contoh, jam dibuat tetap). Pakai: python3 build.py && python3 test/flutter_acuan.py
import asyncio, base64, io
from _jalur import URL_DIST, OUT
from playwright.async_api import async_playwright
from PIL import Image


def cetak(nama, png):
    g = Image.open(io.BytesIO(png)).convert("RGB")
    b = io.BytesIO(); g.save(b, "JPEG", quality=70)
    t = base64.b64encode(b.getvalue()).decode()
    for i in range(0, len(t), 4000): print("GAMBAR", "web-" + nama, t[i:i + 4000])


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseapp.com 127.0.0.1"])
        pg = await b.new_page(reduced_motion="reduce", viewport={"width": 412, "height": 892})
        await pg.clock.set_fixed_time("2027-01-11T05:30:00+07:00")

        async def foto(nama, penuh=False):
            await pg.wait_for_timeout(500); cetak(nama, await pg.screenshot(full_page=penuh)); print("ok", nama)

        async def masuk(u):
            await pg.goto(URL_DIST); await pg.evaluate("sessionStorage.clear(); localStorage.clear(); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
            await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(900)
            # tutup petunjuk pengguna baru bila muncul
            await pg.add_style_tag(content=".ptj,.toast{display:none!important}")

        async def tile(label):
            t = pg.locator(f".tile:has(.tile-lb:text-is(\"{label}\"))").first
            if not await t.count() and await pg.locator(".home-menu-more").count():
                await pg.locator(".home-menu-more").first.click(); await pg.wait_for_timeout(300)
            await t.click(timeout=5000); await pg.wait_for_timeout(500)

        await pg.goto(URL_DIST); await pg.wait_for_timeout(900); await foto("1-masuk")
        await masuk("yudistira"); await foto("2-beranda")
        await tile("Tahfidz"); await foto("3-tahfidz", True)
        await tile("Absen"); await foto("4-absen")
        await pg.locator(".ab9-nm").first.click(); await foto("5-absen-diubah")
        await pg.click("text=Simpan absen"); await foto("6-absen-tersimpan")
        await pg.locator(".sub-h .back").click(); await pg.wait_for_timeout(400)
        await tile("Ziyadah"); await foto("7-ziyadah-daftar", True)
        await pg.locator(".card .row").first.click(); await pg.wait_for_timeout(400)
        await pg.locator(".stepper input").first.fill("10"); await foto("8-ziyadah-input", True)
        await b.close()

asyncio.run(main())
