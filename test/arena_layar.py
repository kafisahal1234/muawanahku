# v11.2 Games Islami: empat bagian, Tangga Juara, pangkat, Belajar + Lembar Kerja, cerita seperti film, penggeser keras suara (server dist :8765).
# python3 test/arena_layar.py [390|1440] [gelap]  → test/out/arena/*.png, harus "ARENA SALAH 0"
import os, sys
from playwright.sync_api import sync_playwright
W = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 390; GELAP = "gelap" in sys.argv; H = 900 if W > 1000 else 844
OUT = f"test/out/arena/{W}{'g' if GELAP else ''}_"; os.makedirs("test/out/arena", exist_ok=True); SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={"width": W, "height": H}, has_touch=W < 1000, is_mobile=W < 1000); g = c.new_page(); g.set_default_timeout(9000)
    g.on("pageerror", lambda e: cek(False, "galat " + str(e)[:200])); g.route("**/everyayah.com/**", lambda r: r.abort())
    g.add_init_script("localStorage.setItem('mq:adzan','0');" + ("localStorage.setItem('mk_tema','gelap');" if GELAP else ""))
    g.goto("http://localhost:8765/"); g.wait_for_selector(".tmh", timeout=20000); g.wait_for_timeout(1500)
    if GELAP: g.evaluate("document.documentElement.dataset.tema='gelap'")
    def lebar(apa): cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1, apa + " meluber")
    def foto(n, penuh=True): g.wait_for_timeout(700); g.screenshot(path=OUT + n + ".png", full_page=penuh); lebar(n)
    g.evaluate("__nav.go('kuis')"); g.wait_for_timeout(800)
    if g.locator("#ti-nama").count(): g.fill("#ti-nama", "Fulan"); g.locator(".ti button[type=submit]").click()
    g.wait_for_selector(".gi-awal .rk button"); foto("0_pilih_mode"); g.locator(".gi-awal .rk button").nth(2).click()
    g.wait_for_selector(".lb-tab button"); tab = lambda i: (g.locator(".lb-tab button").nth(i).click(), g.wait_for_timeout(500))
    cek(g.locator(".lb-tab button").count() == 4, "empat bagian"); cek([x.strip() for x in g.locator(".lb-tab button span").all_inner_texts()] == ["Beranda", "Belajar", "Tantangan", "Juara"], "nama bagian")
    g.wait_for_selector(".tg-hero"); cek(g.locator(".gi-pintu button").count() == 6, "enam pintu"); foto("1_beranda")
    # Tangga Juara: anak tangga 1 dari Beranda, lalu tombol anak tangga berikutnya di hasil
    g.locator(".tg-hero .kl-lanjut").click(); g.wait_for_selector(".pt-kartu")
    for q in range(8):
        g.locator(".pt-sisa", has_text=f"Kartu {q + 1} dari").wait_for()  # tunggu kartunya berganti; mesin CI yang lambat pernah membaca kartu lama
        t = g.evaluate("(()=>{const e=document.querySelector('.pt-kartu');const i=e&&e.querySelector('img');return e?(i?i.alt:e.textContent):''})()")
        k = 0 if t in ["ikan", "paus", "gurita", "lumba"] else 1; g.locator(".pt-krj").nth(k).click(); g.wait_for_timeout(300)
    g.locator(".kl-kaki .kl-lanjut").click(); g.wait_for_selector(".pt-aksi"); g.wait_for_timeout(600); cek(g.locator(".tg-lanjut").count() == 1, "tombol anak tangga berikutnya"); foto("2_hasil_tangga", False)
    g.locator(".tg-lanjut").click(); g.wait_for_selector(".pt-film", timeout=12000); g.wait_for_selector(".pt-sub", timeout=9000); g.wait_for_timeout(300); cek(g.locator(".pt-sub").count() == 1, "teks dialog di adegan"); foto("3_film_main", False)
    g.locator(".pt-film-t").click(); g.wait_for_timeout(400); cek(g.locator(".pt-dlg p").count() >= 2, "naskah dialog"); foto("4_film_naskah")
    g.evaluate("__nav.go('kuis')"); g.wait_for_selector(".lb-tab button")
    tab(2); g.wait_for_selector(".ks-misi"); cek(g.locator(".lb-pil button").count() == 3, "tiga kelompok tantangan"); foto("5a_hari_ini"); g.locator(".lb-pil button").nth(1).click(); g.wait_for_selector(".tg-bb"); cek(g.locator(".tg-bb").count() == 5, "lima babak"); cek(g.locator(".tg-bb li").count() == 30, "30 anak tangga"); cek(g.locator(".tg-bb li.ok").count() == 1, "satu anak tangga selesai"); foto("5_tantangan"); g.locator(".tg-bb .tg-bh").nth(4).click(); g.wait_for_timeout(300); cek(g.locator(".tg-bb.buka").count() == 1, "satu babak terbuka"); foto("5b_babak5", False); g.locator(".tg-bb .tg-bh").nth(0).click(); g.wait_for_timeout(300)
    g.locator(".tg-bb.buka li.kunci button").last.click(); g.wait_for_timeout(300); cek(g.locator(".tg-bb").count() == 5, "anak tangga terkunci tidak dibuka")
    tab(3); g.wait_for_selector(".pk-kt"); cek(g.locator(".pk-tangga li").count() == 10, "sepuluh pangkat"); foto("6_juara")
    tab(1); g.wait_for_selector(".bl-daftar-t button"); cek(g.locator(".bl-daftar-t button").count() == 14, "14 topik belajar"); foto("7_belajar")
    g.locator(".bl-daftar-t button", has_text="Ayo berwudhu").click(); g.wait_for_selector(".bl-kt"); cek(g.locator(".bl-seg button").count() == 3, "materi, video, lembar kerja"); foto("8_materi")
    g.locator(".bl-seg button", has_text="Video").click(); g.wait_for_timeout(1500); foto("9_video", False)
    g.locator(".bl-seg button", has_text="Lembar Kerja").click(); g.wait_for_selector(".lk-bag"); foto("10_lk_kosong")
    for i in range(g.locator(".lk-op").count()): g.locator(".lk-op").nth(i).locator("button").first.click()
    for i in range(g.locator(".lk-bs").count()): g.locator(".lk-bs").nth(i).locator("button").first.click()
    for i in range(g.locator(".lk-ur button").count()): g.locator(".lk-ur button").nth(i).click()
    # buru kata: tarik dari huruf pertama sampai terakhir (letaknya dicari dari petak di layar)
    g.locator(".lk-cari").scroll_into_view_if_needed(); kotak = g.locator(".lk-cari").bounding_box(); t = g.evaluate("[...document.querySelectorAll('.lk-cari text')].map(x=>x.textContent)"); n = int(len(t) ** 0.5); s = kotak["width"] / n
    for k in ["NIAT", "WAJAH", "SIKU", "KEPALA", "KAKI"]:
        for q in range(n * n * 3):
            x, y, (dx, dy) = q % n, q // n % n, [(1, 0), (0, 1), (1, 1)][q // (n * n)]; ux, uy = x + dx * (len(k) - 1), y + dy * (len(k) - 1)
            if ux >= n or uy >= n or any(t[(y + dy * i) * n + x + dx * i] != h for i, h in enumerate(k)): continue
            g.mouse.move(kotak["x"] + (x + .5) * s, kotak["y"] + (y + .5) * s); g.mouse.down(); g.mouse.move(kotak["x"] + (ux + .5) * s, kotak["y"] + (uy + .5) * s, steps=3); g.mouse.up(); g.wait_for_timeout(120)
    cek(g.locator(".lk-kata .ok").count() == 5, "lima kata ditemukan: " + str(g.locator(".lk-kata .ok").count()))
    cek(g.locator(".lk-aksi .kl-lanjut").is_enabled(), "periksa bisa ditekan"); g.locator(".lk-aksi .kl-lanjut").click(); g.wait_for_selector(".lk-nilai"); foto("11_lk_nilai")
    # lembar kerja cetak: pratinjau dulu, tersimpan hanya ketika ditekan, dan layar tidak berpindah
    g.locator(".lk-cetak").click(); g.wait_for_selector(".lc .utama:not([disabled])", timeout=60000); cek(g.locator(".lc-rel .ada").count() == 8, "delapan halaman: " + str(g.locator(".lc-rel .ada").count())); foto("11b_cetak", False)
    with g.expect_download(timeout=40000) as dl: g.locator(".lc .utama").click()
    f = dl.value.path(); cek(f and os.path.getsize(f) > 200000, "PDF lembar kerja"); dl.value.save_as(OUT + "lembar_kerja.pdf"); g.wait_for_timeout(500); cek(g.locator(".lc").count() == 1 and g.locator(".lk-cetak").count() == 1, "layar tetap setelah menyimpan"); g.keyboard.press("Escape"); g.wait_for_timeout(500)
    g.evaluate("__nav.go('kuisMateri',{id:'islam'})"); g.wait_for_selector(".bl-kt"); cek(g.locator(".bl-seg button").count() == 2, "tanpa video bila tidak ada"); foto("12_materi_islam")
    g.evaluate("__nav.go('kuisRak',{})"); g.wait_for_selector(".qz-tema button"); foto("13_kuis_bertingkat")
    g.evaluate("__nav.go('kuisPermainan',{})"); g.wait_for_selector(".sb-pintu"); foto("14_permainan")
    g.evaluate("__nav.go('kuisCerita',{})"); g.wait_for_selector(".pt-cerita button"); cek(g.locator(".pt-cerita button").count() == 11, "sebelas cerita: ada " + str(g.locator(".pt-cerita button").count())); foto("15_cerita")
    g.evaluate("__nav.go('kuisLangkah',{j:'cerita',id:'temuan'})"); g.wait_for_selector(".pt-film"); g.wait_for_timeout(1500); foto("16_cerita_temuan", False)
    g.evaluate("__nav.go('kuis')"); g.wait_for_selector(".ks-t"); g.locator(".ks-t").click(); g.wait_for_selector(".ks-atur"); cek(g.locator(".ks-vol input").count() == 3, "tiga penggeser keras")
    g.locator(".ks-vol input").first.fill("30"); g.wait_for_timeout(200); cek(abs(g.evaluate("JSON.parse(localStorage.getItem('mq:kuis-suara')).vMusik") - 0.3) < 0.01, "keras musik tersimpan"); foto("17_suara", False)
    b.close()
print("ARENA SALAH", len(SALAH))
