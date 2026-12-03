# Uji: menu Al-Qur'an (Surah/Juz/Riwayat, pilih tampilan, per halaman geser, per ayat + terjemah, pergi ke, simpan ayat, cari) → test/out/quran/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT, DIST
import subprocess, time
SRV = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '-d', DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL_DIST = 'http://localhost:8765/index.html'
import _demo; _demo.URL_DIST = URL_DIST
from _demo import masuk
O = OUT / "quran"; O.mkdir(parents=True, exist_ok=True)
async def main():
    err, h = [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.goto(URL_DIST); await pg.wait_for_timeout(600); await masuk(pg, "kaafi")
        await pg.locator(".tile:has(.tile-lb:text-is(\"Al-Qur'an\"))").click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=str(O / "1_surah.png"))
        await pg.locator(".qr-seg button:has-text('Juz')").click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / "2_juz.png"))
        await pg.locator(".qr-seg button:has-text('Surah')").click()
        await pg.locator(".qr-row:has-text('Al-Fatihah')").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "3_pilih.png"))
        await pg.locator(".qr-b1:has-text('Buka')").click(); await pg.wait_for_timeout(1800); await pg.screenshot(path=str(O / "4_hal1.png"))
        # geser ke kiri → halaman 2
        await pg.evaluate("(()=>{const e=document.querySelector('.qr-pager'); e.scrollTo({left:-e.clientWidth,behavior:'instant'})})()"); await pg.wait_for_timeout(900)
        h["posisi_setelah_geser"] = await pg.locator(".qr-pos small").text_content(); await pg.screenshot(path=str(O / "5_hal2.png"))
        await pg.locator(".qr-pos").click(); await pg.locator(".qr-tab3 button:has-text('Halaman')").click(); await pg.locator(".qr-lb input").fill("582"); await pg.locator(".qr-b1:has-text('Oke')").click(); await pg.wait_for_timeout(1200)
        h["pergi_582"] = await pg.locator(".qr-pos").text_content(); await pg.screenshot(path=str(O / "6_hal582.png"))
        # halaman panjang (Al-Baqarah hal. 22) harus pas satu layar tanpa gulir
        await pg.locator(".qr-pos").click(); await pg.locator(".qr-tab3 button:has-text('Halaman')").click(); await pg.locator(".qr-lb input").fill("22"); await pg.locator(".qr-b1:has-text('Oke')").click(); await pg.wait_for_timeout(1500)
        h["hal22_muat"] = await pg.evaluate("[...document.querySelectorAll('.qr-hal-isi.siap')].map(e=>e.scrollHeight<=e.clientHeight+1)"); await pg.screenshot(path=str(O / "6b_hal22.png"))
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "6c_hal22_gelap.png")); await pg.evaluate("document.documentElement.dataset.tema='terang'")
        await pg.locator(".qr-ib[aria-label='Tampilan per ayat']").click(); await pg.wait_for_timeout(2000); await pg.screenshot(path=str(O / "7_ayat.png"))
        await pg.locator(".qr-ayat").first.locator(".qr-ib[aria-label='Simpan ayat']").click(); await pg.wait_for_timeout(300)
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "8_ayat_gelap.png")); await pg.evaluate("document.documentElement.dataset.tema='terang'")
        await pg.go_back(); await pg.wait_for_timeout(600)
        await pg.locator(".qr-seg button:has-text('Riwayat')").click(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "9_riwayat.png"))
        h["lanjut"] = await pg.locator(".qr-lanjut small").text_content()
        await pg.locator(".qr-ib[aria-label='Ayat tersimpan']").click(); await pg.wait_for_timeout(800); await pg.screenshot(path=str(O / "10_simpan.png"))
        h["tersimpan"] = await pg.locator(".qr-simpan").count(); await pg.go_back(); await pg.wait_for_timeout(300)
        await pg.locator(".qr-ib[aria-label=\"Pengaturan Al-Qur'an\"]").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "12_atur.png"), full_page=True); await pg.go_back(); await pg.wait_for_timeout(300)
        await pg.locator(".qr-cari").click(); await pg.locator("button:has-text('Cari Terjemah')").click(); await pg.wait_for_timeout(400)
        await pg.locator(".qr-q input").fill("orang yang sabar"); await pg.wait_for_timeout(900); h["hasil_cari"] = await pg.locator(".qr-hasil").count(); await pg.screenshot(path=str(O / "11_cari.png"))
        await b.close()
    for k, v in h.items(): print(f"{k:22} {v}")
    print("ERR", err)
try: asyncio.run(main())
finally: SRV.terminate()
