# Absen guru berbasis lokasi: Akun Server mengisi titik dan menyalakan, guru absen di dalam dan di luar area, Wadir Kurikulum mencatat, Mudir melihat.
# Jalankan: PYTHONPATH=test/pwseed python3 test/absen_guru_layar.py [lebar] [terang|gelap]  (server dist :8765) → test/out/absen_*.png. Harus "ABSEN LAYAR SALAH 0".
import asyncio, datetime, os, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def satu(b, lebar, tema):
    c = await b.new_context(viewport={"width": lebar, "height": 844 if lebar < 700 else 900}, reduced_motion="reduce", timezone_id="Asia/Jakarta", service_workers="block", device_scale_factor=1, permissions=["geolocation"], geolocation={"latitude": -5.1, "longitude": 105.3, "accuracy": 8})
    await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')"); await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort())
    pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, "galat " + str(e)[:300])); wib = lambda j, m: pg.clock.set_fixed_time(datetime.datetime(2027, 1, 4, j - 7, m, tzinfo=datetime.timezone.utc)); await wib(9, 0); await pg.goto(URL)
    async def masuk(u, sandi=None):
        await pg.evaluate("sessionStorage.clear();localStorage.removeItem('mk_user')")
        for _ in range(3):
            try: await pg.goto(URL, wait_until="commit"); break
            except Exception: await pg.wait_for_timeout(500)
        await pg.wait_for_selector("input[autocomplete=username]", timeout=20000); await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", sandi or u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_function("!document.querySelector('.scr .kr')", timeout=15000); await pg.wait_for_timeout(700)
    async def ke(l, p="{}"): await pg.evaluate(f"__nav.go('{l}',{p})"); await pg.wait_for_timeout(600)
    async def isi(): return await pg.locator(".scr").last.inner_text()
    async def foto(n, penuh=True):
        cek(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"{n} {lebar} bergeser ke samping"); await pg.evaluate("document.querySelectorAll('.toast,.ptj').forEach(t=>t.style.display='none')"); await pg.screenshot(path=str(OUT / f"absen_{lebar}_{tema}_{n}.png"), full_page=penuh)
    lembar = pg.locator(".sheet"); data = lambda k: pg.evaluate(f"JSON.parse(localStorage.getItem('muawanahku_demo_v1')).{k}||{{}}")
    # pengaturan (Admin memegangnya selama Akun Server belum aktif)
    await masuk("admin123", "contoh123"); await ke("absenGuruAtur"); cek(await pg.locator("input.sw").is_disabled(), "bisa menyala tanpa titik"); await foto("1_atur_kosong")
    await pg.locator(".lm-b:has-text('Pondok 29')").click(); await pg.wait_for_timeout(300); await lembar.locator("button:has-text('Pakai lokasi saya')").click(); await pg.wait_for_timeout(900); cek("-5.100000, 105.300000" == await lembar.locator("input.in").nth(1).input_value(), "titik dari HP"); await foto("2_lokasi", False); await lembar.locator(".btn:text-is('Simpan')").click(); await pg.wait_for_timeout(600)
    await pg.locator(".lm-b:has-text('Pondok 21')").click(); await pg.wait_for_timeout(300); await lembar.locator("input.in").nth(1).fill("maps.app.goo.gl/x"); cek("belum terbaca" in await lembar.inner_text(), "tautan pendek"); await lembar.locator("input.in").nth(1).fill("-5.12, 105.31"); await lembar.locator(".btn:text-is('Simpan')").click(); await pg.wait_for_timeout(600)
    await pg.locator(".ag-saklar").click(); await pg.wait_for_timeout(400); cek("28 pelajaran" in await pg.locator(".dialog").inner_text(), "jumlah pelajaran di konfirmasi"); await foto("3_nyala", False); await pg.locator(".dialog button:text-is('Nyalakan')").click(); await pg.wait_for_timeout(600); cek("menyala" in await isi(), "saklar"); await foto("4_atur")
    # guru: belum dibuka, di luar area, di dalam area
    await masuk("syamsul"); cek("Absen guru, " in await isi(), "tugas Beranda guru"); await foto("5_beranda", False); await ke("absenGuru"); cek("dibuka pukul 10.00" in await isi(), "belum waktunya"); cek(await pg.locator(".btn:has-text('Absen sekarang')").count() == 0, "tombol sebelum dibuka")
    await wib(10, 20); await pg.evaluate("__nav.back()"); await ke("absenGuru"); await c.set_geolocation({"latitude": -5.105, "longitude": 105.3, "accuracy": 10}); await pg.locator(".btn:has-text('Absen sekarang')").click(); await pg.wait_for_timeout(900); cek("556 meter dari Pondok 29" in await isi() and not await data("absenGuru"), "di luar area"); await foto("6_di_luar")
    await c.set_geolocation({"latitude": -5.1003, "longitude": 105.3, "accuracy": 10}); await pg.locator(".btn:has-text('Absen sekarang')").click(); await pg.wait_for_timeout(900); d = list((await data("absenGuru")).values()); cek(len(d) == 1 and d[0]["status"] == "H" and d[0]["jarak"] == 33 and "lat" not in d[0], f"absen tercatat {d}"); cek("Pukul 10.20, Pondok 29" in await isi(), "keterangan sesudah absen"); await foto("7_hadir")
    # Wadir mencatat pelajaran lain sesudah selesai, rekap, Mudir hanya melihat
    await wib(15, 0); await masuk("kaafi"); await ke("absenGuruRekap"); t = await isi(); cek("Hadir" in t and "Tidak hadir" in t, "per hari"); await foto("8_hari"); await pg.locator(".lm-r:has-text('Tidak hadir')").first.click(); await pg.wait_for_timeout(400)
    await lembar.locator(".lbr-pil button:text-is('Digantikan')").click(); cek(await lembar.locator(".btn:text-is('Simpan')").is_disabled(), "pengganti wajib dipilih"); await lembar.locator("select").select_option("ridho"); await lembar.locator("input.in").fill("GPS bermasalah"); await foto("9_catat", False); await lembar.locator(".btn:text-is('Simpan')").click(); await pg.wait_for_timeout(600); cek("diganti Ust. Ridho" in await isi(), "catatan Wadir")
    await pg.locator(".sub-h .seg button:text-is('Rekap')").click(); await pg.wait_for_timeout(500); await pg.locator(".lm-r").first.click(); await pg.wait_for_timeout(300); cek("jam pelajaran" in await isi(), "rekap"); await foto("10_rekap")
    await ke("kurikulum"); cek("Absen guru" in await isi(), "menu Kurikulum"); await masuk("syamsul"); await ke("absenGuruRekap"); cek(await pg.locator("button.lm-r").count() == 0 and "diganti" in await isi(), "Mudir hanya melihat"); await masuk("rangga"); await ke("absenGuruRekap"); cek("untuk Wadir" in await isi(), "guru tidak melihat rekap")
    await c.close()
async def main():
    pilih = [(int(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "terang")] if len(sys.argv) > 1 else [(390, "terang"), (1280, "gelap")]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        await asyncio.gather(*[satu(b, *x) for x in pilih]); await b.close()
    print("ABSEN LAYAR SALAH", len(SALAH)); sys.exit(1 if SALAH else 0)
asyncio.run(main())
