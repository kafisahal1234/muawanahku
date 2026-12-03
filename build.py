import subprocess, sys, datetime
BUILD = (datetime.datetime.utcnow() + datetime.timedelta(hours=7)).strftime("%d%m%y.%H%M")
r = subprocess.run(["npx", "esbuild", "src/main.js", "--bundle", "--format=iife", "--minify", "--target=es2019", "--define:__BUILD__=\"" + BUILD + "\"", "--outfile=dist/app.js"], capture_output=True, text=True)
print(r.stdout, r.stderr)
if r.returncode: sys.exit(1)
# pustaka pembaca dokumen (dimuat hanya saat dibutuhkan)
import os, shutil
os.makedirs("dist/vendor", exist_ok=True)
# Al-Qur'an (teks Kemenag + terjemah + huruf LPMQ): berkas terpisah, dimuat saat menu Al-Qur'an dibuka
os.makedirs("dist/quran", exist_ok=True)
for _q in ["arab.json", "terjemah.json", "lpmq.woff2", "baris.json"]: shutil.copy("aset_quran/" + _q, "dist/quran/" + _q)
os.makedirs("dist/dzikir", exist_ok=True); shutil.copy("aset_dzikir/dzikir.json", "dist/dzikir/dzikir.json")
# penghapus latar foto (MediaPipe Selfie Segmentation, Apache-2.0) — dimuat hanya saat mengunggah foto
os.makedirs("dist/seg", exist_ok=True)
for _q in os.listdir("node_modules/@mediapipe/selfie_segmentation"):
  if _q.split(".")[-1] in ("js", "wasm", "tflite", "binarypb", "data") and not _q.endswith("landscape.tflite"): shutil.copy("node_modules/@mediapipe/selfie_segmentation/" + _q, "dist/seg/" + _q)
r2 = subprocess.run(["npx", "esbuild", "src/pdfkit_entry.js", "--bundle", "--format=iife", "--minify", "--target=es2019", "--external:canvg", "--external:dompurify", "--external:html2canvas", "--outfile=dist/vendor/pdfkit.js"], capture_output=True, text=True)
if r2.returncode: print(r2.stderr); raise SystemExit(1)
r3 = subprocess.run(["npx", "esbuild", "src/docx_entry.js", "--bundle", "--format=iife", "--minify", "--target=es2019", "--outfile=dist/vendor/docxkit.js"], capture_output=True, text=True)
if r3.returncode: print(r3.stderr); raise SystemExit(1)
for src, dst in [("vendor/pdf.min.mjs", "pdf.min.mjs"), ("vendor/pdf.worker.min.mjs", "pdf.worker.min.mjs"), ("vendor/mammoth.browser.min.js", "mammoth.browser.min.js"), ("vendor/xlsx.mjs", "xlsx.mjs")]:
    shutil.copy(src, "dist/vendor/" + dst)
try:  # Mode Gelap: dibuat ulang otomatis bila tinycss2 tersedia; bila tidak, pakai src/dark.css yang tersimpan
    import subprocess, sys; subprocess.run([sys.executable, "tools/buat_gelap.py"], check=True, capture_output=True)
except Exception: pass
css = open("src/theme.css").read() + open("src/skin.css").read() + open("src/dark.css").read() + open("src/dark_manual.css").read() + open("src/polish.css").read() + open("src/sholat.css").read() + open("src/poles.css").read()
js = open("dist/app.js").read().replace("</script", "<\\/script")
# ikon aplikasi (PWA) dari logo
import base64, io, json, re
from PIL import Image
src_img = Image.open("assets/logo_app_square_1024.png").convert("RGBA")  # logo aplikasi MuawanahQu
def ikon(n, pad, nama):
    bg = Image.new("RGBA", (n, n), (255, 255, 255, 255)); m = int(n * pad); w = n - 2 * m
    im = src_img.copy(); im.thumbnail((w, w), Image.LANCZOS); bg.alpha_composite(im, ((n - im.width) // 2, (n - im.height) // 2))
    bg.convert("RGB").save(f"dist/{nama}")
for n in (180, 192, 512): ikon(n, 0, f"icon-{n}.png")
ikon(512, 0.11, "icon-maskable-512.png")  # Android memotong ikon jadi lingkaran: logo diberi ruang aman
json.dump({"name": "MuawanahQu", "short_name": "MuawanahQu", "description": "Aplikasi Pondok Tahfidz Modern Kampung Qur'an Al Muawanah", "lang": "id",
    "start_url": "./", "scope": "./", "display": "standalone", "orientation": "portrait", "background_color": "#0B5D3B", "theme_color": "#0B5D3B",
    "display_override": ["standalone"], "launch_handler": {"client_mode": ["navigate-existing", "auto"]}, "categories": ["education", "productivity"],
    "shortcuts": [{"name": n, "short_name": n, "url": "./#buka=" + __import__("urllib.parse").parse.quote(json.dumps({"s": s})), "icons": [{"src": "icon-192.png?v=3", "sizes": "192x192"}]}
                  for n, s in [("Notifikasi", "kotakNotif"), ("Asisten AI", "asisten"), ("Cari santri", "cari"), ("Laporan", "laporan")]],
    "icons": [{"src": "icon-192.png?v=3", "sizes": "192x192", "type": "image/png", "purpose": "any"}, {"src": "icon-512.png?v=3", "sizes": "512x512", "type": "image/png", "purpose": "any"},
              {"src": "icon-maskable-512.png?v=3", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}], "id": "./"},
    open("dist/manifest.webmanifest", "w"))
from PIL import ImageDraw
_b = Image.new("RGBA", (96, 96), (0, 0, 0, 0)); _d = ImageDraw.Draw(_b)
_d.polygon([(48, 30), (14, 20), (14, 72), (48, 82)], fill=(255, 255, 255, 255)); _d.polygon([(48, 30), (82, 20), (82, 72), (48, 82)], fill=(255, 255, 255, 255))
_d.line([(48, 30), (48, 82)], fill=(0, 0, 0, 0), width=4); _d.ellipse((41, 6, 55, 20), fill=(255, 255, 255, 255))
_b.save("dist/badge-96.png")
open("dist/sw.js", "w").write("""// Service worker: utamakan jaringan (selalu versi terbaru), cadangan cache saat offline
const C = "mk-v10", FB = "mk-firebase-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(["./", "./index.html", "./icon-192.png"]))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== FB).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  // pustaka Firebase versi tetap (berkas tidak pernah berubah): ambil dari HP dulu, jaringan bila belum ada
  if (e.request.method === "GET" && u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) {
    e.respondWith(caches.open(FB).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return;
  }
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const nav = e.request.mode === "navigate" || /\/(index\.html)?$/.test(new URL(e.request.url).pathname);
  e.respondWith(fetch(nav ? new Request(e.request, { cache: "no-store" }) : e.request).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("./index.html"))));
});
// Notifikasi (FCM web push): tampilkan, lalu buka layar yang dituju saat diketuk
// lencana angka di ikon aplikasi: dihitung di sini saat notifikasi datang, disetel ulang oleh aplikasi saat dibuka
async function tambahLencana() {
  try { const c = await caches.open("mk-lencana"), r = await c.match("/lencana"), n = (r ? Number(await r.text()) || 0 : 0) + 1; await c.put("/lencana", new Response(String(n))); if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n); } catch (x) { }
}
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { try { d = { data: { isi: e.data.text() } }; } catch (y) { } }
    const x = Object.assign({}, d.notification || {}, d.data || {}), ingat = x.c === "kbm", ua = (self.navigator && self.navigator.userAgent) || "";
    const apple = /iPhone|iPad|Macintosh/.test(ua) && !/Chrome|CriOS|Android|Edg/.test(ua); // Safari: opsi tambahan bisa ditolak
    const judul = x.judul || x.title || "MuawanahQu", dasar = { body: x.isi || x.body || "", icon: "icon-192.png", tag: x.tag || undefined, data: { buka: x.buka || "", rinci: { k: x.tag || "", j: judul, i: x.isi || x.body || "", c: x.c || "", t: Date.now(), b: x.buka || "" } } };
    const opsi = apple ? dasar : Object.assign({}, dasar, { badge: "badge-96.png", renotify: !!x.tag, timestamp: Date.now(), vibrate: ingat ? [180, 80, 180] : [120], requireInteraction: ingat,
      actions: x.buka && ingat ? [{ action: "buka", title: "Isi sekarang" }, { action: "tutup", title: "Nanti" }] : [{ action: "rinci", title: "Lihat rincian" }, { action: "tutup", title: "Tutup" }] });
    try { await self.registration.showNotification(judul, opsi); } catch (err) { await self.registration.showNotification(judul, { body: dasar.body, data: dasar.data }); }
    try { await tambahLencana(); } catch (y) { }
    try { (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).forEach(w => w.postMessage({ kotak: true })); } catch (y) { }
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); if (e.action === "tutup") return;
  const dt = e.notification.data || {}; let b = dt.buka; if (typeof b === "string" && b) { try { b = JSON.parse(b); } catch (x) { b = null; } }
  // tombol "Isi sekarang" → langsung ke layar isian; ketuk notifikasi / "Lihat rincian" → layar rincian notifikasi
  const langsung = e.action === "buka" && b && b.s, ri = dt.rinci && dt.rinci.k ? dt.rinci : null;
  const pesan = langsung ? { buka: b } : ri ? { rinci: ri } : b && b.s ? { buka: b } : null;
  const url = self.registration.scope + (pesan ? (pesan.rinci ? "#notif=" + encodeURIComponent(JSON.stringify(pesan.rinci)) : "#buka=" + encodeURIComponent(JSON.stringify(pesan.buka))) : "");
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { const w = ws.find(c => c.url.startsWith(self.registration.scope));
    if (w) { if (pesan) w.postMessage(pesan); return w.focus(); } return self.clients.openWindow(url); }));
});
""")
html = f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="color-scheme" content="light"><meta name="theme-color" content="#0B5D3B">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="MuawanahQu">
<meta name="format-detection" content="telephone=no"><meta name="description" content="Aplikasi Pondok Tahfidz Modern Kampung Qur'an Al Muawanah">
<link rel="manifest" href="manifest.webmanifest?v=3"><link rel="icon" type="image/png" href="icon-192.png?v=3"><link rel="apple-touch-icon" sizes="180x180" href="icon-180.png?v=3"><link rel="apple-touch-icon-precomposed" href="icon-180.png?v=3"><link rel="shortcut icon" href="icon-192.png?v=3">
<title>MuawanahQu</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400;14..32,500;14..32,600;14..32,700&family=Noto+Sans+Arabic:wght@400;500;600;700&family=Montserrat:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<style>{css}</style></head><body><div id="root"></div><script>{js}</script></body></html>"""
open("dist/index.html", "w").write(html)
print("ok", len(html) // 1024, "KB")
