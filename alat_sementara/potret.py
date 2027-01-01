# Gambar kitab abisyuja untuk dibandingkan: info, sampul, halaman judul, hasil cari. Data contoh. argv: awalan nama
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, "test/pwseed"); import sitecustomize as SC
O = Path("keluar"); O.mkdir(exist_ok=True); A = sys.argv[1]; URL = "http://localhost:8765/index.html"
with sync_playwright() as p:
    b = p.chromium.launch()
    for nm, w, h, tema in [("hp", 390, 844, "terang"), ("gelap", 390, 844, "gelap"), ("pc", 1280, 800, "terang")]:
        c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 1000 else 1, has_touch=w < 1000, is_mobile=w < 1000, service_workers="block"); c.add_init_script(SC.JS)
        g = c.new_page(); g.goto(URL); g.evaluate("t => { localStorage.setItem('mq:kitab.tema', t); localStorage.setItem('mk_tema', t); localStorage.setItem('mq:adzan', '0'); localStorage.setItem('mk_user', JSON.stringify({kind:'tamu',id:'tamu'})) }", tema)
        g.goto(URL); g.wait_for_function("window.__nav && __nav.user", timeout=20000); g.wait_for_timeout(2500)
        foto = lambda n: g.screenshot(path=str(O / f"{A}_{nm}_{n}.jpg"), type="jpeg", quality=80)
        g.evaluate("__nav.go('maktabahKitab', {k:'abisyuja'})"); g.wait_for_timeout(1000); foto("info")
        g.evaluate("__nav.go('maktabahBaca', {k:'abisyuja', awal:1})"); g.wait_for_selector(".mk-dp-judul", timeout=20000); g.wait_for_timeout(900); foto("sampul")
        g.locator(".mk-dp-judul").scroll_into_view_if_needed(); g.wait_for_timeout(600); foto("judul")
        g.evaluate("__nav.go('maktabah')"); g.wait_for_timeout(900); g.locator(".mk-cari input").first.fill("abi syuja"); g.wait_for_timeout(1200); foto("cari")
        g.evaluate("__nav.go('fiqihBab', {id:'zakat'})"); g.wait_for_timeout(1500); g.locator(".fq-fasal").first.scroll_into_view_if_needed(); g.wait_for_timeout(400); foto("bab")
        c.close()
    b.close()
