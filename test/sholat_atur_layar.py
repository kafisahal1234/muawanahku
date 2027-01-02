# Pengaturan waktu sholat dan Notifikasi waktu sholat (v30.2), tamu dan ustadz. Harus "ATUR LAYAR SALAH 0".
# Jalankan: PYTHONPATH=test/pwseed python3 test/sholat_atur_layar.py  (server dist :8765) → test/out/sholat_atur_*.png
import asyncio, datetime, json, re, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
WIB = datetime.timezone(datetime.timedelta(hours=7)); SALAH = []; mnt = lambda x: int(x[:2]) * 60 + int(x[3:5])
def cek(ok, apa, x=""):
    if not ok: SALAH.append(apa); print("SALAH", apa, str(x)[:400])
async def satu(b, w, h, tema, akun):
    c = await b.new_context(viewport={"width": w, "height": h}, timezone_id="Asia/Jakarta", reduced_motion="reduce", service_workers="block"); p = await c.new_page(); n = f"{akun or 'tamu'}_{w}_{tema}"
    p.on("pageerror", lambda e: cek(False, n + " galat", e)); await p.route("**/manifest.webmanifest?jam=*", lambda r: r.abort())
    await p.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:tj-sambut','1');localStorage.setItem('mq:panduan-lewati','1');" + (f"localStorage.setItem('mk_user',JSON.stringify({{kind:'staff',id:'{akun}'}}));" if akun else "") + "if(window.__mqMasuk)history.replaceState(null,'',location.pathname)")
    await p.clock.install(time=datetime.datetime(2027, 1, 12, 10, 0, tzinfo=WIB)); await p.goto("http://localhost:8765/", wait_until="commit"); await p.wait_for_function("window.__nav && window.__nav.user", timeout=20000); await p.wait_for_timeout(2500)
    async def ke(x): await p.evaluate(f"__nav.{x}"); await p.wait_for_timeout(600)
    async def foto(f, penuh=True): await p.screenshot(path=f"{OUT}/sholat_atur_{n}_{f}.png", full_page=penuh)
    jam = lambda: p.eval_on_selector_all(".shj-list li", "l=>Object.fromEntries(l.map(x=>[x.querySelector('b').textContent,x.querySelector('time').textContent]))")
    await ke("go('sholat')"); awal = await jam()
    await p.click("[aria-label='Pengaturan waktu sholat']"); await p.wait_for_timeout(500); isi = await p.locator(".sa").inner_text(); cek("5°6'47\" LS, 105°18'24\" BT" in isi and "sekitar 50 meter" in isi, n + " koordinat", isi); await foto("1atur")
    await p.click(".sa-br:has-text('Pengaturan otomatis')"); await p.click(".sa-pl:has-text('Subuh 18°')"); await p.click("[aria-label='Tambah Zuhur']"); await p.click("[aria-label='Tambah Zuhur']"); await p.wait_for_timeout(300); await foto("2sendiri")
    await ke("back()"); baru = await jam(); cek(mnt(baru["Zuhur"]) == mnt(awal["Zuhur"]) + 2 and mnt(baru["Subuh"]) > mnt(awal["Subuh"]) + 6 and baru["Ashar"] == awal["Ashar"], n + " jadwal mengikuti", (awal, baru)); cek("pengaturan Anda sendiri" in await p.locator(".shj-cat").inner_text(), n + " keterangan jujur")
    await ke("go('sholatAtur')"); await p.click(".sa-br:has-text('Pengaturan otomatis')"); await ke("back()"); cek(await jam() == awal, n + " kembali ke Kemenag")
    await p.click(".shj-adzan"); await p.wait_for_timeout(500); cek(await p.locator(".sa section").nth(1).locator(".sa-br").count() == 8, n + " delapan waktu"); await foto("3notif")
    await p.click(".sa-br:has-text('Dhuha')"); await p.wait_for_timeout(500); cek(await p.locator(".sa-lbr .sa-pl").count() == 2, n + " Dhuha tanpa adzan"); await p.click(".sa-lbr .sa-pl:has-text('Notifikasi biasa')"); await p.keyboard.press("Escape"); await p.wait_for_timeout(500)
    await p.click(".sa-br:has-text('Zuhur')"); await p.wait_for_timeout(600); cek(await p.locator(".sa-lbr .sa-pl").count() == 3, n + " Zuhur tiga pilihan"); await foto("lembar", False); await p.click(".sa-lbr .sa-pl:has-text('Mati')"); await p.keyboard.press("Escape"); await p.wait_for_timeout(500)
    s = json.loads(await p.evaluate("localStorage.getItem('mq:sholat-atur')"))["waktu"]; cek((s["Dhuha"], s["Zuhur"], s["Isya"]) == (1, 0, 2), n + " tersimpan", s); cek(await p.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " meluber")
    # Zuhur dimatikan: tidak ada pita 15 menit dan tidak ada layar masuk waktu; Ashar tetap ada
    async def jalan(k, geser): await p.clock.set_fixed_time(datetime.datetime.fromisoformat(f"2027-01-12T{awal[k]}:03+07:00") + datetime.timedelta(minutes=geser)); await p.clock.run_for(16000); await p.wait_for_timeout(300)
    await jalan("Zuhur", -15); cek(not await p.locator(".adz-segera").count(), n + " Zuhur mati: tanpa 15 menit"); await jalan("Zuhur", 0); cek(not await p.locator(".adz").count(), n + " Zuhur mati: tanpa layar")
    await jalan("Ashar", -15); cek(await p.locator(".adz-segera").count() == 1, n + " Ashar 15 menit"); await jalan("Ashar", 0); cek(await p.locator(".adz").count() == 1, n + " Ashar masuk waktu"); await c.close()
async def coba(b, *a):
    try: await satu(b, *a)
    except Exception as e: cek(False, str(a), e)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); await asyncio.gather(coba(b, 390, 844, "terang", None), coba(b, 390, 844, "gelap", "kaafi"), coba(b, 1280, 800, "terang", "kaafi")); await b.close()
    print("ATUR LAYAR SALAH", len(SALAH))
asyncio.run(main())
