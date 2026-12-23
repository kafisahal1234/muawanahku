# Uji asap Kuis (dijalankan GitHub Actions): semua tab, papan juara, pemain, dan Sambung Ayat dibuka sebagai tamu tanpa galat.
# Server dist :8765. Qari tidak dihubungi.
import sys; sys.path.insert(0, "test")
from playwright.sync_api import sync_playwright
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True).new_page()
    g.on("pageerror", lambda e: cek(False, "galat " + str(e)[:200]))
    g.route("**/everyayah.com/**", lambda r: r.abort())
    g.add_init_script("localStorage.setItem('mq:adzan','0')")  # layar adzan menutupi tombol bila uji jalan pas waktu sholat
    g.goto(URL); g.wait_for_selector(".tmh", timeout=20000); g.wait_for_timeout(3500)
    g.locator(".tm-ubin .tile", has_text="Kuis").click(); g.wait_for_selector("#ti-nama"); g.fill("#ti-nama", "Fulan"); g.locator(".ti-u button").nth(1).click(); g.locator(".ti button[type=submit]").click()
    g.wait_for_selector(".lb-tab button", timeout=15000); cek(g.locator(".lb-tab button").count() == 4, "empat tab")
    for i in range(4):
        g.locator(".lb-tab button").nth(i).click(); g.wait_for_timeout(500)
        cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"tab {i} meluber")
    g.locator(".lb-tab button").nth(2).click(); g.wait_for_selector(".jr")
    g.locator(".lb-tab button").nth(0).click()
    g.locator(".qz-siapa").click(); g.wait_for_selector(".pmn-l"); g.get_by_role("button", name="Tambah nama", exact=True).click(); g.fill("#pmn-nama", "Budi"); g.locator(".pmn form button[type=submit]").click()
    g.wait_for_selector(".qz-gols"); g.locator(".qz-gols button").nth(0).click(); g.wait_for_timeout(400); cek("Budi" in g.locator(".qz-siapa").inner_text(), "nama baru main sebagai anak-anak"); g.locator(".qz-siapa").click(); g.wait_for_timeout(300)
    cek(g.locator(".pmn-l li").count() == 2, "tambah nama"); g.locator(".sheet-h .icon-btn").click(); g.wait_for_timeout(500)
    g.locator(".lb-tab button").nth(1).click(); g.locator(".sb-pintu").first.click(); g.wait_for_selector(".sb-sr", timeout=20000); cek(g.locator(".sb-sr").count() == 37, "37 surah")
    g.locator(".sb-cara button").nth(2).click(); g.locator(".sb-sr").nth(2).click(); g.wait_for_selector(".sb-op button")
    g.locator(".sb-tunjuk").click(); g.wait_for_timeout(300); cek(g.locator(".sb-op button.bantu").count() == 1, "petunjuk")
    n = 0
    while g.locator(".kl-piala").count() == 0 and n < 80:
        n += 1; g.wait_for_function("!__kuisSambung.sesi().jeda")
        if g.evaluate("!!__kuisSambung.sesi().hasil"): break
        g.evaluate("()=>{const s=__kuisSambung.sesi(),y=s.ayat[s.n].k[s.p];[...document.querySelectorAll('.sb-op button')].find(e=>e.textContent===y).click()}"); g.wait_for_timeout(60)
    g.wait_for_selector(".kl-piala", timeout=10000); cek(g.locator(".sb-jlj button").count() == 3, "jelajahi")
    g.evaluate("__nav.go('cariSemua')"); g.wait_for_selector(".search input"); g.fill(".search input", "ikhlas"); g.wait_for_timeout(1500)
    g.get_by_text("Hafalkan di Sambung Ayat").first.click(); g.wait_for_selector(".sb-op button", timeout=10000)
    b.close()
print("KUIS SALAH", len(SALAH))
