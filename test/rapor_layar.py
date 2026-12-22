# Tangkapan layar rapor (akhir & tengah semester) + unduh PDF & Word → test/out/rapor/
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk, SEED_KEGIATAN
D = OUT / "rapor"; D.mkdir(exist_ok=True)
# v9.4: 3 prestasi untuk setiap santri (halaman 4 paling penuh)
PRESTASI = """()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}'),w=new Date(Date.now()+252e5).toISOString().slice(0,10);d.prestasi={};
Object.keys(d.santriEdit).forEach(s=>[['Musabaqah Hifdzil Qur\\'an 10 juz tingkat santri putra','Juara Harapan 1','Provinsi'],['Lomba Pidato Bahasa Arab','Juara 2','Kabupaten/Kota'],['Olimpiade IT','Peserta terbaik','Nasional']].forEach(([l,c,t],i)=>d.prestasi[s+'_'+i]={santri:s,tanggal:w,lomba:l,capaian:c,tingkat:t,penyelenggara:'Contoh',rapor:true,oleh:'x',ts:1}));localStorage.setItem(K,JSON.stringify(d))}"""
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={"width": 900, "height": 1200}, accept_downloads=True, reduced_motion="reduce")
        pg = await c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL_DIST); await pg.evaluate(SEED_KEGIATAN); await pg.evaluate(PRESTASI); await pg.goto(URL_DIST)
        await masuk(pg, "kaafi")
        await pg.click(".tiles >> text=Rapor"); await pg.wait_for_timeout(600)
        await pg.locator(".list .row").first.click(); await pg.wait_for_timeout(1200)
        for nama, seg in [("akhir", "Akhir semester"), ("tengah", "Tengah semester")]:
            await pg.click(f".seg >> text={seg}"); await pg.wait_for_timeout(800)
            ta = pg.locator("textarea.in")
            if await ta.count():
                await ta.fill("Maa syaa Allah, ananda menunjukkan kedisiplinan dan semangat luar biasa dengan pencapaian hafalan yang melampaui target serta kehadiran halaqah yang sempurna. Semoga ananda terus istiqomah dalam menjaga adab dan ibadah, serta lebih teliti lagi dalam memperlancar murajaah hafalan lamanya. Barakallahu fiik.")
                await pg.click("text=Simpan catatan"); await pg.wait_for_timeout(500)
            await pg.click("text=Perbesar"); await pg.wait_for_timeout(500)
            hal = pg.locator(".rp .rp-page")
            await pg.wait_for_timeout(2500)
            for i in range(await hal.count()): await hal.nth(i).screenshot(path=str(D / f"{nama}_{i+1}.png"))
            await pg.click("text=Muat ke layar"); await pg.wait_for_timeout(300)
            for tombol, ext in [("Unduh PDF", "pdf"), ("Unduh Word", "docx")]:
                try:
                    async with pg.expect_download(timeout=60000) as dl:
                        await pg.click(f"text={tombol}"); await pg.wait_for_timeout(400)
                        if await pg.locator("text=Tetap unduh").count(): await pg.locator("button:has-text('Tetap unduh')").click()
                    await (await dl.value).save_as(str(D / f"rapor_{nama}.{ext}"))
                except Exception as e: errs.append(f"{tombol} {nama}: {e}")
                await pg.wait_for_timeout(500); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        print("ERR", errs); await b.close()
asyncio.run(main())
