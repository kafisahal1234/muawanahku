# Harus POTONG SALAH 0. Layar potong video Story (pilih bagian ≤30 dtk, gambar isi video, video pendek juga bisa dipotong) — video uji dibuat ffmpeg (bukan asli)
# ffmpeg.wasm (ESM, dynamic import) butuh http(s), tidak bisa lewat file:// → perlu server http dist :8765
import asyncio, sys, os; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
import _demo
from _jalur import OUT
_demo.URL_DIST = URL_DIST = "http://localhost:8765/index.html"
from _demo import masuk
O = OUT / "potong_video"; O.mkdir(parents=True, exist_ok=True)
VID, PENDEK = "/tmp/uji_potong/panjang.mp4", "/tmp/uji_potong/pendek.mp4"
import subprocess
os.makedirs("/tmp/uji_potong", exist_ok=True)
for berkas, detik, ukuran in ((VID, 75, "360x640"), (PENDEK, 12, "640x360")):
    if not os.path.exists(berkas): subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", f"testsrc2=s={ukuran}:r=24:d={detik}", "-f", "lavfi", "-i", f"sine=d={detik}", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-g", "48", "-c:a", "aac", berkas], check=True)
NYALA_BLAZE = "()=>{const K='muawanahku_demo_v1';const d=JSON.parse(localStorage.getItem(K)||'{}');d.kalender=d.kalender||{};d.kalender.setelan=Object.assign({},d.kalender.setelan,{blaze:true});localStorage.setItem(K,JSON.stringify(d));}"
async def main():
    err = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={"width": 390, "height": 844}); pg = await ctx.new_page()
        pg.on("pageerror", lambda e: err.append(str(e)[:300]))
        pg.on("console", lambda m: err.append("console: " + m.text[:300]) if m.type == "error" and "Failed to load resource" not in m.text else None)
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        await masuk(pg, "khanza")
        await pg.evaluate(NYALA_BLAZE); await pg.reload()
        await pg.wait_for_selector(".fab-tab", timeout=15000)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(800)
        await pg.screenshot(path=str(O / "1_kabar.png"))
        salah = []
        def cek(ok, apa):
            print("OK " if ok else "SALAH", apa); None if ok else salah.append(apa)
        async def seret(kelas, dx):
            bb = await pg.locator(kelas).bounding_box(); x, y = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
            await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + dx, y, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(250)
        angka = lambda: pg.locator(".sp-angka").inner_text()
        lama = lambda sel: pg.evaluate("s=>document.querySelector(s).duration", sel)
        # video panjang: film digeser, dua garis ditarik, bagian terpilih diputar berulang, lalu dipotong
        await pg.locator(".sb-tambah input").set_input_files(VID)
        await pg.wait_for_selector(".sv-potong", timeout=15000)
        await pg.wait_for_function("document.querySelectorAll('.sp-film img').length>=8", timeout=20000)
        await pg.screenshot(path=str(O / "2_layar_potong.png"))
        cek("30,0 detik" in await angka(), "awalnya 30 detik")
        await seret(".sp-film", -100); a = await angka(); cek(not a.startswith("0:00") and "30,0" in a, "film digeser: " + a.replace("\n", " "))
        await seret(".sp-pegangan.kiri", 60); await seret(".sp-pegangan.kanan", -90); a = await angka(); cek("30,0" not in a, "garis ditarik: " + a.replace("\n", " "))
        await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / "3_setelah_geser.png"))
        pilih = float(a.split(" detik")[0].split()[-1].replace(",", "."))
        await pg.set_viewport_size({"width": 1280, "height": 800}); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "3b_pc.png")); await pg.set_viewport_size({"width": 390, "height": 844})
        await pg.locator(".sp-lanjut").click()
        await pg.wait_for_selector(".sv-vb video", timeout=90000); await pg.wait_for_timeout(500)
        h = await lama(".sv-vb video"); cek(pilih - .5 <= h <= pilih + 3, f"dipilih {pilih} detik, hasilnya {h:.1f}")
        await pg.screenshot(path=str(O / "5_komposer_video.png"))
        await pg.locator(".se-tutup").click(); await pg.wait_for_timeout(600)
        # 30 detik penuh dari tengah tidak ditolak walau potongannya mulai lebih awal
        await pg.locator(".sb-tambah input").set_input_files(VID); await pg.wait_for_selector(".sv-potong"); await pg.wait_for_timeout(500)
        await seret(".sp-film", -37); await pg.locator(".sp-lanjut").click()
        await pg.wait_for_selector(".sv-vb video", timeout=90000); await pg.wait_for_timeout(300); print("30 detik menjadi", await lama(".sv-vb video"))
        await pg.locator(".se-tutup").click(); await pg.wait_for_timeout(600)
        # video pendek: juga lewat layar potong; tanpa ditarik dikirim apa adanya
        await pg.locator(".sb-tambah input").set_input_files(PENDEK); await pg.wait_for_selector(".sv-potong"); await pg.wait_for_timeout(500)
        cek(await pg.locator(".sp-lanjut").inner_text() == "Lanjut", "video pendek boleh langsung lanjut")
        await seret(".sp-pegangan.kanan", -80); cek("Potong" in await pg.locator(".sp-lanjut").inner_text(), "video pendek bisa dipotong")
        await seret(".sp-pegangan.kanan", 200); await pg.locator(".sp-lanjut").click()
        await pg.wait_for_selector(".sv-vb video", timeout=15000); await pg.wait_for_timeout(300); h = await lama(".sv-vb video"); cek(abs(h - 12) < .3, f"tanpa dipotong tetap {h:.1f} detik")
        await pg.locator(".se-tutup").click(); await pg.wait_for_timeout(400)
        print("POTONG SALAH", len(salah) + len(err))
        print("ERR", err)
        await b.close()
asyncio.run(main())
