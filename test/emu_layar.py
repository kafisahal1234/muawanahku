# Uji aplikasi (mode database) terhadap Firebase Emulator — data CONTOH fiktif, proyek "demo-mq" (tidak pernah ke data asli).
# Jalankan dari akar repo:  cd test/aturan && npx firebase emulators:exec --config ../emu/firebase.json --only firestore,auth --project demo-mq "python3 ../emu_layar.py"
# Memeriksa v5.93: staf biasa hanya membaca akunnya sendiri, wali hanya biodata ananda (santri lain dari data ringkas),
# kode akses baru (3 angka acak), kode lama masih diterima dan sesi wali pindah otomatis ke kode baru.
import asyncio, json, os, subprocess, sys, pathlib
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
AT = ROOT / "test" / "aturan"
def db(*a): return subprocess.run(["node", "emu_db.mjs", *a], cwd=AT, capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1]
PORT = 8766
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-b", "127.0.0.1", "-d", str(ROOT / "dist")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
U = f"http://mq.test:{PORT}/index.html"
EMU = "self.__MQ_EMU={project:'demo-mq',auth:'127.0.0.1:9099',fsHost:'127.0.0.1',fsPort:8085};localStorage.setItem('mq:panduan-lewati','1');"
hasil = []
def cek(nama, ok, info=""): hasil.append((nama, bool(ok))); print(("OK   " if ok else "GAGAL"), nama, info if not ok else "")

async def akun(b, fn):
    ctx = await b.new_context(viewport={"width": 390, "height": 844}, ignore_https_errors=True, service_workers="block")
    await ctx.add_init_script(EMU)
    # pengaman: jangan pernah menyentuh layanan Firebase asli
    async def blok(r): await r.abort()
    for pola in ["https://*.googleapis.com/**", "https://www.google.com/recaptcha/**"]: await ctx.route(pola, blok)
    # SDK Firebase dari paket npm (versi sama dengan CDN) — uji tidak butuh internet
    FB = AT / "node_modules" / "firebase"
    async def sdk(r):
        f = FB / r.request.url.rsplit("/", 1)[-1]
        await (r.fulfill(path=str(f), content_type="application/javascript", headers={"Access-Control-Allow-Origin": "*"}) if f.exists() else r.abort())
    await ctx.route("https://www.gstatic.com/firebasejs/**", sdk)
    pg = await ctx.new_page(); err = []
    pg.on("pageerror", lambda e: err.append(str(e)))
    if os.environ.get("EMU_LOG"): pg.on("console", lambda m: print("  [konsol]", m.text[:200])); pg.on("requestfailed", lambda r: print("  [gagal]", r.url[:120], r.failure))
    await pg.goto(U); await pg.wait_for_timeout(4500)
    try: await fn(pg)
    except Exception as x:
        st = await pg.evaluate("({mode: window.__mqS && __mqS.mode, ready: window.__mqS && __mqS.ready, sesi: window.__mqS && __mqS.sesi, err: window.__mqS && __mqS.cloudErr, note: window.__mqS && __mqS.note, teks: document.body.innerText.slice(0, 300)})")
        print("  [keadaan]", st); await pg.screenshot(path="/tmp/emu_gagal.png"); raise
    finally: await ctx.close()
    return err

async def masukStaf(pg, u, p):
    await pg.fill("input[autocomplete=username]", u); await pg.fill(".pass-in input", p); await pg.click("button[type=submit]")
    await pg.wait_for_function("window.__mqS && window.__mqS.ready && window.__mqS.sesi", timeout=30000); await pg.wait_for_timeout(5000)

async def masukWali(pg, kode):
    await pg.locator(".seg button", has_text="Wali Santri").click(); await pg.wait_for_timeout(300)
    await pg.locator("form input").first.fill(kode); await pg.click("button[type=submit]")
    await pg.wait_for_timeout(9000)

async def main():
    print(db("isi"))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path="/opt/pw-browsers/chromium", args=["--host-resolver-rules=MAP mq.test 127.0.0.1", f"--unsafely-treat-insecure-origin-as-secure=http://mq.test:{PORT}"])
        # 1) guru biasa
        async def guru(pg):
            await masukStaf(pg, "guru", "guru123")
            st = await pg.evaluate("({akun:Object.keys(__mqS.data.akun||{}), habis:!!__mqS.sesiHabis, santri:__mqL.santriList().length, staf:__mqL.staffAktif().map(s=>s.id)})")
            cek("guru: hanya akun sendiri yang terbaca", st["akun"] == ["guru"], st)
            cek("guru: tidak dikeluarkan", not st["habis"], st)
            cek("guru: semua santri terbaca", st["santri"] == 3, st)
            await pg.wait_for_timeout(4000)
        e = await akun(b, guru); cek("guru: tanpa galat JS", not e, e)
        rk = json.loads(db("baca", "mk_santriRingkas")); kw = json.loads(db("baca", "mk_kodeWali")); se = json.loads(db("baca", "mk_santriEdit"))
        cek("data ringkas terkirim untuk 3 santri", len(rk) == 3, rk)
        cek("data ringkas tanpa tanggal lahir/alamat/HP", all(set(v) <= {"nama", "panggilan", "kelas", "asrama", "halaqah", "ayah", "milad", "ts"} for v in rk.values()), rk)
        cek("milad hanya bulan-tanggal", rk.get("s001", {}).get("milad") == "01-01", rk.get("s001"))
        baru = se["s001"].get("kode", "")
        cek("kode baru 3 angka acak terpasang", baru.startswith("fulan010112") and len(baru) == 14, se["s001"])
        cek("biodata lain tidak tertimpa saat pasang kode", se["s001"].get("alamat") == "Alamat contoh s001", se["s001"])
        cek("kode baru & kode lama terdaftar (masa peralihan)", kw.get(baru, {}).get("santri") == "s001" and kw.get("fulan010112", {}).get("santri") == "s001", kw)
        # 2) admin: salin status akun dihapus ke profil staf
        async def admin(pg):
            await masukStaf(pg, "admin123", "contoh123")
            st = await pg.evaluate("({akun:Object.keys(__mqS.data.akun||{}).length})")
            cek("admin membaca semua akun", st["akun"] >= 4, st)
            await pg.wait_for_timeout(5000)
        e = await akun(b, admin); cek("admin: tanpa galat JS", not e, e)
        sf = json.loads(db("baca", "mk_staffEdit"))
        cek("status akun dihapus tersalin ke profil staf", sf["x1"].get("hapus") is True, sf["x1"])
        async def guru2(pg):
            await masukStaf(pg, "guru", "guru123")
            st = await pg.evaluate("__mqL.staffAktif().map(s=>s.id)")
            cek("guru: akun yang dihapus tidak tampil", "x1" not in st, st)
        await akun(b, guru2)
        # 3) wali dengan kode LAMA → masuk, hanya biodata ananda, sesi pindah ke kode baru
        async def wali_lama(pg):
            await masukWali(pg, "fulan010112")
            st = await pg.evaluate("({sesi:__mqS.sesi, ed:Object.keys(__mqS.data.santriEdit||{}), list:__mqL.santriList().map(s=>[s.id,s.nama,!!s.alamat,!!s.lahir]), habis:!!__mqS.sesiHabis})")
            cek("wali (kode lama): masuk", st["sesi"] and st["sesi"]["jenis"] == "wali", st)
            cek("wali: biodata yang terunduh hanya ananda", st["ed"] == ["s001"], st)
            cek("wali: santri lain tampil dari data ringkas (tanpa alamat & tgl lahir)", len(st["list"]) == 3 and all(not a and not l for i, n, a, l in st["list"] if i != "s001"), st)
            cek("wali: tidak dikeluarkan", not st["habis"], st)
            await pg.wait_for_timeout(3000)
            s2 = await pg.evaluate("__mqS.sesi.kode")
            cek("wali: sesi pindah otomatis ke kode baru", s2 == baru, s2)
            await pg.screenshot(path=str(ROOT / "test" / "out" / "emu_wali.png"))
        os.makedirs(ROOT / "test" / "out", exist_ok=True)
        e = await akun(b, wali_lama); cek("wali: tanpa galat JS", not e, e)
        async def wali_baru(pg):
            await masukWali(pg, baru)
            st = await pg.evaluate("__mqS.sesi && __mqS.sesi.kode")
            cek("wali (kode baru): masuk", st == baru, st)
        await akun(b, wali_baru)
        async def wali_salah(pg):
            await masukWali(pg, "budi020212999")
            st = await pg.evaluate("!!__mqS.sesi")
            cek("wali (kode tebakan salah): ditolak", not st, st)
        await akun(b, wali_salah)
        await b.close()
    gagal = [n for n, ok in hasil if not ok]
    print(f"lulus {len(hasil) - len(gagal)}, gagal {len(gagal)}")
    srv.terminate(); sys.exit(1 if gagal else 0)
asyncio.run(main())
