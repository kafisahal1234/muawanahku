# Jelajah dalam (v5.41): buka SEMUA menu tiap akun contoh, lalu ketuk tombol-tombol di dalam tiap layar (satu tingkat),
# catat galat JS, galat konsol, layar meluber ke samping, dan tombol yang tidak bisa diketuk.
# Mode demo (data fiktif), tidak menulis ke Firebase. Perlu server http di dist: python3 -m http.server 8765 -d dist
# Pakai: PYTHONPATH=test/pwseed python3 test/jelajah.py [akun,akun,...] [lebar]
import asyncio, re, sys, json; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/index.html"
AKUN = sys.argv[1].split(",") if len(sys.argv) > 1 else ["kaafi", "syamsul", "hidayat", "yudistira", "rangga", "khanza", "ridho", "admin123", "wali"]
LEWATI = re.compile(r"hapus|keluar|logout|reset|batalkan|kirim|setujui|tolak|unggah|ganti sandi|matikan|aktifkan|whatsapp|\bwa\b|lepas|hubungi|telepon|unduh|cetak|bagikan|salin|izinkan|kamera|foto", re.I)
MAKS_TOMBOL = 14
LEBAR = int(sys.argv[2]) if len(sys.argv) > 2 else 390  # lebar layar (mis. 360 = HP Android kecil)

async def masuk(pg, u):
    await pg.goto(URL); await pg.wait_for_timeout(300)
    await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(500)
    if u == "wali":
        await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(3).click(); await pg.wait_for_timeout(4000); return
    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", "contoh123" if u == "admin123" else u + "-uji")
    await pg.click("button[type=submit]"); await pg.wait_for_timeout(3500)

async def dalam(pg):  # kedalaman tumpukan layar (nav.go menaruh {mk: n} di history.state)
    return await pg.evaluate("(history.state && history.state.mk) || 0")
async def judul(pg):
    return await pg.evaluate("""() => { const h = [...document.querySelectorAll('.scr .sub-h h1, .scr .sub-h b, .scr .qr-top b, .scr header b, .scr h1, .scr h2')].find(x => x.offsetParent); return h ? h.innerText.slice(0, 40) : location.hash; }""")

async def periksa(pg, akun, tempat, masalah, errs):
    ov = await pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    if ov > 2: masalah.append((akun, tempat, "meluber ke samping", ov))
    if errs: masalah.append((akun, tempat, "galat", errs[:3])); errs.clear()

async def tutupLembar(pg):
    if await pg.locator(".fm").count(): await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)  # folder "Lainnya"
    for _ in range(3):
        kb = pg.locator(".ig-ks-bg")  # lembar komentar Kabar: ketuk latar = tutup
        if await kb.count():
            try: await kb.first.click(position={"x": 10, "y": 10}, timeout=1500)
            except Exception: pass
            await pg.wait_for_timeout(300); continue
        b = pg.locator(".sheet-bg .sheet [aria-label=Tutup], .sheet-bg button:has-text('Batal'), .sheet-bg button:has-text('Tutup'), .qr-tanya button:has-text('Batal')")
        if await b.count():
            try: await b.first.click(timeout=1500)
            except Exception: await pg.keyboard.press("Escape")
            await pg.wait_for_timeout(250)
        else: return

async def jelajahAkun(br, akun, masalah, statistik):
    ctx = await br.new_context(viewport={"width": LEBAR, "height": 800}, has_touch=True)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append("JS: " + str(e)[:160]))
    pg.on("console", lambda m: errs.append("konsol: " + m.text[:160]) if m.type == "error" and "favicon" not in m.text and "Failed to load resource" not in m.text else None)
    pg.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
    await masuk(pg, akun); await periksa(pg, akun, "Beranda", masalah, errs)
    # daftar semua menu: staf lewat layar Atur (semua menu); wali lewat pintasan + tab bawah
    if akun == "wali":
        menu = [("pintas", t) for t in await pg.locator(".pintas-b span:last-child").all_inner_texts()] + [("tab", t) for t in await pg.locator(".bnav button, .bnav a").all_inner_texts()]
    else:
        await pg.evaluate("__nav.go('semuaMenu')"); await pg.wait_for_timeout(500)
        menu = [("tile", t.strip()) for t in await pg.locator(".scr .tile:not(.tile-folder) .tile-lb").all_inner_texts()]  # v6.28: isi folder ada di bagian per folder + [("tab", t) for t in await pg.locator(".bnav button, .bnav a").all_inner_texts()]
    menu = [(k, t.strip()) for k, t in menu if t.strip()]
    for jenis, lb in menu:
        await pg.goto(URL); await pg.wait_for_timeout(900)
        try:
            if jenis == "tile":
                await pg.evaluate("__nav.go('semuaMenu')"); await pg.wait_for_timeout(400)
                await pg.locator(f".scr .tile:not(.tile-folder):has(.tile-lb:text-is(\"{lb}\"))").first.click(timeout=3000)
            elif jenis == "pintas": await pg.locator(f".pintas-b:has-text(\"{lb}\")").first.click(timeout=3000)
            else: await pg.locator(f".bnav >> text=\"{lb}\"").first.click(timeout=3000)
        except Exception as e:
            masalah.append((akun, lb, "menu tidak bisa dibuka", str(e)[:80])); continue
        await pg.wait_for_timeout(800); statistik["layar"] += 1
        layar = await dalam(pg); await periksa(pg, akun, lb, masalah, errs)
        teks = await pg.evaluate("""() => [...document.querySelectorAll('.scr button, .scr [role=tab]')].filter(b => b.offsetParent && !b.closest('header,.sub-h,.qr-top,.bnav') && !b.disabled).map(b => (b.innerText || b.getAttribute('aria-label') || '').trim().split('\\n')[0].slice(0, 40)).filter(Boolean)""")
        dilihat = []
        if lb == "Al-Qur'an": teks = []  # isi Al-Qur'an diuji tersendiri (test/quran_layar.py, mushaf_semua.py)
        for t in teks:
            if t in dilihat or LEWATI.search(t): continue
            dilihat.append(t)
            if len(dilihat) > MAKS_TOMBOL: break
            loc = pg.locator(".scr button, .scr [role=tab]").filter(has_text=t).first
            try:
                if not await loc.count(): continue
                await loc.click(timeout=2500); await pg.wait_for_timeout(450); statistik["ketuk"] += 1
            except Exception as e:
                if "intercepts pointer" in str(e): masalah.append((akun, f"{lb} › {t}", "tombol tertutup elemen lain", str(e)[-90:]))
                await tutupLembar(pg); continue
            await periksa(pg, akun, f"{lb} › {t}", masalah, errs)
            await tutupLembar(pg)
            n = 0
            while await dalam(pg) > layar and n < 3:  # pindah layar → kembali
                await pg.evaluate("history.back()"); await pg.wait_for_timeout(450); n += 1
            if await dalam(pg) != layar: break
    await ctx.close()

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); masalah = []; statistik = {"layar": 0, "ketuk": 0}
        sem = asyncio.Semaphore(3)
        async def satu(a):
            async with sem:
                try: await jelajahAkun(br, a, masalah, statistik)
                except Exception as e: masalah.append((a, "-", "jelajah berhenti", str(e)[:120]))
                print("selesai", a, flush=True)
        await asyncio.gather(*[satu(a) for a in AKUN])
        print("layar dibuka:", statistik["layar"], "· tombol diketuk:", statistik["ketuk"])
        print("MASALAH", len(masalah))
        for m in masalah: print(m)
        json.dump(masalah, open(OUT / "jelajah.json", "w"), ensure_ascii=False, indent=1)
        await br.close()
asyncio.run(main())
