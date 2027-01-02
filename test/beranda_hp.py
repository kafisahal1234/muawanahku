# Beranda bergaya aplikasi HP: gambar dan pemeriksaan isi (data contoh, jam dibuat tetap). Harus "SALAH 0".
# Pakai: python3 build.py && PYTHONPATH=test/pwseed python3 test/beranda_hp.py [folder dist] → test/out/beranda_hp/
import asyncio, base64, functools, json, http.server, io, os, sys, threading; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
O = OUT / "beranda_hp"; O.mkdir(parents=True, exist_ok=True); SALAH = []
DIST = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parents[1] / "dist"); BARU = len(sys.argv) < 3  # argumen ke-3 "lama": hanya memotret versi pembanding
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    JAM = ("Sun, 10 Jan 2027 22:30:00 GMT", "2027-01-11T05:30:00+07:00")
    def date_time_string(self, t=None): return H.JAM[0]  # aplikasi menyamakan jamnya dengan jam server
S = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=DIST)); threading.Thread(target=S.serve_forever, daemon=True).start(); URL = f"http://127.0.0.1:{S.server_port}/"; PRE = "" if BARU else "lama_"
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def buka(b, ak, w, h, tema, gerak="reduce"):
    hp = w < 1000; c = await b.new_context(viewport={"width": w, "height": h}, has_touch=hp, is_mobile=hp, device_scale_factor=2 if hp else 1, reduced_motion=gerak, service_workers="block")
    vid = [{"i": f"contoh{i:05d}", "j": f"Contoh judul video kajian nomor {i + 1} yang cukup panjang", "s": "nu", "k": "hikmah", "t": 1799600000000 - i * 864e5} for i in range(9)]
    art = [{"i": f"a{i}", "j": f"Contoh judul artikel islami nomor {i + 1} untuk melihat susunan", "u": f"https://www.nu.or.id/contoh-{i}", "s": "nu", "k": "hikmah", "t": 1799600000000 - i * 864e5} for i in range(9)]
    init = f"localStorage.setItem('mq:video',{json.dumps(json.dumps({'item': vid}))});localStorage.setItem('mq:artikel',{json.dumps(json.dumps({'item': art, 'ts': 1799600000000}))});localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');"
    if ak == "tamu": init += "(()=>{const L=localStorage;if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname)}})();"
    await c.add_init_script(init); pg = await c.new_page(); await pg.clock.set_fixed_time(H.JAM[1])
    pg.on("pageerror", lambda e: cek(False, f"{ak} {w} galat {str(e)[:200]}"))
    await pg.goto(URL)
    if ak == "wali": await pg.wait_for_timeout(700); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300); await pg.locator(".demo-acc").nth(2).click()
    elif ak != "tamu":
        await pg.wait_for_selector("input[autocomplete=username]"); await pg.fill("input[autocomplete=username]", ak); await pg.fill("input[type=password]", "contoh123" if ak == "admin123" else ak + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(1500); await pg.add_style_tag(content=".ptj,.toast,.ok-burst,.inf-pita{display:none!important}"); return c, pg
async def satu(b, ak, w, h, tema):
    n = f"{ak}_{w}_{tema}"; c, pg = await buka(b, ak, w, h, tema); foto = lambda x, **k: pg.screenshot(path=str(O / f"{PRE}{n}{x}.jpg"), type="jpeg", quality=80, **k)
    # gulir pelan agar bagian yang ditunda ikut digambar, lalu gambar seluruh halaman
    for y in range(0, 4200, 500): await pg.evaluate("y=>scrollTo(0,y)", y); await pg.wait_for_timeout(90)
    await pg.wait_for_timeout(500); await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(200)
    print("ISI", PRE + n, (await pg.evaluate("[...document.querySelectorAll('.scr')].map(x=>x.innerText).join(' ').replace(/\\s+/g,' ')"))[:1500])
    await foto(""); await foto("_penuh", full_page=True)
    if BARU and ak != "tamu" and w in (390, 1366) and tema == "terang": await pg.locator(".tm-kj-tab button").nth(1).click(); await pg.wait_for_timeout(500); await pg.locator(".tm-kj").screenshot(path=str(O / f"{n}_artikel.jpg"), type="jpeg", quality=80); cek(await pg.locator(".tm-kj .ar-baru").count() >= 1, f"{n} tanda Baru artikel hilang"); cek((await pg.locator(".tm-kj .ar-baru").first.bounding_box())["width"] < 60, f"{n} tanda Baru artikel melebar"); await pg.locator(".tm-kj-tab button").nth(0).click(); await pg.wait_for_timeout(300); cek(await pg.locator(".tm-kj .ar-baru").count() >= 1, f"{n} tanda Baru video hilang"); await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(300)
    cek(await pg.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"{n} meluber ke samping")
    print("SHOLAT", PRE + n, await pg.evaluate("(()=>{const r=document.querySelector('.ks');if(!r)return null;const b=r.getBoundingClientRect(),q=s=>{const e=r.querySelector(s);return e?getComputedStyle(e).fontSize:0},c=getComputedStyle(r);return [b.left,b.top,b.width,b.height,c.borderWidth,c.borderColor,c.borderRadius,c.backgroundImage,q('.ks-tgl b'),q('.ks3-kiri b'),q('.ks3-cd b'),q('.ks-bawah')].join(' | ')})()"))
    if BARU and w < 1000 and ak != "tamu":
        await pg.evaluate("scrollTo(0,420)"); await pg.wait_for_timeout(500); await foto("_gulir"); cek(await pg.locator(".bb-tmb.on").count() == 1, f"{n} kotak sholat ringkas tidak muncul")
        await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(400); cek(await pg.locator(".bb-tmb.on").count() == 0, f"{n} kotak sholat ringkas tidak hilang")
        await pg.locator(".hi-tab button").nth(2).click(); await pg.wait_for_timeout(1100); cek(await pg.evaluate("Math.abs(document.querySelector('.gsr-jalur').children[2].getBoundingClientRect().left-document.querySelector('.hi-rak').getBoundingClientRect().left)") < 17, f"{n} tab Kalam tidak menggeser")
        # menggeser dengan jari: test/geser_layar.py
        for i, nm in enumerate(["ayat", "doa", "kalam"]):  # satu layar satu isi, tinggi mengikuti isi
            await pg.evaluate("scrollTo(0,document.querySelector('.hi').getBoundingClientRect().top+scrollY-80)"); await pg.wait_for_timeout(200); y = await pg.evaluate("scrollY"); await pg.locator(".hi-tab button").nth(i).click(); await pg.wait_for_timeout(1100)
            u = await pg.evaluate("(()=>{const r=document.querySelector('.hi-rak'),K=[...r.firstElementChild.children],k=K.map(x=>x.getBoundingClientRect());return [k.filter(b=>b.right>0&&b.left<innerWidth).length,Math.round(r.offsetHeight-K[%d].offsetHeight),K.map(x=>x.offsetHeight),K.every(x=>x.scrollHeight<=x.clientHeight+1&&x.scrollWidth<=x.clientWidth+1),scrollY]})()" % i); print("HARIINI", n, nm, u)
            cek(u[0] == 1 and u[1] == 0 and u[3] and abs(u[4] - y) < 2, f"{n} Hari ini {nm} {u} gulir {y}"); await foto("_hari_" + nm) if w == 390 or w == 320 else None
        await pg.locator(".hi-tab button").nth(0).click(); await pg.wait_for_timeout(1100); await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(300)
        kecil = await pg.evaluate("[...document.querySelectorAll('.bb-isi button,.bnav button')].filter(x=>x.offsetParent&&!x.disabled).map(x=>[x.className,Math.round(x.getBoundingClientRect().width),Math.round(x.getBoundingClientRect().height)]).filter(x=>x[2]<40||x[1]<40)"); print("KECIL", n, kecil)
        rak = await pg.evaluate("[...document.querySelectorAll('.bb-isi .tm-kj,.bb-isi .tm-kj *')].filter(x=>x.scrollWidth>x.clientWidth+2&&/auto|scroll/.test(getComputedStyle(x).overflowX)).length"); cek(rak == 0, f"{n} kajian masih digeser ke samping")
    if BARU and ak == "yudistira" and w in (390, 1366):
        l = pg.locator(".tg-lagi"); await l.click(); await pg.wait_for_timeout(200); cek(await pg.locator(".tg-row").count() == 7, f"{n} Lihat semua bukan 7"); await pg.locator(".tg-kartu").screenshot(path=str(O / f"{n}_tugas.jpg"), type="jpeg", quality=80); await l.click()
        cek(await pg.locator(".tg-row .sr-only", has_text="Selesai").count() == 0 and "6 belum selesai" in await pg.locator(".tg-kepala").inner_text(), f"{n} tugas selesai masih tampil"); await pg.locator(".tg-row", has_text="Absen halaqah Shubuh").click(); await pg.wait_for_timeout(500); cek(await pg.locator(".bb-ab li").count() == 9, f"{n} santri di lembar absen"); await pg.locator(".bb-ab li").nth(4).locator("button").nth(4).click(); await foto("_absen")
        await pg.locator(".bb-ab-kaki button").click(); await pg.wait_for_timeout(700); cek(await pg.locator(".bb-ab").count() == 0, f"{n} lembar tidak menutup")
        d = await pg.evaluate("Object.entries(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).absenHalaqah||{})"); print("TERSIMPAN", d); cek(len(d) == 1 and list(d[0][1]["status"].values()).count("A") == 1 and len(d[0][1]["status"]) == 9, f"{n} isi absen salah")
        cek("Shubuh" not in await pg.locator(".tg-kartu").inner_text() and "Dhuha" in await pg.locator(".tg-row.kini").inner_text(), f"{n} absen yang selesai masih di daftar"); await foto("_sesudah")
        await pg.locator(".ubin .tile").nth(1).click(); await pg.wait_for_timeout(700); cek(await pg.locator(".bb-tmb").count() == 0, f"{n} bilah tertinggal di layar lain"); await pg.go_back(); await pg.wait_for_timeout(700)
        if w == 390:
            for t in range(1, 5): await pg.locator(".bnav button").nth(t).click(); await pg.wait_for_timeout(700); await foto(f"_tab{t}")
    await c.close(); print("selesai", PRE + n)
async def beres(b):  # v30.3: Ahad sore, semua tugas Mudir beres: bagian Tugas hari ini hilang, tanpa kotak melayang; baris Keadaan pondok tetap ada
    H.JAM = ("Sun, 10 Jan 2027 08:18:00 GMT", "2027-01-10T15:18:00+07:00")
    for w, h in ((390, 844), (1366, 768)):
        c, pg = await buka(b, "syamsul", w, h, "terang"); await pg.wait_for_function("window.__mqS&&__mqS.ready", timeout=20000); await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(O / f"syamsul_ahad_{w}.jpg"), type="jpeg", quality=80); t = (await pg.locator(".tg-kartu").inner_text()).strip(); print("BERES", w, t.replace("\n", " | "))
        cek(t == "Keadaan pondok hari ini", f"{w} tugas yang beres masih tampil"); cek(await pg.evaluate("![...document.querySelectorAll('body *')].some(x=>x.children.length==0&&/tugas beres/i.test(x.textContent))"), f"{w} kotak tugas beres masih ada"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseapp.com 127.0.0.1, EXCLUDE fonts.googleapis.com"])
        U = [("yudistira", 390, 844, "terang"), ("wali", 390, 844, "terang"), ("tamu", 390, 844, "terang"), ("syamsul", 390, 844, "terang"), ("yudistira", 1366, 768, "terang"), ("wali", 1366, 768, "terang")]
        if BARU: U += [("yudistira", 390, 844, "gelap"), ("yudistira", 360, 640, "terang"), ("yudistira", 320, 640, "terang"), ("yudistira", 430, 932, "terang"), ("wali", 390, 844, "gelap"), ("admin123", 390, 844, "gelap"), ("yudistira", 1366, 768, "gelap"), ("syamsul", 1920, 945, "terang"), ("admin123", 1366, 768, "terang"), ("tamu", 1366, 768, "terang"), ("yudistira", 820, 1180, "terang")]
        if "WAKIL" in os.environ: U = U[:4]  # perwakilan: satu ustadz, wali, tamu, Mudir
        for i in range(0, len(U), 4): await asyncio.gather(*[satu(b, *x) for x in U[i:i + 4]])
        if BARU: await beres(b)
        await b.close()
    if "GAMBAR" in os.environ:  # gambar ikut ditulis di log (baris GAMBAR), untuk dilihat tanpa mengunduh artefak
        from PIL import Image
        for f in sorted(O.glob("*.jpg")):
            g = Image.open(f); hp = "_1366" not in f.name and "_1920" not in f.name; w = int(g.width * (.72 if hp else .8)); g = g.resize((w, g.height * w // g.width), Image.LANCZOS); m = io.BytesIO(); g.save(m, "JPEG", quality=68); t = base64.b64encode(m.getvalue()).decode()
            for i in range(0, len(t), 8000): print("GAMBAR", f.stem, t[i:i + 8000])
    print("SALAH", len(SALAH))
asyncio.run(main())
