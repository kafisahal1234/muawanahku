# v8.99 Ihya' Ulumiddin di Maktabah: urutan halaman, daftar isi, terjemah, geser tanda lama → test/out/ihya/
# Pakai: PYTHONPATH=test/pwseed python3 test/ihya_layar.py [indeks halaman ...]
import asyncio, sys, subprocess, time, json
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "ihya"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8768/index.html"
N = [int(x) for x in sys.argv[1:]] or [19, 23, 25, 0]

async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8768", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    def cek(n, ok): print(("OK  " if ok else "GAGAL ") + n); ok or gagal.append(n)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema, pc in [("terang", False), ("gelap", False), ("terang", True)]:
                c = await b.new_context(**({"viewport": {"width": 1280, "height": 800}} if pc else {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True}))
                pg = await c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:300])); nm = tema + ("_pc" if pc else "")
                await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');localStorage.removeItem('mq:mk-geser');localStorage.setItem('mq:mk-tanda:ihya','{{\"2\":1}}')"); await pg.goto(URL); await pg.wait_for_timeout(600)
                await pg.fill("input[autocomplete=username]", "syamsul"); await pg.fill("input[type=password]", "syamsul123"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(4000)
                g = json.loads(await pg.evaluate("localStorage.getItem('mq:mk-tanda:ihya')")); cek(nm + " tanda lama ikut bergeser " + str(g), "2" not in g and len(g) == 1)
                await pg.evaluate("window.__nav.go('fiqihBab', {id:'adabilmu'})"); await pg.wait_for_timeout(1200); await pg.screenshot(path=str(O / f"{nm}_topik.png"))
                for n in N:
                    await pg.evaluate(f"window.__nav.go('maktabahBaca', {{k:'ihya', n:{n}, tr:1}})"); await pg.wait_for_selector(".mk-hal .mk-blok, .mk-hal .mk-pp", timeout=15000); await pg.wait_for_timeout(1200)
                    cek(f"{nm} n {n} tidak meluber", await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")); await pg.screenshot(path=str(O / f"{nm}_{n}.png"))
                await pg.locator("[aria-label='Daftar isi']").first.click(); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / f"{nm}_isi.png"))
                await c.close()
            await b.close()
    finally: srv.terminate()
    print("ERR", err, "GAGAL", gagal)
asyncio.run(main())
