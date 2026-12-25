# v8.74 Tanya Kitab TANPA AI: sapaan, pilihan soal bila belum yakin, "dipahami sebagai", butir yang ditanyakan di depan → test/out/tanya_lokal/
import asyncio, sys, subprocess, time
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "tanya_lokal"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    def cek(n, ok, ket=""): print(("OK  " if ok else "GAGAL ") + n + ("" if ok else "  " + str(ket)[:300])); ok or gagal.append(n)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema, akun, pc in [("terang", "syamsul", False), ("gelap", "wali", False), ("terang", "syamsul", True), ("gelap", "syamsul", True)]:
                c = await b.new_context(**({"viewport": {"width": 1280, "height": 800}} if pc else {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True}))
                await c.add_init_script("window.__AI_MOCK = async () => { window.__ai = (window.__ai || 0) + 1; throw new Error('kuota'); }")
                await c.route("**/i.ytimg.com/**", lambda r: r.abort())
                pg = await c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:300]))
                await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(600)
                if akun == "wali":
                    await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300); await pg.locator(".demo-acc").nth(3).click()
                else:
                    await pg.fill("input[autocomplete=username]", akun); await pg.fill("input[type=password]", akun + "-uji"); await pg.click("button[type=submit]")
                await pg.wait_for_timeout(4000); nm = f"{akun}_{tema}{'_pc' if pc else ''}"
                await pg.evaluate("window.__nav.go('tanyaKitab')"); await pg.wait_for_timeout(2500)
                if await pg.locator(".sj-wajib").count(): await pg.locator(".sj-wajib button").first.click(); await pg.wait_for_timeout(400)
                async def tanya(q):
                    n = await pg.locator(".tk-j").count(); await pg.locator(".tk-dock textarea").fill(q); await pg.locator(".tk-dock button[type=submit]").click()
                    await pg.wait_for_function(f"document.querySelectorAll('.tk-j').length > {n} && !document.querySelector('.tk-j[aria-busy=true]') && !document.querySelector('.jk')", timeout=20000); await pg.wait_for_timeout(700)
                    return await pg.locator(".tk-j").last.inner_text()
                async def foto(n): await pg.screenshot(path=str(O / f"{nm}_{n}.png")); cek(f"{nm} {n}: tidak luber", await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
                t = await tanya("assalamualaikum ustadz"); cek(f"{nm}: salam dibalas tanpa AI", "Wa'alaikumussalam" in t and not await pg.evaluate("window.__ai"), t); await foto("salam")
                t = await tanya("klo ikutan jumatan tp telat khotbah nya udah kelar sah ga ya"); await foto("bahasa_harian"); print("   ", t[:160].replace("\n", " "))
                t = await tanya("imam batal wudhu di tengah sholat"); n = await pg.locator(".tk-pilih .tq-b").count(); cek(f"{nm}: menawarkan pilihan", n >= 1, t); await foto("pilihan")
                if n:
                    await pg.locator(".tk-pilih .tq-b").first.click(); await pg.wait_for_timeout(8000); cek(f"{nm}: pilihan dijawab", await pg.locator(".tk-dl > div").count() >= 1); await foto("pilihan_dijawab")
                t = await tanya("gmn cara ngilangin sifat sombong"); cek(f"{nm}: singkatan dipahami", "Sombong adalah" in t, t); await foto("singkatan")
                await pg.evaluate("scrollTo(0, 1e6)"); await pg.wait_for_timeout(300); await foto("singkatan_bawah")
                await c.close()
            await b.close()
    finally: srv.terminate()
    print("ERR", err); print("GAGAL", gagal)
asyncio.run(main())
