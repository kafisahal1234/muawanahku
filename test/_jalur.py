# Jalur bersama untuk skrip uji (tidak bergantung lokasi repo).
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]
DIST = str(ROOT / "dist")
# v5.93: aplikasi memuat sebagian data (poster, kamus, latar rapor/surat) dengan fetch → tidak bisa dari file://.
# Skrip uji otomatis menyajikan dist/ lewat server http lokal (port acak, berhenti bersama skrip).
def _server():
    import functools, http.server, threading
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        # tanpa header Date: aplikasi memakai jam server bila ada (waktu.js) — uji memakai jam palsu Playwright, seperti di file://
        def send_header(self, k, v):
            if k.lower() != "date": super().send_header(k, v)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=DIST))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_address[1]}/index.html"
URL_DIST = _server()
OUT = ROOT / "test" / "out"          # hasil tangkapan layar & file uji (diabaikan git)
OUT.mkdir(parents=True, exist_ok=True)
# Akun uji lokal (data contoh di test/contoh/seed.json, BUKAN data asli):
#   guru/pengurus  : <username> / <username>123   (mis. syamsul / syamsul-uji)
#   admin          : admin123 / contoh123
ADMIN = ("admin123", "contoh123")
