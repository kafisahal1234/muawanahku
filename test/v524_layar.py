# Uji v5.24: Atur menu (pilih + urutan), lewati tasmi' → lanjut juz + tasmi' susulan, ceklis musyrif rapel 3 hari, Iqro' halaman otomatis → test/out/v524/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "v524"; O.mkdir(parents=True, exist_ok=True)
async def tile(pg, label):
    t = pg.locator(f".tile:has(.tile-lb:text-is(\"{label}\"))").first
    if not await t.count(): await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(400); t = pg.locator(f".tile:has(.tile-lb:text-is(\"{label}\"))").first
    await t.click(); await pg.wait_for_timeout(400)
async def main():
    err, h = [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.clock.install(time="2026-12-03T10:00:00+07:00"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600); await masuk(pg, "kaafi")
        h["menu_awal"] = await pg.evaluate("[...document.querySelectorAll('.tiles .tile-lb')].map(x=>x.textContent)")
        # Atur: buka, ubah, naikkan menu ke-3, lepas satu, tambah satu
        await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "1_semua.png"), full_page=True)
        await pg.locator(".menu-atur-btn").click(); await pg.wait_for_timeout(300)
        await pg.locator(".ma-row").nth(2).locator(".ma-ib").first.click()
        await pg.locator(".ma-row").nth(0).locator(".ma-ib.merah").click()
        await pg.locator(".ma-ib.hijau").first.click(); await pg.wait_for_timeout(200)
        # seret baris terakhir ke atas
        hd = pg.locator(".ma-list").first.locator(".ma-pegang").last; bx = await hd.bounding_box()
        await pg.mouse.move(bx["x"] + 10, bx["y"] + 10); await pg.mouse.down(); await pg.mouse.move(bx["x"] + 10, bx["y"] - 140, steps=12); await pg.screenshot(path=str(O / "2_atur_seret.png")); await pg.mouse.up()
        await pg.screenshot(path=str(O / "3_atur.png"), full_page=True)
        await pg.locator(".sticky-act button:has-text('Simpan menu Beranda')").click(); await pg.wait_for_timeout(300); await pg.go_back(); await pg.wait_for_timeout(500)
        h["menu_baru"] = await pg.evaluate("[...document.querySelectorAll('.tiles .tile-lb')].map(x=>x.textContent)")
        h["ada_lainnya"] = await pg.locator(".tile-lb:text-is('Lainnya')").count()
        await pg.screenshot(path=str(O / "4_beranda.png"))
        # Tasmi': selesaikan juz lalu lewati
        await tile(pg, "Tahfidz"); await pg.locator(".tile:has(.tile-lb:text-is('Ziyadah'))").click(); await pg.wait_for_timeout(400)
        await pg.locator(".card .row").first.click(); await pg.wait_for_timeout(300)
        await pg.click("text=Sampai akhir juz"); await pg.click("text=Simpan setoran"); await pg.locator(".dialog .btn.primary").click(); await pg.wait_for_timeout(400)
        await pg.go_back(); await pg.wait_for_timeout(300); await pg.locator(".tile:has(.tile-lb:text-is(\"Tasmi'\"))").click(); await pg.wait_for_timeout(400)
        await pg.locator(".card .row").first.click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "5_tasmi.png"), full_page=True)
        await pg.locator("button:has-text(\"Lewati tasmi'\")").click(); await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / "6_konfirmasi.png"))
        await pg.locator(".dialog .btn.primary").click(); await pg.wait_for_timeout(500)
        h["toast_lewati"] = await pg.locator(".toast").inner_text() if await pg.locator(".toast").count() else None
        await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "7_tasmi_list.png"), full_page=True)
        h["kartu_belum_tasmi"] = await pg.locator(".card:has-text(\"Belum tasmi'\") .row").count()
        await pg.locator(".card:has-text(\"Belum tasmi'\") .row").first.click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "8_susulan.png"), full_page=True)
        await pg.click("text=Simpan nilai tasmi'"); await pg.wait_for_timeout(400)
        h["setelah_susulan"] = await pg.locator(".card:has-text(\"Belum tasmi'\") .row").count()
        # Ceklis musyrif: rapel
        await masuk(pg, "kaafi"); await tile(pg, "Asrama Saya"); await pg.locator(".tile:has(.tile-lb:text-is('Ceklis Musyrif'))").click(); await pg.wait_for_timeout(500)
        h["hari_ceklis"] = await pg.evaluate("[...document.querySelectorAll('.kh-hari small')].map(x=>x.textContent)")
        await pg.locator(".kh-hari button").first.click(); await pg.wait_for_timeout(400)
        await pg.locator("button.check:not([disabled])").first.click(); await pg.wait_for_timeout(400)
        h["tersimpan"] = await pg.locator(".kh-ok").inner_text() if await pg.locator(".kh-ok").count() else None
        await pg.screenshot(path=str(O / "9_ceklis_rapel.png"), full_page=True)
        await b.close()
    for k, v in h.items(): print(f"{k:20} {v}")
    print("ERR", err)
asyncio.run(main())
