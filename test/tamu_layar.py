# Uji v8.74: tamu (tanpa akun). Alur buka situs, semua menu umum, masuk, tautan kabar → test/out/tamu/ (server dist :8765)
import asyncio, json, sys; from urllib.parse import quote; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"
O = OUT / "tamu"; O.mkdir(parents=True, exist_ok=True)
MENU = 11
SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
def pasang(tema):  # pengunjung baru: buang tanda "pernah punya akun" yang dipasang data uji
    return ("(()=>{const L=localStorage;if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname)}"
            f"L.setItem('mk_tema','{tema}');L.setItem('mq:adzan','0');L.setItem('mq:tj-sambut','1')}})()")
# v9.30: milad santri tidak tampil untuk tamu → satu tasmi' contoh supaya Kabar tamu berisi
TASMI = """(()=>{try{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}');d.setoran=d.setoran||{};d.setoran.ujiTasmi={santri:Object.keys(d.santriEdit||{})[0],jenis:'tasmi',juz:30,lulus:true,nilai:90,tanggal:new Date().toISOString().slice(0,10),ts:Date.now()-6e4};localStorage.setItem(K,JSON.stringify(d));}catch(e){}})();"""
async def baru(b, w, h, tema="terang"):
    hp = w < 1000
    ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=hp, is_mobile=hp)
    await ctx.add_init_script(pasang(tema)); await ctx.add_init_script(TASMI); pg = await ctx.new_page(); n = f"{w}_{tema}"
    pg.on("pageerror", lambda e: cek(False, f"{n} galat: {str(e)[:200]}"))
    return ctx, pg, n
async def lebar(pg, apa):
    x = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); cek(x <= 0, f"{apa} meluber {x}px")
async def layar(b, w, h, tema):
    ctx, pg, n = await baru(b, w, h, tema)
    await pg.goto(URL); await pg.wait_for_selector(".tmh", timeout=20000); await pg.wait_for_timeout(3800)  # pengunjung baru langsung ke Beranda
    foto = lambda nama, **k: pg.screenshot(path=str(O / f"{n}_{nama}.png"), **k)
    await foto("1_beranda"); await lebar(pg, n + " beranda")
    semua = await pg.evaluate("[...document.querySelectorAll('.tm-ubin .tile-lb')].map(x=>x.textContent.trim())")
    cek(len(semua) == (8 if w < 1024 else MENU) and ("Lainnya" in semua) == (w < 1024), f"{n} menu Beranda harus 2 baris {semua}")  # v23.4
    for i, nama in enumerate(semua):
        await pg.locator(".tm-ubin .tile").nth(i).click(); await pg.wait_for_timeout(1500)
        teks = await pg.locator(".app>.scr").first.inner_text()
        if nama == "Lainnya": teks = await pg.locator(".fm").inner_text()  # folder melayang di atas Beranda
        if nama == "Kamus Bahasa": teks += await pg.locator(".kmb #app").inner_text()  # digambar di shadow root
        cek(len(teks) > (30 if nama == "Lainnya" else 60) and "Khusus akun pondok" not in teks and (nama == "Lainnya" or await pg.locator(".tmh").count() == 0), f"{n} menu {nama} kosong/terkunci")
        await lebar(pg, f"{n} {nama}"); await foto(f"2_{i:02d}")
        await pg.evaluate("__nav.home()"); await pg.wait_for_selector(".tmh"); await pg.wait_for_timeout(350)
    await pg.evaluate("localStorage.setItem('mq:quran',JSON.stringify({akhir:{s:18,a:10,t:1}}));__nav.setTab('quran')"); await pg.wait_for_selector(".qr-lanjut"); await pg.wait_for_timeout(900); await foto("2_tab_quran"); await lebar(pg, n + " tab quran")
    cek(await pg.locator(".qr-top [aria-label=Kembali]").count() == 0, f"{n} tab Al-Qur'an tidak perlu tombol Kembali")
    if w < 1000: cek(await pg.evaluate("document.querySelector('.qr-lanjut').getBoundingClientRect().bottom<=document.querySelector('.tm-nav').getBoundingClientRect().top+1"), f"{n} Lanjutkan Membaca tertutup tab")
    await pg.evaluate("__nav.setTab('akun')"); await pg.wait_for_selector(".tmu-kp"); await pg.wait_for_timeout(500); await foto("4_akun", full_page=True); await lebar(pg, n + " akun"); cek(await pg.locator(".tm-masuk").count() == 0, n + " tombol masuk pondok hanya di tab Pondok")
    await pg.evaluate("__nav.setTab('kabarTab')"); await pg.wait_for_timeout(900); await foto("3_kabar"); await lebar(pg, n + " kabar")
    await pg.evaluate("__nav.setTab('info')"); await pg.wait_for_timeout(600); await foto("4_pondok", full_page=True); await lebar(pg, n + " pondok")
    # masuk dibuka dari halaman umum lalu kembali
    await pg.evaluate("__nav.home()"); await pg.wait_for_timeout(400)
    if w < 1000: await pg.locator(".tm-nav button").nth(3).click(); await pg.wait_for_timeout(500)
    await pg.click(".tm-side-m" if w > 1000 else ".tm-masuk"); await pg.wait_for_selector(".l3-luar"); await pg.wait_for_timeout(700); await foto("5_masuk")
    await pg.click(".l3-luar"); await pg.wait_for_selector(".tmh" if w > 1000 else ".tm-pondok"); await pg.reload(); await pg.wait_for_selector(".tmh", timeout=15000)
    print(n, "selesai"); await ctx.close()
async def alur(b):
    ctx, pg, n = await baru(b, 390, 844); n = "alur"
    await pg.goto(URL + "#masuk"); await pg.wait_for_selector(".l3-form", timeout=15000)          # tautan #masuk → layar masuk
    await pg.wait_for_timeout(3600); await pg.locator(".l3-isi input").nth(0).fill("syamsul"); await pg.locator(".l3-isi input").nth(1).fill("syamsul-uji"); await pg.keyboard.press("Enter")
    await pg.wait_for_selector(".bnav:not(.tm-nav)", timeout=15000)
    await pg.goto(URL); await pg.wait_for_selector(".bnav:not(.tm-nav)", timeout=15000)              # akun yang sudah masuk langsung masuk
    await pg.evaluate("localStorage.removeItem('mk_user')"); await pg.goto(URL + "?a=1"); await pg.wait_for_selector(".tmh", timeout=15000)  # v8.76 HP yang pernah masuk akun pun ke Beranda tamu dulu
    await pg.wait_for_timeout(3600); cek(await pg.locator(".l3-form").count() == 0, "layar masuk muncul sendiri")
    await pg.locator(".tmh-ks").click(); await pg.wait_for_timeout(500); cek(await pg.locator(".tmh").count() == 1, "waktu sholat di Beranda tamu tidak boleh membuka layar lain")
    # poster bawaan: PSB → bagian pendaftaran di tab Pondok; poster Admin menggantikan PSB bawaan & tautannya terpakai
    await pg.locator(".pt-titik button").nth(2).click(); await pg.wait_for_timeout(2200); await pg.screenshot(path=str(O / "alur_poster_jadwal.png")); await pg.locator(".pt-titik button").nth(1).click(); await pg.wait_for_timeout(2200); await pg.screenshot(path=str(O / "alur_poster_psb.png")); W = "https://muawanahqu.com/daftar"; cek(await pg.locator(f"a.psb-s[href='{W}']").count() >= 2, "poster PSB & jadwal harus ke website PSB")
    await pg.evaluate("__nav.setTab('info')"); await pg.wait_for_selector("#tm-psb"); cek(await pg.locator(f"#tm-psb a.btn[href='{W}']").count() == 1, "tombol pendaftaran"); await pg.evaluate("document.querySelector('#tm-psb').scrollIntoView()"); await pg.wait_for_timeout(700)
    await pg.screenshot(path=str(O / "alur_psb.png")); await pg.evaluate("__nav.setTab('home')")
    await pg.evaluate("K=>{const d=JSON.parse(localStorage.getItem(K)||'{}');const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');x.fillStyle='#134';x.fillRect(0,0,640,360);x.fillStyle='#fff';x.font='700 44px sans-serif';x.fillText('POSTER UJI ADMIN',90,190);const b={urut:1,tipe:'poster',kecil:'',arab:'',judul:'',ket:'',link:'https://contoh.id/psb',tombol:'',foto:c.toDataURL('image/jpeg'),mode:'pas',mulai:'',akhir:'',aktif:true,oleh:'x',ts:1};d.slide={u0:{...b,urut:0,link:'https://x.id/Penerimaan-Santri-Baru/'},u1:{...b,ts:Date.now()},u2:{...b,urut:2,akhir:'2020-01-01',link:''},u3:{...b,urut:3,tipe:'foto',foto:'bawaan:gedung',link:''}};localStorage.setItem(K,JSON.stringify(d))}", "muawanahku_demo_v1")
    await pg.reload(); await pg.wait_for_selector("a.pt-s[href='https://contoh.id/psb']", timeout=15000); await pg.wait_for_timeout(3600)
    await pg.locator(".pt-titik button").nth(1).click(); await pg.wait_for_timeout(1200); GB = await pg.locator(".glb").count(); cek(await pg.locator(".pt-k").count() == 3 + GB and await pg.locator(".psb-santri").count() == 0 and await pg.locator(".jdw").count() == 1, "susunan poster Admin"); await pg.screenshot(path=str(O / "alur_poster_admin.png"))
    await pg.locator(".pt-titik button").nth(0).click(); await pg.wait_for_timeout(900); cek(await pg.locator(".pt-titik .a").get_attribute("aria-label") == f"Poster 1 dari {3 + GB}", "titik poster"); await pg.screenshot(path=str(O / "alur_kenali.png"))
    await pg.evaluate("__nav.setTab('kabarTab')"); await pg.wait_for_selector(".ig-post", timeout=8000); m = await pg.evaluate("JSON.stringify(window.__miladTamu())"); cek("milad-santri-" in m, "milad santri tidak tampil untuk tamu"); cek("tglLahir" not in m and '"nis"' not in m and '"sid"' not in m, "tahun lahir atau NIS ikut ke halaman umum")
    await pg.evaluate("__nav.setTab('home')"); await pg.wait_for_timeout(500); await pg.evaluate("document.querySelector('.tmu-hari').scrollIntoView({block:'end'})"); await pg.wait_for_selector(".tm-kb", timeout=8000); await pg.locator(".tm-kb").first.click(); await pg.wait_for_selector(".tm-satu .ig-post", timeout=8000)
    p = await pg.evaluate("__nav.top.params.id")
    ctx2, pg2, _ = await baru(b, 390, 844); await pg2.goto(URL + "#buka=" + quote(json.dumps({"s": "kabar", "p": {"id": p}}))); await pg2.wait_for_timeout(6500)     # tautan kabar yang dibagikan
    await pg2.screenshot(path=str(O / "alur_tautan.png")); cek(await pg2.locator(f".tm-satu .ig-post[data-id='{p}']").count() == 1, "tautan kabar untuk tamu")
    # v8.91 suka, unduh, tautan pendek; komentar tetap khusus akun
    await pg2.goto(URL + "?b=1#kabar=" + quote(p)); await pg2.wait_for_timeout(6500); kp = pg2.locator(f".tm-satu .ig-post[data-id='{p}']"); cek(await kp.count() == 1, "tautan pendek #kabar=")
    hati = kp.locator(".ig-ib").first; await hati.click(); await pg2.wait_for_timeout(900); cek(await hati.get_attribute("aria-pressed") == "true" and "Anda" in await kp.locator(".ig-likes").inner_text(), "suka tamu")
    await pg2.screenshot(path=str(O / "alur_suka.png"))
    async with pg2.expect_download(timeout=20000) as dl: await kp.locator(".tm-unduh").click()
    cek((await dl.value).suggested_filename.endswith(".jpg"), "unduh poster tamu")
    await kp.get_by_label("Bagikan", exact=False).first.click(); await pg2.wait_for_timeout(600); await pg2.screenshot(path=str(O / "alur_bagikan.png")); cek(await pg2.locator(".kb-share button").count() == 5, "lembar bagikan tamu"); await pg2.keyboard.press("Escape"); await pg2.wait_for_timeout(500)
    await pg2.reload(); await pg2.wait_for_selector(".tmh", timeout=20000); await pg2.evaluate("i=>__nav.go('kabarTamu',{id:i})", p); await pg2.wait_for_timeout(900); cek(await hati.get_attribute("aria-pressed") == "true", "suka tetap ada setelah dimuat ulang")
    await hati.click(); await pg2.wait_for_timeout(500); cek(await hati.get_attribute("aria-pressed") == "false", "batal suka")
    print("alur selesai"); await ctx.close(); await ctx2.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        h = await asyncio.gather(layar(b, 390, 844, "terang"), layar(b, 360, 640, "gelap"), layar(b, 820, 1180, "terang"), layar(b, 1440, 900, "gelap"), alur(b), return_exceptions=True)
        for x in h:
            if isinstance(x, Exception): cek(False, str(x)[:400])
        await b.close(); print("SALAH", len(SALAH))
asyncio.run(main())
