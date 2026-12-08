# v6.29 Gestur: tarik lembar ke bawah = tutup, tombol kembali HP menutup popup dulu, geser dari tepi kiri = kembali.
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
D = OUT / "v629"; D.mkdir(exist_ok=True)
async def geser(cdp, x0, y0, x1, y1, n=12, jeda=16):
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
    for i in range(1, n + 1):
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * i / n, "y": y0 + (y1 - y0) * i / n}]}); await asyncio.sleep(jeda / 1000)
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
async def main():
    errs, gagal = [], []
    cek = lambda nama, ok: (print(("OK  " if ok else "GAGAL ") + nama), None if ok else gagal.append(nama))
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True, reduced_motion="no-preference")
        pg = await c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); cdp = await c.new_cdp_session(pg)
        await pg.goto(URL_DIST); await pg.wait_for_timeout(600); await masuk(pg, "syamsul")
        lembar = lambda: pg.locator(".sheet-bg").count()
        di_beranda = lambda: pg.locator(".home-menu-more").count()
        # 1. tombol kembali HP menutup lembar folder, tetap di Beranda
        await pg.locator(".tiles .tile-folder").first.click(); await pg.wait_for_timeout(500)
        cek("lembar folder terbuka", await lembar() == 1)
        await pg.go_back(); await pg.wait_for_timeout(500)
        cek("kembali HP: lembar tertutup", await lembar() == 0)
        cek("kembali HP: tetap di Beranda", await di_beranda() == 1)
        # 2. tarik lembar ke bawah
        await pg.locator(".tiles .tile-folder").first.click(); await pg.wait_for_timeout(600)
        bx = await pg.locator(".sheet-h").bounding_box()
        await geser(cdp, 195, bx["y"] + 10, 195, bx["y"] + 320); await pg.wait_for_timeout(500)
        cek("tarik ke bawah: lembar tertutup", await lembar() == 0)
        # tarik sedikit: lembar kembali
        await pg.locator(".tiles .tile-folder").first.click(); await pg.wait_for_timeout(600)
        bx = await pg.locator(".sheet-h").bounding_box()
        await geser(cdp, 195, bx["y"] + 10, 195, bx["y"] + 50, n=10, jeda=40); await pg.wait_for_timeout(500)
        cek("tarik sedikit: lembar tetap terbuka", await lembar() == 1)
        await pg.screenshot(path=str(D / "lembar.png"))
        # 3. buka menu dari lembar → layar baru; tombol kembali HP → Beranda (riwayat tetap rapi)
        await pg.locator(".fd-row").first.click(); await pg.wait_for_timeout(900)
        cek("isi folder terbuka sebagai layar", await di_beranda() == 0)
        await pg.go_back(); await pg.wait_for_timeout(600)
        cek("kembali HP dari layar isi folder → Beranda", await di_beranda() == 1)
        # 4. geser dari tepi kiri = kembali
        await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(700)
        cek("Semua Menu terbuka", await di_beranda() == 0)
        await geser(cdp, 6, 420, 300, 430); await pg.wait_for_timeout(800)
        cek("geser tepi kiri → kembali ke Beranda", await di_beranda() == 1)
        # geser dari tengah layar tidak kembali
        await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(700)
        await geser(cdp, 120, 420, 380, 430); await pg.wait_for_timeout(700)
        cek("geser dari tengah: tidak kembali", await di_beranda() == 0)
        # geser tepi kurang jauh: tidak kembali
        await geser(cdp, 6, 420, 50, 425, n=10, jeda=40); await pg.wait_for_timeout(700)
        cek("geser tepi pendek: tidak kembali", await di_beranda() == 0)
        tr = await pg.evaluate("()=>document.querySelector('.app>.scr').style.transform||''")
        cek("layar kembali ke posisi semula", tr in ("", "translate3d(0px, 0px, 0px)"))
        # 5. lembar di dalam layar: kembali HP menutup lembar dulu, lalu layar
        await pg.locator(".tile-folder").first.click(); await pg.wait_for_timeout(500)
        cek("lembar di Semua Menu terbuka", await lembar() == 1)
        await pg.go_back(); await pg.wait_for_timeout(500)
        cek("kembali #1: lembar tertutup, layar tetap", await lembar() == 0 and await di_beranda() == 0)
        await pg.go_back(); await pg.wait_for_timeout(600)
        cek("kembali #2: ke Beranda", await di_beranda() == 1)
        # 6. tutup lembar dengan X lalu kembali HP → tetap konsisten
        await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(600)
        await pg.locator(".tile-folder").first.click(); await pg.wait_for_timeout(500)
        await pg.locator(".sheet-h .icon-btn").click(); await pg.wait_for_timeout(600)
        cek("X menutup lembar", await lembar() == 0)
        await pg.go_back(); await pg.wait_for_timeout(600)
        cek("setelah X, kembali HP → Beranda (sekali tekan)", await di_beranda() == 1)
        # 7. dialog konfirmasi tertutup oleh kembali HP — Akun → Keluar
        print("ERR", errs, "| GAGAL", gagal); await b.close()
asyncio.run(main())
