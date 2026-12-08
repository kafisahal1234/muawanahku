# v6.28 Folder menu di HP: Beranda per akun + lembar folder + Semua Menu + Atur (terang & gelap) → test/out/folder/
import asyncio, sys, os, hashlib
sys.path.insert(0, os.path.dirname(__file__))
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk, SEED_KEGIATAN
D = OUT / "folder"; D.mkdir(exist_ok=True)
H = hashlib.sha256(b"yayasan1:yayasan1123").hexdigest()
YAYASAN = """h=>{const K='muawanahku_demo_v1';const d=JSON.parse(localStorage.getItem(K));d.staffEdit=d.staffEdit||{};
 d.staffEdit.yys={id:'yys',nama:'H. Fulan Ketua Yayasan (contoh)',pendek:'H. Fulan',username:'yayasan1',roles:['yayasan'],ajar:[],hp:'',sandiHash:h};localStorage.setItem(K,JSON.stringify(d));return 1}"""
MENU = "()=>[...document.querySelectorAll('.card .tiles')][0]?[...document.querySelectorAll('.card .tiles')][0].querySelectorAll('.tile-lb').length:0"
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, reduced_motion="reduce"); pg = await c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL_DIST); await pg.wait_for_timeout(800); await pg.evaluate(SEED_KEGIATAN); await pg.evaluate(YAYASAN, H); await pg.goto(URL_DIST); await pg.wait_for_timeout(800)
        for u, pw in [("yayasan1", None), ("syamsul", None), ("hidayat", None), ("kaafi", None), ("yudistira", None), ("affan", None), ("ridho", None), ("admin123", "contoh123")]:
            for tema in ["terang", "gelap"]:
                await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')")
                await masuk(pg, u, pw); await pg.evaluate(f"document.documentElement.dataset.tema='{tema}'"); await pg.wait_for_timeout(200)
                lab = await pg.evaluate("()=>[...document.querySelectorAll('.card .tiles')][0]?.innerText.replace(/\\n+/g,' | ')")
                if tema == "terang": print(u, "→", lab)
                kartu = pg.locator(".card", has=pg.locator(".home-menu-more")).first
                await kartu.scroll_into_view_if_needed(); await kartu.screenshot(path=str(D / f"{u}_{tema}_menu.png"))
                f = pg.locator(".tiles .tile-folder").first
                if await f.count():
                    await f.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=str(D / f"{u}_{tema}_lembar.png"))
                    await pg.locator(".fdb .tile").first.click(); await pg.wait_for_timeout(900)
                    judul = await pg.evaluate("()=>document.querySelector('.sub-h h1, .sub-t h1')?.innerText")
                    if tema == "terang": print("   buka isi folder →", judul)
                    await pg.go_back(); await pg.wait_for_timeout(400)
                if u in ("syamsul", "affan") and tema == "terang":
                    await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(D / f"{u}_semua.png"), full_page=True)
                    await pg.locator(".menu-atur-btn").click(); await pg.wait_for_timeout(500); await pg.screenshot(path=str(D / f"{u}_atur.png"), full_page=True)
        await pg.evaluate("localStorage.setItem('mk_tema','terang')")
        print("ERR", errs); await b.close()
asyncio.run(main())
