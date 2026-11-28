# Uji: lonceng → rincian notifikasi (milad, izin, halaqah, pengumuman) + buka dari notifikasi HP (#notif=) → test/out/notif/
import asyncio, sys, json, urllib.parse; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk, SEED_KEGIATAN
O = OUT / "notif"; O.mkdir(parents=True, exist_ok=True)
async def main():
    err = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.clock.set_fixed_time("2026-09-04T10:30:00+07:00")
        await pg.goto(URL_DIST); await pg.evaluate(SEED_KEGIATAN); await masuk(pg, "syamsul")
        iz = await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).izin||{})[0]||'x'")
        now = 1788492600000
        items = [{"k": "ml:t001:2026-09-04", "j": "🎉 Hari ini milad Ibrahim Saputra", "i": "Kelas 8, Asrama Sultan Hasanudin. Barakallahu fii umrik.", "c": "info", "t": now - 60e3, "b": ""},
                 {"k": f"izs:{iz}", "j": "Santri izin keluar", "i": "Izin pulang hari ini.", "c": "izin", "t": now - 3600e3, "b": json.dumps({"s": "izinView", "p": {"id": iz}})},
                 {"k": "hq:h1:2026-09-04:Dhuha", "j": "Halaqah Dhuha · 08.45", "i": "Bismillah, saatnya halaqah Dhuha.", "c": "kbm", "t": now - 7200e3, "b": json.dumps({"s": "absenHalaqah", "p": {}})},
                 {"k": "mg5:syamsul:2026-09-04", "j": "5 hari lagi milad Ust. Syamsul", "i": "Siapkan doa dan ucapan terbaik.", "c": "info", "t": now - 90000e3, "b": ""}]
        await pg.evaluate("x => { window.__KOTAK_UJI = x; }", items)
        await pg.evaluate("[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')&&/otifikasi/.test(x.getAttribute('aria-label')))?.click()"); await pg.wait_for_timeout(800)
        await pg.screenshot(path=str(O / "1_lonceng.png"))
        rows = pg.locator(".kt-row")
        for i, nm in enumerate(["2_milad", "3_izin", "4_halaqah", "5_milad_ustadz"]):
            await rows.nth(i).click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / f"{nm}.png")); await pg.go_back(); await pg.wait_for_timeout(500)
        # dibuka dari notifikasi HP (aplikasi baru dibuka)
        await pg.goto(URL_DIST + "#notif=" + urllib.parse.quote(json.dumps(items[0]))); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=str(O / "6_dari_hp.png"))
        print("judul layar:", await pg.evaluate("document.querySelector('.nr-kepala h2')?.textContent"))
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / "7_gelap.png"))
        await b.close()
    print("ERR", err)
asyncio.run(main())
