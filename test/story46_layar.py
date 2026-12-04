# Uji v5.46: editor Story gaya IG (teks, stiker, filter, Cerita Anda/Hanya Ustadz) + posting album khusus Admin.
# Data fiktif (seed contoh), foto uji buatan → test/out/story46/
import asyncio, sys, os; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "story46"; O.mkdir(parents=True, exist_ok=True)
F = [f"/tmp/ujifoto/f{i}.jpg" for i in range(3)]
def buatFoto():  # foto uji buatan (gradasi + lingkaran), bukan foto asli
    from PIL import Image, ImageDraw
    os.makedirs("/tmp/ujifoto", exist_ok=True)
    for i, (c1, c2) in enumerate([((20, 110, 70), (240, 200, 90)), ((30, 60, 140), (250, 250, 250)), ((140, 40, 60), (250, 210, 120))]):
        im = Image.new("RGB", (1080, 1350)); d = ImageDraw.Draw(im)
        for y in range(1350): t = y / 1350; d.line([(0, y), (1080, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(c1, c2)))
        d.ellipse([340, 420, 740, 820], fill=(255, 255, 255)); im.save(F[i], quality=88)
buatFoto()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg = await ctx.new_page(); err = []
        pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        await masuk(pg, "khanza")
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        await pg.locator(".ig-top [aria-label='Buat']").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "1_pilih_buat.png"))
        # Story
        await pg.locator(".kb-buat button:has-text('Story')").click(); await pg.wait_for_timeout(200)
        await pg.locator(".sb-tambah input").set_input_files(F[0]); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=str(O / "2_editor.png"))
        await pg.locator("[aria-label='Tambah teks']").click(); await pg.wait_for_timeout(300)
        await pg.locator(".se-edit textarea").fill("Khataman Juz 30\nKelas 7A"); await pg.locator("[aria-label='Warna #F6C445']").click(); await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(O / "3_ketik.png")); await pg.locator(".se-selesai").click(); await pg.wait_for_timeout(300)
        await pg.locator("[aria-label='Stiker']").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "4_stiker.png"))
        await pg.locator(".se-stiker button:has-text('MasyaAllah')").click(); await pg.wait_for_timeout(300)
        await pg.locator("[aria-label^='Filter']").click(); await pg.locator("[aria-label^='Filter']").click(); await pg.wait_for_timeout(900)
        # geser stiker
        st = pg.locator(".se-lapis.stiker"); bb = await st.bounding_box()
        await pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); await pg.mouse.down(); await pg.mouse.move(bb["x"] + 60, bb["y"] + 160, steps=8); await pg.mouse.up()
        await pg.wait_for_timeout(1600); await pg.screenshot(path=str(O / "5_siap.png"))
        await pg.locator(".se-tujuan:has-text('Cerita Anda')").click(); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=str(O / "6_setelah_story.png"))
        await pg.locator(".sb-it").first.click(); await pg.wait_for_timeout(1200); await pg.screenshot(path=str(O / "7_lihat_story.png"))
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600); await pg.goto(URL_DIST); await pg.wait_for_timeout(2500); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(900)
        # Posting album
        if not await pg.locator(".ig-top [aria-label='Buat']").count(): await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        await pg.locator(".ig-top [aria-label='Buat']").click(); await pg.wait_for_timeout(300)
        await pg.locator(".kb-buat button:has-text('Posting')").click(); await pg.wait_for_timeout(800)
        await pg.screenshot(path=str(O / "8_album_kosong.png"))
        await pg.locator(".ab-kosong input").set_input_files(F); await pg.wait_for_timeout(2500)
        await pg.locator(".ab-cap textarea").fill("Kegiatan Jumat bersih pondok\nBarakallah untuk seluruh santri."); await pg.wait_for_timeout(300)
        await pg.screenshot(path=str(O / "9_album_pratinjau.png"))
        await pg.locator(".ab-bagi").click(); await pg.wait_for_timeout(2500)
        post = pg.locator(".ig-post:has(.al)").first; await post.scroll_into_view_if_needed(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(O / "10_album_feed.png")); print("album di feed:", await pg.locator(".ig-post:has(.al)").count(), "hitung:", await post.locator(".al-hit").inner_text())
        # ustadz biasa: ＋ langsung Story, tidak ada pilihan Posting; rute albumBaru ditolak
        await masuk(pg, "kaafi"); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        print("tombol staf:", await pg.locator(".ig-top-r button").first.get_attribute("aria-label"))
        print("album terlihat oleh ustadz:", await pg.locator(".ig-post:has(.al)").count())
        print("ERR", err); await b.close()
asyncio.run(main())
