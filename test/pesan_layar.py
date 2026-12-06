# Uji Pesan (DM, hanya tulisan) + balas cerita: kaafi kirim ke syamsul; syamsul lihat lencana, buka, balas; balas story kaafi;
# kaafi lihat "Dilihat" & balasan story; batalkan kirim. Mode demo (data fiktif) → test/out/pesan/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "pesan"; O.mkdir(parents=True, exist_ok=True)
async def main():
    h, err = {}, []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        await pg.evaluate("""(() => { const k='muawanahku_demo_v1', d=JSON.parse(localStorage.getItem(k)); const c=document.createElement('canvas'); c.width=360; c.height=640; const g=c.getContext('2d'); g.fillStyle='#2E7D5B'; g.fillRect(0,0,360,640); g.fillStyle='#fff'; g.font='bold 30px sans-serif'; g.fillText('Kegiatan pagi', 70, 320);
          const t=Date.now(); d.story={stA:{oleh:'kaafi',foto:c.toDataURL('image/jpeg',.7),teks:'Murojaah pagi',untuk:'semua',ts:t-3600e3,exp:t+20*3600e3}}; d.storyLihat={}; d.dm={}; localStorage.setItem(k, JSON.stringify(d)); })()""")
        # 1) kaafi → syamsul lewat Pesan baru
        await masuk(pg, "kaafi"); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(700)
        await pg.locator(".ig-top [aria-label='Pesan']").click(); await pg.wait_for_timeout(500); await pg.screenshot(path=str(O / "1_kosong.png"))
        await pg.locator("[aria-label='Pesan baru']").click(); await pg.wait_for_timeout(400)
        await pg.locator(".dm-ke input").fill("syam"); await pg.wait_for_timeout(300); await pg.locator(".dm-row").first.click(); await pg.wait_for_timeout(500)
        await pg.locator(".dm-in textarea").fill("Assalamu'alaikum ustadz, jadwal halaqah besok tetap?"); await pg.locator(".dm-kirim").click(); await pg.wait_for_timeout(400)
        await pg.locator(".dm-in textarea").fill("Jazakallah khairan"); await pg.locator(".dm-kirim").click(); await pg.wait_for_timeout(400)
        h["status_kirim"] = await pg.locator(".dm-status").inner_text(); await pg.screenshot(path=str(O / "2_obrolan_kaafi.png"))
        await pg.wait_for_timeout(1500)
        # 2) syamsul: lencana, buka, balas, lalu balas story kaafi
        await masuk(pg, "syamsul"); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(700)
        h["lencana"] = await pg.locator(".ig-dm-n").inner_text() if await pg.locator(".ig-dm-n").count() else "-"
        await pg.locator(".ig-top [aria-label='Pesan']").click(); await pg.wait_for_timeout(500); h["daftar_baru"] = await pg.locator(".dm-row.baru").count(); await pg.screenshot(path=str(O / "3_daftar_syamsul.png"))
        await pg.locator(".dm-row").first.click(); await pg.wait_for_timeout(600)
        await pg.locator(".dm-in textarea").fill("Wa'alaikumussalam, tetap insyaAllah."); await pg.locator(".dm-kirim").click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=str(O / "4_obrolan_syamsul.png"))
        await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(300); await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(500)
        await pg.locator(".sb-it").filter(has_text="Kaafi").first.click(); await pg.wait_for_timeout(700)
        await pg.locator(".sv-balas input").fill("MasyaAllah, semangat ustadz"); await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / "5_balas_story.png"))
        await pg.locator(".sv-balas button").click(); await pg.wait_for_timeout(900)
        h["toast"] = await pg.locator(".toast").first.inner_text() if await pg.locator(".toast").count() else "-"
        await pg.wait_for_timeout(1500)
        # 3) kaafi: Dilihat + balasan story, batalkan kirim
        await masuk(pg, "kaafi"); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(700)
        h["lencana_kaafi"] = await pg.locator(".ig-dm-n").inner_text() if await pg.locator(".ig-dm-n").count() else "-"
        await pg.locator(".ig-top [aria-label='Pesan']").click(); await pg.wait_for_timeout(500); h["cuplikan"] = await pg.locator(".dm-row .dm-cuplik").first.inner_text()
        await pg.locator(".dm-row").first.click(); await pg.wait_for_timeout(700)
        h["ada_story"] = await pg.locator(".dm-story img").count(); h["jml_pesan"] = await pg.locator(".dm-gel").count()
        await pg.screenshot(path=str(O / "6_obrolan_kaafi_story.png"))
        await pg.locator(".dm-msg.saya .dm-gel").first.click(button="right"); await pg.wait_for_timeout(300)
        await pg.locator(".dm-aksi-menu button:has-text('Batalkan kirim')").click(); await pg.wait_for_timeout(300)
        await pg.locator(".dialog button:has-text('Batalkan kirim')").click(); await pg.wait_for_timeout(500); h["setelah_batal"] = await pg.locator(".dm-gel").count()
        for k, v in h.items(): print(f"{k:16} {v}")
        print("ERR", err); await b.close()
asyncio.run(main())
