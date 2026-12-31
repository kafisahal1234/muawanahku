# Uji v26.2 layar Video Islami: durasi, pilih ustadz, Pilihan Pondok, tidak bergeser. Harus "VIDEO LAYAR SALAH 0".
# Perlu server dist :8765. PYTHONPATH=test/pwseed python3 test/video_layar.py  → test/out/video_*.png
import asyncio, sys, json, time; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
import _demo
URL = "http://localhost:8765/index.html"; _demo.URL_DIST = URL
from _demo import masuk
S = ["buya", "qs", "sidogiri", "aisah", "uas", "hardi"]
NOW = int(time.time() * 1000)
DATA = {"item": [{"i": f"{s[:4]:x<4}video{n:02d}", "j": f"Contoh judul video {s} nomor {n} tentang adab dan ilmu", "s": s, "k": "tajwid" if s == "hardi" else ["hikmah", "ibadah", "keluarga"][n % 3], "t": NOW - (n * 6 + k) * 36e5, "d": 125 + n * 400, **({"p": 1} if n == 1 else {})} for k, s in enumerate(S) for n in range(9)]}
SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#5B7A6B"/><circle cx="160" cy="80" r="34" fill="#DCE7E0"/></svg>'
salah = []
def cek(ok, t):
    if not ok: salah.append(t); print("SALAH", t)
async def satu(br, akun, w, gelap):
    ctx = await br.new_context(viewport={"width": w, "height": 844}, service_workers="block"); pg = await ctx.new_page(); n = f"{akun}_{w}{'_gelap' if gelap else ''}"
    pg.on("pageerror", lambda e: cek(False, f"{n} {str(e)[:150]}"))
    async def yt(r): await r.fulfill(status=200, content_type="image/svg+xml", body=SVG)
    await ctx.route("**/i.ytimg.com/**", yt)
    await ctx.add_init_script(f"localStorage.setItem('mq:video',{json.dumps(json.dumps(DATA))});localStorage.setItem('mq:tema','{'gelap' if gelap else 'terang'}')")
    await pg.goto(URL); await pg.wait_for_timeout(800)
    if akun == "wali":
        await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(500)
        await pg.locator("text=Lihat semua akun demo").click(); await pg.locator(".demo-acc").nth(3).click(); await pg.wait_for_timeout(3000)
    else: await masuk(pg, akun)
    if gelap: await pg.evaluate("document.documentElement.dataset.tema='gelap'")
    await pg.evaluate("__nav.go('video')"); await pg.wait_for_selector(".vd-yt", timeout=8000); await pg.wait_for_timeout(700)
    cek(await pg.locator(".feed .vd-yt .vd-dur").count() == await pg.locator(".feed .vd-yt").count() > 0, n + " durasi tidak di semua sampul")
    cek(await pg.locator(".vd-rak-h:has-text('Pilihan Pondok')").count() == 1, n + " Pilihan Pondok tidak tampil")
    cek(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " bergeser ke samping")
    await pg.screenshot(path=str(OUT / f"video_{n}.png"))
    await pg.locator(".vd-pilih-ch button").first.click(); await pg.wait_for_selector(".vd-pch"); await pg.wait_for_timeout(500)
    cek(await pg.locator(".vd-pch button").count() == len(S) + 1, n + " jumlah channel"); await pg.screenshot(path=str(OUT / f"video_{n}_pilih.png"))
    await pg.locator(".vd-pch button", has_text="Quraish Shihab").click(); await pg.wait_for_timeout(500)
    cek(await pg.locator(".feed .vd-yt").count() == 9 and await pg.locator(".feed .vd-yt:not(:has-text('Quraish Shihab'))").count() == 0, n + " saringan ustadz")
    await pg.screenshot(path=str(OUT / f"video_{n}_ustadz.png"))
    await pg.locator(".vd-pilih-ch .x").click(); await pg.wait_for_timeout(300); cek(await pg.locator(".feed .vd-yt").count() == 16, n + " kembali ke semua channel")
    print(n, "selesai"); await ctx.close()
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); await asyncio.gather(satu(br, "syamsul", 390, False), satu(br, "wali", 390, True), satu(br, "syamsul", 1280, False)); await br.close()
    print("VIDEO LAYAR SALAH", len(salah))
asyncio.run(main())
