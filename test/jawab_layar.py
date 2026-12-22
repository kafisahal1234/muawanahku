# v8.97 Jawaban tersusun + PDF: Tanya Kitab & halaman soal, HP/PC × terang/gelap, tamu; PDF dibuat sungguhan lalu disimpan → test/out/jawab/
import asyncio, sys, subprocess, time, base64
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "jawab"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
TANYA = ["cara tayamum gmn", "doa masuk wc", "batal gak wudhu klo kentut"]; SOAL = ["b-tidur-wudhu", "basmalah"]
async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    def cek(n, ok, ket=""): print(("OK  " if ok else "GAGAL ") + n + ("" if ok else "  " + str(ket)[:300])); ok or gagal.append(n)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema, akun, pc in [("terang", "syamsul", False), ("gelap", "tamu", False), ("terang", "syamsul", True), ("gelap", "syamsul", True)]:
                c = await b.new_context(accept_downloads=True, **({"viewport": {"width": 1280, "height": 800}} if pc else {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True}))
                await c.add_init_script("window.__AI_MOCK = async () => { throw new Error('kuota'); }"); await c.route("**/i.ytimg.com/**", lambda r: r.abort())
                pg = await c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:300]))
                await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(700); nm = f"{akun}_{tema}{'_pc' if pc else ''}"
                if akun == "tamu": await pg.evaluate("window.__nav.setUser ? window.__nav.setUser({kind:'tamu',id:'tamu'}) : (localStorage.setItem('mk_user', JSON.stringify({kind:'tamu',id:'tamu'})), location.reload())")
                else:
                    await pg.fill("input[autocomplete=username]", akun); await pg.fill("input[type=password]", akun + "123"); await pg.click("button[type=submit]")
                await pg.wait_for_timeout(3500)
                async def foto(n, penuh=False): await pg.screenshot(path=str(O / f"{nm}_{n}.png"), full_page=penuh); cek(f"{nm} {n}: tidak luber", await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
                async def pdf(n):
                    t = pg.locator(".tk-aksi button", has_text="PDF").last; await t.click(); await pg.wait_for_selector(".tk-pdf button.utama:not([disabled])", timeout=30000); await pg.wait_for_timeout(300); await foto(n + "_lembar"); ket = await pg.locator(".tk-pdf-k").inner_text()
                    async with pg.expect_download() as d: await pg.locator(".tk-pdf button.utama").click()
                    f = await d.value; await f.save_as(str(O / f"{nm}_{n}.pdf")); print("   PDF", f.suggested_filename, "|", ket); cek(f"{nm} {n}: PDF jadi", f.suggested_filename.endswith(".pdf")); await pg.wait_for_timeout(500)
                await pg.evaluate("window.__nav.go('tanyaKitab')"); await pg.wait_for_timeout(2500)
                for i, q in enumerate(TANYA):
                    n = await pg.locator(".tk-j").count(); await pg.locator(".tk-dock textarea").fill(q); await pg.locator(".tk-dock button[type=submit]").click()
                    await pg.wait_for_function(f"document.querySelectorAll('.tk-j').length > {n} && !document.querySelector('.tk-j[aria-busy=true]') && !document.querySelector('.jk')", timeout=20000); await pg.wait_for_timeout(1100)
                    cek(f"{nm} tanya{i}: tersusun", await pg.locator(".tk-j").last.locator(".sj .tq-inti").count() == 1); await foto(f"tanya{i}")
                    if not pc and i < 2: await pdf(f"tanya{i}")
                for i, s in enumerate(SOAL):
                    await pg.evaluate(f"window.__nav.go('fiqihMasalah', {{id:'{s}'}})"); await pg.wait_for_timeout(2500); cek(f"{nm} soal{i}: tersusun", await pg.locator(".tq-jawab .sj .tq-inti").count() == 1); await foto(f"soal{i}", not pc)
                    if akun == "syamsul" and not pc: await pdf(f"soal{i}")
                await c.close()
            await b.close()
    finally: srv.terminate()
    print("ERR", err); print("GAGAL", gagal)
asyncio.run(main())
