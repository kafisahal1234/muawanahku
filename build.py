import subprocess, sys, datetime, hashlib, glob, re
import os
# MQ_BUILD = waktu commit (diisi alur deploy): membangun ulang commit yang sama menghasilkan berkas yang sama → HP pengguna tidak memuat ulang aplikasi
BUILD = os.environ.get("MQ_BUILD") or (datetime.datetime.utcnow() + datetime.timedelta(hours=7)).strftime("%d%m%y.%H%M")
# versi aset (Al-Qur'an, dzikir): berubah hanya bila isi berkasnya berubah → HP cukup mengunduh sekali
_hv = hashlib.sha1()
for _f in sorted(glob.glob("aset_quran/*") + glob.glob("aset_dzikir/*") + glob.glob("aset_tafsir/*")): _hv.update(open(_f, "rb").read())
ASETV = _hv.hexdigest()[:10]
_hs = hashlib.sha256()
for _f in sorted(glob.glob("aset_suara/**/*.*", recursive=True)): _hs.update(open(_f, "rb").read())
SUARAV = _hs.hexdigest()[:10]  # v9.49 suara kuis
_ha = hashlib.sha256()
for _f in sorted(glob.glob("aset_adegan/*.webp")): _ha.update(open(_f, "rb").read())
ADEGANV = _ha.hexdigest()[:10]  # v12.2 gambar tokoh dan tempat Games Islami
import json as _jm
MUKA = {_os_f.split("muka_")[1][:-5]: _jm.load(open(_os_f)) for _os_f in sorted(glob.glob("aset_adegan/muka_*.json"))}  # v18.6 letak wajah untuk gerak mulut dan kedipan
# v6.43 paket aset besar terpisah (dimuat saat dibutuhkan): dok, kamus, poster → dist/<nama>.<hash>.js
import json as _json, os as _os
PAKET = {}
for _p in ["dok", "kamus", "poster", "harian", "kuis", "kitab", "hadits", "ihya", "terkait", "ebook", "bahasa", "seru"]:
    _r = subprocess.run(["npx", "esbuild", f"src/paket_{_p}.js", "--bundle", "--format=iife", "--minify", "--charset=utf8", "--target=es2019", f"--outfile=dist/_p_{_p}.js"], capture_output=True, text=True)
    if _r.returncode: print(_r.stderr); sys.exit(1)
    _b = open(f"dist/_p_{_p}.js", "rb").read(); _h = hashlib.sha1(_b).hexdigest()[:10]
    for _old in glob.glob(f"dist/{_p}.*.js"): _os.remove(_old)
    open(f"dist/{_p}.{_h}.js", "wb").write(_b); _os.remove(f"dist/_p_{_p}.js"); PAKET[_p] = f"{_p}.{_h}.js"
r = subprocess.run(["npx", "esbuild", "src/main.js", "--define:__PAKET__=" + _json.dumps(PAKET), "--bundle", "--format=iife", "--minify", "--target=es2019", "--define:__BUILD__=\"" + BUILD + "\"", "--define:__ASETV__=\"" + ASETV + "\"", "--define:__SUARAV__=\"" + SUARAV + "\"", "--define:__ADEGANV__=\"" + ADEGANV + "\"", "--define:__MUKA__=" + _json.dumps(MUKA), "--outfile=dist/app.js"], capture_output=True, text=True, encoding="utf-8", errors="replace")
print(r.stdout, r.stderr)
if r.returncode: sys.exit(1)
# pustaka pembaca dokumen (dimuat hanya saat dibutuhkan)
import os, shutil
os.makedirs("dist/vendor", exist_ok=True)
# Al-Qur'an (teks Kemenag + terjemah + huruf LPMQ): berkas terpisah, dimuat saat menu Al-Qur'an dibuka
os.makedirs("dist/quran", exist_ok=True)
for _q in ["arab.json", "terjemah.json", "catatan.json", "lpmq.woff2", "baris.json"]: shutil.copy("aset_quran/" + _q, "dist/quran/" + _q)
os.makedirs("dist/dzikir", exist_ok=True); shutil.copy("aset_dzikir/dzikir.json", "dist/dzikir/dzikir.json"); shutil.copy("aset_dzikir/kitab.json", "dist/dzikir/kitab.json")
if os.path.isdir("aset_tafsir"): shutil.copytree("aset_tafsir", "dist/tafsir", dirs_exist_ok=True)  # v8.9 Tafsir Kemenag per surah
if os.path.isdir("aset_kitab"): shutil.rmtree("dist/kitab", ignore_errors=True); shutil.copytree("aset_kitab", "dist/kitab")  # v8.97 kitab besar (teks Arab), dimuat saat dibuka
os.makedirs("dist/huruf", exist_ok=True)  # v8.70 huruf pembaca kitab (Naskh, Amiri) di hosting sendiri, bukan Google Fonts
for _q in glob.glob("aset_huruf/*"): shutil.copy(_q, "dist/huruf/" + os.path.basename(_q))
HURUFV = "1"  # sama dengan V di src/huruf_kitab.js
if os.path.isdir("aset_adegan"): shutil.copytree("aset_adegan", "dist/adegan", dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.json"))
shutil.copytree("aset_suara", "dist/suara", dirs_exist_ok=True)  # v9.49 suara orang, musik, dan bunyi kuis
shutil.copy("aset_wilayah/wilayah.json", "dist/wilayah.json")  # v27.7 kecamatan untuk lokasi jadwal sholat
shutil.copytree("aset_tamu", "dist/tamu", dirs_exist_ok=True)  # v8.80 foto gedung resolusi penuh untuk Beranda tamu
if os.path.isdir("aset_artikel"): shutil.copytree("aset_artikel", "dist/artikel", dirs_exist_ok=True)  # v7.7 foto sampul artikel
# penghapus latar foto (MediaPipe Selfie Segmentation, Apache-2.0) — dimuat hanya saat mengunggah foto
os.makedirs("dist/seg", exist_ok=True)
for _q in os.listdir("node_modules/@mediapipe/selfie_segmentation"):
  if _q.split(".")[-1] in ("js", "wasm", "tflite", "binarypb", "data") and not _q.endswith("landscape.tflite"): shutil.copy("node_modules/@mediapipe/selfie_segmentation/" + _q, "dist/seg/" + _q)
# v6.95 pemotong video Story (ffmpeg.wasm, @ffmpeg/ffmpeg + @ffmpeg/core, ESM, berkas asli ESM) — dimuat hanya saat video Story > 30 detik dipilih
os.makedirs("dist/ffmpeg", exist_ok=True)
for _q in os.listdir("node_modules/@ffmpeg/ffmpeg/dist/esm"):
  if _q.split(".")[-1] == "js": shutil.copy("node_modules/@ffmpeg/ffmpeg/dist/esm/" + _q, "dist/ffmpeg/" + _q)
for _q in ["ffmpeg-core.js", "ffmpeg-core.wasm"]: shutil.copy("node_modules/@ffmpeg/core/dist/esm/" + _q, "dist/ffmpeg/" + _q)
r2 = subprocess.run(["npx", "esbuild", "src/pdfkit_entry.js", "--bundle", "--format=iife", "--minify", "--target=es2019", "--external:canvg", "--external:dompurify", "--external:html2canvas", "--outfile=dist/vendor/pdfkit.js"], capture_output=True, text=True)
if r2.returncode: print(r2.stderr); raise SystemExit(1)
r3 = subprocess.run(["npx", "esbuild", "src/docx_entry.js", "--bundle", "--format=iife", "--minify", "--target=es2019", "--outfile=dist/vendor/docxkit.js"], capture_output=True, text=True)
if r3.returncode: print(r3.stderr); raise SystemExit(1)
for src, dst in [("vendor/pdf.min.mjs", "pdf.min.mjs"), ("vendor/pdf.worker.min.mjs", "pdf.worker.min.mjs"), ("vendor/mammoth.browser.min.js", "mammoth.browser.min.js"), ("vendor/xlsx.mjs", "xlsx.mjs")]:
    shutil.copy(src, "dist/vendor/" + dst)
try:  # Mode Gelap: dibuat ulang otomatis bila tinycss2 tersedia; bila tidak, pakai src/dark.css yang tersimpan
    import subprocess, sys; subprocess.run([sys.executable, "tools/buat_gelap.py"], check=True, capture_output=True)
except Exception: pass
css = open("src/theme.css").read() + open("src/skin.css").read() + open("src/dark.css").read() + open("src/dark_manual.css").read() + open("src/polish.css").read() + open("src/praktik.css").read() + open("src/petualang.css").read() + open("src/arena.css").read() + open("src/gamesislami.css").read() + open("src/sholat.css").read() + open("src/poles.css").read()
# v5.65: latar hijau polos (sama dengan latar animasi sambutan) tampil di index.html sebelum aplikasi termuat — tanpa animasi tambahan
# v5.41: aplikasi & tampilan jadi berkas terpisah bernama hash (app.<hash>.js / app.<hash>.css). index.html jadi kecil (±5 KB),
# berkas berhash disimpan permanen di HP oleh service worker → buka aplikasi tidak mengunduh ulang 2 MB setiap kali.
for _old in glob.glob("dist/app.*.js") + glob.glob("dist/app.*.css"): os.remove(_old)
_js = open("dist/app.js", "rb").read()
# v5.60: alamat pustaka vendor diberi tanda versi (?v=hash isi) → service worker menyimpannya permanen di HP (cepat & bisa luring), ganti otomatis bila isinya berubah
def _vv(m):
    f = "dist/vendor/" + m.group(1).decode()
    return m.group(0) if not os.path.exists(f) else m.group(0) + b"?v=" + hashlib.sha1(open(f, "rb").read()).hexdigest()[:8].encode()
_js = re.sub(rb"vendor/([A-Za-z0-9_.]+\.m?js)(?=[\"'`])", _vv, _js)
JSH = hashlib.sha1(_js).hexdigest()[:10]
open(f"dist/app.{JSH}.js", "wb").write(_js)
# v6.43: CSS diperkecil (esbuild) — lebih cepat diunduh & dibaca HP
try:
    _m = subprocess.run(["npx", "esbuild", "--loader=css", "--minify"], input=css, capture_output=True, text=True, encoding="utf-8")
    if _m.returncode == 0 and len(_m.stdout) > 1000: css = _m.stdout
    else: print("css minify gagal:", _m.stderr[:300])
except Exception as _e: print("css minify gagal:", _e)
# v29.8: letter-spacing (diwarisi dari body) mematikan ligatur huruf LPMQ: lam alif tidak bersilang, tanda mad melayang. Setiap aturan berhuruf LPMQ atau huruf kitab pilihan diberi 0.
css = re.sub(r"\{([^{}]*(?:LPMQ|var\(--mk-huruf)[^{}]*)\}", lambda m: m.group(0) if "letter-spacing" in m.group(1) else "{" + m.group(1).rstrip(";") + ";letter-spacing:0}", css)
_css = css.encode(); CSSH = hashlib.sha1(_css).hexdigest()[:10]
open(f"dist/app.{CSSH}.css", "wb").write(_css)
os.remove("dist/app.js")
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
# tangkapan layar (data contoh fiktif) untuk tampilan pasang aplikasi & toko aplikasi — dibuat tools/toko/tangkap_layar.py
os.makedirs("dist/layar", exist_ok=True)
LAYAR = sorted(f for f in os.listdir("assets/toko/play") if f.endswith(".jpg")) if os.path.isdir("assets/toko/play") else []
for _f in LAYAR: shutil.copy("assets/toko/play/" + _f, "dist/layar/" + _f)
NAMA_LAYAR = {"1_beranda": "Beranda ustadz: jadwal sholat & menu", "2_quran": "Al-Qur'an Mushaf Standar Indonesia", "3_dzikir": "Dzikir & Doa", "4_matsurat": "Al-Ma'tsurat dengan penghitung", "5_kabar": "Kabar Pondok", "6_wali": "Beranda wali santri"}
json.dump({"name": "MuawanahQu", "short_name": "MuawanahQu", "description": "Aplikasi resmi Pondok Tahfidz Modern Kampung Qur'an Al Muawanah: hafalan & tahfidz, absensi, mutaba'ah, rapor, kabar pondok, Al-Qur'an, dzikir & doa, untuk ustadz dan wali santri.", "lang": "id", "dir": "ltr",
    "prefer_related_applications": False, "screenshots": [{"src": "layar/" + f, "sizes": "1080x1920", "type": "image/jpeg", "form_factor": "narrow", "label": NAMA_LAYAR.get(f[:-4], "MuawanahQu")} for f in LAYAR],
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
const C = "mk-v18", FB = "mk-firebase-v1", HURUF = "mk-huruf-v1", BERKAS = "mk-berkas-v1", GBR = "mk-gambar-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(PRA.slice(0, 2).concat(["./icon-192.png"])).then(() => fetch(new Request("./index.html", { cache: "no-store" }))).then(async r => { if (!r.ok) throw new Error("indeks"); const t = await r.text(); if (await adaApp(c, t)) await simpanIndeks(c, t); }).then(() => Promise.all(PRA.slice(2).map(f => c.match(f).then(a => a || c.add(f)).catch(() => {})))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== FB && k !== HURUF && k !== BERKAS && k !== "mk-lencana" && k !== "mk-notif" && k !== GBR).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// v5.41: berkas berhash (app.<hash>.js/css) & aset bertanda ?v= tidak pernah berubah isinya → ambil dari HP dulu (instan, hemat kuota).
// Halaman muka: lihat bukaIndeks.
const TETAP = /\/(app|dok|kamus|poster|harian|kuis|kitab|hadits|ihya|terkait|ebook|bahasa|seru)\.[0-9a-f]{10}\.(js|css)$/;
// v8.24: berkas aplikasi versi ini disimpan saat pemasangan → bisa dibuka tanpa sinyal walau belum pernah dimuat lewat service worker
// v26.3: hanya berkas kecil. Kitab, hadits, dan Ihya' (±40 MB) diunduh bekal.js saat aplikasi sedang tidak dipakai.
const PRA = __PRA__;
// v26.3 halaman muka: versi baru hanya dipakai bila berkas app-nya sudah ada di HP. Bila belum, versi di HP dibuka seketika dan
// yang baru menyusul (service worker baru + pembaruan.js), jadi sinyal lemah tidak menahan layar pembuka.
const APP = /app\\.[0-9a-f]{10}\\.(?:js|css)/g, HTML = { headers: { "content-type": "text/html; charset=utf-8" } };
async function adaApp(c, t) { const l = [...new Set(t.match(APP) || [])]; if (!l.length) return false; for (const f of l) if (!(await c.match("./" + f))) return false; return true; }
async function simpanIndeks(c, t) {
  await c.put("./index.html", new Response(t, HTML)); await c.put("./", new Response(t, HTML));
  for (const r of await c.keys()) { const p = new URL(r.url).pathname, m = p.match(/\\/(app\\.[0-9a-f]{10}\\.(?:js|css))$/); if (m && !t.includes(m[1])) await c.delete(r); }
}
async function bukaIndeks(beri) {
  const c = await caches.open(C), h = (await c.match("./index.html")) || (await c.match("./")), lama = h ? await h.text() : "", layak = !!lama && await adaApp(c, lama);
  const pakaiLama = () => beri(new Response(lama, HTML));
  if (layak) setTimeout(pakaiLama, navigator.onLine === false ? 0 : 900);
  try {
    const r = await fetch("./index.html", { cache: "no-store" }); if (!r.ok) { if (lama) pakaiLama(); else beri(r); return; }
    const t = await r.text(), siap = await adaApp(c, t);
    if (layak && !siap) { pakaiLama(); return; }
    beri(new Response(t, HTML)); await simpanIndeks(c, t);
  } catch (e) { if (lama) pakaiLama(); else beri(Response.error()); }
}
// jenis berkas berhash = nama + akhiran (app.js, app.css, harian.js, …) — versi lama jenis yang SAMA saja yang dibuang
const jenisTetap = p => { const m = p.match(TETAP); return m ? m[1] + "." + m[2] : ""; };
function simpan(req, res) { if (!res || !res.ok || res.type === "opaque") return res; const k = res.clone(); caches.open(C).then(async c => {
  await c.put(req, k);
  const u = new URL(req.url); if (TETAP.test(u.pathname) && !/^app\\./.test(jenisTetap(u.pathname))) { const j = jenisTetap(u.pathname); (await c.keys()).forEach(r => { const p = new URL(r.url).pathname; if (p !== u.pathname && jenisTetap(p) === j) c.delete(r); }); }
  if (/\/(kitab|tafsir|quran|dzikir)\/[\w.]+$/.test(u.pathname)) (await c.keys()).forEach(r => { const l = new URL(r.url); if (l.pathname === u.pathname && l.search !== u.search) c.delete(r); }); // kitab besar: versi lama dibuang
}); return res; }
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  // pustaka Firebase versi tetap (berkas tidak pernah berubah): ambil dari HP dulu, jaringan bila belum ada
  if (e.request.method === "GET" && u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) {
    e.respondWith(caches.open(FB).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return;
  }
  // v5.60 huruf Google (Inter, Montserrat, Arab): berkas huruf tetap → dari HP; daftar huruf (CSS) → dari HP dulu lalu diperbarui diam-diam
  if (e.request.method === "GET" && u.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(HURUF).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; })))); return;
  }
  // Blaze: foto story/album/sorotan/poster di Cloud Storage (alamat bertoken, isi tidak pernah berubah) → dari HP dulu, hemat kuota.
  // Video (permintaan Range) tidak disimpan. Simpanan dibatasi 200 berkas terbaru. Diambil
  // dengan mode CORS (bucket diberi aturan CORS) agar bisa disimpan & dipakai kanvas (poster, gambar kecil balasan story).
  if (e.request.method === "GET" && u.hostname === "firebasestorage.googleapis.com" && !e.request.headers.has("range") && !/\.mp4(\?|$)/i.test(decodeURIComponent(u.pathname))) {
    e.respondWith(caches.open(BERKAS).then(c => c.match(u.href, { ignoreVary: true }).then(hit => hit || fetch(u.href, { mode: "cors", credentials: "omit" }).catch(() => fetch(e.request)).then(r => { if (r.ok) { c.put(u.href, r.clone()).then(() => c.keys()).then(ks => { if (ks.length > 200) ks.slice(0, ks.length - 200).forEach(k => c.delete(k)); }); } return r; })))); return;
  }
  // v8.24 sampul Video Islami (i.ytimg.com): dari HP dulu → tampil tanpa sinyal & hemat kuota; simpanan 80 gambar terbaru
  if (e.request.method === "GET" && u.hostname === "i.ytimg.com") {
    e.respondWith(caches.open(GBR).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()).then(() => c.keys()).then(ks => { if (ks.length > 80) ks.slice(0, ks.length - 80).forEach(k => c.delete(k)); }); return r; })))); return;
  }
  if (e.request.method === "GET" && u.hostname === "fonts.googleapis.com") {
    e.respondWith(caches.open(HURUF).then(c => c.match(e.request).then(hit => { const baru = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit); return hit || baru; }))); return;
  }
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.searchParams.has("cek") || u.searchParams.has("jam")) return; // cek versi & jam server: selalu jaringan
  if (TETAP.test(u.pathname) || u.searchParams.has("v")) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => simpan(e.request, r)))); return;
  }
  const nav = e.request.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname);
  if (/\\/(index\\.html)?$/.test(u.pathname)) { let beri; const p = new Promise(r => { beri = r; }); e.waitUntil(bukaIndeks(beri)); e.respondWith(p); return; }
  if (nav) {
    e.respondWith(new Promise(selesai => {
      let beres = false; const pakai = r => { if (!beres && r) { beres = true; selesai(r); } };
      const jaringan = fetch(new Request(e.request, { cache: "no-store" })).then(r => simpan(e.request, r));
      jaringan.then(pakai, () => caches.match(e.request).then(r => r || caches.match("./index.html")).then(r => pakai(r || Response.error())));
      setTimeout(() => caches.match(e.request).then(r => r || caches.match("./index.html")).then(pakai), navigator.onLine === false ? 0 : 1500);
    })); return;
  }
  // v26.3 berkas lain: jaringan dulu, tetapi sinyal yang menggantung tidak ditunggu lebih dari 2,5 detik bila simpanannya ada
  e.respondWith(new Promise(ok => {
    const simpanan = () => caches.match(e.request), t = setTimeout(() => simpanan().then(r => r && ok(r)), navigator.onLine === false ? 0 : 2500);
    fetch(e.request).then(r => { clearTimeout(t); ok(simpan(e.request, r)); }, () => simpanan().then(r => r || caches.match("./index.html")).then(r => ok(r || Response.error())));
  }));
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
  // v6.38: ketuk notifikasi / "Isi sekarang" → langsung ke layar tujuan (aplikasi menentukan dari isi notifikasi, seperti WA);
  // tombol "Lihat rincian" → halaman rincian notifikasi
  const ri = dt.rinci && dt.rinci.k ? dt.rinci : null, saja = e.action === "rinci";
  const pesan = e.action === "buka" && b && b.s ? { buka: b } : ri ? { rinci: ri, rinciSaja: saja } : b && b.s ? { buka: b } : null;
  const url = self.registration.scope + (pesan ? (pesan.rinci ? (saja ? "#rinci=" : "#notif=") + encodeURIComponent(JSON.stringify(pesan.rinci)) : "#buka=" + encodeURIComponent(JSON.stringify(pesan.buka))) : "");
  const titip = pesan ? caches.open("mk-notif").then(c => c.put("/__notif", new Response(JSON.stringify({ t: Date.now(), pesan }), { headers: { "content-type": "application/json" } }))).catch(() => { }) : Promise.resolve();
  e.waitUntil(titip.then(() => self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { const w = ws.find(c => c.url.startsWith(self.registration.scope));
    if (w) { if (pesan) w.postMessage(pesan); return w.focus(); } return self.clients.openWindow(url); })));
});
""".replace("__PRA__", _json.dumps(["./app.%s.js" % JSH, "./app.%s.css" % CSSH, "./" + PAKET["harian"], "./" + PAKET["kuis"], "./" + PAKET["seru"], "./huruf/naskh-400.woff2?v=" + HURUFV, "./huruf/naskh-700.woff2?v=" + HURUFV, "./huruf/amiri-400.woff2?v=" + HURUFV])))
html = f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3619267472675755" crossorigin="anonymous"></script><script>(function(){{var m=/\\/kabar-([A-Za-z0-9_-]+)(\\.html)?$/.exec(location.pathname);if(m)history.replaceState(null,"",location.pathname.slice(0,m.index+1)+"#kabar="+m[1])}})()</script>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="color-scheme" content="light"><meta name="theme-color" content="#0B5D3B">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="MuawanahQu">
<meta name="format-detection" content="telephone=no"><meta name="description" content="Aplikasi Pondok Tahfidz Modern Kampung Qur'an Al Muawanah">
<link rel="manifest" href="manifest.webmanifest?v=4"><link rel="icon" type="image/png" href="icon-192.png?v=3"><link rel="apple-touch-icon" sizes="180x180" href="icon-180.png?v=3"><link rel="apple-touch-icon-precomposed" href="icon-180.png?v=3"><link rel="shortcut icon" href="icon-192.png?v=3">
<title>MuawanahQu</title><meta name="mq-build" content="{BUILD}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400;14..32,500;14..32,600;14..32,700&family=Noto+Sans+Arabic:wght@400;500;600;700&family=Montserrat:ital,wght@0,400;0,700;0,800;1,400&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<link rel="stylesheet" href="app.{CSSH}.css">
<style>.mq-muat{{position:fixed;inset:0;z-index:89;background:radial-gradient(90% 60% at 50% 35%,rgba(242,197,94,.28),transparent 60%),linear-gradient(160deg,#12804F,#0B5D3B 55%,#063D27)}}</style></head>
<body><script>addEventListener("beforeinstallprompt",function(e){{e.preventDefault();window.__mqPasang=e}},{{once:true}})</script><div id="mq-muat" class="mq-muat"></div><div id="root"></div><script src="app.{JSH}.js"></script></body></html>"""
open("dist/index.html", "w").write(html)
shutil.copy("ads.txt", "dist/ads.txt")
# v8.94 alamat yang tidak ada: tautan kabar yang halamannya sudah dihapus/belum dibuat tetap dibuka di aplikasi
open("dist/404.html", "w").write("""<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MuawanahQu</title><meta name="robots" content="noindex">
<script>var m=/\\/kabar-([A-Za-z0-9_-]+)(\\.html)?$/.exec(location.pathname);if(m)location.replace("/#kabar="+m[1])</script>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;gap:14px;background:#E4F0EC;color:#17302A;font:16px/1.6 -apple-system,Segoe UI,Roboto,sans-serif;padding:24px}a{display:inline-block;background:#0E6B5D;color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:14px}</style></head>
<body><p>Halaman ini tidak ditemukan.</p><p><a href="/">Buka MuawanahQu</a></p></body></html>""")
# Halaman publik Kebijakan Privasi (alamat ini diisi di Google Play Console & App Store Connect): https://<domain>/privasi.html
_pv = json.loads(subprocess.run(["node", "--input-type=module", "-e", "import('./src/privasi_isi.js').then(m => console.log(JSON.stringify([m.PRIVASI_HTML, m.PRIVASI_TGL])))"], capture_output=True, text=True, check=True).stdout)
open("dist/privasi.html", "w").write(f"""<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kebijakan Privasi — MuawanahQu</title><meta name="description" content="Kebijakan Privasi aplikasi MuawanahQu, Pondok Tahfidz Modern Kampung Qur'an Al Muawanah">
<link rel="icon" href="icon-192.png?v=3"><style>body{{margin:0;background:#F3F6F4;color:#1B2620;font:16px/1.65 -apple-system,Segoe UI,Roboto,Inter,sans-serif}}
header{{background:#0B5D3B;color:#fff;padding:28px 20px 22px}}header div,main{{max-width:760px;margin:0 auto}}header img{{width:56px;height:56px;border-radius:14px;background:#fff;vertical-align:middle;margin-right:12px}}
header h1{{display:inline-block;vertical-align:middle;margin:0;font-size:24px}}header p{{margin:10px 0 0;opacity:.85;font-size:14px}}
main{{background:#fff;padding:8px 22px 28px;border-radius:0 0 18px 18px;box-shadow:0 8px 24px -16px rgba(0,0,0,.25)}}h4{{margin:26px 0 6px;font-size:17px;color:#0B5D3B}}ul{{padding-left:20px}}li{{margin:4px 0}}a{{color:#0B5D3B}}
footer{{max-width:760px;margin:18px auto 40px;padding:0 20px;font-size:13px;color:#66736C}}</style></head>
<body><header><div><img src="icon-192.png?v=3" alt=""><h1>Kebijakan Privasi MuawanahQu</h1><p>Pondok Tahfidz Modern Kampung Qur'an Al Muawanah · berlaku sejak {_pv[1]}</p></div></header>
<main>{_pv[0]}</main><footer>© Pondok Tahfidz Modern Kampung Qur'an Al Muawanah · <a href="./">Buka aplikasi MuawanahQu</a></footer></body></html>""")
# berkas verifikasi toko aplikasi (Digital Asset Links untuk Google Play / TWA, dsb.): taruh di aset_toko/.well-known/
if os.path.isdir("aset_toko/.well-known"): shutil.copytree("aset_toko/.well-known", "dist/.well-known", dirs_exist_ok=True)

# Situs pendaftaran santri baru: dist-daftar/sma dan dist-daftar/smp, masing-masing satu situs Firebase Hosting (firebase.daftar.json)
shutil.rmtree("dist-daftar", ignore_errors=True)
_rd = subprocess.run(["npx", "esbuild", "src/daftar/index.js", "--bundle", "--format=iife", "--minify", "--charset=utf8", "--target=es2019", "--outfile=dist-daftar/_.js"], capture_output=True, text=True)
if _rd.returncode: print(_rd.stderr); sys.exit(1)
_dj = open("dist-daftar/_.js", "rb").read(); _dc = open("src/daftar/gaya.css", "rb").read(); os.remove("dist-daftar/_.js")
_nj, _nc = f"daftar.{hashlib.sha1(_dj).hexdigest()[:10]}.js", f"daftar.{hashlib.sha1(_dc).hexdigest()[:10]}.css"
for _j in ("SMA", "SMP"):
    _d = f"dist-daftar/{_j.lower()}/"; os.makedirs(_d)
    open(_d + _nj, "wb").write(_dj); open(_d + _nc, "wb").write(_dc)
    for _q in ("lambang.webp", "gedung.webp"): shutil.copy("aset_tamu/" + _q, _d + _q)
    shutil.copy("dist/icon-192.png", _d + "icon-192.png"); shutil.copy("src/daftar/jakarta.woff2", _d + "jakarta.woff2"); shutil.copytree("src/daftar/wilayah", _d + "wilayah", ignore=shutil.ignore_patterns("_.json"))
    _jd = f"Pendaftaran Santri Baru {_j} Kampung Qur'an Al-Muawanah"; _ds = f"Isi formulir, unggah bukti transfer, dan daftarkan ananda ke {_j} Kampung Qur'an Al-Muawanah, Metro, Lampung."
    open(_d + "index.html", "w").write(f"""<!DOCTYPE html><html lang="id" data-jenjang="{_j}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>{_jd}</title><meta name="description" content="{_ds}"><meta property="og:title" content="{_jd}"><meta property="og:description" content="{_ds}"><meta property="og:image" content="https://daftar{_j.lower()}-muawanahqu.web.app/icon-192.png">
<meta name="theme-color" content="#0A5148"><link rel="icon" href="icon-192.png"><link rel="preload" href="jakarta.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{_nc}"></head>
<body><div id="app"></div><noscript>Formulir ini memerlukan JavaScript. Pendaftaran juga bisa lewat WhatsApp 0812-4425-4425.</noscript><script src="{_nj}"></script></body></html>""")

print("ok", len(html) // 1024, "KB")
