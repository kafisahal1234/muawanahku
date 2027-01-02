# Jadwal mengajar (v29.7): tabel jam x kelas, jam umum dan jam khusus per hari, bentrok, kosongkan; guru dan Mudir melihatnya.
# Jalankan: PYTHONPATH=test/pwseed python3 test/jadwal_layar.py [lebar] [terang|gelap]  (server dist :8765) → test/out/jadwal_*.png. Harus "JADWAL LAYAR SALAH 0".
import asyncio, datetime, os, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def satu(b, lebar, tema):
    c = await b.new_context(viewport={"width": lebar, "height": 844 if lebar < 700 else 900}, reduced_motion="reduce", timezone_id="Asia/Jakarta", service_workers="block", device_scale_factor=1)
    await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')"); await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort())
    pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, "galat " + str(e)[:300])); await pg.clock.set_fixed_time(datetime.datetime(2027, 1, 4, 3, 0, tzinfo=datetime.timezone.utc)); await pg.goto(URL)
    async def masuk(u):
        await pg.evaluate("sessionStorage.clear();localStorage.removeItem('mk_user')")
        for _ in range(3):
            try: await pg.goto(URL, wait_until="commit"); break
            except Exception: await pg.wait_for_timeout(500)
        await pg.wait_for_selector("input[autocomplete=username]", timeout=20000); await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(1000)
    async def ke(l, p="{}"): await pg.evaluate(f"__nav.go('{l}',{p})"); await pg.wait_for_timeout(600)
    async def isi(): return await pg.locator(".scr").last.inner_text()
    async def foto(n, penuh=True):
        cek(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"{n} {lebar} bergeser ke samping"); await pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.style.display='none')"); await pg.screenshot(path=str(OUT / f"jadwal_{lebar}_{tema}_{n}.png"), full_page=penuh)
    lembar = pg.locator(".sheet")
    tab = lambda t: pg.locator(f".gb-seg button:text-is('{t}')").click(); hari = lambda t: pg.locator(f".sub-h .seg.small button:text-is('{t}')").click(); W = pg.wait_for_timeout
    async def tulis(*xs):
        inp = lembar.locator("input.in")
        for i, x in xs: await inp.nth(i).fill(x)
        await inp.nth(0).focus(); await W(200)
    await masuk("kaafi"); await ke("gabung", "{jenis:'jadwalPengampu',ro:false}"); t = await isi()
    cek(await pg.locator(".jd-grid .cell").count() == 8 and "Jam 1" in t and "10.15" in t and "9B" in t, "tabel"); await foto("1_senin")
    # jam umum: dua jam digeser, dua ditambah
    await tab("Jam"); await W(500); await foto("2_jam"); await pg.locator(".btn:has-text('Atur jam')").click(); await W(400); await tulis((0, "815"), (1, "7.00")); cek("sesudah jam mulai" in await lembar.inner_text(), "jam terbalik")
    await tulis((1, "930"), (2, "930"), (3, "1045")); await lembar.locator(".jd-tambah").click(); await W(200); cek(await lembar.locator("input.in").nth(4).input_value() == "10.45" and await lembar.locator(".btn").last.is_disabled(), "Jam 3 belum lengkap harus ditahan"); await tulis((5, "1200")); await lembar.locator(".jd-tambah").click(); await W(200); await tulis((6, "1600"), (7, "1645")); await foto("3_atur", False)
    await lembar.locator(".btn").last.click(); await W(1500); t = await isi(); cek("08.15–09.30" in t and "16.00–16.45" in t and "Jam 4" in t and "13.00–14.30" not in t, "jam umum")
    # jam khusus Jumat
    await hari("Jum"); await W(500); cek("Sama dengan jam umum" in await isi(), "Jumat mengikuti umum"); await foto("4_jumat"); await pg.locator(".btn:has-text('Buat jam khusus Jumat')").click(); await W(400); await tulis((0, "730"), (1, "830"), (2, "830"), (3, "930")); await lembar.locator(".jd-jb button").last.click(); await W(200); await lembar.locator(".btn").last.click(); await W(1200); t = await isi(); cek("07.30–08.30" in t and "Jam khusus" in t and "Jam 4" not in t, "jam khusus"); await foto("5_jumat_khusus")
    await hari("Umum"); await W(500); t = await isi(); cek("08.15–09.30" in t and "Hari dengan jam khusus: Jumat" in t, "umum tetap")
    await tab("Jadwal mengajar"); await W(400); await hari("Jum"); await W(400); t = await isi(); cek("07.30" in t and "08.15" not in t, "tabel Jumat"); await hari("Sen"); await W(400); cek(await pg.locator(".jd-grid .cell").count() == 16, "empat jam kali empat kelas"); await foto("6_senin")
    # isi kotak: guru otomatis, bentrok ditahan
    sel = lambda j, k: pg.locator(f".jd-grid .cell[aria-label^='Jam {j}, kelas {k}:']")
    await sel(4, "7").click(); await W(400); await lembar.locator("select").nth(0).select_option("it"); await W(150); cek(await lembar.locator("select").nth(1).input_value() == "rangga", "guru terisi dari pengampu"); await foto("7_isi", False); await lembar.locator(".btn:has-text('Simpan')").click(); await W(700); cek("Rangga" in await sel(4, "7").inner_text(), "pelajaran baru tampil")
    await sel(4, "8").click(); await W(400); await lembar.locator("select").nth(0).select_option("it"); await lembar.locator("select").nth(1).select_option("rangga"); await W(200); cek("Bentrok" in await lembar.inner_text() and await lembar.locator(".btn:has-text('Simpan')").is_disabled(), "bentrok tidak ditahan"); await lembar.locator("button[aria-label=Tutup], .sheet-h button").first.click(); await W(400)
    # Jumat kembali ke jam umum
    await tab("Jam"); await W(400); await hari("Jum"); await W(400); await pg.locator(".btn:has-text('Pakai jam umum')").click(); await W(400); await pg.locator("button:text-is('Pakai jam umum')").last.click(); await W(1200); t = await isi(); cek("Sama dengan jam umum" in t and "08.15–09.30" in t, "kembali ke umum"); await tab("Jadwal mengajar"); await W(300); await hari("Jum"); await W(300); cek(await pg.locator(".jd-kj").count() == 4 and "07.30" not in await isi(), "pelajaran Jumat ikut jam umum")
    await tab("Guru pengampu"); await W(400); await foto("8_pengampu")
    await masuk("rangga"); await ke("mapel", "{mapel:'it'}"); cek("16.00 sampai 16.45" in await isi(), "guru: jam baru di menu Mapel"); await ke("jadwalSaya"); cek("16.00" in await isi(), "guru: Jadwal Saya")
    await masuk("hidayat"); await ke("gabung", "{jenis:'jadwalPengampu'}"); cek(await pg.locator(".jd-grid .cell:enabled, .jd-baru, .up-cta").count() == 0 and "16.00" in await isi(), "Mudir hanya melihat")
    # kosongkan
    await masuk("kaafi"); await ke("gabung", "{jenis:'jadwalPengampu',ro:false}"); await sel(1, "7").click(); await W(400); await foto("9_ubah", False); await lembar.locator(".btn:has-text('Kosongkan')").click(); await W(600); cek("kosong" in await sel(1, "7").get_attribute("aria-label"), "kosongkan satu")
    await pg.locator(".jd-baru").click(); await W(300); await pg.locator("button:text-is('Kosongkan')").last.click(); await W(1800); cek(await pg.locator(".jd-grid .cell:not(.empty)").count() == 0, "kosongkan semua"); await c.close()
async def main():
    pilih = [(int(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "terang")] if len(sys.argv) > 1 else [(390, "terang"), (1280, "gelap")]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        await asyncio.gather(*[satu(b, *x) for x in pilih]); await b.close()
    print("JADWAL LAYAR SALAH", len(SALAH)); sys.exit(1 if SALAH else 0)
asyncio.run(main())
