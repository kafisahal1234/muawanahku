# Uji v8.92 Kuis bertingkat (tamu): semua tema dimainkan sampai hasil, level terbuka, Pelajari & kembali, kuis bersama, akun pondok tetap kuis lama
# → test/out/kuis/ (server dist :8765). Jalankan juga setelah soal diubah: node tools/kuis/rakit.mjs
import sys; sys.path.insert(0, "test")
from playwright.sync_api import sync_playwright
from _jalur import OUT
O = OUT / "kuis"; O.mkdir(parents=True, exist_ok=True); URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
TAMU = "(()=>{const L=localStorage;if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname);L.setItem('mk_tema','%s')}})()"
def main_level(g, t, salah=0):  # menjawab satu level; `salah` soal pilihan pertama dijawab keliru
    while g.locator(".kl-piala").count() == 0:
        q = g.evaluate("()=>{const s=__kuisLevel.sesi(),q=s.q[s.i];return {k:q.k,o:q.o,b:q.benar,y:q.y,n:(q.opsi||[]).length}}")
        cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"{t} meluber")
        if q["k"] == "p": g.locator(".kl-op").nth((q["b"] + 1) % q["n"] if salah else q["b"]).click(); salah = max(0, salah - 1)
        elif q["k"] == "b": g.locator(".kl-op").nth(1 if q["y"] == 0 else 0).click()
        elif q["k"] == "u":
            for x in q["o"]: g.evaluate("x=>[...document.querySelectorAll('.kl-op.urut')].find(e=>e.querySelector('span').textContent===x).click()", x); g.wait_for_timeout(40)
            g.locator(".kl-lanjut").click()
        else:
            for a, v in q["o"]:
                for sisi, x in (("first", a), ("last", v)): g.evaluate("([s,x])=>[...document.querySelectorAll(`.kl-pas>div:${s}-child button`)].find(e=>e.textContent===x).click()", [sisi, x]); g.wait_for_timeout(50)
        g.wait_for_selector(".kl-kaki"); g.locator(".kl-kaki .kl-lanjut").click(); g.wait_for_timeout(80)
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, tema in ((360, 640, "gelap"), (390, 844, "terang"), (1440, 900, "terang")):
        hp = w < 1000; c = b.new_context(viewport={"width": w, "height": h}, is_mobile=hp, has_touch=hp); c.add_init_script(TAMU % tema); g = c.new_page()
        g.on("pageerror", lambda e: cek(False, f"{w} galat {str(e)[:160]}")); foto = lambda n: (g.wait_for_timeout(900), g.screenshot(path=str(O / f"{w}_{n}.png")))
        g.goto(URL); g.wait_for_selector(".tmh"); g.wait_for_function("!document.querySelector('.sp3')"); g.evaluate("__nav.go('kuis')"); g.wait_for_selector(".kl-tema button"); foto("1_rumah"); cek(g.locator(".kl-tema button").count() == 6, "6 tema")
        for t in ("fiqih", "quran", "tajwid", "adab", "asma", "doa"):
            g.evaluate("t=>__nav.go('kuisTema',{t})", t); g.wait_for_timeout(250); cek(g.locator(".kl-jalur button:not(:disabled)").count() == 1, f"{t} hanya level 1 terbuka")
            g.locator(".kl-jalur button").first.click(); g.wait_for_selector(".kl-op"); main_level(g, t, 1 if t == "fiqih" else 0)
            cek(g.locator(".kl-bt3 .on").count() == (2 if t == "fiqih" else 3), f"{t} bintang"); foto(f"2_hasil_{t}")
            if t == "fiqih":
                g.locator(".kl-tautan").first.click(); g.wait_for_timeout(2500); cek(len(g.locator(".app>.scr").first.inner_text()) > 200, "Pelajari terbuka"); foto("3_pelajari"); g.evaluate("__nav.back()"); g.wait_for_timeout(500); cek(g.locator(".kl-piala").count() == 1, "hasil tetap ada setelah kembali")
            g.evaluate("__nav.back()"); g.wait_for_timeout(300); cek(g.locator(".kl-jalur button:not(:disabled)").count() == 2, f"{t} level 2 terbuka"); g.evaluate("__nav.back()"); g.wait_for_timeout(200)
        g.locator(".kl-baris button").first.click(); g.wait_for_selector(".kl-op"); main_level(g, "campur"); foto("4_campuran"); g.evaluate("__nav.back()"); g.wait_for_timeout(300)
        g.locator(".kl-baris button").nth(1).click(); g.wait_for_selector(".kz-awal", timeout=8000); foto("5_bersama"); g.evaluate("__nav.back()"); g.wait_for_timeout(300); cek(g.locator(".kl-diri").count() == 1, "kembali dari kuis bersama"); foto("6_rumah"); c.close()
    b.close()
async def akun():  # data contoh (test/pwseed) hanya dipasang pada API async
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(); g = await (await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)).new_page()
        await g.goto(URL + "#masuk"); await g.wait_for_selector(".l3-form"); await g.wait_for_timeout(3600); await g.locator(".l3-isi input").nth(0).fill("syamsul"); await g.locator(".l3-isi input").nth(1).fill("syamsul-uji"); await g.keyboard.press("Enter")
        await g.wait_for_selector(".bnav:not(.tm-nav)", timeout=15000); await g.wait_for_timeout(3000); await g.evaluate("__nav.go('kuis')"); await g.wait_for_selector(".kz-awal", timeout=8000); cek(await g.locator(".kl").count() == 0, "akun pondok memakai kuis bersama"); await b.close()
import asyncio; asyncio.run(akun())
print("SALAH", len(SALAH))
