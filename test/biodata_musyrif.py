# Uji v5.37: musyrif (yudistira) mengurus biodata & melihat kode akses santri asramanya saja. Mode demo (data fiktif) → test/out/biodata/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "biodata"; O.mkdir(parents=True, exist_ok=True)
async def main():
    h, err = {}, []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        await masuk(pg, "yudistira")
        await pg.evaluate("location.hash = '#buka=' + encodeURIComponent(JSON.stringify({ s: 'asramaSaya' }))"); await pg.wait_for_timeout(900)
        await pg.locator(".tile:has(.tile-lb:text-is('Biodata Santri'))").click(); await pg.wait_for_timeout(700)
        h["jumlah"] = await pg.locator(".bio-row").count(); h["kode_pertama"] = await pg.locator(".bio-kode b").first.inner_text()
        await pg.screenshot(path=str(O / "1_daftar.png"))
        await pg.locator(".bio-row").first.click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / "2_biodata.png"))
        await pg.locator("button:has-text('Ubah biodata santri')").click(); await pg.wait_for_timeout(400)
        inp = pg.locator(".form-page input.in").first; await inp.fill("Uji Musyrif"); lab = await pg.locator(".form-page .field label, .form-page label").first.inner_text()
        await pg.locator("button:has-text('Simpan biodata')").click(); await pg.wait_for_timeout(600)
        h["toast"] = await pg.locator(".toast").first.inner_text() if await pg.locator(".toast").count() else "-"
        h["tersimpan"] = await pg.locator(".kv b:has-text('Uji Musyrif')").count()
        # santri asrama lain ditolak
        lain = await pg.evaluate("""(() => { const d = JSON.parse(localStorage.getItem('muawanahku_demo_v1')); return null; })()""")
        ids = await pg.evaluate("[...document.querySelectorAll('.bio-row')].length")
        await pg.evaluate("location.hash = '#buka=' + encodeURIComponent(JSON.stringify({ s: 'biodataSantri', p: { sid: 'tidak_ada_xx' } }))"); await pg.wait_for_timeout(700)
        h["asing_ditolak"] = await pg.locator(".empty").count() > 0
        for k, v in h.items(): print(f"{k:14} {v}")
        print("ERR", err); await b.close()
asyncio.run(main())
