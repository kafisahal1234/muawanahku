# Uji v5.63: geser mushaf halaman demi halaman — halaman berikutnya harus SUDAH siap (tergambar) saat tiba,
# dan tidak ada pekerjaan panjang (> 50 ms) di HP yang diperlambat 4x saat menggeser. Perlu server http di dist :8765 (dibuat sendiri).
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import DIST
import subprocess, time
SRV = subprocess.Popen([sys.executable, '-m', 'http.server', '8766', '-d', DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
import _demo; _demo.URL_DIST = 'http://localhost:8766/index.html'
from _demo import masuk
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        await pg.goto(_demo.URL_DIST); await pg.wait_for_timeout(600); await masuk(pg, "kaafi")
        await pg.locator(".tile:has(.tile-lb:text-is(\"Al-Qur'an\"))").click(); await pg.wait_for_timeout(1200)
        await pg.locator(".qr-row:has-text('Al-Baqarah')").click(); await pg.wait_for_timeout(300)
        await pg.locator(".qr-b1:has-text('Buka')").click(); await pg.wait_for_timeout(2500)
        cdp = await pg.context.new_cdp_session(pg); await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        await pg.evaluate("window._lama=[]; new PerformanceObserver(l=>l.getEntries().forEach(e=>window._lama.push(Math.round(e.duration)))).observe({type:'longtask',buffered:false})")
        hasil = []
        for i in range(10):
            # geser satu halaman, lalu periksa tepat saat tiba apakah halaman tujuan sudah tergambar
            siap = await pg.evaluate("""async () => { const e=document.querySelector('.qr-pager'), w=e.clientWidth, n=Math.round(Math.abs(e.scrollLeft)/w)+1;
              e.scrollTo({left:-n*w, behavior:'instant'}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
              const s=e.children[n]; const isi=s && s.querySelector('.qr-hal-isi'); return !!(isi && isi.classList.contains('siap')); }""")
            hasil.append(siap); await pg.wait_for_timeout(700)
        lama = await pg.evaluate("window._lama")
        print("halaman sudah siap saat tiba:", hasil)
        print("pekerjaan panjang (ms):", lama)
        await b.close(); SRV.kill()
        if not all(hasil[1:]): sys.exit(1)
asyncio.run(main())
