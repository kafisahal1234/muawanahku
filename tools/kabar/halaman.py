"""v8.94 Satu halaman kecil per posting Kabar supaya tautan yang dibagikan (WhatsApp, IG, FB, Telegram) menampilkan
poster & judul posting itu, bukan logo aplikasi. Dijalankan alur deploy SETELAH build.py; hasilnya hanya masuk ke situs, tidak ke repo.
  dist/kabar-<id>.html         = index.html + judul, keterangan, gambar posting (dibuka → langsung ke posting di aplikasi)
  dist/kabar-gambar/<id>.<sidik>.jpg   = gambar pratinjau 1200×630
  dist/kabar-daftar.json       = {id: sidik} → aplikasi tahu tautan mana yang sudah punya gambar
Pakai: python3 tools/kabar/halaman.py [--data contoh.json]   (contoh.json = daftar posting fiktif, untuk uji)"""
import html, json, os, re, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import umum
from playwright.sync_api import sync_playwright
MAKS = 400; SIMPAN = ".kabar-simpan"  # gambar yang tidak berubah dipakai lagi (disimpan antar-deploy oleh GitHub)
uji = sys.argv[sys.argv.index("--data") + 1] if "--data" in sys.argv else None
daftar = json.load(open(uji, encoding="utf-8")) if uji else umum.kabar(MAKS)
os.makedirs(SIMPAN, exist_ok=True); os.makedirs("dist/kabar-gambar", exist_ok=True)
subprocess.run(["npx", "esbuild", "tools/kabar/gambar.js", "--bundle", "--format=iife", "--target=es2020", "--charset=utf8", f"--outfile={SIMPAN}/gambar.js"], check=True, capture_output=True)
open(f"{SIMPAN}/gambar.html", "w").write("""<!doctype html><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:#0E6B5D}
#g{position:relative;width:1200px;height:630px;overflow:hidden}#g>div{position:absolute}#g svg{display:block;width:100%;height:auto}.lt{left:-60px;width:1320px;top:-420px;filter:blur(64px) saturate(1.1)}.lt img{height:1470px!important}
.ps{left:348px;top:0;width:504px;height:630px;box-shadow:0 0 44px rgba(0,30,25,.38)}</style><div id="g"></div><script src="gambar.js"></script>""")
perlu = [(x, f"{x['id']}.{umum.sidik(x)}.jpg") for x in daftar]
baru = [(x, f) for x, f in perlu if not os.path.exists(f"{SIMPAN}/{f}")]
gagal = 0
if baru:
    with sync_playwright() as p:
        jalan = os.environ.get("CHROME") or shutil.which("google-chrome")
        b = p.chromium.launch(executable_path=jalan) if jalan else p.chromium.launch()
        def buka():
            pg = b.new_page(viewport={"width": 1200, "height": 630}); pg.goto("file://" + os.path.abspath(f"{SIMPAN}/gambar.html")); pg.wait_for_function("window.__siap"); return pg
        pg = buka()
        for x, f in baru:
            try:
                d = dict(x)
                if x.get("tipe") == "album":
                    a = (x.get("fotos") or [""])[0]; d["gbr"] = umum.foto(a[4:]).get("foto") if a.startswith("ref:") else a
                    if not d["gbr"]: raise ValueError("album tanpa foto")
                elif x.get("poster"): d["gbr"] = x["poster"]
                elif x.get("fotoRef"): d.update(umum.foto(x["fotoRef"]))
                pg.evaluate("x => window.gambarKabar(x)", d)
                pg.screenshot(path=f"{SIMPAN}/{f}", type="jpeg", quality=84)
            except Exception as e:  # satu posting gagal tidak menghentikan yang lain; isi posting tidak ditulis di catatan (log umum)
                gagal += 1; print("gagal satu gambar:", type(e).__name__); pg.close(); pg = buka()
        b.close()
templat = open("dist/index.html", encoding="utf-8").read(); peta = {}
for _f in os.listdir("dist"):
    if re.match(r"kabar-.*\.html$", _f): os.remove("dist/" + _f)
for x, f in perlu:
    if not os.path.exists(f"{SIMPAN}/{f}"): peta[x["id"]] = ""; continue  # tanpa gambar → aplikasi memakai tautan biasa
    shutil.copy(f"{SIMPAN}/{f}", "dist/kabar-gambar/" + f)
    judul = html.escape(re.sub(r"^Hari ini milad", "Milad", str(x["judul"])), True); isi = re.sub(r"\s+", " ", str(x.get("isi") or "")).strip()
    isi = html.escape(isi if len(isi) <= 170 else isi[:168].rsplit(" ", 1)[0] + "…", True) or "Kabar Pondok Kampung Qur'an Al Muawanah"
    alamat, gbr = umum.SITUS + "kabar-" + x["id"], umum.SITUS + "kabar-gambar/" + f
    kepala = f"""<title>{judul}</title><meta name="description" content="{isi}"><meta name="robots" content="noindex">
<meta property="og:type" content="article"><meta property="og:site_name" content="Kampung Qur&#x27;an Al Muawanah"><meta property="og:locale" content="id_ID"><meta property="og:url" content="{alamat}">
<meta property="og:title" content="{judul}"><meta property="og:description" content="{isi}"><meta property="og:image" content="{gbr}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{judul}">
<meta name="twitter:card" content="summary_large_image">"""
    h = re.sub(r'<meta name="description"[^>]*>', "", templat, count=1)
    h = h.replace("<title>MuawanahQu</title>", "", 1).replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + kepala, 1)
    open(f"dist/kabar-{x['id']}.html", "w", encoding="utf-8").write(h); peta[x["id"]] = f.split(".")[1]
json.dump(peta, open("dist/kabar-daftar.json", "w"), separators=(",", ":"))
pakai = {f for _, f in perlu}
for _f in os.listdir(SIMPAN):
    if _f.endswith(".jpg") and _f not in pakai: os.remove(f"{SIMPAN}/{_f}")
print(f"halaman kabar: {sum(1 for v in peta.values() if v)} (gambar baru {len(baru) - gagal}, gagal {gagal})")
