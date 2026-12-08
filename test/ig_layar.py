# Uji Kabar gaya IG: komentar lembar bawah, selengkapnya, poster Arab, tombol tengah tidak bergeser → test/out/ig/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "ig"; O.mkdir(parents=True, exist_ok=True)
SEED = """(() => { const k='muawanahku_demo_v1', d=JSON.parse(localStorage.getItem(k)||'{}'), s=Object.keys(d.santriEdit||{});
 const t=Date.parse('2026-12-04T09:00:00+07:00'); d.setoran=d.setoran||{}; d.pengumuman=d.pengumuman||{};
 const c=document.createElement('canvas'); c.width=400; c.height=500; const g=c.getContext('2d'); const gr=g.createLinearGradient(0,0,0,500); gr.addColorStop(0,'#cfe3ec'); gr.addColorStop(1,'#9cc3cf'); g.fillStyle=gr; g.fillRect(0,0,400,500);
 g.fillStyle='#e9c8a8'; g.beginPath(); g.arc(200,190,82,0,7); g.fill(); g.fillStyle='#222'; g.fillRect(118,92,164,58); g.fillStyle='#f4f1e6'; g.beginPath(); g.moveTo(40,500); g.quadraticCurveTo(60,300,200,290); g.quadraticCurveTo(340,300,360,500); g.fill();
 d.profil=d.profil||{}; d.profil['s_'+s[0]]={foto:c.toDataURL('image/jpeg',.8)}; d.profil['s_'+s[1]]={foto:c.toDataURL('image/jpeg',.8)};
 d.santriEdit[s[0]]={...d.santriEdit[s[0]],ayah:'Ahmad Fauzi Contoh'};
 d.setoran.tUji={santri:s[0],jenis:'tasmi',tanggal:'2026-12-04',juz:30,salah:1,nilai:95,lulus:true,penguji:'Ust. Contoh',catatan:'Bacaan lancar dan tartil',guru:'kaafi',ts:t};
 d.setoran.zUji={santri:s[1],jenis:'ziyadah',tanggal:'2026-12-04',juz:29,sebelum:290,sesudah:300,baris:10,salah:0,nilai:100,lulus:true,guru:'kaafi',ts:t+60e3};
 for(let i=1;i<=4;i++) d.pengumuman['pLama'+i]={judul:'Pengumuman contoh '+i,isi:'Isi pengumuman contoh.',kategori:'kegiatan',ts:t-i*20*3600e3,oleh:'syamsul'};
 d.pengumuman.pUji={judul:'Libur akhir semester mulai 20 Desember',isi:'Santri dijemput wali pada 20 Desember pukul 08.00.',kategori:'resmi',ts:t+120e3,oleh:'syamsul'};
 localStorage.setItem(k,JSON.stringify(d)); })()"""
async def main():
    err, h = [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg.on("pageerror", lambda e: err.append(str(e)))
        await pg.clock.install(time="2026-12-04T10:00:00+07:00"); await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000); await pg.evaluate(SEED)
        await masuk(pg, "kaafi"); fab = pg.locator(".bnav .fab"); b0 = await fab.bounding_box()
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(120); b1 = await fab.bounding_box(); await pg.wait_for_timeout(600); b2 = await fab.bounding_box()
        h["jml_post"] = await pg.locator(".ig-post").count(); h["judul"] = await pg.evaluate("[...document.querySelectorAll('.ig-cap')].map(x=>x.textContent.slice(18,50))"); print(h, flush=True)
        h["fab_x"] = [round(b0["x"]), round(b1["x"]), round(b2["x"])]
        for i in range(3):
            el = pg.locator(".ig-post").nth(i); await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(200); await el.screenshot(path=str(O / f"post_{i}.png"))
        await pg.locator(".ig-post").first.locator(".ig-more").click(); await pg.wait_for_timeout(200); await pg.locator(".ig-post").first.screenshot(path=str(O / "selengkapnya.png"))
        await pg.locator(".ig-post").first.locator(".ig-ib[aria-label^=Komentar]").click(); await pg.wait_for_timeout(500)
        await pg.locator(".ig-ks-in input").fill("Barakallahu fiik"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(500)
        await pg.locator(".ig-ks-in input").fill("lihat www.contoh.com"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(400)
        h["komen"] = await pg.locator(".ig-km").count(); await pg.screenshot(path=str(O / "komen.png"))
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        # ketuk dua kali poster = Barakallah
        await pg.locator(".ig-post").first.locator(".ig-media").dblclick(); await pg.wait_for_timeout(600)
        h["suka"] = await pg.locator(".ig-post").first.locator(".ig-likes").count()
        # wali: komentar dari Beranda (linimasa IG)
        await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
        await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(4000)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(600)
        # pakai posting pengumuman uji (urutan posting bisa bergeser: mis. pengingat Al-Kahfi pada hari Jumat)
        await pg.wait_for_selector(".ig-post[data-id^='peng-']", timeout=20000)  # data wali bisa termuat lebih lambat (jam tiruan)
        pid = await pg.locator(".ig-post[data-id^='peng-']").first.get_attribute("data-id")
        await pg.locator(f".ig-post[data-id='{pid}']").locator(".ig-ib[aria-label^=Komentar]").click(); await pg.wait_for_timeout(400)
        await pg.locator(".ig-ks-in input").fill("MasyaAllah, semoga istiqomah"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(400)
        h["wali_hapus_btn"] = await pg.locator(".ig-km-a button:has-text('Hapus')").count(); await pg.screenshot(path=str(O / "wali_komen.png")); await pg.wait_for_timeout(1500)
        # Mudir: sematkan komentar wali
        await masuk(pg, "syamsul"); await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(500)
        await pg.locator(f".ig-post[data-id='{pid}']").locator(".ig-ib[aria-label^=Komentar]").click(); await pg.wait_for_timeout(400)
        await pg.locator(".ig-km:has-text('MasyaAllah, semoga istiqomah')").first.locator("button:has-text('Sematkan')").click(); await pg.wait_for_timeout(400)
        h["tersemat"] = await pg.locator(".ig-km").first.locator("b").text_content(); h["mudir_hapus"] = await pg.locator(".ig-km-a button:has-text('Hapus')").count()
        await b.close()
    for k, v in h.items(): print(f"{k:10} {v}")
    print("ERR", err)
asyncio.run(main())
