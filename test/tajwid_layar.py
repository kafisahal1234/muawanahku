# Uji menu Tajwid & Iqra (v8.72): tab, pencarian, bank tanya jawab, bab, topik, latihan sampai hasil; HP & PC, terang & gelap, staf & wali.
# Server http dist :8765 (dinyalakan sendiri bila belum ada). Hasil gambar → test/out/tajwid/. Harus "ERR []" dan "GAGAL []".
import asyncio, sys, subprocess, time, urllib.request
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "tajwid"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
err, gagal = [], []

def cek(n, ok):
    print(("OK  " if ok else "GAGAL ") + n)
    if not ok: gagal.append(n)

async def masuk(pg, u, tema):
    await pg.goto(URL); await pg.evaluate("t=>{localStorage.setItem('mk_tema',t);localStorage.setItem('mq:adzan','0')}", tema); await pg.goto(URL); await pg.wait_for_timeout(500)
    if u == "wali":
        await pg.click("text=Lihat semua akun demo"); await pg.wait_for_timeout(500)
        await pg.locator(".demo-acc").nth(3).click()
    else:
        await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_function("window.__nav && window.__nav.user", timeout=15000); await pg.wait_for_timeout(1000); await pg.locator(".sp3").wait_for(state="detached", timeout=15000)
    return await pg.evaluate("window.__nav.user.kind")

async def jalan(b, nm, w, h, tema, u):
    c = await b.new_context(viewport={"width": w, "height": h}); pg = await c.new_page(); pc = w >= 1024
    pg.on("pageerror", lambda e: err.append(nm + ": " + str(e)[:200]))
    await pg.add_locator_handler(pg.locator(".sj-wajib"), lambda: pg.locator(".sj-wajib button.utama").click())  # layar wajib paham (v9.42)
    kind = await masuk(pg, u, tema); cek(f"{nm}: masuk sebagai {kind}", (kind != "staff") == (u == "wali"))
    async def foto(n):
        await pg.screenshot(path=str(O / f"{nm}_{n}.png"), full_page=True)
        cek(f"{nm} {n}: tidak meluber", await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    async def go(l, p={}): await pg.evaluate("([l,p])=>window.__nav.go(l,p)", [l, p]); await pg.wait_for_timeout(900)
    top = lambda: pg.evaluate("window.__nav.top && window.__nav.top.screen")
    await go("tajwid"); await pg.locator(".tq-pilih .tq-b:not(.tq-kr)").first.wait_for(timeout=15000)
    cek(f"{nm}: tidak ada lembar yang menutupi", await pg.locator(".sheet").count() == 0)
    cek(f"{nm}: tombol Beranda bisa diketuk", await pg.evaluate("(()=>{const e=document.querySelector('.tq-terus');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.contains(x)})()"))
    cek(f"{nm}: tab di {'atas' if pc else 'bawah'}", await pg.locator(".tja-nav.atas").count() == (1 if pc else 0)); await foto("beranda")
    tema0 = await pg.evaluate("document.documentElement.dataset.tema || 'terang'"); await pg.locator(".tk-btn").first.click(); await pg.wait_for_timeout(300)
    cek(f"{nm}: tombol terang/gelap", tema0 != await pg.evaluate("document.documentElement.dataset.tema || 'terang'")); await pg.locator(".tk-btn").first.click()
    for q in ["nun mati ketemu ba", "qalqalah", "panjang mad", "huruf dhad"]:
        await pg.locator(".tq-kotak textarea").fill(q); await pg.wait_for_timeout(500)
        cek(f"{nm}: cari '{q}'", await pg.locator(".fq-hasil button").count() > 0)
    await foto("cari"); await pg.locator(".tq-kotak textarea").fill(""); await pg.wait_for_timeout(400)
    await pg.locator(".tq-chip button:has-text('Panjang bacaan')").click(); await pg.wait_for_timeout(300); await pg.locator(".tq-pilih .tq-b").first.click(); await pg.wait_for_timeout(900)
    cek(f"{nm}: soal punya dasar kitab", await top() == "fiqihMasalah" and await pg.locator(".tq-dasar article").count() > 0); await foto("soal")
    await pg.locator("button:has-text('Pelajari lengkap')").click(); await pg.wait_for_timeout(1200); cek(f"{nm}: soal → pelajaran", await top() == "tajwidMateri")
    await go("tajwid", {"tab": "jalur"}); cek(f"{nm}: 15 bab", await pg.locator(".tj-pel .tq-fihris button").count() == 15); await foto("pelajaran")
    for t in ["Huruf", "Makhraj", "Hukum", "Dasar", "Buku"]:
        await pg.locator(f".tj-pel .tq-chip button:text-is('{t}')").click(); await pg.wait_for_timeout(250)
        cek(f"{nm}: bagian {t}", await pg.locator(".tj-pel .tq-chip button[aria-selected=true]").inner_text() == t)
    await go("tajwid", {"tab": "iqra"}); cek(f"{nm}: 6 jilid", await pg.locator(".tj-iqra .tq-fihris").first.locator("button").count() == 6); await foto("iqra")
    await pg.locator(".tj-iqra .tq-fihris button").first.click(); await pg.wait_for_timeout(700); cek(f"{nm}: jilid terbuka", await top() == "bukuTopik"); await foto("jilid")
    await go("tajwidBab", {"id": "mad"}); cek(f"{nm}: bab punya tanya jawab", await pg.locator(".tj-tanya .tq-b").count() > 0); await foto("bab")
    await go("bukuLatihan", {"mode": "makhraj"})
    for _ in range(10): await pg.locator(".bl-pilih button").first.click(); await pg.wait_for_timeout(60); await pg.locator(".bt-mulai").click(); await pg.wait_for_timeout(60)
    cek(f"{nm}: latihan selesai", await pg.locator(".bl-skor").count() == 1); await foto("hasil")
    await go("tajwid", {"tab": "main"}); cek(f"{nm}: nilai terbaik tampil", await pg.locator(".tj-latih em:has-text('Nilai terbaik')").count() == 1); await foto("latihan")
    for g in ["buru", "sortir", "harakat", "hukum"]: await go("tajwidMain", {"g": g}); await foto(g)
    await go("tajwid"); await pg.locator(".tja-nav button.tanya").click(); await pg.wait_for_timeout(900); cek(f"{nm}: tab Tanya", await top() == "tanyaKitab")
    await c.close()

async def main():
    srv = None
    try: urllib.request.urlopen(URL, timeout=2)
    except Exception: srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            await asyncio.gather(jalan(b, "hp", 360, 740, "terang", "syamsul"), jalan(b, "gelap", 390, 844, "gelap", "syamsul"), jalan(b, "pc", 1280, 800, "terang", "syamsul"), jalan(b, "wali", 390, 844, "terang", "wali"))
            await b.close()
    finally:
        if srv: srv.terminate()
    print("ERR", err); print("GAGAL", gagal)
if __name__ == "__main__": asyncio.run(main())
