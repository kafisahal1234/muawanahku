# v27.1 Balasan komentar Kabar tertutup dulu: lembar komentar akun, halaman kabar, dan tamu. HP terang + PC gelap.
# Jalankan setelah build dan server lokal 8765: PYTHONPATH=test/pwseed python3 test/balasan_layar.py → "BALASAN SALAH 0", gambar di test/out/balasan/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
import _demo; from _demo import masuk; URL_DIST = _demo.URL_DIST = "http://localhost:8765/"
O = OUT / "balasan"; O.mkdir(parents=True, exist_ok=True); SALAH = []
def cek(ok, t):
    if not ok: SALAH.append(t); print("SALAH:", t)
ISI = """(() => { const k='muawanahku_demo_v1', d=JSON.parse(localStorage.getItem(k)), t=Date.now(); d.pengumuman={pU1:{judul:'Pengumuman contoh',isi:'Santri membawa mushaf masing-masing.',kategori:'kegiatan',ts:t-3600e3,oleh:'syamsul'}};
  const km=(oleh,teks,m,balas)=>({kabar:ID,oleh,teks,ts:t-m*60e3,...(balas?{balas}:{})});
  d.kabarKomen={a:km('syamsul','Barakallahu fiikum',50),a1:km('hidayat','Aamiin',40,'a'),b:km('hidayat','Semoga istiqamah',35),b1:km('syamsul','Aamiin ya Rabb',30,'b'),b2:km('kaafi','Jazakallahu khairan',25,'b'),b3:km('syamsul','Wa iyyakum',20,'b'),c:km('kaafi','MasyaAllah',10)};
  localStorage.setItem(k,JSON.stringify(d)); })()"""
async def periksa(pg, akar, baris, nama):
    L = pg.locator(akar); t = L.locator(".ig-km-lihat")
    cek(await L.locator(baris).count() == 3, nama + ": awalnya harus 3 komentar tanpa balasan")
    cek(await t.all_inner_texts() == ["Lihat 1 balasan lainnya", "Lihat 3 balasan lainnya"], nama + ": tulisan " + str(await t.all_inner_texts()))
    await pg.screenshot(path=str(O / f"{nama}_tutup.png"))
    await t.nth(1).click(); await pg.wait_for_timeout(300); cek(await L.locator(baris).count() == 6, nama + ": 3 balasan terbuka")
    await pg.screenshot(path=str(O / f"{nama}_buka.png"))
    cek(await t.nth(1).inner_text() == "Sembunyikan balasan", nama + ": tombol tutup"); await t.nth(1).click(); await pg.wait_for_timeout(300); cek(await L.locator(baris).count() == 3, nama + ": tertutup lagi")
async def jalan(b, w, h, tema):
    pg = await b.new_page(viewport={"width": w, "height": h}); err = []; pg.on("pageerror", lambda e: err.append(str(e)[:200])); n = f"{w}_{tema}"
    await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
    await pg.evaluate("t=>localStorage.setItem('mq:tamu-uji','1')", tema)
    await pg.evaluate(ISI.replace("ID", "'x'"))
    # tamu lebih dulu, untuk mengetahui id kabar
    await pg.reload(); await pg.wait_for_function("window.__nav", timeout=30000); await pg.wait_for_timeout(1500); await pg.evaluate("__nav.setTab('kabarTab')"); await pg.wait_for_selector(".ig-post[data-id*=pU1]", timeout=15000)
    idk = await pg.locator(".ig-post[data-id*=pU1]").get_attribute("data-id"); await pg.evaluate(ISI.replace("ID", repr(idk)))
    await pg.reload(); await pg.wait_for_function("window.__nav", timeout=30000); await pg.wait_for_timeout(1500); await pg.evaluate("t=>{document.documentElement.dataset.tema=t}", tema); await pg.evaluate("__nav.setTab('kabarTab')")
    await pg.locator(f".ig-post[data-id='{idk}'] .ig-ib[aria-label^=Komentar]").click(timeout=15000); await pg.wait_for_timeout(600); await periksa(pg, ".tm-komen", ".ig-km", n + "_tamu")
    await pg.evaluate("localStorage.removeItem('mq:tamu-uji')"); await masuk(pg, "kaafi"); await pg.evaluate("t=>{document.documentElement.dataset.tema=t}", tema); await pg.evaluate("__nav.setTab('kabarTab')"); await pg.wait_for_timeout(900)
    await pg.locator(f".ig-post .ig-ib[aria-label='Komentar · 7']").first.click(); await pg.wait_for_timeout(600); await periksa(pg, ".ig-ks-list", ".ig-km", n + "_akun")
    await pg.locator(".ig-ks-list .ig-km-a button:text-is('Balas')").nth(1).click(); await pg.wait_for_timeout(200); cek(await pg.locator(".ig-km.balasan").count() == 0, n + ": menekan Balas tidak membuka balasan lain")
    i = pg.locator(".ig-ks-in input"); await i.fill(await i.input_value() + "aamiin"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(600)
    cek(await pg.locator(".ig-km.balasan").count() == 4 and "aamiin" in await pg.locator(".ig-km.balasan").last.inner_text(), n + ": balasan terkirim terlihat")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600); await pg.evaluate("i=>{const d=JSON.parse(localStorage.getItem('muawanahku_demo_v1'));__nav.go('kabar',{id:i})}", idk); await pg.wait_for_timeout(900)
    L = pg.locator(".kb-komen"); cek(await L.locator(".kb-c").count() == 3, n + ": halaman kabar tertutup"); await L.locator(".ig-km-lihat").first.click(); await pg.wait_for_timeout(300); cek(await L.locator(".kb-c.balasan").count() == 1, n + ": halaman kabar terbuka"); await L.scroll_into_view_if_needed(); await pg.screenshot(path=str(O / f"{n}_halaman.png"))
    cek(not err, n + ": " + str(err)); await pg.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for x in ((390, 844, "terang"), (1280, 800, "gelap")):
            try: await jalan(b, *x)
            except Exception as e: cek(False, str(e)[:500])
        await b.close(); print("BALASAN SALAH", len(SALAH))
asyncio.run(main())
