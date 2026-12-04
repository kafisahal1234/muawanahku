# Uji v5.48: wali mengajukan izin dari aplikasi → Mudir/Wadir Kesantrian menyetujui → surat izin dari pengajuan. Data contoh → test/out/v548/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "v548"; O.mkdir(parents=True, exist_ok=True)
async def tutupAdzan(pg):
    if await pg.locator(".adz button").count(): await pg.locator(".adz button").first.click(); await pg.wait_for_timeout(300)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); err = []
        pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(3500); await tutupAdzan(pg)
        await pg.locator(".pintas-b:has-text('Izin')").click(); await pg.wait_for_timeout(800)
        await pg.locator("button:has-text('Ajukan izin')").click(); await pg.wait_for_timeout(400)
        await pg.locator(".sheet textarea").fill("Acara pernikahan kakak di rumah"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(O / "aju_form.png"))
        await pg.locator("button:has-text('Kirim pengajuan')").click(); await pg.wait_for_timeout(800)
        await pg.screenshot(path=str(O / "aju_wali.png"))
        await masuk(pg, "syamsul"); await tutupAdzan(pg)
        print("tugas beranda:", await pg.locator("text=pengajuan izin dari wali").count())
        await pg.locator("text=pengajuan izin dari wali").first.click(); await pg.wait_for_timeout(800)
        await pg.screenshot(path=str(O / "aju_staf.png"))
        await pg.locator(".btn:text-is('Setujui')").first.click(); await pg.wait_for_timeout(600)
        await pg.locator("text=Sudah dijawab").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "aju_dijawab.png")); print("sheet:", await pg.locator(".sheet-bg").count(), await pg.locator(".sheet h3").all_inner_texts())
        await pg.locator("button:has-text('Buat surat izin')").first.click(); await pg.wait_for_timeout(800)
        print("surat terisi:", await pg.locator("textarea").first.input_value())
        await pg.screenshot(path=str(O / "aju_surat.png"))
        print("ERR", err); await b.close()
asyncio.run(main())
