# Uji v6.95: layar potong video Story (geser pilih bagian ≤30 dtk) — video uji dibuat ffmpeg (bukan asli)
# ffmpeg.wasm (ESM, dynamic import) butuh http(s), tidak bisa lewat file:// → perlu server http dist :8765
import asyncio, sys, os; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
import _demo
from _jalur import OUT
_demo.URL_DIST = URL_DIST = "http://localhost:8765/index.html"
from _demo import masuk
O = OUT / "potong_video"; O.mkdir(parents=True, exist_ok=True)
VID = "/tmp/uji_potong/panjang.mp4"
NYALA_BLAZE = "()=>{const K='muawanahku_demo_v1';const d=JSON.parse(localStorage.getItem(K)||'{}');d.kalender=d.kalender||{};d.kalender.setelan=Object.assign({},d.kalender.setelan,{blaze:true});localStorage.setItem(K,JSON.stringify(d));}"
async def main():
    err = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={"width": 390, "height": 844}); pg = await ctx.new_page()
        pg.on("pageerror", lambda e: err.append(str(e)[:300]))
        pg.on("console", lambda m: err.append("console: " + m.text[:300]) if m.type == "error" else None)
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        await masuk(pg, "khanza")
        await pg.evaluate(NYALA_BLAZE); await pg.reload()
        await pg.wait_for_selector(".fab-tab", timeout=15000)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        await pg.screenshot(path=str(O / "1_kabar.png"))
        await pg.locator(".sb-tambah input").set_input_files(VID)
        await pg.wait_for_selector(".sv-potong", timeout=15000)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=str(O / "2_layar_potong.png"))
        # geser pegangan kanan ke kiri sedikit (perkecil jendela pilihan)
        kanan = pg.locator(".sp-pegangan.kanan"); bb = await kanan.bounding_box()
        track = pg.locator(".sp-track"); tb = await track.bounding_box()
        await pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); await pg.mouse.down()
        await pg.mouse.move(tb["x"] + tb["width"] * 0.55, bb["y"] + bb["height"] / 2, steps=8); await pg.mouse.up()
        await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "3_setelah_geser.png"))
        ket = await pg.locator(".sp-ket").inner_text(); print("keterangan:", ket)
        await pg.locator(".sp-lanjut").click()
        await pg.wait_for_selector(".sp-proses", timeout=5000)
        await pg.screenshot(path=str(O / "4_memproses.png"))
        await pg.wait_for_selector(".sv-vb", timeout=60000)
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(O / "5_komposer_video.png"))
        await pg.wait_for_timeout(500)
        print("ERR", err)
        await b.close()
asyncio.run(main())
