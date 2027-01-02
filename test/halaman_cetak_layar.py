# Halaman kitab mengikuti cetakan di pembaca Maktabah (tamu, HP terang, HP gelap, PC): nomor halaman cetak, daftar isi menuju fasal yang
# benar, terjemah per halaman, tidak meluber → test/out/cetak_*.png. Harus "CETAK SALAH 0". Server dist :8765.
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
import sitecustomize as SC
O = Path(__file__).parent / "out"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
# kitab: (halaman cetak pertama, terakhir, n fasal yang mulai di tengah/awal halaman, halaman cetaknya, jumlah fasal, halaman tempat fasal terakhir mulai)
KITAB = {"ajurumiyah": (5, 23, 2, 6, 29, 22), "waraqat": (7, 31, 5, 13, 22, 31), "jazariyah": (7, 23, 9, 17, 17, 23), "ayyuhal": (257, 267, 7, 259, 32, 267), "hidayah": (25, 70, 8, 38, 43, 67), "abisyuja": (2, 48, 14, 7, 130, 48)}
salah, err = [], []
def cek(n, ok, ket=""):
    if not ok: salah.append(n); print("GAGAL", n, str(ket)[:200])
angka = lambda x: "".join("٠١٢٣٤٥٦٧٨٩"[int(d)] for d in str(x))
with sync_playwright() as p:
    b = p.chromium.launch()
    for nama, w, h, tema in [("hp", 390, 844, "terang"), ("hp_gelap", 360, 720, "gelap"), ("pc", 1280, 800, "terang")]:
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=w < 1000, is_mobile=w < 1000, service_workers="block"); c.add_init_script(SC.JS)
        g = c.new_page(); g.on("pageerror", lambda e: err.append(str(e)[:300])); g.goto(URL)
        g.evaluate("t => { localStorage.setItem('mq:kitab.tema', t); localStorage.setItem('mq:adzan', '0'); localStorage.setItem('mk_user', JSON.stringify({kind:'tamu',id:'tamu'})) }", tema)
        g.goto(URL); g.wait_for_function("window.__nav && __nav.user", timeout=20000); g.wait_for_timeout(2500)
        for k, (awal, akhir, n, hn, fasal, ht) in KITAB.items():
            t = f"{nama}_{k}"
            g.evaluate(f"__nav.go('maktabahBaca', {{k:'{k}', awal:1}})"); g.wait_for_selector(".mk-hal:not(.mk-kr)", timeout=20000); g.wait_for_timeout(900)
            cek(t + " pil halaman cetak", (g.get_attribute(".mk-pil", "data-hal") or "").endswith(f"/ {akhir}"), g.get_attribute(".mk-pil", "data-hal"))
            cek(t + " jumlah halaman", g.locator(".mk-hal").count() >= 3)
            cek(t + " nomor halaman pertama", angka(awal) in g.locator("#mkh-0 .mk-nohal").inner_text(), g.locator("#mkh-0 .mk-nohal").inner_text())
            g.screenshot(path=str(O / f"cetak_{t}_depan.png"))
            g.evaluate(f"__nav.go('maktabahBaca', {{k:'{k}', n:{n}}})"); g.wait_for_timeout(1400)
            hal = g.locator(".mk-hal", has=g.locator(".mk-nohal", has_text=f"- {angka(hn)} -"))
            cek(t + f" fasal {n} ada di halaman {hn}", hal.count() == 1 and hal.first.bounding_box()["y"] < h, hal.count())
            g.screenshot(path=str(O / f"cetak_{t}_baca.png"))
            if nama == "hp": print("ISI", k, hn, " | ".join(hal.first.inner_text().split("\n"))[:600])
            hal.first.locator("button", has_text="Terjemahkan").click(); g.wait_for_timeout(700)
            cek(t + " terjemah tampil", hal.first.locator(".mk-tr").count() > 0 and hal.first.locator(".mk-ar, .mk-bait").count() > 0)
            g.screenshot(path=str(O / f"cetak_{t}_terjemah.png"))
            cek(t + " tidak meluber", g.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
            if w < 1000:
                g.locator("[aria-label='Daftar isi']").first.click(); g.wait_for_timeout(600)
                baris = g.locator(".mk-isi .mk-isi-r"); cek(t + " daftar isi per fasal", baris.count() >= fasal, baris.count())
                g.screenshot(path=str(O / f"cetak_{t}_isi.png")); baris.last.click(); g.wait_for_timeout(1200)
                cek(t + " daftar isi ke fasal terakhir", g.locator(".mk-hal .mk-nohal", has_text=f"- {angka(ht)} -").count() == 1)
                g.screenshot(path=str(O / f"cetak_{t}_akhir.png"))
        # v29.3 judul asli dengan sebutan lain (`kenal`), dan tetap ketemu dengan semua namanya
        g.evaluate("__nav.go('maktabahKitab', {k:'abisyuja'})"); g.wait_for_timeout(900)
        cek(nama + " judul asli", g.locator(".mk-info h1").inner_text() == "Al-Ghayah wat Taqrib", g.locator(".mk-info h1").inner_text())
        cek(nama + " keterangan Abi Syuja'", g.locator(".mk-info-kiri > .mk-kenal").inner_text() == "Matan Abi Syuja'")
        g.screenshot(path=str(O / f"judul_{nama}_info.png"))
        g.evaluate("__nav.go('maktabahBaca', {k:'abisyuja', awal:1})"); g.wait_for_selector(".mk-dp-judul", timeout=20000); g.locator(".mk-dp-judul").scroll_into_view_if_needed(); g.wait_for_timeout(700)
        cek(nama + " halaman judul", "Dikenal sebagai Matan Abi Syuja'" in g.locator(".mk-dp-judul").inner_text()); g.screenshot(path=str(O / f"judul_{nama}_halaman.png"))
        g.evaluate("__nav.go('maktabah')"); g.wait_for_timeout(900)
        for i, q in enumerate(["abi syuja", "taqrib", "ghayah", "ابي شجاع", "الغاية"]):
            g.locator(".mk-cari input").first.fill(q); g.wait_for_timeout(900)
            cek(f"{nama} cari {q}", g.locator(".mk-kk", has_text="Al-Ghayah wat Taqrib").count() >= 1)
            if not i: g.screenshot(path=str(O / f"judul_{nama}_cari.png"))
        cek(nama + " judul tidak meluber", g.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        c.close()
    b.close()
print("CETAK SALAH", len(salah), "ERR", err)
sys.exit(1 if salah or err else 0)
