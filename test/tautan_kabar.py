# Uji v8.94: tautan kabar punya halaman & gambar sendiri. Server meniru GitHub Pages (alamat tanpa .html, 404.html). Harus "SALAH 0".
import asyncio, http.server, json, os, re, subprocess, sys, threading
from playwright.async_api import async_playwright
SALAH = []; PORT = 8791; URL = f"http://localhost:{PORT}/"
def cek(ok, apa):
    print("ok   " if ok else "SALAH", apa)
    if not ok: SALAH.append(apa)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory="dist", **k)
    def log_message(s, *a): pass
    def do_GET(s):
        p = s.path.split("?")[0]
        if p != "/" and not os.path.exists("dist" + p) and os.path.exists("dist" + p + ".html"): s.path = p + ".html"
        elif p != "/" and not os.path.exists("dist" + p):
            b = open("dist/404.html", "rb").read(); s.send_response(404); s.send_header("content-type", "text/html"); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
TAMU = "localStorage.setItem('mq:tamu-uji','1');localStorage.setItem('mq:adzan','0');if(window.__mqMasuk)history.replaceState(null,'',location.pathname);navigator.clipboard.writeText=t=>{window.__salin=t;return Promise.resolve()};navigator.share=undefined"
async def main():
    srv = http.server.ThreadingHTTPServer(("", PORT), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def buka(alamat):
            c = await b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); await c.add_init_script(TAMU); g = await c.new_page()
            g.on("pageerror", lambda e: cek(False, "galat " + str(e)[:160])); await g.goto(URL + alamat); await g.wait_for_timeout(6500); return g
        g = await buka(""); await g.locator(".bnav button", has_text="Kabar").first.click(); await g.wait_for_timeout(1500)
        ids = await g.evaluate("[...document.querySelectorAll('.ig-post')].map(x=>x.dataset.id).filter(x=>!/^(kahfi|dz)/.test(x))"); a, c = ids[0], ids[1]
        json.dump([{"id": a, "tipe": "tasmi", "judul": "Fulan <Uji> lulus Tasmi'", "isi": "Isi & contoh.", "nama": "Fulan Uji", "juz": 30, "waktu": 1}], open("/tmp/satu.json", "w"))
        subprocess.run([sys.executable, "tools/kabar/halaman.py", "--data", "/tmp/satu.json"], check=True)
        h = open(f"dist/kabar-{a}.html").read(); gbr = re.search(r'og:image" content="https://login\.muawanahqu\.com/([^"]+)"', h).group(1)
        cek(os.path.exists("dist/" + gbr) and os.path.getsize("dist/" + gbr) < 300000, f"gambar pratinjau {os.path.getsize('dist/' + gbr) // 1024} KB"); cek("Fulan &lt;Uji&gt; lulus" in h, "judul aman")
        async def salin(g, i):
            await g.locator(f".ig-post[data-id='{i}']").get_by_label("Bagikan", exact=False).first.click(); await g.wait_for_timeout(700)
            await g.locator(".kb-share button", has_text="Salin tautan").click(); await g.wait_for_timeout(300); return await g.evaluate("window.__salin")
        g = await buka("kabar-" + a); cek(await g.locator(f".tm-satu .ig-post[data-id='{a}']").count() == 1, "alamat posting langsung ke postingnya"); await g.screenshot(path="/tmp/tautan.png")
        t = await salin(g, a); cek(t == URL + "kabar-" + a, "tautan baru: " + str(t))
        t = await salin(g, c); cek(t == URL + "#kabar=" + c, "posting tanpa halaman → tautan lama: " + str(t))
        g = await buka("kabar-" + c); cek(await g.locator(f".tm-satu .ig-post[data-id='{c}']").count() == 1, "halaman belum ada (404) tetap ke postingnya")
        g = await buka("#kabar=" + a); cek(await g.locator(f".tm-satu .ig-post[data-id='{a}']").count() == 1, "tautan lama tetap jalan")
        g = await buka("ngawur"); cek(await g.get_by_text("Buka MuawanahQu").count() == 1, "alamat salah")
        await b.close()
    print("SALAH", len(SALAH))
asyncio.run(main())
