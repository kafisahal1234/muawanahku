# Uji menu Dzikir (v5.38, tampilan v6.14 gaya NU Online: tab Wirid/Doa/Hadits, kartu bernomor): Al-Ma'tsurat, baca + hitung,
# Asmaul Husna, Tasbih, kategori doa → satu doa (Sebelumnya/Berikutnya), Hadits, cari, mode gelap.
# Mode demo (data fiktif), tidak menulis ke Firebase. Perlu server http di dist (fetch dzikir.json): python3 -m http.server 8765 -d dist
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
import _demo
_demo.URL_DIST = "http://localhost:8765/index.html"
from _jalur import OUT
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); pg = await br.new_page(viewport={"width": 390, "height": 844}, has_touch=True); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.goto(_demo.URL_DIST); await pg.wait_for_timeout(400); await _demo.masuk(pg, "syamsul")
        await pg.evaluate("window.__go && 0"); 
        await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(600)
        await pg.locator('.tile:has(.tile-lb:text-is("Dzikir & Doa"))').first.click(); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f"{OUT}/dz1_menu.png")
        await pg.locator('.dz-kartu:has-text("Sugro Pagi")').click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"{OUT}/dz3_baca.png")
        await pg.locator(".dz-hitung").first.click(); await pg.wait_for_timeout(200)
        b = pg.locator(".dz-item").nth(6); await b.scroll_into_view_if_needed()
        for _ in range(2): await b.locator(".dz-hitung").click(); await pg.wait_for_timeout(120)
        await pg.screenshot(path=f"{OUT}/dz4_hitung.png")
        print("prog:", await pg.locator(".dz-prog small").inner_text())
        await pg.locator("[aria-label='Pengaturan tampilan']").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=f"{OUT}/dz5_atur.png")
        await pg.locator(".sheet [aria-label=Tutup]").click(); await pg.wait_for_timeout(300)
        await pg.locator(".dz-selesai").click(); await pg.wait_for_timeout(500)
        await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=f"{OUT}/dz6_cek.png")
        print("cek:", await pg.locator(".dz-kartu-kini").all_inner_texts())
        await pg.locator('.dz-kartu:has-text("Asmaul Husna")').click(); await pg.wait_for_timeout(800); await pg.screenshot(path=f"{OUT}/dz7_asmaul.png")
        print("asmaul:", await pg.locator(".dz-ah").count())
        await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(500)
        await pg.locator('.dz-kartu:has-text("Wirid Setelah Sholat")').click(); await pg.wait_for_timeout(800); await pg.screenshot(path=f"{OUT}/dz8_sholat.png")
        await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(500)
        await pg.locator('.dz-kartu:has-text("Tasbih Digital")').click(); await pg.wait_for_timeout(600)
        for _ in range(5): await pg.locator(".tb-bulat").click(); await pg.wait_for_timeout(60)
        await pg.locator("[aria-label='Ganti terang / gelap']").click(); await pg.wait_for_timeout(300); await pg.screenshot(path=f"{OUT}/dz11_tasbih_gelap.png")
        await pg.locator("[aria-label='Ganti terang / gelap']").click(); await pg.wait_for_timeout(300)
        await pg.locator(".tb-opsi button").first.click(); await pg.wait_for_timeout(200)
        print("opsi:", await pg.locator(".tb-opsi").inner_text())
        await pg.screenshot(path=f"{OUT}/dz9_tasbih.png"); print("tasbih:", await pg.locator(".tb-bulat b").inner_text())
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(500)
        await pg.locator('.dz-seg button:has-text("Doa")').click(); await pg.wait_for_timeout(300); await pg.screenshot(path=f"{OUT}/dz10_doa_gelap.png")
        await pg.locator('.dz-kartu:has-text("Doa Keseharian")').click(); await pg.wait_for_timeout(600); await pg.screenshot(path=f"{OUT}/dz12_kategori.png")
        await pg.locator(".dz-baris").first.click(); await pg.wait_for_timeout(500)
        await pg.locator(".dz-pager button:has-text('Berikutnya')").click(); await pg.wait_for_timeout(300)
        print("satu doa:", await pg.locator(".dz-satu-h h2").inner_text(), await pg.locator(".dz-pager span").inner_text()); await pg.screenshot(path=f"{OUT}/dz13_satu.png")
        await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(400); await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(400)
        await pg.locator('.dz-seg button:has-text("Hadits")').click(); await pg.wait_for_timeout(300); print("hadits:", await pg.locator(".dz-baris").count())
        await pg.locator(".dz-cari input").fill("makan"); await pg.wait_for_timeout(300); print("cari makan:", await pg.locator(".dz-baris").count()); await pg.screenshot(path=f"{OUT}/dz14_cari.png")
        print("galat:", errs); await br.close()
asyncio.run(main())
