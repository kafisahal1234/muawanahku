# Uji v9.43: halaman isi di PC. Kepala sejajar dengan isi, tidak meluber, panel kiri menandai menu yang dibuka. Harus "SALAH 0". Server dist :8765 → test/out/pc/
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
O = OUT / "pc"; O.mkdir(parents=True, exist_ok=True); SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
UKUR = """()=>{const R=e=>e?[Math.round(e.getBoundingClientRect().left),Math.round(e.getBoundingClientRect().right)]:null,h=document.querySelector('.scr .sub-h');
return {k:R(h&&h.querySelector('.sub-row')),w:R(document.querySelector('.scr .sub-h~.wrap')),l:document.documentElement.scrollWidth-innerWidth,n:document.querySelector('.scr').innerText.trim().length+(document.querySelector('.kmb')?document.querySelector('.kmb').shadowRoot.querySelector('#app').innerText.length:0),on:[...document.querySelectorAll('.side button.on')].map(x=>(x.querySelector('.side-lb')||x.querySelector('span')||x).textContent.trim())}}"""
async def satu(b, ak, w, h, tema):
    c = await b.new_context(viewport={"width": w, "height": h}); await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')")
    pg = await c.new_page(); n = f"{ak}_{w}_{tema}"; pg.on("pageerror", lambda e: cek(False, f"{n} galat {str(e)[:160]}")); await pg.goto("http://localhost:8765/")
    if ak == "wali": await pg.wait_for_timeout(700); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300); await pg.locator(".demo-acc").nth(2).click()
    else:
        await pg.wait_for_selector("input[autocomplete=username]"); await pg.fill("input[autocomplete=username]", ak); await pg.fill("input[type=password]", "contoh123" if ak == "admin123" else ak + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(3500)
    menu = await pg.evaluate("[...document.querySelectorAll('.side-menu .side-lb')].map(x=>x.textContent)"); cek(len(menu) > 5, f"{n} panel kiri kosong")
    for m in menu:
        await pg.locator(".side-menu button", has=pg.locator(f".side-lb:text-is(\"{m}\")")).click(); await pg.wait_for_timeout(900); r = await pg.evaluate(UKUR)
        cek(r["on"] == [m], f"{n} {m}: sorotan {r['on']}"); cek(r["l"] <= 0, f"{n} {m}: meluber {r['l']}"); cek(r["n"] > 20, f"{n} {m}: kosong")
        if r["k"] and r["w"]: cek(abs(r["k"][0] - r["w"][0]) <= 1 and abs(r["k"][1] - r["w"][1]) <= 1, f"{n} {m}: kepala {r['k']} isi {r['w']}")
        await pg.screenshot(path=str(O / f"{n}_{m.replace(' ', '_').replace('/', '')}.jpg"), type="jpeg", quality=60)
    await pg.locator(".side-nav button", has_text="Beranda").click(); await pg.wait_for_timeout(500); cek((await pg.evaluate(UKUR))["on"] == ["Beranda"], f"{n} kembali ke Beranda")
    await c.close(); print("selesai", n, len(menu))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await asyncio.gather(*[satu(b, *x) for x in [("admin123", 1920, 945, "gelap"), ("wali", 1366, 660, "terang")]]); await asyncio.gather(*[satu(b, *x) for x in [("syamsul", 1100, 760, "terang"), ("rangga", 1536, 730, "gelap")]])
        await b.close()
    print("SALAH", len(SALAH))
asyncio.run(main())
