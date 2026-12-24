# Uji asap Kuis (dijalankan GitHub Actions): semua tab, papan juara, pemain, dan Sambung Ayat dibuka sebagai tamu tanpa galat.
# Server dist :8765. Qari tidak dihubungi.
import os, sys; os.makedirs("test/out", exist_ok=True); sys.path.insert(0, "test")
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
    g.locator(".tm-ubin .tile", has_text="Games Islami").click(); g.wait_for_selector("#ti-nama"); g.fill("#ti-nama", "Fulan"); cek(g.locator(".ti-u").count() == 0, "tidak ditanya umur"); g.locator(".ti button[type=submit]").click()
    g.wait_for_selector(".gi-awal .rk button"); g.locator(".gi-awal .rk button").nth(2).click(); g.wait_for_selector(".lb-tab button", timeout=15000); cek(g.locator(".lb-tab button").count() == 4, "empat tab")
    for i in range(4):
        g.locator(".lb-tab button").nth(i).click(); g.wait_for_timeout(500)
        cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"tab {i} meluber")
    g.locator(".lb-tab button").nth(3).click(); g.wait_for_selector(".jr")
    g.evaluate("()=>{const d=new Date(Date.now()+7*36e5);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);const w=d.toISOString().slice(0,10);window.__papan=Array.from({length:130},(_,i)=>({id:'x'+i,nama:'Contoh'+i,peran:i%3?'tamu':'pondok',poin:2000-i,pekan:w,urut:+w.replace(/-/g,'')*1e7+1500-i,ts:i}))}")
    g.locator(".lb-tab button").nth(0).click(); g.locator(".lb-tab button").nth(3).click(); g.wait_for_selector(".jr-podium"); cek(g.locator(".jr-l li").count() == 97, "semua peringkat tampil, bukan hanya tiga besar"); g.wait_for_timeout(1500); g.screenshot(path="test/out/kuis_juara.png")
    g.locator(".jr-lagi").click(); g.wait_for_timeout(300); cek(g.locator(".jr-l li").count() == 127, "peringkat berikutnya"); cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, "papan juara meluber")
    g.locator(".lb-tab button").nth(0).click()
    g.locator(".qz-siapa").click(); g.wait_for_selector(".pmn-l"); g.get_by_role("button", name="Tambah nama", exact=True).click(); g.fill("#pmn-nama", "Budi"); g.locator(".pmn form button[type=submit]").click()
    g.wait_for_timeout(600); (g.locator(".sheet-h .icon-btn").click() if g.locator(".sheet-h .icon-btn").count() else None); g.wait_for_timeout(500); (g.locator(".gi-awal .rk button").nth(2).click() if g.locator(".gi-awal").count() else None); g.wait_for_selector(".qz-siapa"); cek("Budi" in g.locator(".qz-siapa").inner_text(), "nama baru jadi pemain"); g.locator(".gi-mode button").nth(1).click(); g.evaluate("__nav.go('kuisRak',{})"); g.wait_for_selector(".qz-tema button"); cek(g.locator(".qz-tema button", has_text="Hewan").count() == 1, "pilihan Anak"); g.evaluate("__nav.back()"); g.wait_for_selector(".qz-siapa"); g.locator(".gi-mode button").nth(2).click(); g.wait_for_timeout(300); g.locator(".qz-siapa").click(); g.wait_for_timeout(300)
    cek(g.locator(".pmn-l li").count() == 2, "tambah nama"); g.locator(".sheet-h .icon-btn").click(); g.wait_for_timeout(500)
    g.evaluate("__nav.go('kuisPermainan',{})"); g.locator(".sb-pintu").first.click(); g.wait_for_selector(".sb-sr", timeout=20000); cek(g.locator(".sb-sr").count() == 37, "37 surah")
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
    # Praktik dan Jalan hari ini
    def lebar(apa): cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, apa + " meluber")
    def foto(n): g.wait_for_timeout(900); g.screenshot(path=f"test/out/{n}.png", full_page=True)
    g.evaluate("__nav.go('kuisPraktik',{})"); g.wait_for_selector(".pk-modul button"); foto("praktik_pilih"); lebar("praktik")
    for mid in ["wudhu", "sholat"]:
        g.evaluate("id=>__nav.go('kuisPraktik',{id})", mid); g.wait_for_selector(".pk-kendali", timeout=15000)
        for i in range(4): g.locator(".pk-kendali button").nth(2).click()
        foto(f"praktik_{mid}_tonton"); lebar(mid)
    n = 0
    while g.locator(".pk-kendali button").nth(2).is_enabled() and n < 20: g.locator(".pk-kendali button").nth(2).click(); n += 1
    g.locator(".pk-tab button").nth(1).click(); g.wait_for_selector(".pk-pilih button")
    urut = ["Niat", "Takbiratul ihram", "Berdiri", "Membaca Al-Fatihah", "Ruku'", "I'tidal", "Sujud pertama", "Duduk di antara dua sujud", "Sujud yang kedua", "Tasyahhud akhir dan duduknya", "Sholawat kepada Nabi ﷺ", "Salam"]
    for t in urut: g.locator(".pk-pilih button").get_by_text(t, exact=True).click()
    cek(g.locator(".pk-pilih button").count() == 0, "susun selesai"); foto("praktik_susun")
    g.locator(".pk-tab button").nth(2).click(); g.wait_for_selector(".pk-teks"); foto("praktik_praktikkan")
    for i in range(12): g.locator(".kl-lanjut").click()
    cek(g.locator(".pk-pandu").count() == 1, "praktik selesai")
    g.evaluate("__nav.go('kuisJalan',{})"); g.wait_for_selector(".pk-jalan"); foto("jalan_awal"); lebar("jalan")
    g.locator(".pk-jalan .kl-lanjut").first.click(); g.wait_for_selector(".pk-kendali", timeout=15000)
    n = 0
    while g.locator(".pk-kendali button").nth(2).is_enabled() and n < 20: g.locator(".pk-kendali button").nth(2).click(); n += 1
    g.get_by_role("button", name="Sudah paham").click(); g.locator(".pk-jalan .kl-lanjut").first.click(); g.wait_for_selector(".pk-cek")
    foto("jalan_cek")
    for q in range(2):
        for i in range(3):
            if g.locator(".pk-cek .kl-lanjut").count(): break
            g.locator(".pk-cek .kl-op").nth(i).click(); g.wait_for_timeout(150)
        g.locator(".pk-cek .kl-lanjut").click(); g.wait_for_timeout(200)
    g.locator(".pk-centang").first.click(); g.wait_for_timeout(300); cek(g.locator(".pk-jalan li.ok").count() >= 3, "jalan minimal 3 langkah selesai"); foto("jalan_maju")
    g.evaluate("__nav.go('kuis')"); g.wait_for_selector(".lb-tab button"); g.locator(".lb-tab button").nth(0).click(); g.wait_for_selector(".tg-hero .kl-lanjut"); foto("beranda"); lebar("beranda")
    b.close()
print("KUIS SALAH", len(SALAH))
