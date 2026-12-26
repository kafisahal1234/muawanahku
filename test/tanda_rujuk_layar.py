# Stabilo rujukan di layar (v20.5): server dist :8765 dinyalakan sendiri. Harus "GAGAL 0". Gambar: test/out/tanda_rujuk/
import asyncio, sys, subprocess, time
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "tanda_rujuk"; O.mkdir(parents=True, exist_ok=True); URL = "http://localhost:8765/index.html"
async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); gagal = []
    def cek(n, ok): print(("OK  " if ok else "GAGAL ") + n); ok or gagal.append(n)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(**({"executable_path": "/opt/pw-browsers/chromium"} if Path("/opt/pw-browsers/chromium").exists() else {}))
            async def satu(tema, pc):
                c = await b.new_context(viewport={"width": 1280, "height": 800} if pc else {"width": 390, "height": 844}, has_touch=not pc, is_mobile=not pc); pg = await c.new_page()
                pg.on("pageerror", lambda e: gagal.append(str(e)[:300]))
                await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(600)
                await pg.fill("input[autocomplete=username]", "syamsul"); await pg.fill("input[type=password]", "syamsul-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(4000)
                async def lihat(nm, terjemah=True):
                    try: await pg.wait_for_selector(".mk-w.rj", timeout=8000)
                    except Exception: pass
                    await pg.wait_for_timeout(900); y = await pg.evaluate("(document.querySelector('.mk-w.rj')||{getBoundingClientRect:()=>({top:-1})}).getBoundingClientRect().top")
                    cek(f"{tema} {nm}: stabilo tampak di layar (y={y:.0f})", 60 < y < 500); cek(f"{tema} {nm}: terjemah", terjemah is None or (await pg.locator(".mk-rt").count() > 0) == terjemah)
                    cek(f"{tema} {nm}: tidak meluber", await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")); await pg.screenshot(path=str(O / f"{tema}_{nm}.png"))
                for i, (cls, nm, tr) in enumerate([(".tq-dasar article button", "tanyajawab", True), (".fq-eb button >> nth=1", "masalah", None), ("#fq-4mz .fq-eb button", "banding", False)]):
                    await pg.evaluate("window.__nav.go('fiqihMasalah', {id:'%s'})" % ("b-air-bersuci" if i == 0 else "amin")); await pg.wait_for_timeout(700)
                    if await pg.locator(".sj-wajib button").count(): await pg.locator(".sj-wajib button").first.click()
                    try: await pg.locator(cls).first.click(timeout=9000)
                    except Exception: await pg.screenshot(path=str(O / f"{tema}_{nm}_macet.png")); cek(f"{tema} {nm}: tombol rujukan ada", False); continue
                    await lihat(nm, tr)
                await pg.locator(".mk-ruj .x").click(timeout=5000); await pg.wait_for_timeout(300); cek(tema + " tanda dihapus", await pg.locator(".mk-w.rj").count() == 0)
                await pg.evaluate("window.__nav.go('dzikirBaca', {k:'kitab', s:'pagi-petang', i:2})"); await pg.locator(".dz-hadits summary").first.wait_for(timeout=8000); await pg.locator(".dz-buka").first.click(); await lihat("doa")
                await c.close()
            await asyncio.gather(satu("terang", False), satu("gelap", True))
    finally: srv.terminate()
    print("GAGAL", len(gagal), gagal)
asyncio.run(main())
