# Uji menu Kamus Bahasa: cari tiga bahasa, daftar A-Z, ruang bergambar, kata, latihan, tombol kembali; HP, HP kecil, tablet, dan PC; terang dan gelap.
# Server http dist :8765. Gambar → test/out/kamus/. Harus "KAMUS SALAH 0". Pakai: PYTHONPATH=test/pwseed python3 test/kamus_layar.py [semua]
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright
O = Path(__file__).parent / "out" / "kamus"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"; salah = []

def cek(n, ok):
    print(("OK    " if ok else "SALAH ") + n)
    if not ok: salah.append(n)

async def jalan(b, nm, w, h, tema, hp=True):
    c = await b.new_context(viewport={"width": w, "height": h}, has_touch=hp, is_mobile=hp); await c.add_init_script("localStorage.setItem('mq:adzan','0')"); pg = await c.new_page()
    pg.on("pageerror", lambda e: salah.append(f"{nm}: {str(e)[:200]}"))
    await pg.goto(URL); await pg.evaluate("t=>{localStorage.setItem('mk_tema',t);localStorage.setItem('mq:tamu-uji','1');localStorage.setItem('mq:tj','1')}", tema); await pg.goto(URL)
    await pg.wait_for_function("window.__nav && window.__nav.user && !window.__nav.splash", timeout=20000); await pg.wait_for_timeout(600)
    cek(f"{nm}: menu ada di daftar tamu", await pg.evaluate("window.__layar.includes('kamusBahasa')"))
    await pg.evaluate("window.__nav.go('kamusBahasa')"); await pg.locator(".kmb #q").wait_for(timeout=15000); await pg.wait_for_timeout(700)
    k = pg.locator(".kmb"); pc = await pg.evaluate("document.querySelector('.kmb').shadowRoot.querySelector('#app').classList.contains('lebar')")
    layar = lambda: pg.evaluate("document.querySelector('.kmb').shadowRoot.querySelector('#app').dataset.v")
    async def foto(n):
        await pg.wait_for_timeout(150); await pg.screenshot(path=str(O / f"{nm}_{n}.png"))
        l = await pg.evaluate("""()=>{const r=document.querySelector('.kmb').shadowRoot,o=[];for(const s of ['#isi','#kiri','header']){const e=r.querySelector(s);if(e&&e.clientWidth&&e.scrollWidth>e.clientWidth+1)o.push(s+' '+e.scrollWidth+'>'+e.clientWidth);}
          const W=r.host.getBoundingClientRect();for(const e of r.querySelectorAll('.ar,.lb,.id,.en')){const b=e.getBoundingClientRect();if(b.width&&(b.right>W.right+1||b.left<W.left-1))o.push(e.textContent.slice(0,20)+' keluar');}return o.slice(0,4)}""")
        cek(f"{nm} {n}: tidak meluber {l or ''}", not l)
    async def balik(): await k.locator("#balik").click(); await pg.wait_for_timeout(250)
    await foto("awal")
    for q, harap in [("pintu", "pintu"), ("door", "pintu"), ("miftah", "kunci"), ("مدرسة", "sekolah"), ("lemri", "lemari"), ("minggu", "pekan"), ("sunday", "hari Ahad"), ("putih", "putih"), ("bandara", "bandara"), ("إلى", "ke"), ("ustadz", "guru"), ("thabib", "dokter")]:
        await k.locator("#q").fill(q); await pg.wait_for_timeout(120)
        isi = await k.locator("#kiri .id").all_inner_texts(); cek(f"{nm}: cari '{q}'", any(harap in x for x in isi[:3]))
    await k.locator("#q").fill("meja"); await pg.wait_for_timeout(120); isi = await k.locator("#kiri .id").all_inner_texts(); cek(f"{nm}: 'meja' menampilkan meja tulis dan meja makan", all(any(x.startswith(y) for x in isi) for y in ("meja", "meja tulis", "meja makan")))
    await k.locator("#kiri [data-k=meja_tulis]").click(); await pg.wait_for_timeout(250); cek(f"{nm}: keterangan pemakaian dan kata pembanding", await k.locator(".pk").count() == 1 and await k.locator("h3:text-is('Bedakan dengan') + ul [data-k=meja]").count() == 1); await foto("kata_beda")
    if not pc: await balik()
    await k.locator("#q").fill("pin"); await foto("cari")
    await k.locator("#q").fill("zzzzqq"); await pg.wait_for_timeout(100); cek(f"{nm}: kata tidak ada", await k.locator(".kosong").count() == 1)
    await k.locator("#q").fill("sikat"); await pg.wait_for_timeout(100); await k.locator("#kiri .utama").click(); await pg.wait_for_timeout(250)
    cek(f"{nm}: kata terbuka", await layar() == "kata" and "sikat gigi" in await k.locator(".badan h2").inner_text()); await foto("kata_sikat")
    cek(f"{nm}: tanpa tombol suara, bertanda belum diperiksa", await k.locator("text=/dengar/i").count() == 0 and await k.locator(".cek").count() == 1)
    if not pc: await balik()  # kembali ke hasil cari
    if pc: await k.locator("#q").fill("")
    else: await balik()
    cek(f"{nm}: kembali ke awal", pc or await layar() == "awal")
    for q, n in [("bangun tidur", "kerja"), ("merah", "sifat"), ("hari senin", "sendiri"), ("matahari", "quran"), ("pintu", "pintu")]:
        await k.locator("#q").fill(q); await pg.wait_for_timeout(120); await k.locator("#kiri .utama").click(); await pg.wait_for_timeout(200)
        for d in await k.locator("details").all(): await d.evaluate("e=>e.open=true")
        await foto("kata_" + n)
        if pc and n == "pintu": cek(f"{nm}: gambar kata terlihat", await pg.evaluate("(()=>{const r=document.querySelector('.kmb').shadowRoot.querySelector('.bsr').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()"))
        while await layar() != "awal" or (not pc and await k.locator("#kiri").is_visible()): await balik()
    if not pc: await k.locator(".semua").click(); await pg.wait_for_timeout(200)
    else: await k.locator("#q").fill("")
    cek(f"{nm}: daftar A-Z berisi 1.000 kata", await k.locator("#kiri [data-a=kata]").count() >= 1000)
    hrf = await k.locator("#kiri .hrf").all_inner_texts(); cek(f"{nm}: tiap huruf satu kepala", len(hrf) == len(set(hrf)) and len(hrf) > 20)
    ms = await pg.evaluate("""()=>{const r=document.querySelector('.kmb').shadowRoot,b=r.querySelector('[data-u=en]'),t=performance.now();b.click();r.querySelector('#kiri').offsetHeight;const a=performance.now()-t;r.querySelector('[data-u=id]').click();return a}"""); cek(f"{nm}: daftar tersusun cepat ({ms:.0f} ms)", ms < 900)
    await foto("daftar"); await k.locator("nav button:text-is('M')").first.click(); await pg.wait_for_timeout(120)
    cek(f"{nm}: lompat huruf", await pg.evaluate("document.querySelector('.kmb').shadowRoot.querySelector('#kiri').scrollTop") > 500)
    await k.locator("[data-u=ar]").click(); await foto("daftar_arab"); await k.locator("[data-u=id]").click()
    if not pc: await balik()
    for t in ["pondok", "rumah", "sekolah", "kantor"]:
        await k.locator(f"[data-t={t}]").click(); await pg.wait_for_timeout(200); await foto("ruang_" + t)
        for r in await k.locator(".tab button").all():
            nr = await r.get_attribute("data-r"); await k.locator(f".tab [data-r={nr}]").click(); await pg.wait_for_timeout(80)
            cek(f"{nm}: {t}/{nr} ada isinya", await k.locator("#isi [data-a=kata]").count() > 4)
            if nr in ("mandi", "masjid", "keluarga"): await foto(f"ruang_{t}_{nr}")
        await k.locator(".tab button").first.click(); await k.locator(".sisi [data-a=uji]").click(); await pg.wait_for_timeout(200)
        if t == "pondok": await foto("uji")
        for _ in range(5):
            y = await k.locator(".tanya .ar").inner_text()
            j = await pg.evaluate("""y=>{const r=document.querySelector('.kmb').shadowRoot;for(let i=0;i<40;i++){const b=[...r.querySelectorAll('.bdk')][i];if(!b)break;b.click();if(r.querySelector('.balas.betul'))return 1}return 0}""", y)
            await k.locator("[data-a=lanjut]").click(); await pg.wait_for_timeout(60)
        cek(f"{nm}: latihan {t} selesai", await k.locator(".habis").count() == 1)
        while await layar() != "awal": await balik()
    for g in ["quran", "angka", "waktu", "tubuh", "tanya", "agama", "hubung", "orang"]:
        await k.locator(f"[data-c={g}]").click(); await pg.wait_for_timeout(120); await foto("kelompok_" + g); await balik()
    b = k.locator("#isi [data-a=latihAkhir]" if not pc else "[data-c=kerja]"); await b.click(); await pg.wait_for_timeout(150)
    if not pc:
        await foto("pilih"); cek(f"{nm}: tiga pilihan berbeda", len(set(await k.locator(".ops button").all_inner_texts())) == 3)
    # tombol kembali HP (riwayat browser): menutup layar dalam dulu, baru keluar dari menu
    await pg.go_back(); await pg.wait_for_timeout(500); cek(f"{nm}: kembali HP menutup layar dalam", await pg.locator(".kmb").count() == 1 and await layar() == "awal")
    await foto("awal_terakhir"); await k.locator("[data-t=rumah]").click(); await pg.wait_for_timeout(300); await balik(); await pg.wait_for_timeout(300)
    await pg.go_back(); await pg.wait_for_timeout(600); cek(f"{nm}: kembali HP keluar dari menu", await pg.locator(".kmb").count() == 0 and await pg.evaluate("window.__nav.depth") == 0)
    await pg.evaluate("window.__nav.go('kamusBahasa')"); await k.locator("#balik").wait_for(timeout=9000); await pg.wait_for_timeout(300); await k.locator("#balik").click(); await pg.wait_for_timeout(500)
    cek(f"{nm}: tombol kembali di layar keluar dari menu", await pg.locator(".kmb").count() == 0 and not await pg.evaluate("document.documentElement.classList.contains('kmb-buka')")); await c.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await jalan(b, "hp", 390, 844, "terang")
        if len(sys.argv) > 1:
            await jalan(b, "kecil", 360, 640, "gelap"); await jalan(b, "tablet", 820, 1180, "terang"); await jalan(b, "pcg", 1366, 768, "gelap", False)
        await jalan(b, "pc", 1366, 768, "terang", False)
        await b.close()
    print("\n".join(salah)); print("KAMUS SALAH", len(salah))
asyncio.run(main())
