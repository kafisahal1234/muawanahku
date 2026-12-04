# Uji v5.47: rekap ringkas (vonis satu kalimat, angka berlampu, perlu ditindak, rincian tertutup) + rekap wali sederhana + tanda tanpa sinyal.
# Data contoh fiktif → test/out/rekap47/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk, SEED_KEGIATAN
O = OUT / "rekap47"; O.mkdir(parents=True, exist_ok=True)
async def ketuk(pg, teks, t=900):
    await pg.locator(f"text={teks} >> visible=true").first.click(timeout=6000); await pg.wait_for_timeout(t)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg = await ctx.new_page(); err = []
        pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        print("kegiatan", await pg.evaluate(SEED_KEGIATAN))
        await pg.evaluate("localStorage.removeItem('mq:rinciBuka')")
        # Wadir Tahfidz / Mudir: rekap tahfidz
        await masuk(pg, "hidayat")
        await ketuk(pg, "Tahfidz", 1200); await pg.screenshot(path=str(O / "0_menu.png"))
        for t in ["Rekap Tahfidz", "Evaluasi Tahfidz", "Rekap"]:
            if await pg.locator(f"text={t} >> visible=true").count(): await ketuk(pg, t, 2500); break
        await pg.locator(".per-bar button, button:has-text('Ganti')").first.click(); await pg.wait_for_timeout(400); await ketuk(pg, "November 2026", 2500)
        await pg.screenshot(path=str(O / "1_rekap_atas.png"), full_page=True)
        print("vonis:", await pg.locator(".evx-vonis").all_inner_texts())
        print("kartu rincian tampil (harus 0):", await pg.locator(".rp-card:visible").count())
        await pg.locator(".rp-sekat-b").click(); await pg.wait_for_timeout(400)
        print("kartu rincian setelah dibuka:", await pg.locator(".rp-card:visible").count())
        await pg.locator(".rp-sekat-b").click()
        # buka lagi rekap → langsung tampil (simpanan)
        await pg.go_back(); await pg.wait_for_timeout(500)
        # wali: rekap sederhana
        await pg.evaluate("localStorage.removeItem('mk_user'); sessionStorage.clear()"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(4000)
        await pg.locator(".bnav >> text=Ananda").first.click(); await pg.wait_for_timeout(800)
        await pg.screenshot(path=str(O / "2_wali_des.png"))
        await pg.locator("button:has-text('Ganti') >> visible=true").first.click(); await pg.wait_for_timeout(400); await ketuk(pg, "November 2026", 1500)
        await pg.screenshot(path=str(O / "2_wali.png"))
        print("wali ok")
        # tanpa sinyal
        await ctx.set_offline(True); await pg.wait_for_timeout(800); await pg.screenshot(path=str(O / "3_luring.png"))
        print("pil luring:", await pg.locator(".loadpill.luring").all_inner_texts())
        print("ERR", err); await b.close()
asyncio.run(main())
