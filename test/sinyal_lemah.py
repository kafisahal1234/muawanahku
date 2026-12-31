# v26.3 Buka aplikasi saat sinyal lemah, tanpa sinyal, dan saat ada versi baru yang belum selesai diunduh. Harus "LEMAH SALAH 0".
# Memakai server sendiri (:8771) dari salinan dist, jadi cukup: python3 build.py && PYTHONPATH=test/pwseed python3 test/sinyal_lemah.py
import asyncio, http.server, pathlib, re, shutil, sys, tempfile, threading, time
from playwright.async_api import async_playwright
AKAR = pathlib.Path(tempfile.mkdtemp()) / "d"; shutil.copytree(pathlib.Path(__file__).resolve().parents[1] / "dist", AKAR, ignore=shutil.ignore_patterns("kitab", "tafsir", "adegan", "suara", "ffmpeg", "seg", "layar", "artikel", "tamu"))
LAMBAT = {"pola": None, "dtk": 0}; SALAH = []
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=str(AKAR), **k)
    def log_message(s, *a): pass
    def do_GET(s):
        if LAMBAT["pola"] and re.search(LAMBAT["pola"], s.path): time.sleep(LAMBAT["dtk"])
        try: super().do_GET()
        except (BrokenPipeError, ConnectionResetError): pass
def cek(ok, apa): print("OK   " if ok else "SALAH", apa); None if ok else SALAH.append(apa)
async def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8771), H); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={"width": 390, "height": 844})
        await c.add_init_script("localStorage.setItem('mk_user','{\"kind\":\"wali\",\"id\":\"t002\"}');localStorage.setItem('mq:bekal','0');localStorage.setItem('mq:adzan','0')")
        pg = await c.new_page(); U = "http://localhost:8771/"; await pg.goto(U); await pg.wait_for_selector(".bnav", timeout=20000)
        await pg.evaluate("navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>1)"); await pg.wait_for_timeout(2500)
        simpanan = await pg.evaluate("caches.open('mk-v18').then(c=>c.keys()).then(k=>k.map(r=>new URL(r.url).pathname))")
        cek(any(re.search(r"/app\..*js", x) for x in simpanan) and "/index.html" in simpanan, "berkas aplikasi tersimpan saat pemasangan"); cek(not any(re.search(r"/(kitab|hadits|ihya)\.", x) for x in simpanan), "kitab besar tidak ikut diunduh saat pemasangan")
        async def buka(apa, batas):
            t = time.time(); await pg.reload(wait_until="commit"); await pg.wait_for_selector(".bnav", timeout=40000); d = time.time() - t; cek(d < batas, f"{apa}: tampil {d:.1f} detik"); return await pg.evaluate("document.querySelector('script[src^=app]').src.split('/').pop()")
        await buka("sinyal biasa", 5)
        LAMBAT.update(pola=".", dtk=15); await buka("sinyal menggantung", 5); LAMBAT.update(pola=None)
        await c.set_offline(True); lama = await buka("tanpa sinyal", 5); await c.set_offline(False)
        # versi baru terbit, berkasnya lambat diunduh → versi di HP tetap terbuka cepat, lalu berpindah sesudah unduhan selesai
        baru = "app.0123456789.js"; shutil.copy(AKAR / lama, AKAR / baru); (AKAR / lama).unlink()
        for f in ("index.html", "sw.js"): (AKAR / f).write_text((AKAR / f).read_text().replace(lama, baru))
        LAMBAT.update(pola=r"0123456789", dtk=9); cek(await buka("versi baru belum terunduh", 5) == lama, "yang dibuka versi di HP")
        await pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>1)"); LAMBAT.update(pola=None); await pg.wait_for_timeout(11500)
        cek(await buka("sesudah terunduh", 5) == baru, "yang dibuka versi baru"); await c.set_offline(True); cek(await buka("versi baru tanpa sinyal", 5) == baru, "tersimpan untuk tanpa sinyal")
        await b.close()
    print("LEMAH SALAH", len(SALAH)); sys.exit(1 if SALAH else 0)
asyncio.run(main())
