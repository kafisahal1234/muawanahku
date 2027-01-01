# Games Islami: empat permainan bergerak (Lari, Ketapel, Gelembung, Menara) dari Beranda sampai hasil (server dist :8765).
# python3 test/seru_layar.py [390|1440] [gelap]  → test/out/seru/*.png, harus "SERU SALAH 0"
import os, sys
from playwright.sync_api import sync_playwright
W = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 390; GELAP = "gelap" in sys.argv; H = 900 if W > 1000 else 844
OUT = f"test/out/seru/{W}{'g' if GELAP else ''}_"; os.makedirs("test/out/seru", exist_ok=True); SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={"width": W, "height": H}, has_touch=W < 1000, is_mobile=W < 1000); g = c.new_page(); g.set_default_timeout(12000)
    g.on("pageerror", lambda e: cek(False, "galat " + str(e)[:200]))
    g.add_init_script("localStorage.setItem('mq:adzan','0');" + ("localStorage.setItem('mk_tema','gelap');" if GELAP else ""))
    g.goto("http://localhost:8765/"); g.wait_for_selector(".tmh", timeout=20000); g.wait_for_timeout(1200)
    if GELAP: g.evaluate("document.documentElement.dataset.tema='gelap'")
    def foto(n): g.wait_for_timeout(500); g.screenshot(path=OUT + n + ".png"); cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1, n + " meluber")
    g.evaluate("__nav.go('kuis')"); g.wait_for_timeout(800)
    if g.locator("#ti-nama").count(): g.fill("#ti-nama", "Fulan"); g.locator(".ti button[type=submit]").click()
    g.wait_for_selector(".gi-awal .rk button"); cek(g.locator(".gi-awal .rk button").count() == 3, "tiga mode"); foto("0_mode"); g.locator(".gi-awal .rk button").nth(1).click()
    g.wait_for_selector(".srg .utama"); cek(g.locator(".srg .k").count() == 3, "tiga permainan lain"); cek(g.locator(".gi-pintu button").count() == 5, "lima pintu"); foto("1_beranda")
    for i, n in enumerate(["lari", "ketapel", "gelembung", "menara"]):
        (g.locator(".srg .utama") if not i else g.locator(".srg .k").nth(i - 1)).click(); g.wait_for_selector(".sr-layar canvas", timeout=20000); g.wait_for_timeout(1200); foto("2_" + n)
        m = g.locator(".sr-layar button", has_text="Mulai"); cek(m.count() == 1, n + ": tombol Mulai"); m.click(); g.wait_for_timeout(2600); foto("3_" + n)
        if n == "menara":  # lantai dijatuhkan sampai meleset: hasilnya tampil dan bisa dimainkan lagi
            for _ in range(60):
                if g.locator(".sr-hasil").count(): break
                j = g.locator(".sr-soal:not([hidden]) button")
                if j.count(): j.first.click()
                else: g.mouse.click(W / 2, H * .7)
                g.wait_for_timeout(230)
            g.wait_for_selector(".sr-hasil .kl-lanjut"); foto("4_hasil"); g.locator(".sr-hasil .kl-lanjut").click(); g.wait_for_timeout(700); cek(g.locator(".sr-hasil").count() == 0, "main lagi")
        g.evaluate("__nav.back()"); g.wait_for_selector(".srg .utama")
    b.close()
print("SERU SALAH", len(SALAH), SALAH)
