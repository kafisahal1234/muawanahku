# Uji menu Fiqih (v8.36): Beranda (pencarian luas + sinonim), Belajar/Kitab/Saya, bab, masalah (jawaban singkat, 4 mazhab,
# teks kitab + potongan halaman bertanda), pembaca kitab dengan penanda bagian (terang, gelap, malam), wali, tanpa galat.
# Server http dist :8765. Gambar halaman uji (bukan untuk repo): FQ_GB=/tmp/tesfq/fq KS_GB=/tmp/tesfq/ks
#   (pdftoppm -jpeg -scale-to 1600 dari cetakan Fathul Qarib & Kasyifatus Saja), disalin ke dist/tes_fq/.
import asyncio, sys, subprocess, time, os, shutil
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
from _demo import buka_menu
O = Path(__file__).parent / "out" / "fiqih"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
GB = {"fq": os.environ.get("FQ_GB", "/tmp/tesfq/fq"), "ks": os.environ.get("KS_GB", "/tmp/tesfq/ks")}
ADA_GB = all(Path(v).is_dir() for v in GB.values())

def pasang_gambar():
    for k, v in GB.items():
        d = Path(DIST) / "tes_fq" / k; d.mkdir(parents=True, exist_ok=True)
        for f in Path(v).glob("*.jpg"): shutil.copy(f, d / f.name)
SUNTIK = """() => { const S = window.__mqS; S.data.kalender = S.data.kalender || {}; const s = S.data.kalender.setelan || {};
  S.data.kalender.setelan = { ...s, bukuPdf: [
    { id: "tfq", kunci: "fq-fathulqarib", menu: "fiqih", judul: "Fathul Qarib", url: "", hal: 72, gambar: { dasar: "/tes_fq/fq/", w: 1072, h: 1600, n: 72 } },
    { id: "tks", kunci: "fq-kasyifah", menu: "fiqih", judul: "Kasyifatus Saja", url: "", hal: 164, gambar: { dasar: "/tes_fq/ks/", w: 1137, h: 1600, n: 164 } } ] }; }"""

async def masuk(pg, u):  # login di origin http (bukan file://) agar __mqS tersedia
    await pg.goto(URL); await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(500)
    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(4000)

async def cari(pg, q):
    await pg.locator(".tq-kotak textarea").fill(q); await pg.wait_for_timeout(250)
    return await pg.evaluate("[...document.querySelectorAll('.fq-hasil .tq-b b')].map(x=>x.textContent)")

async def main():
    if ADA_GB: pasang_gambar()
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    err, gagal = [], []
    cek = lambda n, ok: (print(("OK  " if ok else "GAGAL ") + n), None if ok else gagal.append(n))
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for tema in ["terang", "gelap"]:
                c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await c.new_page()
                pg.on("pageerror", lambda e: err.append(str(e)[:300]))
                await pg.goto(URL); await pg.wait_for_timeout(500); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')")
                await masuk(pg, "syamsul"); await pg.wait_for_timeout(700)
                await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')"); await pg.reload(); await pg.wait_for_timeout(2500)
                if ADA_GB: await pg.evaluate(SUNTIK)
                await buka_menu(pg, "Fiqih & Kitab"); await pg.wait_for_timeout(700)
                cek(f"{tema}: layar Fiqih terbuka", await pg.locator(".fq .tja-top").count() == 1)
                cek(f"{tema}: tab Beranda", await pg.locator(".tja-nav button.on:has-text('Beranda')").count() == 1)
                await pg.screenshot(path=str(O / f"{tema}_beranda.png"), full_page=True)
                cek(f"{tema}: soal siap jawab", await pg.locator(".tq-bank .tq-b").count() >= 4)
                for q, harap in [("qunut", "Qunut"), ("hutang", "utang"), ("bunga bank", "Bunga bank"), ("salat musafir", "qashar"), ("dropship", "Dropship"),
                                 ("salaman", "berjabat tangan"), ("nikah tanpa wali", "wali"), ("anjing", "anjing"), ("riba emas", "Riba")]:
                    h = await cari(pg, q); cek(f"{tema}: cari «{q}» → {h[:2]}", any(harap.lower() in x.lower() for x in h[:3]))
                await cari(pg, "riba"); await pg.screenshot(path=str(O / f"{tema}_cari.png"), full_page=True)
                h = await cari(pg, "xyzqwe"); cek(f"{tema}: cari tanpa hasil", await pg.locator(".fq-kosong").count() == 1)
                await cari(pg, "sentuh"); await pg.locator(".fq-hasil .tq-b").first.click(); await pg.wait_for_timeout(900)
                await pg.screenshot(path=str(O / f"{tema}_masalah.png"), full_page=True)
                cek(f"{tema}: jawaban singkat", await pg.locator(".tq-inti").count() == 1)
                cek(f"{tema}: 4 vonis", await pg.locator(".fq-vonis .fq-vonis-i").count() == 4)
                cek(f"{tema}: masalah 4 mazhab", await pg.locator(".fq-mz").count() == 4)
                cek(f"{tema}: teks kitab", await pg.locator(".fq-teks .fq-ar").count() == 1)
                if ADA_GB:
                    await pg.locator(".fq-potong").scroll_into_view_if_needed(); await pg.wait_for_timeout(900)
                    ok = await pg.evaluate("(()=>{const i=document.querySelector('.fq-potong img');return !!i&&i.complete&&i.naturalWidth>0})()")
                    cek(f"{tema}: potongan kitab tampil", ok)
                    await pg.locator(".fq-teks").screenshot(path=str(O / f"{tema}_teks.png"))
                    await pg.locator(".fq-potong").click(); await pg.wait_for_timeout(2200)
                    cek(f"{tema}: pembaca + bingkai", await pg.locator(".bpv-spot").count() == 1)
                    cek(f"{tema}: pita penanda", await pg.locator(".bpv-tanda").count() == 1)
                    await pg.screenshot(path=str(O / f"{tema}_sorot.png"))
                    await pg.locator(".bpv-tanda button").click(); await pg.wait_for_timeout(500)
                    cek(f"{tema}: penanda ditutup", await pg.locator(".bpv-spot").count() == 0 and await pg.locator(".bpv-tanda.kembali").count() == 1)
                    await pg.screenshot(path=str(O / f"{tema}_sorot_tutup.png"))
                    await pg.go_back(); await pg.wait_for_timeout(600)
                    # rujukan tipis (Intip) membuka halaman bertanda juga
                    await pg.locator(".fq-intip").first.click(); await pg.wait_for_timeout(2000)
                    cek(f"{tema}: intip → bingkai", await pg.locator(".bpv-spot").count() == 1)
                    await pg.go_back(); await pg.wait_for_timeout(600)
                await pg.go_back(); await pg.wait_for_timeout(500)
                for t in ["Topik", "Kitab", "Tersimpan"]:
                    await pg.locator(f".tja-nav button:has-text('{t}')").click(); await pg.wait_for_timeout(500)
                    await pg.screenshot(path=str(O / f"{tema}_{t.lower()}.png"), full_page=True)
                await pg.locator(".tja-nav button:has-text('Topik')").click(); await pg.wait_for_timeout(400)
                await pg.locator(".tq-fihris button:has(b:text-is('Muamalah'))").click(); await pg.wait_for_timeout(600)
                await pg.screenshot(path=str(O / f"{tema}_bab_muamalah.png"), full_page=True)
                n = await pg.locator(".tq-b").count(); cek(f"{tema}: bab muamalah ({n})", n >= 8)
                await pg.locator(".tq-b:has-text('bunga bank')").click(); await pg.wait_for_timeout(700)
                await pg.screenshot(path=str(O / f"{tema}_bunga.png"), full_page=True)
                cek(f"{tema}: bunga bank: praktik Indonesia", await pg.locator(".fq-indo-r").count() >= 3)
                await c.close()
            # mode malam di pembaca
            if ADA_GB:
                c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await c.new_page()
                pg.on("pageerror", lambda e: err.append(str(e)[:300]))
                await pg.goto(URL); await pg.wait_for_timeout(500); await masuk(pg, "syamsul"); await pg.wait_for_timeout(2500)
                await pg.evaluate("localStorage.setItem('mq:pdf.malam','1')"); await pg.evaluate(SUNTIK)
                await pg.evaluate("window.__nav.go('fiqihMasalah',{id:'qunut-subuh'})"); await pg.wait_for_timeout(800)
                await pg.locator(".fq-potong").click(); await pg.wait_for_timeout(2200)
                await pg.screenshot(path=str(O / "malam_sorot.png"))
                await c.close()
            # wali: menu Fiqih lewat "Lainnya" di Beranda wali
            c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await c.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:300]))
            from _jalur import URL_DIST
            await pg.goto(URL_DIST); await pg.evaluate("localStorage.clear()"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
            await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
            await pg.locator(".demo-acc").nth(3).click(); await pg.wait_for_timeout(4500)
            ada = await pg.evaluate("[...document.querySelectorAll('.tile-lb')].some(x=>x.textContent.trim()==='Fiqih & Kitab')")
            if not ada:
                await pg.locator(".home-menu-more").first.click(); await pg.wait_for_timeout(600)
            await pg.locator(".tile:has(.tile-lb:text-is('Fiqih & Kitab'))").first.click(); await pg.wait_for_timeout(800)
            cek("wali: layar Fiqih terbuka", await pg.locator(".fq .tja-top").count() == 1)
            await pg.locator(".tq-bank .tq-b").first.click(); await pg.wait_for_timeout(700)
            await pg.screenshot(path=str(O / "wali_masalah.png"), full_page=True)
            cek("wali: masalah tampil", await pg.locator(".tq-inti").count() == 1 and await pg.locator(".tq-dasar article").count() >= 1)
            await c.close(); await b.close()
    finally:
        srv.terminate()
        shutil.rmtree(Path(DIST) / "tes_fq", ignore_errors=True)
    print("ERR", err); print("GAGAL", gagal)
asyncio.run(main())
