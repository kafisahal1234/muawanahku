# Uji: Kabar Pondok gaya portal berita — Barakallah (ketuk tombol & ketuk dua kali poster), komentar, sematkan (Mudir),
# hapus komentar sendiri, daftar semua kabar, akun wali → test/out/kabar/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "kabar"; O.mkdir(parents=True, exist_ok=True)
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
        await pg.clock.install(time="2026-12-04T10:00:00+07:00"); await pg.goto(URL_DIST); await pg.wait_for_timeout(800); await pg.evaluate(SEED)
        # 1) ustadz
        await masuk(pg, "kaafi"); await pg.wait_for_timeout(800)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(500); sec = pg.locator(".ig-post").first; await sec.scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / "1_beranda.png"))
        h["post_beranda"] = await pg.locator(".ig-post").count()
        await pg.locator(".ig-post:has-text('Tasmi') .ig-media").first.click(); await pg.wait_for_timeout(700)
        await pg.screenshot(path=str(O / "2_artikel_atas.png"))
        hero = pg.locator(".kb-hero"); await hero.dblclick(); await pg.wait_for_timeout(120); await hero.screenshot(path=str(O / "3_ketuk_dua_kali.png")); await pg.wait_for_timeout(900)
        h["barakallah_setelah_ketuk2"] = await pg.locator(".kb-aksi .kb-btn").first.text_content()
        await pg.locator(".kb-tulis textarea").fill("Barakallahu fiik, terus semangat menjaga hafalan"); await pg.locator(".kb-emoji button").first.click()
        await pg.locator(".kb-kirim").click(); await pg.wait_for_timeout(500)
        await pg.locator(".kb-tulis textarea").fill("lihat www.contoh.com"); await pg.locator(".kb-kirim").click(); await pg.wait_for_timeout(400)
        h["tautan_ditolak"] = await pg.locator(".kb-c").count() == 1
        await pg.locator(".kb-tulis textarea").fill(""); await pg.locator(".kb-komen").scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=str(O / "4_komentar.png"))
        await pg.locator(".kb-top .kb-ib[aria-label='Bagikan']").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / "5_bagikan.png"))
        await pg.keyboard.press("Escape"); await pg.go_back(); await pg.wait_for_timeout(400)
        await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / "6_semua.png"))
        h["semua_post"] = await pg.locator(".ig-post").count()
        await pg.evaluate("document.documentElement.dataset.tema='gelap'"); await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / "7_semua_gelap.png")); await pg.evaluate("document.documentElement.dataset.tema='terang'")
        # poster tiap jenis + unduh poster sebagai gambar
        for i in range(await pg.locator(".ig-post .poster-svg").count()):
            await pg.locator(".ig-post .poster-svg").nth(i).screenshot(path=str(O / f"poster_{i}.png"))
        await pg.locator(".ig-media").first.click(); await pg.wait_for_timeout(900)
        await pg.locator(".kb-top .kb-ib[aria-label='Bagikan']").click(); await pg.wait_for_timeout(300)
        async with pg.expect_download(timeout=30000) as dl:
            await pg.locator(".kb-share button:has-text('Simpan poster')").click()
        d = await dl.value; await d.save_as(str(O / "unduhan_poster.png")); h["unduh_poster"] = d.suggested_filename
        await pg.go_back(); await pg.wait_for_timeout(300)
        # 2) wali
        await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(4000)
        await pg.locator(".kb-sec .kb-post:has-text('Tasmi') .kb-post-poster").first.click(); await pg.wait_for_timeout(700)
        await pg.locator(".kb-aksi .kb-btn").first.click(); await pg.wait_for_timeout(300)
        await pg.locator(".kb-tulis textarea").fill("MasyaAllah tabarakallah, semoga anak kami bisa menyusul 💚"); await pg.locator(".kb-kirim").click(); await pg.wait_for_timeout(500)
        h["wali_lihat"] = await pg.locator(".kb-suka").text_content()
        h["hapus_btn_wali"] = await pg.locator(".kb-c small button.hapus").count()   # hanya komentarnya sendiri
        await pg.locator(".kb-komen").scroll_into_view_if_needed(); await pg.screenshot(path=str(O / "8_wali.png"))
        # 3) Mudir sematkan
        await masuk(pg, "syamsul"); await pg.wait_for_timeout(600)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(500)
        await pg.locator(".ig-post:has-text('Tasmi') .ig-media").first.click(); await pg.wait_for_timeout(700)
        await pg.locator(".kb-c").nth(1).locator("button:has-text('Sematkan')").click(); await pg.wait_for_timeout(400)
        h["tersemat_pertama"] = await pg.locator(".kb-c").first.locator(".kb-c-bubble b").text_content()
        h["mudir_hapus_btn"] = await pg.locator(".kb-c small button.hapus").count()
        await pg.locator(".kb-komen").scroll_into_view_if_needed(); await pg.screenshot(path=str(O / "9_mudir_sematkan.png"))
        await b.close()
    for k, v in h.items(): print(f"{k:28} {v}")
    print("ERR", err)
asyncio.run(main())
