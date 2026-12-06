# Uji v5.84: kepala Beranda polos (lonceng saja + sapaan tipis) dan slide VIDEO (staf & wali, terang/gelap). Data fiktif, mode demo.
import asyncio, sys, base64, pathlib; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST as URL, OUT
from _demo import masuk
VID = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/uji.mp4").read_bytes()
URLV = "data:video/mp4;base64," + base64.b64encode(VID).decode()
SLIDE = "(u)=>{const K='muawanahku_demo_v1';const d=JSON.parse(localStorage.getItem(K)||'{}');d.slide={sv1:{urut:1,tipe:'video',kecil:'',arab:'',judul:'',ket:'',link:'https://example.com',tombol:'',foto:u,mode:'pas',mulai:'',akhir:'',aktif:true,oleh:'x',ts:1}};localStorage.setItem(K,JSON.stringify(d));}"
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); hasil = []
        for u, wali in [("syamsul", False), ("wali", True)]:
            for tema in ["terang", "gelap"]:
                pg = await br.new_page(viewport={"width": 390, "height": 844}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
                await pg.goto(URL); await pg.evaluate("localStorage.clear()"); await pg.goto(URL); await pg.wait_for_timeout(1500)
                await pg.evaluate(SLIDE, URLV); await pg.evaluate("t=>localStorage.setItem('mq:tema',t)", tema)
                if not wali: await masuk(pg, u)
                else:
                    await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(500)
                    await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
                    await pg.locator(".demo-acc").nth(3).click()
                    await pg.wait_for_timeout(3500)
                if tema == "gelap": await pg.evaluate("document.documentElement.dataset.tema='gelap'")
                await pg.wait_for_timeout(1800)
                info = await pg.evaluate("()=>{const v=document.querySelector('video.hg-pas');const l=document.querySelector('.ht-row .ht-hi, .ht-row .ht-logo');const s=document.querySelector('.sapa');return {video:!!v,main:v?(!v.paused&&v.currentTime>0):null,muted:v?v.muted:null,logoAda:!!l,sapa:s?s.textContent:null,bel:!!document.querySelector('.ht-row .ht-btn')}}")
                await pg.screenshot(path=str(OUT / f"v584_{u}_{tema}.png")); hasil.append((u, tema, info, errs[:2])); print(u, tema, info, errs[:2]); await pg.close()
        await br.close()
asyncio.run(main())
