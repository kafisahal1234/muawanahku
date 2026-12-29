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
    g.add_init_script("""window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){this.t=setTimeout(()=>{if(window.__tolak){this.onerror({error:'not-allowed'});return this.onend()}this.onresult({results:[[{transcript:'apa saja'}],[{transcript:'rukun iman'}]]});this.onend()},300)}stop(){}abort(){clearTimeout(this.t)}}""")  # v23.1 mic tiruan
    g.add_init_script("localStorage.setItem('mq:adzan','0')")  # layar adzan menutupi tombol bila uji jalan pas waktu sholat
    g.goto(URL); g.wait_for_selector(".tmh", timeout=20000); g.wait_for_timeout(3500)
    lebar = lambda: g.evaluate("document.documentElement.scrollWidth-innerWidth")
    g.evaluate("__nav.go('tanyaKitab',{q:'Apa saja rukun Islam?',bank:'p-rukun-islam',t:1})"); g.wait_for_selector(".sj-wajib", timeout=30000)
    cek("bukan fatwa" in g.locator(".sj-wajib p").inner_text().lower() and "orang yang lebih paham" in g.locator(".sj-wajib p").inner_text(), "wajib dibaca"); g.locator(".sj-wajib button.utama").click(); cek(g.locator(".sj-wajib").count() == 0, "lembar wajib tertutup")
    g.wait_for_selector(".sj-inti", timeout=60000); cek(g.locator(".tk-j .sj-ingat-atas").count() == 1, "strip di atas jawaban")
    cek("Kesimpulan".lower() in g.locator(".sj-inti header").inner_text().lower(), "kotak kesimpulan"); cek("Safinatun Najah" in g.locator(".sj-inti footer").inner_text(), "kitab dasar")
    cek(g.locator(".tk-j .sj-ingat").count() == 1 and "bukan fatwa" in g.locator(".tk-j .sj-ingat p").inner_text().lower(), "pengingat bukan fatwa")
    cek(g.locator(".tk-bagi button").count() == 3, "tiga tombol"); cek(lebar() <= 0, "jawaban meluber")
    cek(g.locator(".sj-dalil").is_hidden() and g.locator(".sj-lembar").is_visible(), "tab Penjelasan dulu"); g.locator(".sj-tab button").nth(1).click(); cek(g.locator(".tk-dl .tk-ar").first.is_visible() and g.locator(".sj-lembar").is_hidden(), "tab Dalil"); cek(g.locator(".tk-kait button").count() >= 1, "tautan ke topiknya")
    g.locator(".tk-asal>button").click(); cek(g.locator(".tk-asal li").count() == 4, "asal jawaban"); cek("tim pondok" not in g.locator(".tk-j").inner_text().lower(), "tanpa sebutan tim pondok")
    g.evaluate("()=>{navigator.share=undefined;window.open=u=>{window.__wa=u}}"); g.locator(".tk-bagi button.wa").click(); g.wait_for_timeout(300)
    wa = urllib.parse.unquote(g.evaluate("window.__wa||''")); cek(bool(re.search("[\u0600-\u06FF]{3}", wa)), "teks Arab di WhatsApp"); cek("Kesimpulan" in wa, "kesimpulan di WhatsApp")
    cek("bukan fatwa" in wa and "tanyakan kepada orang yang lebih paham, seperti guru, ustadz, ulama" in wa, "pengingat di WhatsApp")
    g.evaluate("window.__wa=''"); g.locator(".tk-j .sj-ingat button").click(); g.wait_for_timeout(300); cek("Mohon dicek" in urllib.parse.unquote(g.evaluate("window.__wa||''")), "kirim untuk dicek")
    g.locator(".tk-bagi button.pdf").click(); g.wait_for_function("document.querySelector('.tk-pdf-k')&&/halaman|Gagal/.test(document.querySelector('.tk-pdf-k').textContent)", timeout=60000)
    cek("halaman" in g.locator(".tk-pdf-k").inner_text(), "PDF jadi"); g.locator(".sheet-h .icon-btn").click(); g.wait_for_timeout(500)
    # tanya dengan suara: ditolak → keterangan; ucapan → diperiksa → ditanyakan
    g.locator("button[aria-label='Pertanyaan baru']").click(); g.evaluate("window.__tolak=1"); g.locator(".tk-dock .mic").click(); g.wait_for_selector(".su-galat"); cek("belum diizinkan" in g.locator(".su-isi").inner_text(), "mic ditolak dijelaskan"); g.locator(".sheet-h .icon-btn").click(); g.wait_for_timeout(500)
    g.evaluate("window.__tolak=0"); g.locator(".tk-suara").click(); g.wait_for_selector(".su-selesai"); cek(g.locator(".su-teks").inner_text() == "Apa saja rukun iman", "ucapan jadi tulisan"); g.locator(".su-aksi .utama").click()
    g.wait_for_selector(".tk-q"); cek("rukun iman" in g.locator(".tk-q").inner_text(), "pertanyaan dari suara"); g.wait_for_selector(".sj-inti", timeout=60000); cek(lebar() <= 0, "jawaban suara meluber")
    g.evaluate("__nav.go('fiqihMasalah',{id:'p-syarat-wudhu'})"); g.wait_for_selector(".sj-inti", timeout=30000); cek(lebar() <= 0, "halaman soal meluber"); cek(g.locator(".sj-ingat").count() == 1, "pengingat di halaman soal")
    g.evaluate("__nav.go('fiqihMasalah',{id:'qunut-subuh'})"); g.wait_for_selector(".fq-eb button", timeout=30000); cek(g.locator(".fq-intip, .fq-potong").count() == 0, "masih ada foto PDF lama"); cek(lebar() <= 0, "rujukan meluber")
    g.locator(".fq-eb button").first.click(); g.wait_for_selector(".mk-hal, .mk-baca, article", timeout=60000); cek(g.locator(".fq-eb").count() == 0, "e-book terbuka")
    g.evaluate("__nav.go('tanyaKitab',{q:'apa saja yang membatalkan wudhu',t:2})"); g.wait_for_selector(".jk-buku", timeout=30000); g.wait_for_selector(".sj-inti", timeout=60000)
    g.evaluate("__nav.go('maktabah')"); g.wait_for_selector("input[aria-label='Cari di Maktabah']"); g.fill("input[aria-label='Cari di Maktabah']", "apa saja rukun iman")
    g.wait_for_selector(".mk-jawab", timeout=30000); cek(lebar() <= 0, "Maktabah meluber"); cek("Bukan fatwa" in g.locator(".mk-jawab-ingat").inner_text() and "orang yang lebih paham" in g.locator(".mk-jawab-ingat").inner_text(), "pengingat di Maktabah")
    for k in ('baiquniyah', 'waraqat', 'nukhbah', 'hidayah', 'umdah', 'nashaih', 'lubb', 'adabdunya', 'minhajul'):  # kitab paket harus punya halaman info dan isi yang terbuka
        g.evaluate(f"__nav.go('maktabahKitab',{{k:'{k}'}})"); g.wait_for_selector(".mk-kartu", timeout=30000)
        g.evaluate(f"__nav.go('maktabahBaca',{{k:'{k}',n:0,tr:1}})"); g.wait_for_selector(".mk-bait, .mk-pp, .mk-blok", timeout=30000); cek(lebar() <= 0, "kitab meluber " + k)
    b.close()
print("TANYA SALAH", len(SALAH))
