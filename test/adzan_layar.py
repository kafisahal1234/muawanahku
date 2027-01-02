# Suara adzan (v25.8): kosong sampai Admin memilih, lalu berlaku untuk semua akun dan tamu; tidak ada pilihan per orang. Harus "ADZAN SALAH 0".
# Server dist :8765, data contoh → test/out/adzan_*.png. Rekamannya berkas buatan, bukan adzan sungguhan.
import asyncio
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/index.html"; SALAH = []
def cek(ok, apa):
    print("ok   " if ok else "SALAH", apa)
    if not ok: SALAH.append(apa)
SUARA = {"name": "contoh.mp3", "mimeType": "audio/mpeg", "buffer": b"ID3" + bytes(4000)}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for n, w, h, tema in [("hp", 390, 844, "terang"), ("gelap", 390, 844, "gelap"), ("pc", 1280, 860, "terang")]:
            c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce"); await c.add_init_script(f"try{{localStorage.setItem('mk_tema','{tema}')}}catch(e){{}}"); await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort()) # jam server asli jangan menimpa jam uji
            g = await c.new_page(); g.on("pageerror", lambda e: cek(False, "galat " + str(e)[:200])); foto = lambda f: g.screenshot(path=str(OUT / f"adzan_{n}_{f}.png"), full_page=True)
            await g.clock.set_fixed_time("2026-12-31T09:00:00+07:00")
            async def akun(k, u): await g.goto("about:blank"); await g.goto(URL); await g.evaluate("([k,u])=>localStorage.setItem('mk_user',JSON.stringify({kind:k,id:u}))", [k, u]); await g.goto("about:blank"); await g.goto(URL); await g.wait_for_timeout(2500)
            sempit = lambda: g.evaluate("document.documentElement.scrollWidth<=innerWidth")
            await akun("staff", "kaafi"); await g.evaluate("__nav.go('sholatNotif')"); await g.wait_for_timeout(600); cek(await g.locator("text=Rekaman adzan belum dipasang pondok").count() == 1 and await g.locator(".sa .sa-br:has-text('Zuhur') small").inner_text() == "Notifikasi biasa", n + " kosong: pengingat biasa")
            await g.evaluate("__nav.back()"); await g.evaluate("__nav.go('aturAdzan')"); await g.wait_for_timeout(500); cek(await g.locator("text=Hanya untuk Akun Server").count() == 1, n + " ustadz tidak bisa memilih")
            await akun("staff", "admin"); await g.evaluate("__nav.go('dataMaster')"); await g.click(".menu-row:has-text('Suara Adzan')"); await g.wait_for_timeout(500); cek(await g.locator("text=Pilih rekaman").count() == 2, n + " Admin: dua rekaman, masih kosong"); await foto("kosong")
            async with g.expect_file_chooser() as fc: await g.locator("button:has-text('Pilih rekaman')").first.click()
            await (await fc.value).set_files({**SUARA, "name": "catatan.txt", "mimeType": "text/plain"}); await g.wait_for_timeout(300); cek(await g.locator(".sheet").count() == 0, n + " bukan rekaman ditolak")
            async with g.expect_file_chooser() as fc: await g.locator("button:has-text('Pilih rekaman')").first.click()
            await (await fc.value).set_files(SUARA); await g.wait_for_timeout(400); cek(await g.locator("button:has-text('Pakai untuk semua akun')").is_disabled(), n + " nama muadzin wajib"); await g.fill(".sheet input", "Ustadz Contoh"); await foto("pilih")
            await g.click("button:has-text('Pakai untuk semua akun')"); await g.wait_for_timeout(900); cek(await g.locator("text=Ustadz Contoh").count() == 1 and await g.locator("button:has-text('Dengar adzan')").count() == 1, n + " tersimpan"); cek(await sempit(), n + " tidak melebar"); await foto("terisi")
            # berlaku untuk akun lain tanpa menyalakan apa pun
            await akun("staff", "kaafi"); await g.evaluate("__nav.go('sholat')"); await g.wait_for_timeout(700); cek("Lima waktu" in await g.locator(".shj-adzan small").inner_text(), n + " ringkasan notifikasi"); await foto("sholat")
            await g.click(".shj-adzan"); await g.wait_for_timeout(500); cek("Ustadz Contoh" in await g.locator(".sa-br:has-text('Zuhur')").inner_text() and "biasa" in await g.locator(".sa-br:has-text('Subuh')").inner_text(), n + " ustadz mendapat adzan"); await foto("notif"); await g.evaluate("__nav.back()"); await g.wait_for_timeout(300)
            jam = await g.evaluate("[...document.querySelectorAll('.shj-list li')].map(x=>[x.querySelector('b').textContent,x.querySelector('time').textContent])"); t = dict(jam)
            for k, harap in [("Zuhur", "Hentikan adzan"), ("Subuh", "Tutup")]: # Subuh belum dipilih, jadi hanya pengingat biasa
                await g.clock.set_fixed_time(f"2026-12-31T{t[k].replace('.', ':')}:20+07:00"); await akun("staff", "kaafi"); await g.wait_for_selector(".adz-b", timeout=20000); cek(await g.locator(".adz-b").inner_text() == harap, f"{n} masuk {k}: {harap}"); await foto("tiba_" + k); await g.click(".adz-b")
            await g.clock.set_fixed_time("2026-12-31T09:00:00+07:00"); await akun("staff", "admin"); await g.evaluate("__nav.go('aturAdzan')"); await g.wait_for_timeout(500); await g.click("button:has-text('Kosongkan')"); await g.wait_for_timeout(300); await g.locator(".sheet button:has-text('Kosongkan'), .dialog button:has-text('Kosongkan'), [role=dialog] button:has-text('Kosongkan')").last.click(); await g.wait_for_timeout(700)
            cek(await g.locator("text=Pilih rekaman").count() == 2, n + " dikosongkan lagi"); await c.close()
        await b.close()
    print("ADZAN SALAH", len(SALAH), SALAH)
asyncio.run(main())
