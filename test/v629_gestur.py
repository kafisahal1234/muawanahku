# v6.28–6.29 Gestur & transisi: folder gaya iPhone, lembar ditarik (kecepatan jari), tombol kembali HP menutup popup dulu,
# geser dari tepi kiri memperlihatkan layar sebelumnya, layar baru meluncur, posisi gulir kembali seperti semula.
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
D = OUT / "v629"; D.mkdir(exist_ok=True)
async def sentuh(cdp, jenis, x=0, y=0):
    await cdp.send("Input.dispatchTouchEvent", {"type": jenis, "touchPoints": [] if jenis == "touchEnd" else [{"x": x, "y": y}]})
async def geser(cdp, x0, y0, x1, y1, n=12, jeda=16, tahan=None, lepas=True):
    await sentuh(cdp, "touchStart", x0, y0)
    for i in range(1, n + 1):
        await sentuh(cdp, "touchMove", x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await asyncio.sleep(jeda / 1000)
    if tahan: await tahan()
    if lepas: await sentuh(cdp, "touchEnd")
async def main():
    errs, gagal = [], []
    cek = lambda nama, ok: (print(("OK  " if ok else "GAGAL ") + nama), None if ok else gagal.append(nama))
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True, reduced_motion="no-preference")
        pg = await c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); cdp = await c.new_cdp_session(pg)
        await pg.goto(URL_DIST); await pg.wait_for_timeout(600); await masuk(pg, "syamsul")
        folder = lambda: pg.locator(".fdb").count()
        lembar = lambda: pg.locator(".sheet-bg").count()
        di_beranda = lambda: pg.locator(".home-menu-more").count()
        # 1. folder gaya iPhone: membesar dari kotaknya, latar transparan
        await pg.locator(".tiles .tile-folder").first.click(); await pg.wait_for_timeout(150)
        await pg.screenshot(path=str(D / "folder_buka_tengah.png"))
        await pg.wait_for_timeout(400); await pg.screenshot(path=str(D / "folder.png"))
        cek("folder terbuka", await folder() == 1)
        await pg.go_back(); await pg.wait_for_timeout(500)
        cek("kembali HP: folder tertutup, tetap di Beranda", await folder() == 0 and await di_beranda() == 1)
        await pg.locator(".tiles .tile-folder").first.click(); await pg.wait_for_timeout(500)
        await pg.mouse.click(195, 790); await pg.wait_for_timeout(500)
        cek("ketuk area kosong: folder tertutup", await folder() == 0)
        await pg.locator(".tiles .tile-folder").first.click(); await pg.wait_for_timeout(500)
        await geser(cdp, 195, 700, 195, 740, n=8, jeda=40); await pg.wait_for_timeout(500)
        cek("tarik sedikit: folder tetap", await folder() == 1)
        await geser(cdp, 195, 600, 195, 820, n=10, jeda=16); await pg.wait_for_timeout(500)
        cek("tarik ke bawah: folder tertutup", await folder() == 0)
        await pg.wait_for_timeout(300)
        cek("riwayat rapi: entri folder sudah dilepas", not await pg.evaluate("!!(history.state && history.state.mkPopup)"))
        # 2. buka menu dari folder → layar baru meluncur masuk (layar lama di belakang)
        await pg.evaluate("window.scrollTo(0, 260)"); await pg.wait_for_timeout(200)
        y0 = await pg.evaluate("Math.round(document.scrollingElement.scrollTop)")
        await pg.evaluate("document.querySelector('.tiles .tile-folder').click()"); await pg.wait_for_timeout(500)  # tanpa menggulir halaman
        await pg.locator(".fdb .tile").first.click(); await pg.wait_for_timeout(260)
        cek("layar baru meluncur (layar lama di belakang)", await pg.locator(".gk-lapis").count() == 1)
        await pg.screenshot(path=str(D / "maju_tengah.png")); await pg.wait_for_timeout(600)
        cek("layar baru terbuka, lapisan dibersihkan", await di_beranda() == 0 and await pg.locator(".gk-lapis").count() == 0)
        # 3. geser dari tepi kiri: layar sebelumnya terlihat di belakang
        async def tahan():
            await pg.wait_for_timeout(150); await pg.screenshot(path=str(D / "geser_tengah.png"))
            n = await pg.locator(".gk-lapis").count(); vis = await pg.evaluate("getComputedStyle(document.querySelector('.gk-lapis')).visibility") if n else ""
            cek("saat menggeser, Beranda terlihat di belakang", n == 1 and vis == "visible")
        await geser(cdp, 6, 420, 200, 430, n=14, jeda=20, tahan=tahan, lepas=False)
        await geser(cdp, 200, 430, 330, 430, n=4, jeda=16) if False else None
        for i in range(1, 5): await sentuh(cdp, "touchMove", 200 + 30 * i, 430); await asyncio.sleep(0.016)
        await sentuh(cdp, "touchEnd"); await pg.wait_for_timeout(900)
        cek("dilepas jauh → kembali ke Beranda", await di_beranda() == 1 and await pg.locator(".gk-lapis").count() == 0)
        y1 = await pg.evaluate("Math.round(document.scrollingElement.scrollTop)")
        cek(f"posisi gulir Beranda kembali seperti semula ({y0} → {y1})", abs(y1 - y0) <= 4)
        # 4. geser pendek: memantul kembali
        await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(700)
        await geser(cdp, 6, 420, 60, 425, n=10, jeda=40); await pg.wait_for_timeout(700)
        cek("geser pendek: tetap di layar, lapisan dibersihkan", await di_beranda() == 0 and await pg.locator(".gk-lapis").count() == 0)
        tr = await pg.evaluate("()=>document.querySelector('.app>.scr').style.transform||''")
        cek("layar kembali ke posisi semula", tr in ("", "translate3d(0px, 0px, 0px)"))
        await geser(cdp, 120, 420, 380, 430); await pg.wait_for_timeout(600)
        cek("geser dari tengah: tidak kembali", await di_beranda() == 0)
        # 5. tombol kembali (ketuk) → layar meluncur keluar ke kanan
        await pg.locator(".sub-h .back, button.back").first.click(); await pg.wait_for_timeout(120)
        cek("ketuk kembali: layar meluncur keluar", await pg.locator(".gk-lapis.gk-pergi").count() == 1)
        await pg.screenshot(path=str(D / "mundur_tengah.png")); await pg.wait_for_timeout(600)
        cek("ketuk kembali → Beranda", await di_beranda() == 1 and await pg.locator(".gk-lapis").count() == 0)
        # 5b. buka lalu langsung kembali (sangat cepat): tidak ada lapisan tertinggal, ketukan tidak terkunci
        await pg.evaluate("document.querySelector('.home-menu-more').click(); setTimeout(()=>history.back(), 5)"); await pg.wait_for_timeout(900)
        cek("buka-kembali cepat: lapisan bersih & ketukan tidak terkunci", await pg.locator(".gk-lapis, .gk-redup").count() == 0 and not await pg.evaluate("document.documentElement.classList.contains('tr-jalan')") and await di_beranda() == 1)
        # 6. lembar (Akun → Tema): tarik sedikit memantul, tarik jauh menutup, kembali HP menutup
        await pg.locator(".bnav button:has-text('Akun')").click(); await pg.wait_for_timeout(600)
        buka_tema = lambda: pg.locator(".menu-row:has-text('Tema')").first.click()
        await buka_tema(); await pg.wait_for_timeout(600)
        cek("lembar terbuka", await lembar() == 1)
        bx = await pg.locator(".sheet-h").bounding_box()
        async def foto(): await pg.screenshot(path=str(D / "lembar_tarik.png"))
        await geser(cdp, 195, bx["y"] + 10, 195, bx["y"] + 70, n=10, jeda=40, tahan=foto); await pg.wait_for_timeout(600)
        cek("tarik sedikit: lembar kembali", await lembar() == 1)
        await geser(cdp, 195, bx["y"] + 10, 195, bx["y"] + 340, n=12, jeda=16); await pg.wait_for_timeout(600)
        cek("tarik jauh: lembar tertutup", await lembar() == 0)
        await buka_tema(); await pg.wait_for_timeout(500); await pg.go_back(); await pg.wait_for_timeout(600)
        cek("kembali HP: lembar tertutup, tetap di Akun", await lembar() == 0 and await pg.locator(".bnav").count() == 1)
        print("ERR", errs, "| GAGAL", gagal); await b.close()
asyncio.run(main())
