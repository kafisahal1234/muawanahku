# Uji layar: tombol 👍/👎 di Asisten AI + layar Pengetahuan AI (pimpinan) → test/out/pengetahuan/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "pengetahuan"; O.mkdir(parents=True, exist_ok=True)
MOCK = """window.__AI_MOCK = async () => { await new Promise(r => setTimeout(r, 200)); return "Santri dengan hafalan tertinggi bulan ini:\\n\\n| No | Nama | Hafalan |\\n|---|---|---|\\n| 1 | Fulan | 6 juz |\\n| 2 | Ahmad | 5,5 juz |"; };"""
async def main():
    err = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.add_init_script(MOCK); await pg.goto(URL_DIST)
        await masuk(pg, "syamsul")
        await pg.evaluate("document.querySelector('.home-menu-more')?.textContent.includes('Lihat semua')&&document.querySelector('.home-menu-more').click()"); await pg.wait_for_timeout(300); await pg.evaluate("[...document.querySelectorAll('.tile, .ai-wl')].find(x=>x.textContent.includes('Asisten AI')).click()"); await pg.wait_for_timeout(800)
        await pg.fill("textarea", "siapa hafalan tertinggi?"); await pg.click(".chat-send"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=str(O / "1_jawaban.png"))
        await pg.click("button[aria-label='Jawaban kurang tepat']"); await pg.wait_for_timeout(500)
        await pg.click("text=Datanya salah"); await pg.fill(".sheet textarea, [role=dialog] textarea", "Fulan baru 4 juz"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(O / "2_lembar_kurang.png"))
        await pg.click("text=Kirim ke tim pengelola"); await pg.wait_for_timeout(800)
        await pg.screenshot(path=str(O / "3_terkirim.png"))
        await pg.click("button[aria-label='Pengetahuan AI']"); await pg.wait_for_timeout(700)
        await pg.fill("textarea >> nth=0", "Kunjungan wali: Ahad pekan ke-2, 08.00–15.00.\nPerizinan pulang lewat menu Izin paling lambat H-2."); await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(O / "4_pengetahuan.png"))
        await pg.click("text=Simpan pengetahuan"); await pg.wait_for_timeout(600)
        await pg.click("text=Umpan balik"); await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(O / "5_umpan.png"))
        n = await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).umpanAI||{}).length")
        pk = await pg.evaluate("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).kalender.setelan||{}).pengetahuan")
        print("umpan tersimpan:", n, "| pengetahuan:", (pk or {}).get("umum", "")[:40])
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / "6_umpan_gelap.png"))
        await b.close()
    print("ERR", err)
asyncio.run(main())
