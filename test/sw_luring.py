# Uji service worker (v5.41): buka sekali online, lalu buka lagi tanpa internet → aplikasi tetap tampil;
# berkas app.<hash>.js diambil dari simpanan HP (tidak diunduh ulang). Perlu server http di dist (port 8765).
import asyncio, sys
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx = await br.new_context(viewport={"width": 390, "height": 844}); pg = await ctx.new_page()
        unduh = []; pg.on("request", lambda r: unduh.append(r.url))
        await pg.goto(URL); await pg.wait_for_timeout(2500)
        # aplikasi hanya mendaftarkan SW di https; di uji lokal (http://localhost) didaftarkan manual
        await pg.evaluate("navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => true)"); await pg.wait_for_timeout(500)
        await pg.reload(timeout=15000); await pg.wait_for_timeout(1500)
        await pg.reload(timeout=15000); await pg.wait_for_timeout(2000); print("reload ok", flush=True)
        sw_app = await pg.evaluate("performance.getEntriesByType('resource').filter(e => /app\\.[0-9a-f]+\\.js/.test(e.name)).map(e => [e.transferSize, e.deliveryType || ''])")
        print("app.js dimuat ulang:", sw_app)
        # v5.60: pustaka PDF/Word berversi (?v=) disimpan di HP → tetap bisa dipakai tanpa internet
        vurl = await pg.evaluate("fetch(document.querySelector('script[src^=app]').src).then(r => r.text()).then(t => (t.match(/vendor\\/pdfkit\\.js\\?v=[0-9a-f]+/) || [''])[0])")
        print("alamat pdfkit:", vurl); await pg.evaluate(f"fetch('{vurl}').then(r => r.ok)"); await pg.wait_for_timeout(800)
        await ctx.set_offline(True); await pg.reload(timeout=15000); await pg.wait_for_timeout(2500)
        luring = await pg.evaluate(f"fetch('{vurl}').then(r => r.ok && r.headers.get('content-length') !== '0').catch(() => false)")
        print("pdfkit tanpa internet:", luring)
        if not (vurl and luring): sys.exit(1)
        ok = await pg.locator("input[autocomplete=username], .bnav").count()
        print("tampil tanpa internet:", ok > 0)
        await pg.screenshot(path="test/out/sw_luring.png"); await br.close()
        if not ok: sys.exit(1)
asyncio.run(main())
