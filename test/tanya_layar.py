# v8.59 Tanya Kitab (AI tiruan) + navigasi baru Fiqih & Kitab → test/out/tanya/ . Server http dist :8765 dijalankan sendiri.
import asyncio, sys, subprocess, time
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "tanya"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
MOCK = """window.__AI_MOCK = async ({ teks, sistem, alat }) => { window.__n = (window.__n || 0) + 1; window.__teks = teks; await new Promise(r => setTimeout(r, 400));
  if (window.__galat) throw new Error('kuota');
  return `**Batal**, menurut mazhab Syafi'i, bila kulit bersentuhan langsung tanpa penghalang dan keduanya sudah dewasa serta bukan mahram [S1].

- Sepupu bukan mahram, jadi hukumnya sama dengan orang lain [S2].
- Bila ada kain di antaranya, wudhu tidak batal [S1][S99].

Cukup berwudhu lagi sebelum sholat.
STATUS: langsung
LANJUT: Siapa saja yang termasuk mahram? | Bagaimana kalau tidak sengaja tersentuh?`; };"""

async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    def cek(n, ok): print(("OK  " if ok else "GAGAL ") + n); ok or gagal.append(n)
    async def buka(b, tema, akun, pc=False):
        c = await b.new_context(**({"viewport": {"width": 1280, "height": 800}} if pc else {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True}))
        await c.add_init_script(MOCK); pg = await c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:300]))
        await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(600)
        if akun == "wali":
            await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300); await pg.locator(".demo-acc").nth(3).click()
        else:
            await pg.fill("input[autocomplete=username]", akun); await pg.fill("input[type=password]", akun + "-uji"); await pg.click("button[type=submit]")
        await pg.wait_for_timeout(4500); return c, pg
    foto = lambda pg, n, penuh=False: pg.screenshot(path=str(O / (n + ".png")), full_page=penuh)
    luber = lambda pg: pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema, akun, pc in [("terang", "syamsul", False), ("gelap", "wali", False), ("terang", "wali", True)]:
                c, pg = await buka(b, tema, akun, pc); nm = f"{akun}_{tema}{'_pc' if pc else ''}"
                await pg.evaluate("window.__nav.go('fiqih')"); await pg.wait_for_timeout(1000)
                cek(f"{nm}: 5 tab", await pg.locator(".tja-nav button").count() == 5)
                cek(f"{nm}: soal siap jawab", await pg.locator(".tq-bank .tq-b").count() >= 4); cek(f"{nm}: beranda tidak luber", await luber(pg))
                await foto(pg, nm + "_beranda", True); await foto(pg, nm + "_beranda_layar")
                await pg.locator(".tja-nav button:has-text('Topik')").click(); await pg.wait_for_timeout(500); await foto(pg, nm + "_topik", True); cek(f"{nm}: 22 topik", await pg.locator(".tq-fihris section button").count() == 22)
                await pg.locator(".tq-fihris button:has-text('Haji')").click(); await pg.wait_for_timeout(900)
                cek(f"{nm}: bab haji ada fasal", await pg.locator(".fq-fasal-l button").count() == 3); await foto(pg, nm + "_haji", True)
                await pg.locator(".fq-fasal-l button").nth(1).click(); await pg.wait_for_timeout(1500)
                cek(f"{nm}: fasal terbuka dengan terjemah", await pg.locator(".mk-hal .mk-tr").count() > 0)
                await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(500)
                await pg.evaluate("window.__nav.go('tanyaKitab')"); await pg.wait_for_timeout(2500)
                if await pg.locator(".sj-wajib").count(): await pg.locator(".sj-wajib button").first.click(); await pg.wait_for_timeout(400)
                await foto(pg, nm + "_tanya_kosong"); cek(f"{nm}: kosong tidak luber", await luber(pg))
                await pg.locator(".tk-dock textarea").fill("Sudah wudhu lalu salaman dengan sepupu lawan jenis, batal tidak?"); await pg.locator(".tk-dock button[type=submit]").click()
                await pg.wait_for_timeout(250); await foto(pg, nm + "_tunggu"); await pg.locator(".tk-aksi").wait_for(timeout=15000); await pg.wait_for_timeout(900)
                t = await pg.locator(".tk-j").inner_text()
                cek(f"{nm}: jawaban & status", "Batal" in t and "Dibahas di kitab" in t and "STATUS" not in t and "S99" not in t)
                cek(f"{nm}: 2 rujukan", await pg.locator(".tk-dl > div").count() == 2); cek(f"{nm}: teks Arab kitab", await pg.locator(".tk-dl-isi .tk-ar, .tk-ps .tk-ar").count() == 1)
                cek(f"{nm}: sisa jatah", ("Sisa 4" if akun == "wali" else "Sisa 14") in await pg.locator(".tk-jatah").inner_text()); cek(f"{nm}: jawaban tidak luber", await luber(pg))
                await foto(pg, nm + "_jawab"); await pg.evaluate("scrollTo(0,99999)"); await pg.wait_for_timeout(300); await foto(pg, nm + "_jawab_bawah")
                await pg.locator(".tk-j .ai-teks button.tk-no, .tk-j button.tk-no").first.click(); await pg.wait_for_timeout(600); await foto(pg, nm + "_rujukan")
                await pg.locator(".tk-ps > .tk-buka" if pc else ".tk-lembar > button").last.click(); await pg.wait_for_timeout(1800); await foto(pg, nm + "_buka")
                s = await pg.evaluate("window.__nav.top && window.__nav.top.screen"); cek(f"{nm}: rujukan membuka {s}", s != "tanyaKitab")
                await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(700)
                cek(f"{nm}: percakapan tetap ada", await pg.locator(".tk-j").count() == 1)
                # AI gagal → kutipan kitab, jatah tidak berkurang
                n0 = await pg.locator(".tk-jatah").inner_text(); await pg.evaluate("window.__galat=1")
                await pg.locator(".tk-dock textarea").fill("Apa saja rukun haji?"); await pg.locator(".tk-dock button[type=submit]").click()
                await pg.locator(".tk-lokal").wait_for(timeout=15000); await pg.wait_for_timeout(700); await foto(pg, nm + "_lokal")
                cek(f"{nm}: jatah tetap saat AI gagal", n0 == await pg.locator(".tk-jatah").inner_text())
                # jatah habis
                await pg.evaluate("window.__galat=0;for(const k of Object.keys(localStorage))if(k.startsWith('mq:ai-jatah')){const v=JSON.parse(localStorage[k]);v.n=99;localStorage[k]=JSON.stringify(v)}")
                n = await pg.evaluate("window.__n"); await pg.locator(".tk-dock textarea").fill("Hukum utang piutang?"); await pg.locator(".tk-dock button[type=submit]").click(); await pg.wait_for_timeout(9000)
                cek(f"{nm}: jatah habis → tanpa AI", n == await pg.evaluate("window.__n") and await pg.locator(".tk-lokal").count() == 2)
                await pg.locator("button[aria-label='Pertanyaan saya']").click(); await pg.wait_for_timeout(600); cek(f"{nm}: riwayat", await pg.locator(".tk-riw > div").count() == 1); await foto(pg, nm + "_riwayat")
                await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
                # dari Beranda Fiqih langsung bertanya
                await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(500); await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(500)
                await pg.locator(".tja-nav button:has-text('Beranda')").click(); await pg.wait_for_timeout(400); await pg.locator(".tq-kotak textarea").fill("riba"); await pg.wait_for_timeout(400); await foto(pg, nm + "_cari")
                cek(f"{nm}: cari tetap ada hasil", await pg.locator(".fq-hasil .tq-b").count() > 0)
                await pg.locator(".tq-kotak button[type=submit]").click(); await pg.wait_for_timeout(1800); cek(f"{nm}: pertanyaan baru dari Beranda", await pg.locator(".tk-q").count() == 1)
                # soal dari bank: dijawab langsung tanpa memakai jatah AI
                await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(600); n = await pg.evaluate("window.__n || 0")
                await pg.evaluate("window.__nav.go('tanyaKitab')"); await pg.wait_for_timeout(900); await pg.locator("button[aria-label='Percakapan baru'], button[aria-label='Pertanyaan baru']").first.click(); await pg.wait_for_timeout(500)
                await pg.locator(".tq-pilih .tq-b").first.click(); await pg.locator(".tk-aksi").wait_for(timeout=15000); await pg.wait_for_timeout(500)
                cek(f"{nm}: soal bank dijawab tanpa AI", n == await pg.evaluate("window.__n || 0") and await pg.locator(".tk-dl-isi .tk-ar, .tk-ps .tk-ar").count() == 1 and await pg.locator(".tk-dl > div").count() >= 1); await foto(pg, nm + "_bank", True)
                await c.close()
            await b.close()
    finally: srv.terminate()
    print("ERR", err); print("GAGAL", gagal)
asyncio.run(main())
