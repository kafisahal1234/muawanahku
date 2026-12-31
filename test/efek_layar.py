# Uji: geser untuk membuang notifikasi & jawaban tersimpan (+ Urungkan), dialog Al-Qur'an jadi panel bawah, kepala layar tetap di atas.
# Perlu server: python3 -m http.server 8765 -d dist. Hasil yang diharapkan: ERR []
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
import _jalur; _jalur.URL_DIST = "http://localhost:8765/index.html"
from _demo import masuk
NOTIF = "() => { const t = Date.now(); window.__KOTAK_UJI = [1, 2, 3].map(i => ({ t: t - i * 60e3, k: 'uji' + i, c: 'info', j: 'Pengumuman contoh ' + i, i: 'Isi pengumuman contoh.' })); }"
async def geser(cdp, pg, kotak, dx):
    y = kotak["y"] + kotak["height"] / 2; x = kotak["x"] + kotak["width"] * .8
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    for i in range(1, 11): await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + dx * i / 10, "y": y}]}); await pg.wait_for_timeout(16)
    if dx < -150: await pg.screenshot(path=str(_jalur.OUT / f"efek_geser_{geser.n}.png")); geser.n += 1
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); await pg.wait_for_timeout(500)
geser.n = 1
async def main():
    err = []
    def cek(nama, ok): print(("ok  " if ok else "SALAH ") + nama); ok or err.append(nama)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tema in ("terang", "gelap"):
            c = await b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, device_scale_factor=2); await c.add_init_script("localStorage.setItem('mq:adzan','0')"); pg = await c.new_page(); cdp = await c.new_cdp_session(pg)
            pg.on("pageerror", lambda e: err.append(str(e)))
            await pg.goto(_jalur.URL_DIST); await pg.wait_for_timeout(500); await masuk(pg, "kaafi"); await pg.evaluate("t => document.documentElement.dataset.tema = t", tema)
            go = lambda n, q="{}": pg.evaluate(f"window.__nav.go('{n}', {q})")
            await pg.evaluate(NOTIF); await go("kotakNotif"); await pg.wait_for_timeout(900); r = pg.locator(".kt-row")
            cek("3 notifikasi", await r.count() == 3)
            await geser(cdp, pg, await r.nth(0).bounding_box(), -60); cek("geser sedikit tidak membuang", await r.count() == 3)
            await geser(cdp, pg, await r.nth(0).bounding_box(), -220); cek("geser jauh membuang", await r.count() == 2)
            await pg.locator(".t-urung").click(); await pg.wait_for_timeout(400); cek("Urungkan mengembalikan", await r.count() == 3)
            await r.nth(1).tap(); await pg.wait_for_timeout(600); cek("ketuk tetap membuka", await pg.evaluate("window.__nav.top.screen") == "notifRinci")
            await go("quran"); await pg.wait_for_timeout(1500); await pg.locator(".qr-row").nth(1).tap(); await pg.wait_for_timeout(700)
            cek("panel bawah Al-Qur'an", await pg.locator(".sheet .qr-dlg").count() == 1); await pg.screenshot(path=str(_jalur.OUT / f"efek_quran_{tema}.png"))
            await pg.locator(".sheet .qr-b1").tap(); await pg.wait_for_timeout(2500); cek("tombol Buka jalan", await pg.evaluate("window.__nav.top.screen") == "quranHalaman")
            if tema == "terang":
                await pg.locator(".qr-pos").tap(); await pg.wait_for_timeout(700); await pg.screenshot(path=str(_jalur.OUT / "efek_pergi.png")); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500); cek("Esc menutup panel", await pg.locator(".sheet").count() == 0)
                for n in ("setorList", "tahsinList", "progres", "santriAdmin", "kotakNotif", "maktabah", "rekap", "dokumen"):
                    await go(n); await pg.wait_for_timeout(700)
                    a = await pg.evaluate("() => { const h = document.querySelector('.scr .sub-h,.scr .tja-top,.scr .mk-top'); if (!h) return null; const g = [document.querySelector('.app'), document.scrollingElement].find(e => { const y = e.scrollTop; e.scrollTop = 600; return e.scrollTop > y }); return [Math.round(h.getBoundingClientRect().top), !!g] }")
                    cek(f"kepala tetap di atas: {n} {a}", bool(a) and a[0] == 0)
            await c.close()
        c = await b.new_context(viewport={"width": 1280, "height": 800}); await c.add_init_script("localStorage.setItem('mq:adzan','0')"); pg = await c.new_page(); await pg.goto(_jalur.URL_DIST); await pg.wait_for_timeout(500); await masuk(pg, "kaafi")
        await pg.evaluate("window.__nav.go('quran')"); await pg.wait_for_timeout(1500); await pg.locator(".qr-row").nth(1).click(); await pg.wait_for_timeout(700); await pg.screenshot(path=str(_jalur.OUT / "efek_pc.png"))
        await b.close()
    print("ERR", err)
asyncio.run(main())
