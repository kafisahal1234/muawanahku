# Tangkapan layar untuk Google Play, App Store, dan manifest PWA (v5.41) — memakai data CONTOH fiktif.
# Hasil: assets/toko/play/*.jpg (1080×1920) dan assets/toko/ios/*.jpg (1242×2688, iPhone 6,5").
# Pakai: python3 -m http.server 8765 -d dist  (terminal lain), lalu PYTHONPATH=test/pwseed python3 tools/toko/tangkap_layar.py
import asyncio, os, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
import _demo
URL = "http://localhost:8765/index.html"
UKURAN = {"play": ({"width": 360, "height": 640}, 3), "ios": ({"width": 414, "height": 896}, 3)}
async def layar(br, jenis, vp, dpr):
    os.makedirs(f"assets/toko/{jenis}", exist_ok=True)
    ctx = await br.new_context(viewport=vp, device_scale_factor=dpr, has_touch=True); pg = await ctx.new_page()
    await pg.goto(URL); await pg.wait_for_timeout(300); await pg.evaluate(_demo.SEED_KEGIATAN)
    simpan = lambda n: pg.screenshot(path=f"assets/toko/{jenis}/{n}.jpg", type="jpeg", quality=88)
    _demo.URL_DIST = URL; await _demo.masuk(pg, "kaafi"); await pg.wait_for_timeout(1500)
    await simpan("1_beranda")
    await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(400)
    await pg.locator('.scr .tile:has(.tile-lb:text-is("Dzikir & Doa"))').first.click(); await pg.wait_for_timeout(1500); await simpan("3_dzikir")
    await pg.locator('.dz-row:has-text("Al-Ma\'tsurat")').click(); await pg.wait_for_timeout(500)
    await pg.locator('.dz-row:has-text("Sugro · Pagi")').click(); await pg.wait_for_timeout(1500); await pg.mouse.wheel(0, 380); await pg.wait_for_timeout(400); await simpan("4_matsurat")
    await pg.goto(URL); await pg.wait_for_timeout(1500)
    await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(400)
    await pg.locator('.scr .tile:has(.tile-lb:text-is("Al-Qur\'an"))').first.click(); await pg.wait_for_timeout(1500); await simpan("2_quran")
    await pg.goto(URL); await pg.wait_for_timeout(1500)
    await pg.locator(".bnav >> text=Kabar").first.click(); await pg.wait_for_timeout(2500); await simpan("5_kabar")
    # wali santri
    await pg.evaluate("localStorage.removeItem('mk_user'); sessionStorage.clear()"); await pg.goto(URL); await pg.wait_for_timeout(600)
    await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
    await pg.locator(".demo-acc").nth(3).click(); await pg.wait_for_timeout(4500); await simpan("6_wali")
    await ctx.close()
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for jenis, (vp, dpr) in UKURAN.items(): await layar(br, jenis, vp, dpr); print("ok", jenis)
        await br.close()
asyncio.run(main())
