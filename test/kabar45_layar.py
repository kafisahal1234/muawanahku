# Uji Kabar v5.45: angka Barakallah/komentar/bagikan/simpan di samping ikon, Jelajah (cari + grid), Aktivitas (Untuk Anda),
# titik merah di tab Kabar, poster disimpan sebagai JPG. Mode demo (data fiktif) → test/out/kabar45/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "kabar45"; O.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, accept_downloads=True); pg = await ctx.new_page(); err = []
        pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        # wali: komentar + Barakallah + simpan + bagikan (salin teks) pada posting pengumuman uji
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(4000)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        pid = await pg.locator(".ig-post").first.get_attribute("data-id"); post = pg.locator(f".ig-post[data-id='{pid}']")
        await post.locator("[aria-label^='Barakallah']").click(); await pg.wait_for_timeout(300)
        await post.locator("[aria-label^='Simpan']").click(); await pg.wait_for_timeout(300)
        await post.locator("[aria-label^='Komentar']").click(); await pg.wait_for_timeout(400)
        await pg.locator(".ig-ks-in input").fill("Barakallahu fiikum ustadz"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(400)
        await pg.locator(".ig-ks-bg").click(position={"x": 10, "y": 10}); await pg.wait_for_timeout(600)
        await post.locator("[aria-label^='Bagikan']").click(); await pg.wait_for_timeout(400)
        async with pg.expect_download() as dl: await pg.locator(".kb-share button:has-text('Simpan poster')").click()
        f = await dl.value; print("berkas poster:", f.suggested_filename); await f.save_as(str(O / f.suggested_filename))
        await pg.wait_for_timeout(500); await post.scroll_into_view_if_needed(); await pg.screenshot(path=str(O / "1_angka.png"))
        print("angka di ikon:", await post.locator(".ig-n").all_inner_texts())
        await pg.wait_for_timeout(1500)
        # ustadz kaafi: balas komentar wali → wali dapat aktivitas
        await masuk(pg, "kaafi"); await pg.wait_for_timeout(500)
        print("titik merah tab Kabar (staf, sebelum dibuka):", await pg.locator(".fab-titik").count())
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        await pg.locator(f".ig-post[data-id='{pid}']").locator("[aria-label^='Komentar']").click(); await pg.wait_for_timeout(400)
        await pg.locator(".ig-km:has-text('Barakallahu fiikum ustadz') button:has-text('Balas')").first.click(); await pg.wait_for_timeout(200)
        await pg.locator(".ig-ks-in input").fill("Aamiin, jazakumullah"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(400)
        await pg.locator(".ig-km:has-text('Barakallahu fiikum ustadz') [aria-label='Suka komentar']").first.click(); await pg.wait_for_timeout(300)
        await pg.locator(".ig-ks-bg").click(position={"x": 10, "y": 10}); await pg.wait_for_timeout(500)
        await pg.locator("[aria-label='Jelajah']").click(); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / "2_jelajah.png"))
        await pg.locator(".ij-cari input").fill("juz"); await pg.wait_for_timeout(500); print("hasil cari 'juz':", await pg.locator(".igp-sel").count())
        await pg.screenshot(path=str(O / "3_jelajah_cari.png")); await pg.wait_for_timeout(1500)
        # wali lagi: titik di ❤ Aktivitas
        await pg.evaluate("localStorage.removeItem('mk_user'); sessionStorage.clear()"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(4000)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        print("titik aktivitas (wali):", await pg.locator("[aria-label^='Aktivitas'] .ig-titik").count()); await pg.screenshot(path=str(O / "4_kepala.png"))
        await pg.locator("[aria-label^='Aktivitas']").click(); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / "5_aktivitas.png"))
        print("aktivitas untuk wali:", await pg.locator(".ia-row").all_inner_texts())
        print("ERR", err); await b.close()
asyncio.run(main())
