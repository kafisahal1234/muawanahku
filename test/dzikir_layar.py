# Uji menu Dzikir (v9.96: beranda menurut waktu, tab Wirid/Doa/Hadits, cari pintar, baca satu per satu, simpan, doa dari kitab),
# lanjut otomatis, mode daftar, selesai, Asmaul Husna, cari, mode gelap, layar 320.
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
        await pg.evaluate("__nav.go('semuaMenu')"); await pg.wait_for_timeout(600)
        await pg.locator('.tile:has(.tile-lb:text-is("Dzikir & Doa"))').first.click(); await pg.wait_for_timeout(1200)
        async def kembali():
            await pg.locator(".dz [aria-label=Kembali]").first.click(); await pg.wait_for_timeout(500)
        async def foto(n): await pg.screenshot(path=f"{OUT}/{n}.png")
        await foto("dz1_beranda")
        await pg.locator('.dz-wirid:has-text("Sugro Pagi")').click(); await pg.wait_for_timeout(1500); await foto("dz2_fokus")
        await pg.locator(".dz-biji").click(); await pg.wait_for_timeout(1100); print("lanjut otomatis:", await pg.locator(".dz-jalan small").inner_text())
        for j in range(20):
            if await pg.locator(".dz-biji small:has-text('dari')").count(): break
            await pg.locator(".dz-pindah[aria-label=Berikutnya]").click(); await pg.wait_for_timeout(80)
        await pg.locator(".dz-biji").click(); await pg.wait_for_timeout(300); await foto("dz3_hitung")
        await pg.locator("[aria-label='Simpan bacaan ini']").click(); await pg.wait_for_timeout(300)
        await pg.locator("[aria-label='Pengaturan tampilan']").click(); await pg.wait_for_timeout(400); await foto("dz4_atur")
        await pg.locator('.dz-sw:has-text("daftar panjang") input').check(); await pg.locator(".sheet [aria-label=Tutup]").click(); await pg.wait_for_timeout(600)
        print("daftar:", await pg.locator(".dz-item").count()); await foto("dz5_daftar")
        await pg.locator("[aria-label='Pengaturan tampilan']").click(); await pg.wait_for_timeout(400)
        await pg.locator('.dz-sw:has-text("daftar panjang") input').uncheck(); await pg.locator(".sheet [aria-label=Tutup]").click(); await pg.wait_for_timeout(500)
        await kembali(); await foto("dz6_beranda_lanjut")
        await pg.locator(".dz-pintas button:has-text('Tersimpan')").click(); await pg.wait_for_timeout(300); print("tersimpan:", await pg.locator(".dz-baris").count())
        await pg.locator('.dz-seg button:has-text("Doa")').click(); await pg.wait_for_timeout(300); print("kategori:", await pg.locator(".dz-kat").count()); await foto("dz7_doa")
        print("tab kitab:", await pg.locator('.dz-seg button:has-text("Kitab")').count())
        await pg.locator('.dz-kat:has-text("Perjalanan")').click(); await pg.wait_for_timeout(600); await foto("dz9_kitab_daftar")
        print("perjalanan:", await pg.locator(".dz-baris-t b").all_inner_texts())
        await pg.locator(".dz-baris:has-text('safar')").first.click(); await pg.wait_for_timeout(1200); await foto("dz10_kitab_baca")
        await pg.locator(".dz-buka").click(); await pg.wait_for_timeout(2500); await foto("dz11_di_kitab")
        await pg.go_back(); await pg.wait_for_timeout(700); await kembali(); await kembali()
        await pg.locator('.dz-seg button:has-text("Kalam")').click(); await pg.wait_for_timeout(300); print("kalam:", await pg.locator(".dz-kat").count()); await foto("dz21_kalam")
        await pg.locator('.dz-kat').first.click(); await pg.wait_for_timeout(500); await pg.locator(".dz-baris").first.click(); await pg.wait_for_timeout(900); await foto("dz22_kalam_baca"); await kembali(); await kembali()
        await pg.locator(".dz-cari input").focus(); await pg.wait_for_timeout(300); await foto("dz23_kata"); await pg.locator('.dz-kunci p button:has-text("kecelakaan")').click(); await pg.wait_for_timeout(300); print("kata kunci kecelakaan ->", (await pg.locator(".dz-hasil-t b").all_inner_texts())[:2])
        await pg.locator(".dz-hasil").first.click(); await pg.wait_for_timeout(900); await foto("dz24_doa_baru"); await kembali()
        await pg.locator(".dz-cari input").focus(); await pg.locator(".dz-kunci-x").click(); await pg.wait_for_timeout(300)
        await pg.locator('.dz-seg button:has-text("Hadits")').click(); await pg.wait_for_timeout(300); print("hadits:", await pg.locator(".dz-baris").count())
        for i, q in enumerate(["doa apa kalau mau tidur", "doa orang sakit", "doa hutang", "doa orang tua", "do'a mau ujian", "doa hujan", "sholat duha", "rejeki", "doa naik motor", "kesembuhan", "doa sedih banget", "xyzzy"]):
            await pg.locator(".dz-cari input").fill(q); await pg.wait_for_timeout(250)
            print("cari", q, "->", await pg.locator(".dz-hasil").count(), (await pg.locator(".dz-hasil-t b").all_inner_texts())[:5])
            if i == 0: await foto("dz18_cari")
        await pg.locator(".dz-cari input").fill("")
        await pg.locator('.dz-seg button:has-text("Wirid")').click(); await pg.wait_for_timeout(300)
        await pg.locator('.dz-wirid:has-text("Asmaul Husna")').click(); await pg.wait_for_timeout(800); print("asmaul:", await pg.locator(".dz-ah").count()); await foto("dz16_asmaul"); await kembali()
        await pg.locator(".dz-pintas button:has-text('Tasbih')").click(); await pg.wait_for_timeout(500)
        for _ in range(12): await pg.locator(".tb-bulat").click(); await pg.wait_for_timeout(40)
        await foto("dz17_tasbih"); print("tasbih:", await pg.locator(".tb-bulat b").inner_text()); await kembali()
        await pg.locator('.dz-wirid:has-text("Wirid Setelah Sholat")').click(); await pg.wait_for_timeout(600)
        total = int((await pg.locator(".dz-jalan small").inner_text()).split("/")[1])
        for j in range(400):
            if await pg.locator(".dz-usai").count(): break
            b = pg.locator(".dz-biji")
            if "beres" in await b.get_attribute("class"):
                nx = pg.locator(".dz-pindah[aria-label=Berikutnya]")
                if await nx.is_disabled(): await pg.wait_for_timeout(900); break
                await nx.click()
            else: await b.click()
            await pg.wait_for_timeout(20)
        await pg.wait_for_timeout(900); print("usai:", await pg.locator(".dz-usai").count()); await foto("dz12_usai")
        await pg.locator(".dz-usai .utama").click(); await pg.wait_for_timeout(500)
        await pg.locator("[aria-label='Ganti terang / gelap']").first.click(); await pg.wait_for_timeout(400); await foto("dz13_gelap")
        await pg.locator('.dz-seg button:has-text("Doa")').click(); await pg.set_viewport_size({"width": 1280, "height": 800}); await pg.wait_for_timeout(400); await foto("dz25_pc_gelap"); await pg.set_viewport_size({"width": 390, "height": 844}); await pg.locator('.dz-seg button:has-text("Wirid")').click(); await pg.wait_for_timeout(300)
        await pg.locator('.dz-wirid:has-text("Sugro Petang")').click(); await pg.wait_for_timeout(900); await foto("dz14_fokus_gelap")
        await pg.set_viewport_size({"width": 320, "height": 640}); await pg.wait_for_timeout(300); await foto("dz15_kecil")
        await pg.set_viewport_size({"width": 390, "height": 844}); await pg.goto(_demo.URL_DIST); await pg.wait_for_timeout(1500)
        for _ in range(12):
            if await pg.locator(".hi-tab").count(): break
            await pg.mouse.move(195, 500); await pg.mouse.wheel(0, 500); await pg.wait_for_timeout(400)
        await pg.wait_for_timeout(1200)
        for t in ["Ayat", "Doa", "Kalam"]:
            await pg.locator(f'.hi-tab button:text-is("{t}")').click(); await pg.wait_for_timeout(700); await pg.locator(".hi").screenshot(path=f"{OUT}/dz19_{t}.png")
        await pg.locator(".hi-isi:not([inert]) .hi-b.utama").click(); await pg.wait_for_timeout(3000); await foto("dz20_kitab_kalam")
        print("lebar:", await pg.evaluate("document.documentElement.scrollWidth"))
        print("galat:", errs); await br.close()
asyncio.run(main())
