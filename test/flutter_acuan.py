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
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseapp.com 127.0.0.1, EXCLUDE fonts.googleapis.com"])
        async def baru():
            x = await (await b.new_context(reduced_motion="reduce", viewport={"width": 412, "height": 892})).new_page()
            await x.clock.set_fixed_time("2027-01-11T05:30:00+07:00"); return x
        pg = await baru()

        async def foto(nama, penuh=False):
            await pg.wait_for_timeout(500); cetak(nama, await pg.screenshot(full_page=penuh)); print("ok", nama)

        async def gaya(nama, sel):
            r = await pg.evaluate("""sel => sel.map(q => { const e = document.querySelector(q); if (!e) return null; const c = getComputedStyle(e), r = e.getBoundingClientRect();
              return [q, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.backgroundImage.slice(0, 160), c.color, c.fontSize, c.fontWeight, c.fontFamily.slice(0, 30), c.borderRadius, c.border, c.padding, c.margin, c.boxShadow.slice(0, 80)].join(" | ") }).filter(Boolean)""", sel)
            for x in r: print("GAYA", nama, x)

        async def masuk(u):
            nonlocal pg
            await pg.context.close(); pg = await baru()  # akun sebelumnya tidak terbawa
            await pg.goto(URL_DIST); await pg.evaluate("sessionStorage.clear(); localStorage.clear(); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL_DIST + "#masuk"); await pg.reload(); await pg.wait_for_timeout(900)
            if await pg.locator(".l3-buka").count(): await pg.locator(".l3-buka").dispatch_event("click"); await pg.wait_for_timeout(400)
            await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(900)
            # tutup petunjuk pengguna baru bila muncul
            await pg.add_style_tag(content=".ptj,.toast{display:none!important}")

        async def tile(label):
            t = pg.locator(f".tile:has(.tile-lb:text-is(\"{label}\"))").first
            if not await t.count() and await pg.locator(".home-menu-more").count():
                await pg.locator(".home-menu-more").first.click(); await pg.wait_for_timeout(300)
            await t.click(timeout=5000); await pg.wait_for_timeout(500)

        await pg.goto(URL_DIST + "#masuk"); await pg.wait_for_timeout(1200); await foto("1-masuk")
        if await pg.locator(".l3-buka").count(): await pg.locator(".l3-buka").dispatch_event("click"); await foto("1b-masuk-isian")
        await masuk("yudistira"); await foto("2-beranda")
        await foto("2b-beranda-penuh", True)
        if await pg.locator(".tg-lagi").count():
            await pg.locator(".tg-lagi").dispatch_event("click"); await foto("2c-beranda-tugas", True); await pg.locator(".tg-lagi").dispatch_event("click")
        await gaya("tugas", [".atur-menu", ".tile .badge", ".tg-kartu", ".tg-kepala b", ".tg-kepala span", ".tg-bilah i", ".tg-row", ".tg-cek", ".tg-t b", ".tg-t small", ".tg-jam", ".tg-lagi", ".tg-hari"])
        await pg.locator(".atur-menu").click(); await foto("2d-atur", True); await masuk("yudistira")
        await gaya("beranda", [".hero", ".brand b", ".greet h2", ".chip", ".lift .card", ".tile-ic", ".tile-lb", ".bnav"])
        await tile("Tahfidz"); await foto("3-tahfidz", True)
        await gaya("tahfidz", [".sub-h", ".card", ".stats", ".stat", ".stat b", ".stat span", ".tiles", ".tile", ".tile-ic", ".tile-lb", ".row", ".av", ".row-t b", ".row-t small", ".pill"])
        await tile("Absen Halaqah"); await foto("4-absen")
        await gaya("absen", ["body", ".sub-h", ".sub-t h1", ".sub-t p", ".back", ".sub-h .seg", ".sub-h .seg button.on", ".sub-h .seg button:not(.on)", ".wrap", ".card", ".card-h h3", ".link", ".absen-pet", ".minis .pill", ".absen-row", ".ab9-isi", ".ab9-av", ".ab9-nm b", ".ab9-nm small", ".sp", ".absen-row button:last-child", ".sticky-act", ".sticky-act .btn"])
        await pg.locator(".ab9-nm").first.click(); await foto("5-absen-diubah")
        await pg.click("text=Simpan absen"); await foto("6-absen-tersimpan")
        await pg.locator(".sub-h .back").click(); await pg.wait_for_timeout(400)
        await tile("Ziyadah"); await foto("7-ziyadah-daftar", True)
        await pg.locator(".card .row").first.click(); await pg.wait_for_timeout(400)
        await pg.locator(".stepper input").first.fill("10"); await foto("8-ziyadah-input", True)
        for n, label in (("9-murojaah", "Murojaah"), ("10-manzil", "Manzil"), ("11-tasmi", "Tasmi'")):
            try:
                await masuk("yudistira"); await tile("Tahfidz"); await tile(label); await foto(n + "-daftar", True)
                if await pg.locator(".card .row").count():
                    await pg.locator(".card .row").first.click(); await foto(n + "-input", True)
            except Exception as e: print("lewati", n, str(e)[:200])
        await b.close()

asyncio.run(main())
