# Uji: tanggal Masehi + Hijriah di kepala Beranda sama untuk semua akun & zona waktu HP, berganti tepat
# tengah malam WIB tanpa memuat ulang, dan kartu "Tanggal Hijriah" di Kalender → test/out/tanggal/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "tanggal"; O.mkdir(parents=True, exist_ok=True)
TGL = "document.querySelector('.hs-tg')?.textContent"
async def main():
    err, hasil = [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # 1) Ustadz, HP zona WIB: 23.59.30 → lewat tengah malam tanpa memuat ulang
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id="Asia/Jakarta"); pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.clock.install(time="2026-12-03T23:58:00+07:00")
        await pg.goto(URL_DIST); await masuk(pg, "kaafi")
        hasil["wib_sebelum"] = await pg.evaluate(TGL); await pg.screenshot(path=str(O / "1_beranda.png"))
        await pg.clock.run_for(180000); await pg.wait_for_timeout(400)
        hasil["wib_sesudah"] = await pg.evaluate(TGL); await pg.screenshot(path=str(O / "2_lewat_tengah_malam.png"))
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / "3_gelap.png"))
        await pg.evaluate("document.documentElement.dataset.tema='terang'")
        # jam sholat → layar Jadwal Sholat
        hasil["sholat_kepala"] = await pg.evaluate("document.querySelector('.hs-nx')?.textContent + ' ' + document.querySelector('.hs-cd b')?.textContent")
        await pg.locator(".hs-main").click(); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / "9_jadwal_sholat.png"), full_page=True)
        hasil["sholat_layar"] = await pg.evaluate("[...document.querySelectorAll('.shj-list li')].map(x=>x.querySelector('b').textContent+' '+x.querySelector('time').textContent).join(', ')")
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / "9b_jadwal_gelap.png"))
        await pg.evaluate("document.documentElement.dataset.tema='terang'"); await pg.go_back(); await pg.wait_for_timeout(500)
        # Kalender → kartu Tanggal Hijriah (Wadir Kurikulum boleh mengoreksi)
        await pg.evaluate("document.querySelector('.home-menu-more')?.textContent.includes('Lihat semua')&&document.querySelector('.home-menu-more').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('.tile')].find(t=>t.textContent.includes('Kalender'))?.click()"); await pg.wait_for_timeout(800)
        kartu = pg.locator(".card:has(h3:text-is('Tanggal Hijriah'))"); await kartu.scroll_into_view_if_needed(); await kartu.screenshot(path=str(O / "4_kalender_hijriah.png"))
        await kartu.locator("button:text-is('Maju 1 hari')").first.click(); await pg.wait_for_timeout(500)
        hasil["kalender_koreksi"] = await kartu.locator(".hj-hari").first.text_content(); await kartu.screenshot(path=str(O / "5_kalender_dikoreksi.png"))
        await kartu.locator("button:text-is('Sesuai tabel')").first.click(); await pg.wait_for_timeout(500)
        hasil["kalender_kembali"] = await kartu.locator(".hj-hari").first.text_content()
        await pg.close()
        # 2) HP di zona waktu lain (mis. wali di luar negeri) pada jam yang sama → tanggal tetap WIB
        for tz in ["America/New_York", "Asia/Tokyo"]:
            pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id=tz); pg.on("pageerror", lambda e: err.append(str(e)))
            await pg.clock.install(time="2026-12-04T00:30:00+07:00")
            await pg.goto(URL_DIST); await masuk(pg, "syamsul")
            hasil["staf_" + tz] = await pg.evaluate(TGL); await pg.close()
        # 3) Wali santri
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id="Asia/Jakarta"); pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.clock.install(time="2026-12-04T00:30:00+07:00")
        await pg.goto(URL_DIST); await pg.wait_for_timeout(500)
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(4000)
        hasil["wali"] = await pg.evaluate(TGL); await pg.screenshot(path=str(O / "6_wali.png"))
        await b.close()
    for k, v in hasil.items(): print(f"{k:24} {v}")
    beda = {v for k, v in hasil.items() if k.startswith("staf_") or k in ("wali", "wib_sesudah")}
    print("tanggal sama di semua akun:", len(beda) == 1)
    print("ERR", err)
asyncio.run(main())
