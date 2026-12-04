# Uji Kabar IG v5.32: lembar komentar ditarik ke bawah menutup, balas & ❤ komentar, simpan + profil (grid/Tersimpan),
# story: Aktivitas penonton, geser ke atas = daftar penonton, geser ke bawah = tutup. Mode demo, data fiktif → test/out/ig2/
import asyncio, sys, time; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "ig2"; O.mkdir(parents=True, exist_ok=True)
async def geser(cdp, pg, x, y0, y1, x1=None, langkah=8):
    x1 = x if x1 is None else x1
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y0}]})
    for k in range(1, langkah + 1):
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + (x1 - x) * k / langkah, "y": y0 + (y1 - y0) * k / langkah}]}); await pg.wait_for_timeout(16)
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
async def main():
    h, err = {}, []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        cdp = await pg.context.new_cdp_session(pg)
        await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        # story milik kaafi yang sudah dilihat 2 akun (1 memberi ❤)
        await pg.evaluate("""(() => { const k='muawanahku_demo_v1', d=JSON.parse(localStorage.getItem(k)); const c=document.createElement('canvas'); c.width=360; c.height=640; const g=c.getContext('2d'); g.fillStyle='#2E7D5B'; g.fillRect(0,0,360,640); g.fillStyle='#fff'; g.font='bold 30px sans-serif'; g.fillText('Kegiatan pagi', 70, 320);
          const t=Date.now(); d.pengumuman=d.pengumuman||{}; for(let i=1;i<=5;i++) d.pengumuman['pU'+i]={judul:'Pengumuman contoh '+i,isi:'Santri diharap hadir tepat waktu pada kegiatan pondok hari ini dan membawa mushaf masing-masing.',kategori:'kegiatan',ts:t-i*3600e3,oleh:'syamsul'};
          d.story={stA:{oleh:'kaafi',foto:c.toDataURL('image/jpeg',.7),teks:'Murojaah pagi',untuk:'semua',ts:t-3600e3,exp:t+20*3600e3}};
          d.storyLihat={'stA__syamsul':{story:'stA',oleh:'syamsul',ts:t-1800e3,suka:true},'stA__hidayat':{story:'stA',oleh:'hidayat',ts:t-900e3,suka:false}}; localStorage.setItem(k, JSON.stringify(d)); })()""")
        await masuk(pg, "kaafi"); await pg.wait_for_timeout(600)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(900)
        print("ls", await pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('muawanahku_demo_v1'));return [Object.keys(d.pengumuman||{}).length, Object.keys(d.story||{}).length, Date.now()]})()"))
        await pg.screenshot(path=str(O / "0_tab.png")); print("posts", await pg.locator(".ig-post").count(), "fab", await pg.locator(".fab-tab").count(), err)
        post = pg.locator(".ig-post").first
        # komentar → balas → ❤
        await post.locator(".ig-ib[aria-label^=Komentar]").click(); await pg.wait_for_timeout(500)
        await pg.locator(".ig-ks-in input").fill("Barakallahu fiik"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(400)
        await pg.locator(".ig-km .ig-km-a button:text-is('Balas')").last.click(); await pg.wait_for_timeout(200)
        h["isi_balas"] = await pg.locator(".ig-ks-in input").input_value()
        await pg.locator(".ig-ks-in input").fill(h["isi_balas"] + "aamiin"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(500)
        h["balasan"] = await pg.locator(".ig-km.balasan").count()
        await pg.locator(".ig-km-suka").first.click(); await pg.wait_for_timeout(300); h["suka_komen"] = await pg.locator(".ig-km-suka.on").count()
        await pg.locator(".ig-km .ig-km-a button:text-is('Hapus')").last.click(); await pg.wait_for_timeout(300)
        h["konfirmasi_hapus_terlihat"] = await pg.evaluate("(()=>{const d=document.querySelector('.dialog'); if(!d) return false; const r=d.getBoundingClientRect(); const e=document.elementFromPoint(r.left+r.width/2, r.top+20); return d.contains(e);})()")
        await pg.locator(".dialog button:text-is('Batal')").click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=str(O / "1_komen.png"))
        # tarik ke atas = penuh, lalu tarik ke bawah = tutup
        bx = await pg.locator(".ig-ks-h").bounding_box(); await geser(cdp, pg, 195, bx["y"] + 10, bx["y"] - 120); await pg.wait_for_timeout(400)
        h["penuh"] = await pg.locator(".ig-ks.penuh").count(); await pg.screenshot(path=str(O / "2_penuh.png"))
        bx = await pg.locator(".ig-ks-h").bounding_box(); await geser(cdp, pg, 195, bx["y"] + 10, bx["y"] + 320); await pg.wait_for_timeout(500)
        h["tertutup_tarik"] = await pg.locator(".ig-ks").count() == 0
        # simpan → profil → Tersimpan
        await post.locator(".ig-simpan").click(); await pg.wait_for_timeout(300)
        await post.locator(".ig-h-prof").click(); await pg.wait_for_timeout(800); h["grid"] = await pg.locator(".igp-sel").count(); await pg.screenshot(path=str(O / "3_profil.png"))
        await pg.locator(".igp-tab button[aria-label=Tersimpan]").click(); await pg.wait_for_timeout(400); h["tersimpan"] = await pg.locator(".igp-sel").count(); await pg.screenshot(path=str(O / "4_tersimpan.png"))
        await pg.locator(".igp-sel").first.click(); await pg.wait_for_timeout(600); h["satu_post"] = await pg.locator(".ig-post").count()
        await pg.locator(".ig-top [aria-label=Kembali]").click(); await pg.wait_for_timeout(400); await pg.locator(".ig-top [aria-label=Kembali]").click(); await pg.wait_for_timeout(500)
        # story sendiri: Aktivitas, geser ke atas, geser ke bawah tutup
        await pg.locator(".sb-it:has-text('Story Anda')").first.click(); await pg.wait_for_timeout(700)
        h["aktivitas"] = await pg.locator(".sv-aktivitas").inner_text(); await pg.screenshot(path=str(O / "5_story.png"))
        await geser(cdp, pg, 195, 600, 380); await pg.wait_for_timeout(500); h["sheet_penonton"] = await pg.evaluate("(()=>{const d=document.querySelector('.sheet'); if(!d) return 'tidak ada'; const r=d.getBoundingClientRect(); const e=document.elementFromPoint(r.left+r.width/2, r.top+30); return d.contains(e) ? document.querySelectorAll('.sheet .kb-liker').length + ' penonton terlihat' : 'tertutup';})()"); await pg.screenshot(path=str(O / "6_penonton.png"))
        if await pg.locator(".sheet").count(): await pg.locator(".sheet [aria-label=Tutup]").click(); await pg.wait_for_timeout(400)
        await geser(cdp, pg, 195, 300, 560); await pg.wait_for_timeout(600); h["story_tutup"] = await pg.locator(".sv").count() == 0
        for k, v in h.items(): print(f"{k:16} {v}")
        print("ERR", err); await b.close()
asyncio.run(main())
