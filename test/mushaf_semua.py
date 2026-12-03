# Uji: ke-604 halaman mushaf (15 baris) pas satu layar, tidak ada baris luber (tanpa gulir) di HP 390×844 dan 360×740; laporkan ukuran huruf terkecil
import asyncio, sys, subprocess, time; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import DIST, OUT
SRV = subprocess.Popen([sys.executable, "-m", "http.server", "8766", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = "http://localhost:8766/index.html"
import _demo; _demo.URL_DIST = URL
from _demo import masuk
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, hgt in [(390, 844), (360, 740)]:
            pg = await b.new_page(viewport={"width": w, "height": hgt})
            await pg.goto(URL); await pg.wait_for_timeout(500); await masuk(pg, "kaafi")
            await pg.evaluate("localStorage.setItem('mq:quran', JSON.stringify({mode:'halaman'}))")
            await pg.locator(".tile:has(.tile-lb:text-is(\"Al-Qur'an\"))").click(); await pg.wait_for_timeout(1500)
            await pg.locator(".qr-row").first.click(); await pg.wait_for_timeout(2500)
            hasil = await pg.evaluate("""async () => { const el = document.querySelector('.qr-pager'), out = [], tunggu = t => new Promise(r => setTimeout(r, t));
              for (let n = 1; n <= 604; n++) { el.scrollTo({ left: -(n - 1) * el.clientWidth, behavior: 'instant' }); await tunggu(70);
                const sec = el.children[n - 1], h = sec && sec.querySelector('.qr-hal-isi');
                if (!h || !h.classList.contains('siap')) { await tunggu(250); }
                const h2 = sec && sec.querySelector('.qr-hal-isi'); if (!h2) { out.push([n, 'kosong', 0]); continue; }
                const luber = () => h2.scrollHeight > h2.clientHeight + 1 || [...h2.querySelectorAll('.qr-br')].some(b => b.scrollWidth > b.clientWidth + 1);
                let ok = !luber(); if (!ok) { await tunggu(500); ok = !luber(); }
                out.push([n, ok, parseFloat(getComputedStyle(h2).getPropertyValue('--qr-fs'))]); }
              return out; }""")
            gagal = [x for x in hasil if x[1] is not True]; uk = sorted(hasil, key=lambda x: x[2])[:5]
            print(f"{w}x{hgt}: tidak pas {len(gagal)} {gagal[:10]} · huruf terkecil {uk}")
            await pg.screenshot(path=str(OUT / f"mushaf_{w}.png")); await pg.close()
        await b.close()
try: asyncio.run(main())
finally: SRV.terminate()
