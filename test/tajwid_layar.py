# Uji menu Tajwid (peta mulut): delapan pembuka, tiap huruf di peta, mad, tanda waqaf, 51 materi, cari, dua latihan peta sampai selesai,
# 15 bab, permainan lama, buku, Iqra, halaman lama yang ditautkan; HP kecil sampai PC, terang & gelap, staf, wali, tamu.
# Server http dist :8765 (dinyalakan sendiri bila belum ada). Pakai: PYTHONPATH=test/pwseed python3 test/tajwid_layar.py [nama,..]
# Hasil gambar → test/out/tajwid/. Harus "ERR []" dan "GAGAL []".
import asyncio, sys, subprocess, time, urllib.request
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import DIST
O = Path(__file__).parent / "out" / "tajwid"; O.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8765/index.html"
HURUF = "فبموظذثصزسطدتنرلضجشيكقغخعحءه"
err, gagal = [], []

def cek(n, ok):
    if not ok: print("GAGAL " + n); gagal.append(n)

async def masuk(pg, u, tema):
    await pg.goto(URL); await pg.evaluate("t=>{localStorage.setItem('mk_tema',t);localStorage.setItem('mq:adzan','0')}", tema); await pg.goto(URL); await pg.wait_for_timeout(500)
    if u == "wali":
        await pg.click("text=Lihat semua akun demo"); await pg.wait_for_timeout(500)
        await pg.locator(".demo-acc").nth(3).click()
    else:
        await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_function("window.__nav && window.__nav.user", timeout=15000); await pg.wait_for_timeout(1000); await pg.locator(".sp3").wait_for(state="detached", timeout=15000)
    return await pg.evaluate("window.__nav.user.kind")

async def jalan(b, nm, w, h, tema, u, penuh=True):
    c = await b.new_context(viewport={"width": w, "height": h}, has_touch=w < 1000, reduced_motion="reduce"); pg = await c.new_page()
    pg.on("pageerror", lambda e: err.append(nm + ": " + str(e)[:200]))
    await pg.add_locator_handler(pg.locator(".sj-wajib"), lambda: pg.locator(".sj-wajib button.utama").click())  # layar wajib paham (v9.42)
    if u == "tamu":
        await pg.goto(URL); await pg.evaluate("t=>{localStorage.setItem('mk_tema',t);localStorage.setItem('mq:adzan','0');localStorage.setItem('mq:tamu-uji','1')}", tema); await pg.goto(URL)
        await pg.wait_for_function("window.__nav && window.__nav.user", timeout=15000); await pg.wait_for_timeout(1500); await pg.locator(".sp3").wait_for(state="detached", timeout=15000); kind = "tamu"
    else: kind = await masuk(pg, u, tema)
    foto = lambda n: pg.screenshot(path=str(O / f"{nm}_{n}.png"))
    async def rapi(n):
        cek(f"{nm} {n}: meluber", await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        t = await pg.locator(".scr").inner_text(); cek(f"{nm} {n}: kosong atau galat", len(t) > 20 and not any(x in t for x in ("undefined", "NaN", "mengalami kesalahan", "[object")))
    async def go(l, p={}, t=250): await pg.evaluate("([l,p])=>window.__nav.go(l,p)", [l, p]); await pg.wait_for_timeout(t)
    kembali = lambda: pg.evaluate("window.__nav.back()")
    top = lambda: pg.evaluate("window.__nav.top && window.__nav.top.screen")
    ketuk = lambda s: pg.locator(s).first.evaluate("e => e.click()")
    # --- peta
    await go("tajwid", t=1500); await pg.locator(".ptm:not(.tunggu) .ptm-hf").first.wait_for(timeout=15000)
    if await pg.locator(".inf-ajak, .sheet").count(): await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
    await foto("peta"); await ketuk(".ptm-kiri [data-x='س']"); await pg.locator(".ptm-kanan .ptm-ct mark").first.wait_for(timeout=15000)  # teks mushaf selesai dimuat
    for m in ["nun", "mim", "al", "qal", "tebal", "makh"]:
        await ketuk(f"[data-m={m}]"); await rapi(m)
        cek(f"{nm} {m}: huruf terpotong", await pg.evaluate("[...document.querySelectorAll('.ptm-kiri .ptm-hf')].every(e=>{const r=e.getBoundingClientRect(),q=e.closest('.ptm-kiri').getBoundingClientRect();return r.left>=q.left-1&&r.right<=q.right+1})"))
        for x in HURUF:
            await ketuk(f".ptm-kiri [data-x='{x}']"); t = await pg.locator(".ptm-kanan").inner_text()
            cek(f"{nm} {m}+{x}: tidak ada isi", await pg.locator(".ptm-kiri .ptm-hf.on").count() == 1 and len(t) > 10)
            if m in ("nun", "mim", "al") and not (m == "al" and x == "ل"): cek(f"{nm} {m}+{x}: tanpa contoh ayat", await pg.locator(".ptm-kanan .ptm-ct mark").count() > 0)  # alif lam + lam memang belum punya contoh
        await rapi(m + " huruf")
    await ketuk("[data-m=nun]"); await ketuk(".ptm-kiri [data-x='س']"); await pg.wait_for_timeout(150); await foto("huruf")
    cek(f"{nm}: hasil sentuhan terlihat tanpa menggulir", await pg.evaluate("(()=>{const r=document.querySelector('.ptm-kanan .ptm-tm h2').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()"))
    await pg.locator(".ptm-du button:has-text('Cara membacanya')").click(); await pg.wait_for_timeout(300); cek(f"{nm}: ke cara membaca", await top() == "tajwidMateri"); await foto("hukum")
    await kembali(); await pg.wait_for_timeout(400); cek(f"{nm}: kembali ke huruf yang tadi", await pg.locator(".ptm-hf.on[data-x='س']").count() == 1)
    await ketuk("[data-m=mad]")
    for i in range(9): await pg.locator(".ptm-pil button").nth(i).evaluate("e=>e.click()"); cek(f"{nm}: mad {i}", await pg.locator(".ptm-kiri .ptm-bead.isi").count() >= 2 and await pg.locator(".ptm-kanan .ptm-ct mark").count() > 0)
    await rapi("mad"); await foto("mad"); await ketuk("[data-m=henti]")
    for i in range(6): await ketuk(f"[data-tanda='{i}']"); cek(f"{nm}: tanda waqaf {i}", await pg.locator(".ptm-tw .kena").count() >= 1); await rapi(f"tanda {i}")
    await foto("berhenti")
    tema0 = await pg.evaluate("document.documentElement.dataset.tema || 'terang'"); await pg.locator(".tk-btn").first.click(); await pg.wait_for_timeout(200)
    cek(f"{nm}: tombol terang/gelap", tema0 != await pg.evaluate("document.documentElement.dataset.tema || 'terang'")); await pg.locator(".tk-btn").first.click(); await pg.wait_for_timeout(200)
    cek(f"{nm}: tombol terang/gelap kembali", tema0 == await pg.evaluate("document.documentElement.dataset.tema || 'terang'"))
    for i, m in [("ghunnah", None), ("alif-lam", "al"), ("ra", "tebal"), ("idgham", None)]:  # tautan lama ke Peta hukum
        await go("tajwidPeta", {"id": i}); await rapi("tajwidPeta " + i)
        if m: cek(f"{nm}: tautan lama {i}", await pg.locator(f"[data-m={m}][aria-pressed=true]").count() == 1)
        await kembali()
    # --- semua hukum, cari
    await go("tajwid", {"tab": "semua"}); await rapi("semua"); await foto("semua")
    for q in ["dengung", "nun mati ketemu ba", "qalqalah", "panjang mad", "huruf dhad"]:
        await pg.locator(".ptm-cari input").fill(q); await pg.wait_for_timeout(450); cek(f"{nm}: cari '{q}'", await pg.locator(".ptm-kanan .ptm-bs, .fq-hasil button").count() > 1); await rapi("cari")
    await foto("cari"); await pg.locator(".ptm-cari input").fill(""); await pg.wait_for_timeout(250)
    cek(f"{nm}: Iqra {'tidak ada' if kind == 'tamu' else 'ada'}", await pg.locator(".ptm-bs:has-text('Materi tiap jilid')").count() == (0 if kind == "tamu" else 1))
    # --- 15 bab, 51 materi
    await go("tajwid", {"tab": "urut"}); cek(f"{nm}: 15 bab", await pg.locator(".ptm-kanan .ptm-bs").count() == 15); await rapi("urut"); await foto("urut")
    BAB = {"pengantar": 3, "makhraj": 5, "sifat": 7, "tafkhim": 5, "idgham-huruf": 3, "dhad": 1, "ghunnah": 1, "mim": 3, "nun": 5, "alif-lam": 2, "mad": 9, "waqaf": 3, "maqthu": 1, "ta": 2, "hamzah": 1}
    n = 0
    for bab, jml in BAB.items():
        await go("tajwidBab", {"id": bab}); await rapi("bab " + bab); cek(f"{nm}: isi bab {bab}", await pg.locator(".ptm-kanan .ptm-sek").first.locator(".ptm-bs").count() == jml); await kembali()
        for i in range(jml if penuh else 1):
            await go("tajwidMateri", {"bab": bab, "i": i}); await rapi(f"materi {bab} {i}"); n += 1
            if await pg.locator(".ptm-bs:has-text('Gambar mulut lebih dekat')").count(): await ketuk(".ptm-bs:has-text('Gambar mulut lebih dekat')"); await pg.wait_for_timeout(80); cek(f"{nm}: gambar mulut {bab} {i}", await pg.locator(".tgk").count() == 1); await rapi(f"gambar {bab} {i}")
            await kembali(); await pg.wait_for_timeout(60)
    if penuh: cek(f"{nm}: 51 materi ({n})", n == 51)
    await go("tajwidMateri", {"bab": "nun", "i": 4}); a0 = await pg.locator(".ptm-kiri .ptm-ref").inner_text(); await pg.locator("button:has-text('Contoh lain')").click(); await pg.wait_for_timeout(150)
    cek(f"{nm}: contoh lain", a0 != await pg.locator(".ptm-kiri .ptm-ref").inner_text()); await pg.locator("button:has-text('Materi berikutnya'), button:has-text('Bab berikutnya')").click(); await pg.wait_for_timeout(250); cek(f"{nm}: materi berikutnya", await pg.evaluate("window.__nav.top.params.bab") == "alif-lam"); await kembali()
    # --- latihan peta
    await go("tajwid", {"tab": "main"}); await rapi("latihan"); await foto("latihan")
    await go("tajwidMain", {"g": "kemulut"}); await foto("kemulut")
    for i in range(6):
        for x in HURUF:
            await ketuk(f".ptm-kiri [data-x='{x}']")
            if await pg.locator("[data-lanjut]").count(): break
        cek(f"{nm}: ke mulut {i}", await pg.locator("[data-lanjut]").count() == 1); await rapi("kemulut")
        cek(f"{nm}: tombol Lanjut terlihat", await pg.evaluate("document.querySelector('[data-lanjut]').getBoundingClientRect().bottom <= innerHeight + 1")); await pg.locator("[data-lanjut]").click(); await pg.wait_for_timeout(60)
    cek(f"{nm}: ke mulut selesai", await pg.locator("button:has-text('Ulangi dengan ayat lain')").count() == 1)
    for hk in ["ikhfa", "mad-wajib", "qalqalah-sughra", "ra-tebal"]:
        await go("tajwidMain", {"g": "cari", "h": hk})
        for i in range(6):
            for g in range(await pg.locator(".ptm-w").count()):
                if await pg.locator("[data-lanjut]").count(): break
                await ketuk(f".ptm-w[data-g='{g}']")
            cek(f"{nm}: cari {hk} {i}", await pg.locator("[data-lanjut]").count() == 1); await rapi("cari di ayat")
            if hk == "ikhfa" and i == 0: await foto("cariayat")
            await pg.locator("[data-lanjut]").click(); await pg.wait_for_timeout(60)
        cek(f"{nm}: cari {hk} selesai", await pg.locator("button:has-text('Ulangi dengan ayat lain')").count() == 1)
    # --- halaman lama
    await go("bukuLatihan", {"mode": "makhraj"}, 700)
    for _ in range(10): await pg.locator(".bl-pilih button").first.click(); await pg.wait_for_timeout(60); await pg.locator(".bt-mulai").click(); await pg.wait_for_timeout(60)
    cek(f"{nm}: latihan makhraj selesai", await pg.locator(".bl-skor").count() == 1)
    await go("tajwid", {"tab": "main"}); cek(f"{nm}: nilai terbaik tampil", await pg.locator(".ptm-bs em:has-text('Nilai terbaik')").count() >= 2)
    for l, p in [("tajwid", {"tab": x}) for x in ["pilihcari", "maju", "kitab", "video", "buku"]] + [("tajwidUji", {"bab": "nun"})] + [("tajwidMain", {"g": g}) for g in ["buru", "sortir", "harakat", "hukum"]]:
        await go(l, p, 600); k = "_".join([l, *map(str, p.values())]); await rapi(k); await foto(k)
        if p.get("tab") == "buku":
            for t in ["Huruf", "Makhraj", "Hukum", "Dasar"] + ([] if kind == "tamu" else ["Buku"]): await pg.locator(f".tj-pel .tq-chip button:text-is('{t}')").click(); await pg.wait_for_timeout(200); await rapi("buku " + t)
    if kind != "tamu":
        await go("tajwid", {"tab": "iqra"}, 700); cek(f"{nm}: 6 jilid", await pg.locator(".tj-iqra .tq-fihris").first.locator("button").count() == 6); await rapi("iqra")
        await pg.locator(".tj-iqra .tq-fihris button").first.click(); await pg.wait_for_timeout(700); cek(f"{nm}: jilid terbuka", await top() == "bukuTopik")
    await go("tajwid", {"tab": "semua"}); await pg.locator(".ptm-cari input").fill("qalqalah"); await pg.wait_for_timeout(300); await pg.locator(".ptm-bs:has-text('Tanya Kitab')").click(); await pg.wait_for_timeout(900); cek(f"{nm}: tanya lewat Tanya Kitab", await top() == "tanyaKitab")
    await c.close(); print("selesai", nm, flush=True)

UKURAN = {"kecil": (320, 568, "terang", "syamsul", False), "hp": (360, 640, "terang", "syamsul"), "gelap": (390, 844, "gelap", "syamsul"), "tablet": (820, 1180, "terang", "wali", False), "pc": (1366, 768, "terang", "syamsul"), "pc_gelap": (1920, 945, "gelap", "syamsul", False), "wali": (390, 844, "terang", "wali", False), "tamu": (390, 844, "terang", "tamu", False), "tamu_pc": (1366, 768, "terang", "tamu", False)}
async def main():
    srv = None
    try: urllib.request.urlopen(URL, timeout=2)
    except Exception: srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(); pilih = sys.argv[1].split(",") if len(sys.argv) > 1 else list(UKURAN); sem = asyncio.Semaphore(3)
            async def satu(n):
                async with sem:
                    try: await jalan(b, n, *UKURAN[n])
                    except Exception as e: cek(f"{n}: terhenti {str(e)[:300]}", False)
            await asyncio.gather(*[satu(n) for n in pilih]); await b.close()
    finally:
        if srv: srv.terminate()
    print("ERR", err); print("GAGAL", gagal)
if __name__ == "__main__": asyncio.run(main())
