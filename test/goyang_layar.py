# Layar tidak boleh bisa digeser ke samping (di iPhone halaman yang lebih lebar 1 px saja sudah ikut bergoyang saat disentuh).
# Buka semua layar beberapa akun dengan riwayat baca/tonton terisi (rak "Lanjutkan" hanya muncul bila ada riwayat), lalu cari isi yang keluar dari tepi kanan.
# Mode demo (data fiktif). Perlu server http di dist: python3 -m http.server 8765 -d dist
# Pakai: PYTHONPATH=test/pwseed python3 test/goyang_layar.py [akun,akun,...] [lebar,lebar,...]   → harus "GOYANG 0"
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
AKUN = sys.argv[1].split(",") if len(sys.argv) > 1 else ["syamsul", "admin123", "wali", "tamu"]
LEBAR = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else [360, 430, 820]
RIWAYAT = """() => { const t = Date.now(), T = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  localStorage.setItem('mq:adzan', '0');
  T('mq:mk-akhir', [{k:'safinah',n:3,j:'Rukun Islam dan rukun iman yang wajib diketahui',t}, {k:'jazariyah',n:2,j:'Sifat huruf',t}, {k:'abisyuja',n:4,j:'Fasal wudhu',t}]);
  T('mq:mk-simpan', ['safinah','jazariyah','bulugh']); }"""
# layar yang butuh isian: [nama, parameter]
ISI = [["maktabahKitab", {"k": "safinah"}], ["maktabahBaca", {"k": "safinah", "n": 5}], ["maktabahBaca", {"k": "jazariyah", "n": 1}], ["maktabahBaca", {"k": "bulugh", "n": 0, "tr": 1}], ["maktabahPengarang", {"id": "nawawi"}],
  ["kitabDaftar", {"k": "safinah"}], ["kitabFasal", {"k": "safinah", "n": 5}], ["kitabFasal", {"k": "jazariyah", "n": 1}], ["belajarKitab", {"k": "safinah"}], ["fiqihBab", {"id": "thaharah"}], ["fiqihBab", {"id": "tajwid"}],
  ["tajwidBab", {"id": "mad"}], ["tajwidUji", {"bab": "mad"}], ["tajwidMateri", {"bab": "nun", "i": 4}], ["tajwidMain", {"g": "kemulut"}], ["tajwidMain", {"g": "cari", "h": "ikhfa"}]]
ISI += [["tajwid", {"tab": x}] for x in ["semua", "urut", "main", "pilihcari", "maju", "iqra", "buku", "kitab", "video"]]
ISI += [["bukuLatihan", {"mode": "makhraj"}], ["dzikirKoleksi", {"k": "doa"}], ["tafsirAyat", {"s": 2, "a": 255}], ["quranAyat", {"s": 2}], ["kuisTema", {"t": "fiqih"}]]
# tab di dalam satu layar: [layar, pemilih tombol tab]
TAB = [["fiqih", ".tja-nav button"], ["maktabah", ".mk-seg button"], ["tajwid", ".ptm-awal button"], ["dzikir", ".dz-seg button"], ["quran", ".seg button"], ["kuis", "nav button"]]
UKUR = """() => { const de = document.documentElement, vw = de.clientWidth, lebih = de.scrollWidth - vw, l = [];
  const potong = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { if (p.classList.contains('app')) return false; const s = getComputedStyle(p); if (s.overflowX !== 'visible') return true; if (s.position === 'fixed') return true; } return false; };
  for (const e of document.querySelectorAll('.app *')) { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.right <= vw + .6) continue; const s = getComputedStyle(e);
    if (s.position === 'fixed' || s.visibility === 'hidden' || e.closest('svg') !== null && e.tagName !== 'svg' || potong(e)) continue; l.push(e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || '') + ' +' + (r.right - vw).toFixed(1)); }
  return [lebih, l.slice(0, 3)]; }"""

async def masuk(pg, u):
    await pg.goto(URL); await pg.evaluate(RIWAYAT)
    if u == "tamu": await pg.evaluate("localStorage.setItem('mq:tamu-uji','1')")
    await pg.goto(URL); await pg.wait_for_timeout(900)
    if u == "tamu":
        await pg.evaluate("window.__nav.user || (location.hash = '')"); await pg.wait_for_timeout(1500); return
    if u == "wali":
        await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300); await pg.locator(".demo-acc").nth(3).click()
    else:
        await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", "contoh123" if u == "admin123" else u + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_timeout(4000)

async def main():
    buruk, n = {}, 0
    async with async_playwright() as p:
        b = await p.chromium.launch(); sem = asyncio.Semaphore(3)
        async def satu(akun, w):
            nonlocal n
            async with sem:
                c = await b.new_context(viewport={"width": w, "height": 860}, has_touch=True); pg = await c.new_page()
                pg.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
                await masuk(pg, akun)
                async def ukur(nama):
                    nonlocal n
                    n += 1; lebih, l = await pg.evaluate(UKUR)
                    if lebih > 0 or l: buruk.setdefault((nama, " | ".join(l) or f"halaman +{lebih}"), []).append(f"{akun} {w}")
                for t in await pg.evaluate("[...document.querySelectorAll('.bnav button')].map((x, i) => i)"):
                    await pg.evaluate("i => document.querySelectorAll('.bnav button')[i].click()", t); await pg.wait_for_timeout(500); await ukur(f"tab bawah {t + 1}")
                await pg.evaluate("window.__nav.setTab && window.__nav.setTab('home')")
                semua = [[s, {}] for s in await pg.evaluate("window.__layar || []") if s not in ("masuk",)] + ISI
                for s, prm in semua:
                    try:
                        await pg.evaluate("([s, p]) => window.__nav.go(s, p)", [s, prm]); await pg.wait_for_timeout(420); await ukur(s + (" " + str(prm) if prm else ""))
                        for st, sel in TAB:
                            if st != s: continue
                            for i in range(await pg.locator(sel).count()):
                                await pg.evaluate("([q, i]) => { const x = document.querySelectorAll(q)[i]; x && x.click(); }", [sel, i]); await pg.wait_for_timeout(450); await ukur(f"{s} tab {i + 1}")
                    except Exception as e: print("lewat", akun, w, s, str(e)[:90])
                    await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(120)
                await c.close(); print("selesai", akun, w, flush=True)
        await asyncio.gather(*[satu(a, w) for a in AKUN for w in LEBAR]); await b.close()
    print("layar diukur:", n); print("GOYANG", len(buruk))
    for (s, l), di in sorted(buruk.items()): print("-", s, "::", l, "::", ", ".join(di))
    sys.exit(1 if buruk else 0)
asyncio.run(main())
