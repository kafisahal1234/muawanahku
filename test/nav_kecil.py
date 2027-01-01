# Dengan "menu": navigasi mengambang di dalam menu (Fiqih & Kitab, Tajwid) mengecil; bilah kotak (Games, pembaca kitab, dzikir) tetap diam. HP terang dan gelap.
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
MENU = [("fiqih", "__nav.go('fiqih')", ".tja-nav"), ("tajwid", "__nav.go('tajwid')", ".tja-nav"), ("subbab", "__nav.go('tajwidMateri',{bab:'mad',i:1})", ".tjbk-nav"), ("games", "__nav.go('kuis')", ".lb-tab"),
    ("kitab", "__nav.go('maktabahBaca',{k:'safinah',n:5})", ".mk-bilah"), ("dzikir", "__nav.go('dzikirBaca',{k:'kitab',s:'pagi-petang',i:2})", ".dz-dok")]
DIAM = ("games", "kitab", "dzikir")  # bilah kotak yang menempel di tepi bawah
async def menu(b, akun, tema):
    c, pg = await (wali(b, 390, 700, tema) if akun == "wali" else G.masuk(b, 390, 700, akun, tema)); s = pg._cdp
    T = lambda k, p: s.send("Input.dispatchTouchEvent", {"type": k, "touchPoints": p})
    for nama, buka, sel in [m for m in MENU if not set(sys.argv) & {x[0] for x in MENU} or m[0] in sys.argv]:
        n = f"{nama}_{tema}"; cek = lambda ok, a: G.cek(ok, f"{n} {a}")
        try:
            await pg.evaluate(buka); await pg.wait_for_timeout(1200)
            if nama == "games" and await pg.locator(".gi-awal .rk button").count(): await pg.locator(".gi-awal .rk button").nth(2).click()
            if nama == "subbab": await pg.locator("#sb-0").wait_for(timeout=12000); await pg.wait_for_timeout(1200); await pg.evaluate("scrollBy(0,innerHeight)")
            await pg.locator(sel).first.wait_for(timeout=12000); await pg.wait_for_timeout(900)
        except Exception as e: cek(False, "tidak terbuka " + str(e)[:140]); await pg.screenshot(path=str(O / f"menu_{n}_gagal.png")); continue
        for _ in range(3):  # tutup ajakan yang muncul
            if await pg.locator(".sheet-bg").count(): await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        K = "q=>{const e=document.querySelector(q),a=e.getBoundingClientRect(),i=(e.querySelector('button')).getBoundingClientRect();return [a.width,a.bottom,innerHeight-Math.min(a.top,innerHeight),i.height,document.documentElement.scrollHeight,scrollX].map(x=>Math.round(x*10)/10)}"
        a = await pg.evaluate(K, sel); await pg.screenshot(path=str(O / f"menu_{n}_diam.png")); y = 480
        for arah in (-1, 1):
            await T("touchStart", [{"x": 200, "y": y if arah < 0 else 200, "id": 1}])
            for k in range(1, 31): await T("touchMove", [{"x": 200, "y": (y if arah < 0 else 200) + arah * k * 6, "id": 1}]); await pg.wait_for_timeout(14)
            k = await pg.evaluate(K, sel); arah < 0 and await pg.screenshot(path=str(O / f"menu_{n}_gulir.png"))
            cek((k[:4] == a[:4] and not await pg.locator(".nav-kecil").count() if nama in DIAM else abs(k[3] / a[3] - .82) < .03) and k[4] <= a[4] + (400 if nama in ("fiqih", "tajwid") else 1) and k[5] == 0, f"saat digulir {a} {k}")
            await T("touchEnd", []); await pg.wait_for_timeout(1300); k = await pg.evaluate(K, sel); cek(k[0] == a[0] and k[3] == a[3], f"sesudah berhenti {a} {k}")
        print(n, "selesai")
    await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        if "menu" in sys.argv: await asyncio.gather(menu(b, "yudistira", "terang"), menu(b, "wali", "gelap"))
        else: await asyncio.gather(alur(b, "admin123", 390, 844, "terang"), alur(b, "yudistira", 390, 844, "gelap"), alur(b, "wali", 360, 740, "terang"), alur(b, "tamu", 390, 844, "terang"))
        await b.close()
    print("NAV SALAH", len(G.SALAH)); sys.exit(1 if G.SALAH else 0)
if __name__ == "__main__": asyncio.run(main())
