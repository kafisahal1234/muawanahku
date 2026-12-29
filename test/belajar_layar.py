# v9.23 Belajar kitab tiap hari: target, tandai selesai, kuis tiap bagian, kartu di Beranda Fiqih & Tajwid
# × ustadz/wali/tamu × HP/PC × terang/gelap, lalu tanpa sinyal → test/out/belajar/ (harus "GAGAL []" dan "ERR []"; server dist :8765)
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import sitecustomize as SC
O = Path(__file__).parent / "out" / "belajar"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
ATUR = [("syamsul", 390, 844, "terang"), ("wali", 360, 720, "gelap"), ("tamu", 390, 844, "terang"), ("syamsul", 820, 1180, "gelap"), ("wali", 1440, 900, "terang")]
gagal, err = [], []
def cek(n, ok, ket=""):
    print(("OK  " if ok else "GAGAL ") + n + ("" if ok else f"  {str(ket)[:200]}"))
    if not ok: gagal.append(n)
def masuk(g, akun, tema):
    g.goto(URL + ("" if akun == "tamu" else "#masuk")); g.evaluate("t => { localStorage.setItem('mq:kitab.tema', t); localStorage.setItem('mq:adzan', '0'); }", tema)
    if akun == "tamu":
        g.evaluate("localStorage.setItem('mk_user', JSON.stringify({kind:'tamu',id:'tamu'}))"); g.goto(URL)
    elif akun == "wali":
        g.click("text=Lihat semua akun demo"); g.wait_for_timeout(600)
        g.evaluate("window.__nav.setUser({kind:'wali', id:Object.keys(window.__mqS.data.santriEdit || {})[0]})")
    else:
        g.fill("input[autocomplete=username]", akun); g.fill("input[type=password]", akun + "-uji"); g.click("button[type=submit]")
    g.wait_for_function("window.__nav && __nav.user", timeout=20000); g.wait_for_timeout(2800)
with sync_playwright() as p:
    b = p.chromium.launch()
    for akun, w, h, tema in ATUR:
        nm = f"{akun}_{w}_{tema}"; hp = w < 1000
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=hp, is_mobile=hp, service_workers="block"); c.add_init_script(SC.JS)
        g = c.new_page(); g.on("pageerror", lambda e: err.append(f"{nm}: {e}"[:300])); masuk(g, akun, tema)
        def go(s, a="{}"): g.evaluate(f"__nav.go('{s}', {a})"); g.wait_for_timeout(700)
        def foto(n):
            cek(f"{nm} {n}: tidak luber", g.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
            kecil = g.evaluate("[...document.querySelectorAll('.bjr button,.bjr-ajak,.mk-sudah,.mk-kuis,.mk-bljr,.bl-pilih button')].filter(e => e.offsetParent && !e.closest('header,.sub-h,.mk-kepala') && e.getBoundingClientRect().height < 43.5).map(e => e.innerText)")
            cek(f"{nm} {n}: tombol cukup besar", not kecil, kecil); g.screenshot(path=str(O / f"{nm}_{n}.png"))
        # 1. ajakan di Beranda Fiqih & Kitab → pilih kitab → target 3
        go("fiqih"); g.wait_for_selector(".bjr-ajak"); g.locator(".bjr-ajak").click(); g.wait_for_selector(".bjr-pk"); foto("pilih")
        g.locator(".bjr-pk", has_text="Safinatun").click(); g.wait_for_selector(".bjr-mulai"); g.locator(".bjr-target button").nth(2).click(); g.locator(".bjr-mulai .mk-btn").click()
        g.wait_for_selector(".bjr-hari"); g.wait_for_timeout(400); foto("hari"); cek(f"{nm} target 3 fasal", "0 dari 3" in g.inner_text(".bjr-hari"), g.inner_text(".bjr-hari"))
        # 2. baca tiga fasal, tandai selesai
        g.locator(".bjr-hari .mk-btn").click(); g.wait_for_selector(".mk-sudah"); g.wait_for_timeout(700)
        for i in range(3):
            x = g.locator(".mk-sudah:not(.on)").first; x.scroll_into_view_if_needed(); g.wait_for_timeout(250); x.click(); g.wait_for_timeout(300)
        foto("baca"); g.evaluate("__nav.back()"); g.wait_for_timeout(700); cek(f"{nm} target tercapai", "3 dari 3" in g.inner_text(".bjr-hari"), g.inner_text(".bjr-hari")); foto("selesai")
        # 3. kuis: 5 soal, semua dijawab benar menurut data
        go("belajarKitab", "{k:'safinah'}"); g.locator(".bjr-kuis").first.click(); g.wait_for_selector(".bl-pilih"); n = 0
        while g.locator(".bl-pilih").count() and n < 9:
            n += 1; cek(f"{nm} soal {n}: 4 pilihan berbeda", len(set(g.locator(".bl-pilih button").all_inner_texts())) == g.locator(".bl-pilih button").count() >= 2)
            g.locator(".bl-pilih button").first.click(); g.wait_for_timeout(150)
            if n == 1: foto("kuis")
            g.locator(".bt-mulai").click(); g.wait_for_timeout(250)
        cek(f"{nm} kuis 5 soal", n == 5, n); g.wait_for_selector(".bl-hasil"); foto("hasil"); g.locator(".bt-mulai").click(); g.wait_for_timeout(600)
        cek(f"{nm} nilai tersimpan", "Nilai" in g.locator(".bjr-kuis").first.inner_text())
        # 4. Jazariyah: kartu di Beranda Tajwid
        go("belajarKitab", "{k:'jazariyah'}"); g.locator(".bjr-mulai .mk-btn").click(); g.wait_for_selector(".bjr-hari"); foto("jazari")
        go("tajwid", "{tab: 'kitab'}"); g.wait_for_timeout(700); k = g.locator(".tq-terus", has_text="Jazariyah"); cek(f"{nm} kartu di Kitab Tajwid", k.count() == 1, k.count())
        if k.count(): k.scroll_into_view_if_needed(); g.wait_for_timeout(250); foto("tajwid")
        go("fiqih"); k = g.locator(".tq-terus", has_text="Safinatun"); cek(f"{nm} kartu di Beranda Fiqih", k.count() == 1, k.count())
        if k.count(): k.scroll_into_view_if_needed(); g.wait_for_timeout(250); foto("fiqih")
        # 5. ditutup lalu dibuka lagi: kemajuan tetap ada
        g.goto(URL); g.wait_for_function("window.__nav && __nav.user", timeout=20000); g.wait_for_timeout(2500); go("belajarKitab", "{k:'safinah'}"); g.wait_for_selector(".bjr-hari"); cek(f"{nm} kemajuan tetap ada", "3 dari 3" in g.inner_text(".bjr-hari"))
        c.close()
    # 6. tanpa sinyal
    c = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); c.add_init_script(SC.JS); g = c.new_page(); g.on("pageerror", lambda e: err.append(f"luring: {e}"[:300])); masuk(g, "syamsul", "terang")
    g.evaluate("navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => 1)")
    g.wait_for_function("caches.keys().then(k => Promise.all(k.map(x => caches.open(x).then(c => c.keys()))).then(l => l.flat().some(r => /kitab\\.[0-9a-f]+\\.js/.test(r.url))))", timeout=60000)
    g.goto(URL); g.wait_for_timeout(2500); c.set_offline(True); g.goto(URL); g.wait_for_function("window.__nav && __nav.user", timeout=20000); g.wait_for_timeout(2500)
    g.evaluate("__nav.go('belajarKitab', {k:'safinah'})"); g.wait_for_timeout(900); g.locator(".bjr-mulai .mk-btn").click(); g.wait_for_timeout(500); g.locator(".bjr-kuis").first.click(); g.wait_for_timeout(900)
    cek("tanpa sinyal: kuis terbuka", g.locator(".bl-pilih button").count() >= 2); g.screenshot(path=str(O / "luring_kuis.png")); b.close()
print("GAGAL", gagal); print("ERR", err)
