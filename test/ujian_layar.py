# Uji Nilai Mid/Semester: semua hafalan masuk (juz sedang dihafal ikut; Juz 29/30 per surah utuh, urut mushaf),
# nilai mid hanya hafalan sampai tanggal mid. Mode demo, data fiktif.
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}); err = []; pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        # semua santri contoh dibuat masih di Juz 30: setoran 60 baris (10 Sep, sebelum mid) lalu 120 baris (15 Nov, sesudah mid)
        await pg.evaluate("""(() => { const k='muawanahku_demo_v1', d=JSON.parse(localStorage.getItem(k)); d.setoran={}; d.dataAwal={};
          const ids=[...new Set([...Object.keys(d.santriEdit||{}), ...Object.values(d.absenHalaqah||{}).map(x=>x.santri).filter(Boolean)])];
          for (const id of ids) { d.dataAwal[id]={selesai:[],aktif:30,baris:0};
            d.setoran['a'+id]={santri:id,jenis:'ziyadah',tanggal:'2026-09-10',juz:30,sebelum:0,sesudah:60,baris:60,salah:0,nilai:100,lulus:true,guru:'kaafi',ts:1};
            d.setoran['b'+id]={santri:id,jenis:'ziyadah',tanggal:'2026-11-15',juz:30,sebelum:60,sesudah:120,baris:60,salah:0,nilai:100,lulus:true,guru:'kaafi',ts:2}; }
          localStorage.setItem(k, JSON.stringify(d)); return ids.length; })()""")
        await masuk(pg, "kaafi"); await pg.wait_for_timeout(600)
        await pg.locator(".tile:has(.tile-lb:text-is('Tahfidz'))").first.click(); await pg.wait_for_timeout(500)
        await pg.locator(".tile:has(.tile-lb:text-is('Nilai Mid/Smt'))").first.click(); await pg.wait_for_timeout(600)
        mid = await pg.locator(".row small").all_inner_texts(); await pg.screenshot(path=str(OUT / "ujian_mid.png"))
        await pg.locator(".seg button:has-text('Akhir semester')").click(); await pg.wait_for_timeout(400)
        smt = await pg.locator(".row small").all_inner_texts(); await pg.screenshot(path=str(OUT / "ujian_smt.png"))
        await pg.locator(".row").first.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=str(OUT / "ujian_isi.png"), full_page=True)
        isi = await pg.locator(".tbl tbody td:first-child").all_inner_texts()
        print("MID", mid[:6]); print("SMT", smt[:6]); print("ISI", isi[:12]); print("ERR", err); await b.close()
asyncio.run(main())
