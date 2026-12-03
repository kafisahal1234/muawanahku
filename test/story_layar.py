# Uji: menu Beranda tetap + Atur (maks. 7) + Lainnya; Story Pondok foto (unggah ustadz, lihat & ❤ akun lain,
# jumlah dilihat untuk pemilik, "Hanya ustadz" tidak tampil di wali); Kabar linimasa vertikal → test/out/story/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
from PIL import Image, ImageDraw
O = OUT / "story"; O.mkdir(parents=True, exist_ok=True)
def foto(nama, warna):
    im = Image.new("RGB", (800, 1000), warna); g = ImageDraw.Draw(im)
    for i in range(0, 1000, 80): g.rectangle([0, i, 800, i + 40], fill=tuple(min(255, c + 25) for c in warna))
    g.ellipse([250, 350, 550, 650], fill=(245, 230, 200)); p = f"/tmp/{nama}.jpg"; im.save(p, quality=92); return p
async def main():
    err, h = [], {}
    f1, f2 = foto("story1", (20, 110, 70)), foto("story2", (40, 70, 140))
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.clock.install(time="2026-12-04T10:00:00+07:00"); await pg.goto(URL_DIST); await pg.wait_for_timeout(800)
        await masuk(pg, "kaafi"); await pg.wait_for_timeout(800)
        tiles = lambda: pg.evaluate("[...document.querySelectorAll('.home .tiles .tile-lb, .wrap > .card .tiles .tile-lb')].map(x=>x.textContent)")
        awal = await pg.evaluate("[...document.querySelectorAll('.tiles .tile-lb')].map(x=>x.textContent)"); h["menu_awal"] = awal
        await pg.screenshot(path=str(O / "1_beranda.png"))
        # Atur menu
        await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(500); await pg.screenshot(path=str(O / "2_atur.png"))
        await pg.locator(".tile-wrap.dipilih .tile").first.click(); await pg.locator(".tile-wrap.tidak .tile").last.click(); await pg.wait_for_timeout(150)
        await pg.locator(".tile-wrap.tidak .tile").first.click(); await pg.wait_for_timeout(300)
        h["toast_maks"] = await pg.locator("text=Maksimal 7").count()
        await pg.screenshot(path=str(O / "3_atur_pilih.png"))
        await pg.locator("button:has-text('Simpan menu Beranda')").click(); await pg.wait_for_timeout(600)
        baru = await pg.evaluate("[...document.querySelectorAll('.tiles .tile-lb')].map(x=>x.textContent)"); h["menu_baru"] = baru
        await masuk(pg, "syamsul"); await masuk(pg, "kaafi"); await pg.wait_for_timeout(800)
        h["menu_tetap_setelah_muat_ulang"] = (await pg.evaluate("[...document.querySelectorAll('.tiles .tile-lb')].map(x=>x.textContent)")) == baru
        # Story: unggah 2 foto (satu "Hanya ustadz")
        for path, tk, staf in [(f1, "Halaqah pagi di masjid pondok", False), (f2, "Rapat asatidz", True)]:
            await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(500); await pg.locator(".sb-tambah input[type=file]").set_input_files(path, timeout=5000); await pg.wait_for_timeout(900)
            await pg.locator(".sn-teks").fill(tk)
            if staf: await pg.locator(".sn-untuk button:has-text('Hanya ustadz')").click()
            if not staf: await pg.screenshot(path=str(O / "4_story_baru.png"))
            await pg.locator(".sn-kirim").click(); await pg.wait_for_timeout(700)
        h["ukuran_foto"] = await pg.evaluate("Object.values(JSON.parse(JSON.stringify(window.__S?.data?.story||{}))).map(x=>x.foto.length)") if await pg.evaluate("!!window.__S") else "?"
        await pg.wait_for_timeout(3500); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / "5_kabar_ig.png")); await pg.evaluate("scrollTo(0,700)"); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "5b_kabar_ig.png")); await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "5c_kabar_gelap.png")); await pg.evaluate("document.documentElement.dataset.tema='terang'")
        h["bulatan_story"] = await pg.locator(".sb-it").count()
        # 2) Mudir melihat & ❤
        h["ls_sebelum"] = await pg.evaluate("[Object.keys(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).story||{}).length, Object.keys(localStorage).map(k=>k+':'+localStorage.getItem(k).length).join(' ')]")
        await masuk(pg, "syamsul"); await pg.wait_for_timeout(800); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(500)
        h["sb_mudir"] = await pg.locator(".sb-it").count(); await pg.screenshot(path=str(O / "dbg_mudir.png")); print(h, flush=True)
        await pg.locator(".sb-it:not(.sb-tambah)").last.click(); await pg.wait_for_timeout(600)
        await pg.screenshot(path=str(O / "6_lihat.png"))
        await pg.locator(".sv-suka").click(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "7_suka.png"))
        await pg.wait_for_timeout(5600); h["pindah_otomatis_ke_2"] = await pg.locator(".sv-teks:has-text('Rapat')").count()
        await pg.locator(".sv-ib[aria-label=Tutup]").click(); await pg.wait_for_timeout(400)
        h["cincin_sudah_dilihat"] = await pg.locator(".sb-ring.lihat").count()
        # 3) pemilik melihat jumlah dilihat
        await masuk(pg, "kaafi"); await pg.wait_for_timeout(800); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(500)
        await pg.locator(".sb-it:has-text('Story Anda')").first.click(); await pg.wait_for_timeout(500)
        h["dilihat"] = await pg.locator(".sv-lihat").text_content()
        await pg.locator(".sv-lihat").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "8_penonton.png"))
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
        # 4) wali: hanya story "semua"
        await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(4000)
        h["wali_tombol_tambah"] = await pg.locator(".sb-tambah").count(); h["ls_story"] = await pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}');return [Object.keys(d.story||{}).length, localStorage.getItem('muawanahku_demo_v1').length]})()")
        for k, v in h.items(): print(f"{k:30} {v}")
        await pg.locator(".sb-it").first.click(); await pg.wait_for_timeout(500)
        h["wali_jml_bar"] = await pg.locator(".sv-bar i").count()
        await pg.screenshot(path=str(O / "9_wali.png")); await pg.locator(".sv-ib[aria-label=Tutup]").click(); await pg.wait_for_timeout(300)
        await pg.locator(".kb-sec-feed").scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "10_wali_feed.png"))
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "11_wali_gelap.png"))
        await b.close()
    for k, v in h.items(): print(f"{k:30} {v}")
    print("ERR", err)
asyncio.run(main())
