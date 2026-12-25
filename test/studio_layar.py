# v18.4 Studio Games Islami: menggambar, belajar menggambar, mewarnai, kaligrafi, komik, cerita, menulis, Karyaku, dan PDF-nya (server dist :8765).
# python3 test/studio_layar.py [390|1440] [gelap]  → test/out/studio/*.png, harus "STUDIO SALAH 0"
import os, sys, math
from playwright.sync_api import sync_playwright
W = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 390; GELAP = "gelap" in sys.argv; H = 900 if W > 1000 else 844
OUT = f"test/out/studio/{W}{'g' if GELAP else ''}_"; os.makedirs("test/out/studio", exist_ok=True); SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={"width": W, "height": H}, has_touch=W < 1000, is_mobile=W < 1000); g = c.new_page(); g.set_default_timeout(9000)
    g.on("pageerror", lambda e: cek(False, "galat " + str(e)[:200])); g.route("**/everyayah.com/**", lambda r: r.abort())
    g.add_init_script("localStorage.setItem('mq:adzan','0');" + ("localStorage.setItem('mk_tema','gelap');" if GELAP else ""))
    g.goto("http://localhost:8765/"); g.wait_for_selector(".tmh", timeout=20000); g.wait_for_timeout(1200)
    if GELAP: g.evaluate("document.documentElement.dataset.tema='gelap'")
    def foto(n, penuh=True): g.wait_for_timeout(600); g.screenshot(path=OUT + n + ".png", full_page=penuh); cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1, n + " meluber")
    def main(i, m, l=1): g.evaluate("([g,m,l])=>{__nav.go('kuis');setTimeout(()=>__nav.go('giMain',{g,m,l}),60)}", [i, m, l]); g.wait_for_timeout(500); g.wait_for_selector(f".gg-{i} .gi-isi")
    def gores(sel, titik):
        k = g.locator(sel).bounding_box(); f = lambda t: (k["x"] + t[0] * k["width"], k["y"] + t[1] * k["height"])
        g.mouse.move(*f(titik[0])); g.mouse.down(); [g.mouse.move(*f(t), steps=4) for t in titik[1:]]; g.mouse.up()
    bulat = lambda x, y, r: [(x + r * math.cos(a / 12 * math.pi), y + r * math.sin(a / 12 * math.pi)) for a in range(26)]
    g.evaluate("__nav.go('kuis')"); g.wait_for_timeout(800)
    if g.locator("#ti-nama").count(): g.fill("#ti-nama", "Fulan"); g.locator(".ti button[type=submit]").click()
    g.wait_for_selector(".gi-awal .rk button"); g.locator(".gi-awal .rk button").nth(1).click(); g.wait_for_selector(".gi-pintu button"); foto("0_beranda"); g.locator(".gi-pintu .p-karya").click(); g.wait_for_selector(".gi-ruang button"); cek(g.locator(".gi-ruang button").count() == 9, "sembilan kegiatan"); foto("0b_ruang")
    # papan gambar: semua kuas, ember, stiker, kertas, urung
    main("gambar", "anak"); K = ".gi-kertas canvas"; alat = lambda n: g.locator(".gs-alat button", has_text=n).click()
    gores(K, bulat(.5, .55, .24)); alat("Ember"); g.locator(".gi-palet button").nth(2).click(); gores(K, [(.5, .55), (.5, .55)])
    cek(g.evaluate("(()=>{const c=document.querySelector('.gi-kertas canvas:not(.contoh)'),x=c.getContext('2d');const d=x.getImageData(360,400,1,1).data,e=x.getImageData(20,20,1,1).data;return d[3]===255&&e[3]===0})()"), "ember mengisi lingkaran saja")
    for i, n in enumerate(["Krayon", "Neon", "Pelangi", "Kilau", "Semprot"]): alat(n); (g.locator(".gi-palet button").nth(i * 2).click() if g.locator(".gi-palet button").count() else None); gores(K, [(.1 + i * .16, .12), (.2 + i * .16, .22), (.1 + i * .16, .3)])
    alat("Stiker"); gores(K, [(.85, .85), (.85, .85)]); g.wait_for_timeout(200); g.locator(".kt button").nth(1).click(); foto("1_papan")
    g.locator(".gi-urung").click(); g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_selector(".gs-pentas.hidup", timeout=9000); foto("2_pentas")
    for i in range(1, 5): g.locator(".gs-pil").first.locator("button").nth(i).click(); g.wait_for_timeout(150)
    g.locator(".gi-akhir .kl-kedua").click(); g.wait_for_selector(".kr-lb .utama:not([disabled])", timeout=30000); foto("3_simpan", False)
    with g.expect_download(timeout=20000) as dl: g.locator(".kr-lb .utama").click()
    dl.value.save_as(OUT + "karya.pdf"); cek(os.path.getsize(OUT + "karya.pdf") > 30000, "PDF karya"); g.keyboard.press("Escape"); g.wait_for_timeout(500); cek(g.locator(".gs-pentas").count() == 1, "layar tetap setelah menyimpan")
    g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_selector(".gi-hebat")
    # belajar menggambar: tiap langkah ditebalkan, lalu diwarnai
    main("langkah", "anak", 3); n = g.evaluate("+document.querySelector('.gs-lk b').textContent.match(/dari (\\d+)/)[1]")
    for i in range(n): gores(K, bulat(.5, .4, .1 + i * .05)); (foto("4_belajar") if i == 1 else None); g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_timeout(80)
    gores(K, [(.5, .4), (.5, .4)]); foto("5_belajar_warna"); g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_selector(".gs-pentas.hidup")
    # mewarnai pemandangan, dengan motif
    for z, l in enumerate([1, 2, 3]):
        main("warnai", "anak", l); n = g.locator("path[data-i]").count(); cek(n >= 8, "bagian yang diwarnai " + str(n))
        for i in range(n): g.locator(".gi-palet button").nth(i * 5 % 14).click(); (g.locator(".gs-motif button").nth(i % 6).click() if i % 2 else g.locator(".gs-motif button").first.click()); g.evaluate("i=>{const e=document.querySelector(`path[data-i=\"${i}\"]`),r=e.getBoundingClientRect(),k=(t,x,y)=>new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,pointerId:1,buttons:1});const L=e.getTotalLength(),s=e.ownerSVGElement.getBoundingClientRect(),f=s.width/300;for(let q=0;q<40;q++){const x=r.x+r.width*(.5+(q%7-3)*.13),y=r.y+r.height*(.5+(q%5-2)*.18);if(document.elementFromPoint(x,y)===e){e.dispatchEvent(k('pointerdown',x,y));e.dispatchEvent(k('pointerup',x,y));return}}}", i)
        foto(f"6_warnai_{z}"); g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_selector(".warna.hidup"); foto(f"7_hidup_{z}", False)
    # kaligrafi
    main("kaligrafi", "remaja", 2); K2 = ".gi-kertas canvas:not(.contoh)"; gores(K2, [(.75, .4), (.6, .6), (.4, .45), (.25, .6)]); gores(K2, [(.7, .7), (.3, .7)]); gores(K2, [(.5, .3), (.5, .5)]); foto("8_kaligrafi"); g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_selector(".gs-jadi"); foto("9_kaligrafi_jadi", False)
    # komik
    main("komik", "anak", 3)
    for i, t in enumerate(["Assalamu'alaikum, sandalku mana ya?", "Wah, ini sandalmu. Tadi tertukar!", "Terima kasih banyak!", "Ayo berangkat ke masjid bersama-sama."]): g.locator(".km-kotak button").nth(i).click(); g.locator(".km-atur textarea").fill(t)
    g.locator(".km-atur .gs-pil button", has_text="Tokoh kanan").click(); g.locator(".km-pil button").nth(4).click(); k = g.locator(".km-atur .gs-pil button").first.bounding_box(); cek(k["x"] >= 0 and k["x"] < W, "tab komik terlihat"); foto("10_komik"); g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_selector(".km-hasil img", timeout=15000); foto("11_komik_jadi")
    # tulis cerita
    main("cerita", "anak"); foto("12_cerita_awal"); g.locator(".gs-pil button").first.click(); g.locator(".cr-buku textarea").fill("Pada suatu pagi, seekor kucing kecil menemukan payung di depan rumah.\nIa membawanya ke pasar dan bertemu teman baru."); g.locator(".km-judul").fill("Kucing dan payung"); g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_selector(".km-hasil img"); foto("13_cerita_jadi")
    # menulis kata
    main("abc", "anak", 4)
    for i in range(3):
        for y in range(8):
            if g.locator(".qb-tulis.jadi").count(): break
            gores(".qb-tulis canvas", [(.03, .12 + y * .11), (.97, .12 + y * .11)]); (foto("14_kata", False) if i == 0 and y == 3 else None)
        cek(g.locator(".qb-tulis.jadi").count() == 1, "kata selesai"); (foto("15_kata_jadi", False) if i == 0 else None); g.wait_for_timeout(2300)
    # Karyaku dan buku PDF
    g.evaluate("__nav.go('giKarya',{})"); g.wait_for_selector(".kr-kisi button"); g.wait_for_timeout(500); cek(g.locator(".kr-kisi button").count() == 9, "sembilan karya: " + str(g.locator(".kr-kisi button").count())); foto("16_karyaku")
    g.locator(".kr-buku").click(); g.locator(".gi-akhir .kl-lanjut").click(); g.wait_for_selector(".kr-lb .utama:not([disabled])", timeout=60000); foto("17_buku", False)
    with g.expect_download(timeout=20000) as dl: g.locator(".kr-lb .utama").click()
    dl.value.save_as(OUT + "buku.pdf"); g.keyboard.press("Escape"); g.evaluate("__nav.go('kuisRuang',{r:'karya'})"); g.wait_for_selector(".kr-rak"); g.locator(".kr-rak").scroll_into_view_if_needed(); foto("18_rak", False)
    b.close()
print("STUDIO SALAH", len(SALAH))
