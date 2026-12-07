# Uji v6.17: unduh Juz 30 (suara tiruan) → tanpa internet: putar, jeda & lanjut dari tombol layar kunci, juga setelah aplikasi dimuat ulang.
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
URL = "http://localhost:8765/"
MP3 = open("/tmp/nada.mp3", "rb").read()
TANGKAP = """window.__h = {}; const _sa = navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
navigator.mediaSession.setActionHandler = (k, f) => { window.__h[k] = f; try { _sa(k, f); } catch (e) {} };"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); ctx = await b.new_context(viewport={"width": 390, "height": 844}); err = []
        await ctx.add_init_script(TANGKAP)
        await ctx.route("**/everyayah.com/**", lambda r: r.fulfill(status=200, body=MP3, headers={"content-type": "audio/mpeg", "access-control-allow-origin": "*"}))
        await ctx.route("**/api.quran.com/**", lambda r: r.abort()); await ctx.route("**/api.qurancdn.com/**", lambda r: r.abort())
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.setItem('mk_user', JSON.stringify({kind:'tamu',id:'tamu'})); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(3500)
        await pg.locator(".pintas-b").first.click(); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelector('.qr-top .qr-ib[aria-label*=Pengaturan]') && document.querySelector('.qr-top .qr-ib[aria-label*=Pengaturan]').click()"); await pg.wait_for_timeout(800)
        await pg.locator(".qr-atur-tap", has_text="Unduh suara").click(); await pg.wait_for_timeout(1500)
        await pg.locator("button[aria-label='Unduh suara Juz 30']").click()
        for i in range(90):
            await pg.wait_for_timeout(1000)
            if await pg.locator("button[aria-label='Hapus suara Juz 30']").count(): break
        print("Juz 30 terunduh:", await pg.locator("button[aria-label='Hapus suara Juz 30']").count() == 1)
        await ctx.set_offline(True)
        st = "() => { const a = window.__murottal.audio(); return {main: window.__murottal.M.main, mode: window.__murottal.M.mode, s: window.__murottal.M.s, a: window.__murottal.M.a, paused: a ? a.paused : null, state: navigator.mediaSession.playbackState} }"
        await pg.evaluate("window.__murottal.putar(112, 1)"); await pg.wait_for_timeout(2500); print("1 luring putar  :", await pg.evaluate(st))
        await pg.evaluate("window.__h.pause()"); await pg.wait_for_timeout(600); print("2 jeda (kunci)  :", await pg.evaluate(st))
        await pg.evaluate("window.__h.play()"); await pg.wait_for_timeout(1500); print("3 putar (kunci) :", await pg.evaluate(st))
        await pg.evaluate("window.__h.nexttrack()"); await pg.wait_for_timeout(1500); print("4 maju (kunci)  :", await pg.evaluate(st))
        await pg.evaluate("window.__h.pause()"); await pg.wait_for_timeout(400)
        await ctx.set_offline(False); await pg.reload(); await pg.wait_for_timeout(4000); await ctx.set_offline(True)  # SW hanya di https; muat ulang butuh server lokal
        await pg.evaluate("window.__h.play()"); await pg.wait_for_timeout(2500); print("5 luring, muat ulang, putar (kunci):", await pg.evaluate(st))
        await b.close(); print("ERR", err)
asyncio.run(main())
