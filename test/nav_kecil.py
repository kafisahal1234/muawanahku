# v25.10 tab bawah mengecil saat digulir dan kembali saat berhenti: admin, ustadz, wali, tamu. Harus "NAV SALAH 0". Server dist :8765 → test/out/nav/
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
import geser_layar as G
O = OUT / "nav"; O.mkdir(parents=True, exist_ok=True)
KOTAK = "(()=>{const r=document.querySelector('.bnav').getBoundingClientRect();return [r.width,(r.left+r.right)/2,r.bottom].map(x=>Math.round(x*10)/10)})()"
async def wali(b, w, h, tema):  # santri contoh t002, sesi ditulis langsung
    c = await b.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True)
    await c.add_init_script("localStorage.setItem('mk_user','{\"kind\":\"wali\",\"id\":\"t002\"}');localStorage.setItem('mk_tema','%s');localStorage.setItem('mq:adzan','0');localStorage.setItem('mq:bekal','0');localStorage.setItem('mq:panduan-lewati','1')" % tema)
    pg = await c.new_page(); pg._cdp = await c.new_cdp_session(pg); await pg.goto(G.URL); await pg.wait_for_selector(".bnav", timeout=20000); await pg.wait_for_timeout(4500); return c, pg
async def alur(b, akun, w, h, tema):
    c, pg = await (wali(b, w, h, tema) if akun == "wali" else G.masuk(b, w, h, akun, tema)); n = f"{akun}_{w}_{tema}"; s = pg._cdp; cek = lambda ok, a: G.cek(ok, f"{n} {a}")
    for i in range(await pg.locator(".bnav button").count()):
        await pg.locator(".bnav button").nth(i).click(); await pg.wait_for_timeout(1500); a = await pg.evaluate(KOTAK)
        cek(not await pg.locator(".nav-kecil").count(), f"tab {i} mengecil tanpa digulir")
        if await pg.evaluate("document.documentElement.scrollHeight-innerHeight") < 200: print(n, "tab", i, "pendek, dilewati"); continue
        for arah in (-1, 1):
            y = h * (.65 if arah < 0 else .3); T = lambda k, p: s.send("Input.dispatchTouchEvent", {"type": k, "touchPoints": p})
            await T("touchStart", [{"x": w / 2, "y": y, "id": 1}])
            for k in range(1, 31): await T("touchMove", [{"x": w / 2, "y": y + arah * k * 6, "id": 1}]); await pg.wait_for_timeout(14)
            k = await pg.evaluate(KOTAK)
            if arah < 0: await pg.screenshot(path=str(O / f"{n}_{i}_gulir.png"))
            cek(abs(k[0] / a[0] - .82) < .03 and abs(k[1] - a[1]) < 1 and abs(k[2] - a[2]) < 1, f"tab {i} saat digulir {a} {k}")
            await T("touchEnd", []); await pg.wait_for_timeout(1600); k = await pg.evaluate(KOTAK); cek(k == a, f"tab {i} sesudah berhenti {a} {k}")
        await pg.screenshot(path=str(O / f"{n}_{i}_diam.png"))
    await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); await asyncio.gather(alur(b, "admin123", 390, 844, "terang"), alur(b, "yudistira", 390, 844, "gelap"), alur(b, "wali", 360, 740, "terang"), alur(b, "tamu", 390, 844, "terang")); await b.close()
    print("NAV SALAH", len(G.SALAH)); sys.exit(1 if G.SALAH else 0)
if __name__ == "__main__": asyncio.run(main())
