# v26.6: daftar di Poster & Slogan harus sama dengan poster yang dilihat tamu; slogan lama tidak ada. Harus "POSTER SALAH 0". Server dist :8765 → test/out/poster_*.png
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
LAMA = "Mencetak Generasi Qur'ani yang Berilmu dan Berakhlak"
# isi lama seperti di produksi: foto gedung + motto lama, video PSB lama, hadits bawaan; ditambah satu poster kegiatan
ISI = """L=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}'),b={kecil:'',arab:'',judul:'',ket:'',link:'',tombol:'',foto:'',mode:'pas',mulai:'',akhir:'',aktif:true,oleh:'x',ts:1};
const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');x.fillStyle='#134';x.fillRect(0,0,640,360);x.fillStyle='#fff';x.font='700 44px sans-serif';x.fillText('POSTER KEGIATAN',110,190);const g=c.toDataURL('image/jpeg');
d.slide={a:{...b,urut:1,tipe:'foto',foto:'bawaan:gedung',judul:L},b:{...b,urut:2,tipe:'poster',foto:g,link:'https://x.id/Penerimaan-Santri-Baru/'},bawaan2:{...b,urut:3,tipe:'polos',judul:"Sebaik-baik kalian adalah yang belajar Al-Qur'an dan mengajarkannya"},k1:{...b,urut:4,tipe:'poster',foto:g,judul:'Kegiatan satu'},k2:{...b,urut:5,tipe:'polos',judul:'Kegiatan dua'}};
d.kalender=d.kalender||{};d.kalender.setelan={...(d.kalender.setelan||{}),slogan:[{id:'awal1',t:L,s:'',j:'pondok',u:'semua',on:true},{id:'q',t:'Kalimat kerja uji',s:'',j:'budaya',u:'staf',on:true}]};localStorage.setItem(K,JSON.stringify(d))}"""
JUDUL = "[...document.querySelectorAll('.ba-pt')].map(x=>x.parentElement.querySelector('.ba-tx b').textContent.replace(/^\\d+\\. /,''))"
TAMU = "[...document.querySelectorAll('.pt-k')].map(x=>x.querySelector('.glb')?'Spanduk gelombang pendaftaran':x.querySelector('.pt-ken')?'Gedung dan motto pondok':x.querySelector('.jdw')?'Jadwal PSB 2027/2028':x.querySelector('.psb')?'Penerimaan Santri Baru 2027/2028':x.querySelector('.pt-teks b')?x.querySelector('.pt-teks b').textContent:'Poster')"
TX = "document.querySelector('.scr').innerText"
async def masuk(pg, u, p):
    await pg.evaluate("localStorage.removeItem('mk_user')"); await pg.goto(URL); await pg.wait_for_selector("input[autocomplete=username]", timeout=20000)
    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", p); await pg.click("button[type=submit]"); await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(1500)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        c = await b.new_context(viewport={"width": 390, "height": 844}); await c.add_init_script("localStorage.setItem('mq:adzan','0')")
        pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, f"galat {str(e)[:200]}")); await pg.goto(URL); await pg.wait_for_timeout(1500); await pg.evaluate(ISI, LAMA)
        foto = lambda k, **a: pg.screenshot(path=str(OUT / f"poster_{k}.png"), **a)
        async def atur():
            await pg.evaluate("__nav.go('adminGabung',{jenis:'tampilan'})"); await pg.wait_for_selector(".ba-pt", timeout=8000); await pg.wait_for_timeout(1200); return await pg.evaluate(JUDUL)
        async def tamu():
            await pg.evaluate("localStorage.removeItem('mk_user')"); await pg.goto(URL); await pg.wait_for_selector("input[autocomplete=username]", timeout=20000); await pg.evaluate("__nav.setUser({kind:'tamu',id:'tamu'},{splash:false})"); await pg.wait_for_selector(".pt-k", timeout=15000); return await pg.evaluate(TAMU)
        await masuk(pg, "admin123", "contoh123"); l = await atur(); print("pengaturan:", l); await foto("atur"); t = await pg.evaluate(TX)
        cek("Berilmu" not in t and "Sebaik-baik" not in t, "poster lama masih ada di pengaturan"); cek("Tersimpan, tidak tampil" in t and "Poster PSB lama" in t, "video PSB lama tidak dijelaskan")
        await pg.get_by_label("Turunkan").first.click(); await pg.wait_for_timeout(600); l2 = await pg.evaluate(JUDUL); cek(l2[-2:] == ["Kegiatan dua", "Kegiatan satu"], f"urutan {l2}")
        await pg.evaluate("document.querySelector('.ba-list:last-of-type').scrollIntoView({block:'end'})"); await pg.wait_for_timeout(500); await foto("atur_bawah")
        cek(await pg.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, "meluber")
        await pg.locator(".gb-seg button", has_text="Slogan").click(); await pg.wait_for_timeout(600); await foto("slogan"); t = await pg.evaluate(TX)
        cek("Berilmu" not in t and "Kokoh Imannya" in t and "Kalimat kerja uji" in t, f"slogan {t[:200]!r}")
        await pg.get_by_role("button", name="Tambah kalimat").click(); await pg.locator(".sheet textarea").fill("Kalimat baru uji"); await pg.get_by_role("button", name="Simpan", exact=True).click(); await pg.wait_for_timeout(900); cek("Kalimat baru uji" in await pg.evaluate(TX), "kalimat baru tidak masuk")
        await pg.set_viewport_size({"width": 1366, "height": 768}); await pg.evaluate("localStorage.setItem('mk_tema','gelap')"); await pg.reload(); await pg.wait_for_timeout(2500); await atur(); await foto("atur_pc_gelap"); await pg.set_viewport_size({"width": 390, "height": 844}); await pg.evaluate("localStorage.setItem('mk_tema','terang')")
        g = await tamu(); print("tamu:", g); await pg.wait_for_timeout(2500); await foto("tamu"); cek(g == l2, f"beda: pengaturan {l2} tamu {g}")
        # PSB lama dinyalakan lagi → menggantikan PSB bawaan di kedua tempat
        await masuk(pg, "admin123", "contoh123"); await atur(); await pg.get_by_label("Tayangkan").first.click(); await pg.wait_for_timeout(600); l = await pg.evaluate(JUDUL); cek("Poster" in l[1:3] and not any("Penerimaan" in x for x in l), f"PSB lama dinyalakan {l}")
        g = await tamu(); cek(g == l, f"beda sesudah dinyalakan: {l} tamu {g}")
        await masuk(pg, "syamsul", "syamsul-uji"); await pg.evaluate("__nav.go('kinerja')"); await pg.wait_for_selector(".kj-kutip", timeout=8000); q = await pg.locator(".kj-kutip").inner_text(); cek(q in ("Kalimat kerja uji", "Kalimat baru uji"), f"kinerja {q}")
        await b.close(); print("POSTER SALAH", len(SALAH))
asyncio.run(main())
