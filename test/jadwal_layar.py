# Jadwal mengajar (v29.2): tambah pelajaran di luar jam biasa, ubah jam sekaligus, bentrok, kosongkan; guru dan Mudir melihatnya.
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
    lembar = pg.locator(".sheet"); pil = lambda t: lembar.locator(f".lbr-pil button:text-is('{t}')").first.click()
    await masuk("kaafi"); await ke("gabung", "{jenis:'jadwalPengampu',ro:false}"); t = await isi()
    cek(await pg.locator(".jd-tambah").count() == 4 and "10.15" in t and "Jam 1" in t, "jadwal per kelas"); await foto("1_senin")
    # tambah di luar jam biasa, dua hari sekaligus
    await pg.locator(".jd-tambah").first.click(); await pg.wait_for_timeout(400); await pil("Rabu"); await lembar.locator("select").nth(0).select_option("it"); await pg.wait_for_timeout(150)
    cek(await lembar.locator("select").nth(1).input_value() == "rangga", "guru terisi dari pengampu"); inp = lembar.locator("input.in"); await inp.nth(0).fill("1030"); await inp.nth(1).fill("1115"); await pg.wait_for_timeout(200)
    cek("Bentrok" in await lembar.inner_text() and await lembar.locator(".btn:has-text('Simpan')").is_disabled(), "bentrok tidak ditahan"); await foto("2_bentrok", False)
    await inp.nth(0).fill("730"); await inp.nth(1).fill("7.00"); await pg.wait_for_timeout(200); cek("sesudah jam mulai" in await lembar.inner_text(), "jam terbalik"); await inp.nth(1).fill("815"); await inp.nth(0).focus(); await pg.wait_for_timeout(200); cek(await inp.nth(1).input_value() == "08.15", "jam tidak dirapikan"); await foto("3_isi", False)
    await lembar.locator(".btn:has-text('Simpan')").click(); await pg.wait_for_timeout(700); cek(await lembar.count() == 0 and "07.30" in await isi(), "pelajaran baru tidak tampil"); await foto("4_sesudah")
    await pg.locator(".sub-h .seg button:text-is('Rab')").click(); await pg.wait_for_timeout(500); cek("07.30" in await isi(), "hari kedua tidak ikut")
    # jam sekaligus
    await pg.locator(".gb-seg button:text-is('Jam')").click(); await pg.wait_for_timeout(500); t = await isi(); cek("07.30–08.15" in t and "2 pelajaran" in t, "tab Jam"); await foto("5_jam")
    cek("Di luar jam pelajaran" in t and "Jam 2" in t, "di luar daftar")
    await pg.locator(".btn:has-text('Atur jam')").click(); await pg.wait_for_timeout(400); inp = lembar.locator("input.in"); await inp.nth(0).fill("815"); await inp.nth(1).fill("930"); await inp.nth(2).fill("930"); await inp.nth(3).fill("1045"); await lembar.locator(".jd-tambah").click(); await pg.wait_for_timeout(200)
    cek(await inp.nth(4).input_value() == "10.45" and await lembar.locator(".btn").last.is_disabled(), "Jam 3 belum lengkap harus ditahan"); await inp.nth(5).fill("1200"); await inp.nth(4).focus(); await pg.wait_for_timeout(200); await foto("6_jam_ubah", False)
    await lembar.locator(".btn").last.click(); await pg.wait_for_timeout(1500); t = await isi(); cek("08.15–09.30" in t and "09.30–10.45" in t and "Jam 3" in t and "13.00–14.30" not in t and "07.30–08.15" in t, "susun Jam 1 sampai 3"); await foto("6b_jam_sesudah")
    await pg.locator(".gb-seg button:text-is('Jadwal mengajar')").click(); await pg.wait_for_timeout(400); await pg.locator(".jd-tambah").first.click(); await pg.wait_for_timeout(400); await pil("Jam 3 · 10.45–12.00"); await pg.wait_for_timeout(200); cek(await lembar.locator("input.in").nth(0).input_value() == "10.45", "pilih Jam 3"); await foto("6c_pilih", False); await pg.keyboard.press("Escape"); await pg.evaluate("history.length"); await pg.wait_for_timeout(400)
    if await lembar.count(): await lembar.locator("button").first.click(); await pg.wait_for_timeout(400)
    await pg.locator(".gb-seg button:text-is('Guru pengampu')").click(); await pg.wait_for_timeout(400); await foto("7_pengampu")
    # guru melihat jam barunya
    await masuk("rangga"); await ke("mapel", "{mapel:'it'}"); cek("07.30 sampai 08.15" in await isi(), "guru: jam baru di menu Mapel"); await foto("8_guru"); await ke("jadwalSaya"); cek("07.30" in await isi(), "guru: Jadwal Saya")
    # Mudir hanya melihat
    await masuk("hidayat"); await ke("gabung", "{jenis:'jadwalPengampu'}"); cek(await pg.locator(".jd-tambah, button.jd-r, .jd-baru").count() == 0 and "07.30" in await isi(), "Mudir hanya melihat")
    # ubah dan kosongkan
    await masuk("kaafi"); await ke("gabung", "{jenis:'jadwalPengampu',ro:false}"); await pg.locator("button.jd-r").first.click(); await pg.wait_for_timeout(400); await foto("9_ubah", False); await lembar.locator(".btn:has-text('Hapus')").click(); await pg.wait_for_timeout(600); cek("07.30" not in await pg.locator(".jd-kisi .card").first.inner_text(), "hapus satu")
    await pg.locator(".jd-baru").click(); await pg.wait_for_timeout(300); await pg.locator("button:text-is('Kosongkan')").last.click(); await pg.wait_for_timeout(1800); cek(await pg.locator("button.jd-r").count() == 0, "kosongkan semua"); await c.close()
async def main():
    pilih = [(int(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "terang")] if len(sys.argv) > 1 else [(390, "terang"), (1280, "gelap")]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        await asyncio.gather(*[satu(b, *x) for x in pilih]); await b.close()
    print("JADWAL LAYAR SALAH", len(SALAH)); sys.exit(1 if SALAH else 0)
asyncio.run(main())
