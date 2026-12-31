# v24.8 geser isi (src/geser_isi.js): tab digeser kiri-kanan dan berhenti tepat di tempatnya, geser dari tepi kiri = kembali satu langkah,
# menggulir atas-bawah dan bagian yang bergeser sendiri tidak terganggu. Harus "GESER SALAH 0". Server dist :8765 → test/out/geser/
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
O = OUT / "geser"; O.mkdir(parents=True, exist_ok=True); URL = "http://localhost:8765/index.html"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def usap(pg, x0, y0, x1, y1, n=8, jeda=14, akhir="touchEnd", tengah=None):
    s = pg._cdp; t = lambda x, y: [{"x": x, "y": y, "id": 1}]
    await s.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": t(x0, y0)})
    for i in range(1, n + 1): await s.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": t(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)}); await pg.wait_for_timeout(jeda)
    if tengah: await pg.wait_for_timeout(60); await pg.screenshot(path=str(O / tengah))
    await s.send("Input.dispatchTouchEvent", {"type": akhir, "touchPoints": []}); await pg.wait_for_timeout(700)
async def masuk(b, w, h, akun, tema="terang"):
    c = await b.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True)
    if akun == "tamu": await c.add_init_script("(()=>{const L=localStorage;if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname)}})()")
    await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');localStorage.setItem('mq:bekal','0')"); pg = await c.new_page(); pg._cdp = await c.new_cdp_session(pg)
    pg.on("pageerror", lambda e: cek(False, f"{akun} {w} galat {str(e)[:200]}")); await pg.goto(URL + ("?a=1" if akun == "tamu" else ""))
    if akun != "tamu":
        await pg.wait_for_selector("input[autocomplete=username]"); await pg.fill("input[autocomplete=username]", akun); await pg.fill("input[type=password]", "contoh123" if akun == "admin123" else akun + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin,.tm", timeout=20000); await pg.wait_for_timeout(4500); return c, pg
# selisih letak kartu yang tampil dari tempat seharusnya (tengah rak), harus 0
PAS = "(()=>{const r=document.querySelector('.gsr-rak'),i=[...document.querySelectorAll('.hi-tab button')].findIndex(b=>b.classList.contains('on')),a=r.getBoundingClientRect(),k=r.firstElementChild.children[i].getBoundingClientRect();return [i,Math.abs((k.left+k.right)/2-(a.left+a.right)/2),Math.round(a.height-k.height),r.scrollLeft]})()"
SISA = "[...document.querySelectorAll('.app *')].filter(e=>!e.matches('.gsr-jalur')&&/translate/.test(e.style.transform)&&e.closest('.wrap,.tjp-isi,.tm')).length+document.querySelectorAll('.gsr-klip').length"
async def hari(b, w, h, akun, tema="terang"):
    c, pg = await masuk(b, w, h, akun, tema); n = f"{akun}_{w}_{tema}"
    for _ in range(12):
        if await pg.locator(".gsr-rak").count(): break
        await pg.mouse.wheel(0, 500); await pg.wait_for_timeout(300)
    await pg.wait_for_selector(".gsr-rak", timeout=8000); await pg.evaluate("scrollTo(0,document.querySelector('.hi').getBoundingClientRect().top+scrollY-90)"); await pg.wait_for_timeout(500)
    b0 = await pg.locator(".gsr-rak").bounding_box(); y = min(b0["y"] + 60, h - 170); a, z = w * .8, w * .25
    async def U(x0, x1, **k):  # letak kartu dihitung lagi tiap usapan: halaman bisa bergerak saat isi di bawahnya selesai dimuat
        q = await pg.locator(".gsr-rak").bounding_box(); await usap(pg, x0, q["y"] + 60, x1, q["y"] + 62, **k)
    async def harap(i, apa): r = await pg.evaluate(PAS); cek(r[0] == i and r[1] < .5 and r[2] == 0 and r[3] == 0, f"{n} {apa} {r}")
    await harap(0, "awal"); await pg.screenshot(path=str(O / f"{n}_ayat.png")); await U(a, z, tengah=f"{n}_tengah.png"); await harap(1, "ke Doa"); await pg.screenshot(path=str(O / f"{n}_doa.png"))
    await U(a, a - 40, jeda=40); await harap(1, "geser pendek balik")
    await U(a, z); await harap(2, "ke Kalam"); await U(a, z); await harap(2, "ujung memantul"); y = (await pg.locator(".gsr-rak").bounding_box())["y"] + 60; await U(z, a); await harap(1, "balik ke Doa")
    await U(a, z, akhir="touchCancel"); await harap(1, "dibatalkan sistem"); s0 = await pg.evaluate("scrollY"); await usap(pg, a, y, a - 20, y + 180); cek(await pg.evaluate("scrollY") < s0 - 60, f"{n} gulir atas-bawah tertahan"); await harap(1, "sesudah menggulir")
    await pg.set_viewport_size({"width": h, "height": w}); await pg.wait_for_timeout(700); r = await pg.evaluate(PAS); cek(r[1] < .5 and r[2] == 0, f"{n} layar diputar {r}"); await pg.set_viewport_size({"width": w, "height": h}); await pg.wait_for_timeout(700); await harap(1, "diputar kembali")
    for i in (0, 2, 0, 1): await pg.locator(".hi-tab button").nth(i).click(); await pg.wait_for_timeout(120)
    await pg.wait_for_timeout(700); await harap(1, "ketuk cepat"); cek(await pg.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"{n} meluber"); await c.close(); print("selesai", n)
async def tab(b, w, h, tema="terang"):
    c, pg = await masuk(b, w, h, "syamsul", tema); n = f"tab_{w}_{tema}"; a, z = w * .78, w * .24; sid = await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).santriEdit||{})[0]")
    on = lambda s: pg.evaluate("s=>{const b=[...document.querySelector(s).querySelectorAll('button')];return b.findIndex(x=>x.classList.contains('on')||x.getAttribute('aria-selected')==='true')}", s)
    for layar, p, s, y in [("infaqKabar", {}, ".sub-h .seg", 330), ("santri", {"sid": sid}, ".sub-h .seg", 420), ("quranTajwid", {}, ".tjp-tab", 420), ("quran", {}, ".qr-seg", 420), ("dzikir", {}, ".dz-seg", 600), ("maktabah", {}, ".mk-seg", 480), ("fiqih", {}, ".tja-nav", 100)]:
        await pg.evaluate("([l,p])=>__nav.go(l,p)", [layar, p]); await pg.wait_for_timeout(1600)
        if not await pg.locator(s).count(): cek(False, f"{n} {layar} tab {s} tidak ada"); await pg.screenshot(path=str(O / f"{n}_{layar}_hilang.png")); await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(500); continue
        i = await on(s); await usap(pg, a, y, z, y, tengah=f"{n}_{layar}.png"); j = await on(s); cek(j == i + 1, f"{n} {layar} geser kiri {i}→{j}"); cek(await pg.evaluate(SISA) == 0, f"{n} {layar} ada sisa geseran"); await usap(pg, z, y, a, y); j2 = await on(s); cek(j2 == j - 1, f"{n} {layar} geser kanan {j}→{j2}")
        cek(await pg.evaluate("__nav.top&&__nav.top.screen") == layar, f"{n} {layar} pindah layar"); cek(await pg.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"{n} {layar} meluber"); await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(500)
    # tepi kiri = kembali tepat satu langkah
    await pg.evaluate("__nav.go('akunLainnya')"); await pg.wait_for_timeout(400); await pg.evaluate("__nav.go('penyimpanan')"); await pg.wait_for_timeout(1200)
    await usap(pg, 5, 400, 40, 402, jeda=30); cek(await pg.evaluate("__nav.top.screen") == "penyimpanan", f"{n} tepi pendek"); await usap(pg, 5, 400, 170, 410, tengah=f"{n}_tepi.png"); cek(await pg.evaluate("__nav.depth") == 1, f"{n} tepi bukan satu langkah {await pg.evaluate('__nav.depth')}")
    cek(await pg.evaluate("getComputedStyle(document.querySelector('.gsr-panah')).opacity") == "0", f"{n} panah tertinggal"); await usap(pg, 5, 400, 170, 410); cek(await pg.evaluate("__nav.depth") == 0, f"{n} tepi kedua"); await usap(pg, 5, 400, 170, 410); cek(await pg.evaluate("__nav.depth") == 0 and await pg.locator(".ubin").count() > 0, f"{n} Beranda tidak berubah")
    await usap(pg, a, 330, z, 330); cek(await pg.locator(".bnav button").first.evaluate("e=>e.classList.contains('on')"), f"{n} tab bawah utama ikut tergeser")
    await c.close(); print("selesai", n)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); await asyncio.gather(hari(b, 390, 844, "tamu"), hari(b, 390, 844, "syamsul", "gelap")); await asyncio.gather(hari(b, 820, 1180, "syamsul"), hari(b, 360, 740, "tamu", "gelap")); await asyncio.gather(tab(b, 390, 844), tab(b, 820, 1180, "gelap")); await b.close()
    print("GESER SALAH", len(SALAH)); sys.exit(1 if SALAH else 0)
if __name__ == "__main__": asyncio.run(main())
