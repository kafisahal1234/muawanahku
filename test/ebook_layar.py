# v10.1 Ebook Tajwid & Iqro': rak di menu, daftar isi, SEMUA halaman dibuka (tanpa galat, tidak meluber), dalil & topik, tanda dibaca.
# PYTHONPATH=test/pwseed python3 test/ebook_layar.py — server http dist :8765. Gambar → test/out/ebook/. Harus "GAGAL []" dan "ERR []".
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from tajwid_layar import masuk
O = Path(__file__).parent / "out" / "ebook"; O.mkdir(parents=True, exist_ok=True)
BUKU = {"dasar": 31, "tilawah": 17, "huruf": 30, "mengajar": 5, "konsep": 15}
FOTO = {"dasar/makhraj", "dasar/halq", "dasar/tempo", "dasar/istiadzah", "tilawah/abjad", "tilawah/latih-lnr", "tilawah/harakat", "huruf/qaf", "huruf/mad", "mengajar/urutan", "konsep/j4-sukun", "konsep/hafalan"}
err, gagal = [], []
def cek(n, ok):
    if not ok: print("GAGAL " + n); gagal.append(n)
async def jalan(b, nm, w, h, tema, u):
    c = await b.new_context(viewport={"width": w, "height": h}); pg = await c.new_page()
    pg.on("pageerror", lambda e: err.append(nm + ": " + str(e)[:200])); await masuk(pg, u, tema)
    async def foto(n): await pg.screenshot(path=str(O / f"{nm}_{n.replace('/', '-')}.png"), full_page=True)
    async def go(l, p={}): await pg.evaluate("([l,p])=>window.__nav.go(l,p)", [l, p]); await pg.wait_for_timeout(350)
    muat = lambda: pg.evaluate("document.documentElement.scrollWidth <= innerWidth")
    top = lambda: pg.evaluate("window.__nav.top && window.__nav.top.screen")
    await go("tajwid", {"tab": "iqra"}); await pg.locator(".eb-rak").wait_for(timeout=15000); cek(nm + " rak iqra", await pg.locator(".eb-rak button").count() == 2); await foto("iqra")
    await go("tajwid", {"tab": "jalur"}); await pg.locator(".tj-pel .tq-chip button:text-is('Buku')").click(); await pg.wait_for_timeout(300); cek(nm + " rak tajwid", await pg.locator(".eb-rak button").count() == 3); await foto("tajwid")
    for k, n in BUKU.items():
        await go("ebook", {"k": k}); await pg.locator(".kb-f").first.wait_for(timeout=15000); cek(f"{nm} {k} daftar isi", await pg.locator(".kb-f").count() == n); cek(f"{nm} {k} meluber", await muat())
        if k in ("dasar", "konsep"): await foto(k)
        await pg.locator(".kb-f").first.click(); await pg.wait_for_timeout(300)
        for i in range(n):
            s = await pg.evaluate("window.__nav.top.params.id"); cek(f"{nm} {k}/{s} meluber", await muat()); cek(f"{nm} {k}/{s} isi", len(await pg.locator(".eb-isi").inner_text()) > 80)
            if f"{k}/{s}" in FOTO: await pg.wait_for_timeout(500); await foto(f"{k}/{s}")
            if i < n - 1: await pg.locator(".kb-nav button.kanan").click(); await pg.wait_for_timeout(90)
        await pg.locator(".kb-nav button.kanan").click(); await pg.wait_for_timeout(300); cek(f"{nm} {k} semua ditandai", await pg.locator(".kb-f.sudah").count() == n)
    await go("bukuTopik", {"id": "h-qaf"}); cek(nm + " topik", await pg.locator(".bt-ref").count() == 4); await foto("topik")
    await pg.locator(".bt-ref").last.click(); await pg.wait_for_timeout(1500); cek(nm + " dalil terbuka", await top() == "kitabFasal")
    await go("bukuTopik", {"id": "j4"}); await foto("jilid"); await pg.locator(".bt-ref").first.click(); await pg.wait_for_timeout(500); cek(nm + " topik ke ebook", await top() == "ebookBaca"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await asyncio.gather(jalan(b, "hp", 360, 780, "terang", "syamsul"), jalan(b, "hp_gelap", 390, 844, "gelap", "wali"), jalan(b, "pc", 1366, 820, "terang", "syamsul")); await b.close()
    print("GAGAL", gagal); print("ERR", err[:8])
asyncio.run(main())
