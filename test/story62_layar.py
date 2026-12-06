# Uji v6.2: editor Story gaya IG — tombol tutup kiri atas, stiker banyak + cari, cubit 2 jari (perbesar/putar),
# seret ke tempat sampah, pena, gaya huruf. Data & foto fiktif → test/out/story62/
import asyncio, sys, os; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "story62"; O.mkdir(parents=True, exist_ok=True)
FOTO = "/tmp/ujifoto/f62.jpg"
def buatFoto():
    from PIL import Image, ImageDraw
    os.makedirs("/tmp/ujifoto", exist_ok=True); im = Image.new("RGB", (1350, 1012)); d = ImageDraw.Draw(im)
    for y in range(1012): t = y / 1012; d.line([(0, y), (1350, y)], fill=(int(40 + 160 * t), int(120 + 60 * t), int(90 + 40 * t)))
    d.ellipse([500, 300, 850, 650], fill=(250, 240, 220)); im.save(FOTO, quality=88)
buatFoto()
async def sentuh(cdp, jenis, titik):
    await cdp.send("Input.dispatchTouchEvent", {"type": jenis, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(titik)]})
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page(); err = []
        pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        await masuk(pg, "kaafi"); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        tb = pg.locator(".ig-top [aria-label='Buat']")
        if await tb.count(): await tb.click(); await pg.wait_for_timeout(300)
        if await pg.locator(".kb-buat button:has-text('Story')").count(): await pg.locator(".kb-buat button:has-text('Story')").click()
        await pg.locator(".sb-tambah input").first.set_input_files(FOTO); await pg.wait_for_timeout(1500)
        x = await pg.locator(".se-tutup").bounding_box(); print("tombol tutup:", round(x["x"]), round(x["y"]), "(harus kiri atas)")
        await pg.screenshot(path=str(O / "1_editor.png"))
        await pg.locator("[aria-label='Stiker']").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "2_stiker.png"))
        print("jumlah stiker:", await pg.locator(".se-stiker button").count())
        await pg.locator(".se-cari input").fill("milad"); await pg.wait_for_timeout(200); print("cari 'milad':", await pg.locator(".se-stiker button").count()); await pg.locator(".se-cari input").fill("")
        await pg.locator(".se-stiker button:has-text('MasyaAllah')").click(); await pg.wait_for_timeout(300)
        st = pg.locator(".se-lapis.stiker").first; bb = await st.bounding_box(); cx, cy = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
        lebar0 = bb["width"]
        cdp = await ctx.new_cdp_session(pg)
        await sentuh(cdp, "touchStart", [(cx - 10, cy)]); await sentuh(cdp, "touchStart", [(cx - 10, cy), (cx + 30, cy + 10)])
        for k in range(1, 9): await sentuh(cdp, "touchMove", [(cx - 10 - k * 9, cy - k * 4), (cx + 30 + k * 9, cy + 10 + k * 8)])
        await sentuh(cdp, "touchEnd", []); await pg.wait_for_timeout(300)
        bb2 = await st.bounding_box(); print("cubit: lebar", round(lebar0), "→", round(bb2["width"]), "(harus membesar)", "| putar:", await st.evaluate("e=>e.style.transform"))
        await pg.screenshot(path=str(O / "3_cubit.png"))
        # ketuk stiker = ganti warna
        g0 = await st.evaluate("e=>e.style.background"); await st.tap(); await pg.wait_for_timeout(200); print("ketuk ganti warna:", g0, "→", await st.evaluate("e=>e.style.background"))
        # teks dengan gaya Neon
        await pg.locator("[aria-label='Tambah teks']").click(); await pg.wait_for_timeout(300)
        await pg.locator(".se-edit textarea").fill("Futsal sore"); await pg.locator(".se-font button:has-text('Neon')").click(); await pg.locator("[aria-label='Warna #F06BA3']").click()
        await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / "4_teks.png")); await pg.locator(".se-edit .se-selesai").click(); await pg.wait_for_timeout(300)
        # pena
        await pg.locator("[aria-label='Gambar']").click(); await pg.wait_for_timeout(300)
        k = await pg.locator(".se-kertas").bounding_box()
        await sentuh(cdp, "touchStart", [(k["x"] + 60, k["y"] + 60)])
        for i in range(1, 15): await sentuh(cdp, "touchMove", [(k["x"] + 60 + i * 15, k["y"] + 60 + (i % 4) * 12)])
        await sentuh(cdp, "touchEnd", []); await pg.wait_for_timeout(200)
        print("coretan:", await pg.locator(".se-coret path").count()); await pg.screenshot(path=str(O / "5_pena.png"))
        await pg.locator(".se-pena-atas .se-selesai").click(); await pg.wait_for_timeout(300)
        # seret stiker ke sampah
        bb = await st.bounding_box(); cx, cy = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
        await sentuh(cdp, "touchStart", [(cx, cy)])
        for i in range(1, 13): await sentuh(cdp, "touchMove", [(cx + (195 - cx) * i / 12, cy + (800 - cy) * i / 12)])
        await pg.screenshot(path=str(O / "6_sampah.png")); await sentuh(cdp, "touchEnd", []); await pg.wait_for_timeout(300)
        print("stiker setelah dibuang:", await pg.locator(".se-lapis.stiker").count(), "(harus 0)")
        await pg.locator(".se-tutup").click(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "7_tanya_buang.png"))
        print("tanya buang:", await pg.locator(".se-tanya").count())
        await pg.locator(".se-lanjut").click(); await pg.locator(".se-tujuan:has-text('Cerita Anda')").click(); await pg.wait_for_timeout(2500)
        await pg.locator(".sb-it").first.click(); await pg.wait_for_timeout(1200); await pg.screenshot(path=str(O / "8_hasil_story.png"))
        print("ERR", err); await b.close()
asyncio.run(main())
