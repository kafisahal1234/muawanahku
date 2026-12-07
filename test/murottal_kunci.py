# Uji v6.17: tombol Putar/Jeda layar kunci (Media Session) selalu bekerja; setelah aplikasi dimuat ulang tetap bisa lanjut.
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
        st = "() => { const a = window.__murottal.audio(); return {main: window.__murottal.M.main, s: window.__murottal.M.s, a: window.__murottal.M.a, paused: a ? a.paused : null, meta: navigator.mediaSession.metadata ? navigator.mediaSession.metadata.title : null, state: navigator.mediaSession.playbackState} }"
        await pg.evaluate("window.__murottal.putar(36, 1)"); await pg.wait_for_timeout(2500); print("1 putar        :", await pg.evaluate(st))
        await pg.evaluate("window.__h.pause()"); await pg.wait_for_timeout(800); print("2 jeda (kunci) :", await pg.evaluate(st))
        await pg.evaluate("window.__h.play()"); await pg.wait_for_timeout(1500); print("3 putar (kunci):", await pg.evaluate(st))
        await pg.evaluate("window.__h.pause()"); await pg.wait_for_timeout(500)
        print("   pos tersimpan:", await pg.evaluate("localStorage.getItem('mq:murottal-pos')"))
        await pg.reload(); await pg.wait_for_timeout(3500)
        print("4 setelah muat ulang, tombol ada:", await pg.evaluate("typeof (window.__h||{}).play"))
        await pg.evaluate("window.__h.play()"); await pg.wait_for_timeout(2500); print("5 putar (kunci) setelah muat ulang:", await pg.evaluate(st))
        await pg.evaluate("window.__murottal.berhenti()"); await pg.wait_for_timeout(500); print("6 berhenti     :", await pg.evaluate(st))
        await b.close(); print("ERR", err)
asyncio.run(main())
