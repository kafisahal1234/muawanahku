# Uji v6.34: gestur tahan-banting (sentuhan "hilang" seperti di iPhone tidak meninggalkan lapisan/“3 layar”),
# penyapu lapisan yatim, dan geser kiri/kanan pindah tab seperti Instagram. Sentuhan lewat CDP.
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import URL_DIST
from _demo import masuk
async def sentuh(cdp, jenis, x=0, y=0):
    await cdp.send("Input.dispatchTouchEvent", {"type": jenis, "touchPoints": [] if jenis in ("touchEnd", "touchCancel") else [{"x": x, "y": y}]})
async def geser(cdp, x0, y0, x1, y1, n=12, jeda=0.016, akhir=True, tengah=None):
    await sentuh(cdp, "touchStart", x0, y0)
    for i in range(1, n + 1):
        await sentuh(cdp, "touchMove", x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await asyncio.sleep(jeda)
        if tengah and i == 2: await tengah()
    if akhir: await sentuh(cdp, "touchEnd")
async def main():
    gagal, err = [], []
    cek = lambda nama, ok: (print(("OK  " if ok else "GAGAL ") + nama), None if ok else gagal.append(nama))
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True, reduced_motion="no-preference")
        pg = await c.new_page(); pg.on("pageerror", lambda e: err.append(str(e))); cdp = await c.new_cdp_session(pg)
        await pg.goto(URL_DIST); await pg.wait_for_timeout(600); await masuk(pg, "kaafi"); await pg.wait_for_timeout(800)
        bersih = lambda: pg.evaluate("document.querySelectorAll('.gk-lapis,.gk-redup').length===0 && !(document.querySelector('.app>.scr').style.transform||'').replace('none','').trim() && !document.documentElement.classList.contains('tr-jalan')")
        tab = lambda: pg.evaluate("(document.querySelector('.bnav [aria-current=page] em')||{}).textContent||''")
        buka = lambda lb: pg.evaluate("lb=>[...document.querySelectorAll('.home-menu .tile')].find(t=>t.textContent.includes(lb)).click()", lb)
        # 1. sasaran sentuhan dilepas dari halaman saat menggeser (kasus iPhone) → tetap kembali & bersih
        await buka("Tahfidz"); await pg.wait_for_timeout(700)
        await pg.evaluate("document.addEventListener('touchstart',e=>{window.__sas=e.target},{capture:true,passive:true})")
        async def copot(): await pg.evaluate("(()=>{const sc=document.querySelector('.app>.scr');const e=window.__sas; window.__copot=!!(e&&sc&&sc!==e&&sc.contains(e)); if(window.__copot) e.remove()})()")
        await geser(cdp, 6, 430, 330, 430, n=14, jeda=0.02, tengah=copot); await pg.wait_for_timeout(1000)
        print("  (elemen sasaran dicopot:", await pg.evaluate("window.__copot"), ")")
        cek("sasaran dilepas saat menggeser: tetap kembali ke Beranda", await pg.locator(".home-menu").count() == 1)
        cek("… dan tidak ada lapisan tertinggal", await bersih())
        # 2. sentuhan tanpa touchend (hilang) → penjaga waktu menutup gestur, tidak ada lapisan tertinggal
        await buka("Kurikulum"); await pg.wait_for_timeout(700)
        await geser(cdp, 6, 430, 60, 430, n=5, akhir=False); await pg.wait_for_timeout(300)
        print("  dbg", await pg.evaluate("[document.querySelectorAll('.gk-lapis').length, document.querySelector('.app>.scr').style.transform, document.querySelector('.sub-h h1')?.textContent]"))
        cek("saat menggeser: layar sebelumnya terlihat", await pg.locator(".gk-lapis").count() == 1)
        await pg.wait_for_timeout(2600)
        cek("sentuhan hilang: gestur ditutup sendiri, layar kembali rapi", await bersih() and await pg.locator(".sub-h").count() >= 1)
        await sentuh(cdp, "touchEnd")
        # 3. lapisan yatim (mis. sisa transisi terputus) disapu otomatis
        await pg.evaluate("(()=>{const l=document.createElement('div');l.className='gk-lapis';document.body.appendChild(l);const r=document.createElement('i');r.className='gk-redup';document.body.appendChild(r);document.documentElement.classList.add('tr-jalan')})()")
        await pg.wait_for_timeout(1600)
        cek("lapisan yatim disapu & ketukan tidak terkunci", await bersih())
        await pg.go_back(); await pg.wait_for_timeout(900)
        # 4. geser kiri/kanan pindah tab
        t0 = await tab()
        await geser(cdp, 320, 640, 60, 645, n=10); await pg.wait_for_timeout(700)
        t1 = await tab(); cek(f"geser ke kiri: pindah ke tab berikutnya ({t0} → {t1})", t1 and t1 != t0)
        cek("… tanpa lapisan tertinggal", await bersih())
        await pg.screenshot(path="test/out/v634_tab.png")
        await geser(cdp, 60, 500, 330, 505, n=10); await pg.wait_for_timeout(700)
        cek("geser ke kanan: kembali ke Beranda", await tab() == t0)
        await geser(cdp, 320, 160, 60, 160, n=10); await pg.wait_for_timeout(700)
        cek("geser di poster Beranda: tab tidak berpindah", await tab() == t0)
        await geser(cdp, 60, 640, 330, 645, n=10); await pg.wait_for_timeout(700)
        cek("geser ke kanan di tab pertama: tetap (memantul)", await tab() == t0 and await bersih())
        await geser(cdp, 200, 700, 205, 300, n=10); await pg.wait_for_timeout(700)
        cek("geser atas-bawah: tidak pindah tab", await tab() == t0)
        # 5. buka-tutup cepat berulang tetap bersih
        for i in range(4):
            await buka("Kurikulum"); await pg.wait_for_timeout(120); await pg.go_back(); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(1500); cek("buka-tutup cepat berulang: bersih", await bersih())
        print("ERR", err, "| GAGAL", gagal); await b.close()
asyncio.run(main())
