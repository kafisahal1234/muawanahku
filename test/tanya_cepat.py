# Uji asap Tanya Kitab (dijalankan GitHub Actions): jawaban bank tanpa AI, kotak kesimpulan, WhatsApp berteks Arab, PDF, hasil cari Maktabah.
# Server dist :8765. Layanan AI tidak dihubungi.
import sys, re, urllib.parse; sys.path.insert(0, "test")
from playwright.sync_api import sync_playwright
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True).new_page()
    g.on("pageerror", lambda e: cek(False, "galat " + str(e)[:200]))
    g.route("**/firebasevertexai.googleapis.com/**", lambda r: r.abort())
    g.goto(URL); g.wait_for_selector(".tmh", timeout=20000); g.wait_for_timeout(3500)
    lebar = lambda: g.evaluate("document.documentElement.scrollWidth-innerWidth")
    g.evaluate("__nav.go('tanyaKitab',{q:'Apa saja rukun Islam?',bank:'p-rukun-islam',t:1})"); g.wait_for_selector(".sj-inti", timeout=60000)
    cek("Kesimpulan".lower() in g.locator(".sj-inti header").inner_text().lower(), "kotak kesimpulan"); cek("Safinatun Najah" in g.locator(".sj-inti footer").inner_text(), "kitab dasar")
    cek(g.locator(".tk-bagi button").count() == 3, "tiga tombol"); cek(lebar() <= 0, "jawaban meluber")
    g.locator(".tk-asal>button").click(); cek(g.locator(".tk-asal li").count() == 4, "asal jawaban")
    g.evaluate("()=>{navigator.share=undefined;window.open=u=>{window.__wa=u}}"); g.locator(".tk-bagi button.wa").click(); g.wait_for_timeout(300)
    wa = urllib.parse.unquote(g.evaluate("window.__wa||''")); cek(bool(re.search("[\u0600-\u06FF]{3}", wa)), "teks Arab di WhatsApp"); cek("Kesimpulan" in wa, "kesimpulan di WhatsApp")
    g.locator(".tk-bagi button.pdf").click(); g.wait_for_function("document.querySelector('.tk-pdf-k')&&/halaman|Gagal/.test(document.querySelector('.tk-pdf-k').textContent)", timeout=60000)
    cek("halaman" in g.locator(".tk-pdf-k").inner_text(), "PDF jadi"); g.locator(".sheet-h .icon-btn").click(); g.wait_for_timeout(500)
    g.evaluate("__nav.go('fiqihMasalah',{id:'p-syarat-wudhu'})"); g.wait_for_selector(".sj-inti", timeout=30000); cek(lebar() <= 0, "halaman soal meluber")
    g.evaluate("__nav.go('fiqihMasalah',{id:'qunut-subuh'})"); g.wait_for_selector(".fq-eb button", timeout=30000); cek(g.locator(".fq-intip, .fq-potong").count() == 0, "masih ada foto PDF lama"); cek(lebar() <= 0, "rujukan meluber")
    g.locator(".fq-eb button").first.click(); g.wait_for_selector(".mk-hal, .mk-baca, article", timeout=60000); cek(g.locator(".fq-eb").count() == 0, "e-book terbuka")
    g.evaluate("__nav.go('tanyaKitab',{q:'apa saja yang membatalkan wudhu',t:2})"); g.wait_for_selector(".jk-buku", timeout=30000); g.wait_for_selector(".sj-inti", timeout=60000)
    g.evaluate("__nav.go('maktabah')"); g.wait_for_selector("input[aria-label='Cari di Maktabah']"); g.fill("input[aria-label='Cari di Maktabah']", "apa saja rukun iman")
    g.wait_for_selector(".mk-jawab", timeout=30000); cek(lebar() <= 0, "Maktabah meluber")
    b.close()
print("TANYA SALAH", len(SALAH))
