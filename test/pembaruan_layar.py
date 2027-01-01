# Baris "Pembaruan aplikasi" di Akun (admin, ustadz, wali) dan Pengaturan tamu: periksa, gagal, lalu perbarui. Harus "PEMBARUAN SALAH 0".
# Server dist :8765, data contoh. Jalankan: PYTHONPATH=test/pwseed python3 test/pembaruan_layar.py → test/out/pembaruan_*.png
import asyncio, re, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; SALAH = []
# pengunjung baru: buang tanda "pernah punya akun" yang dipasang data uji (sama dengan tamu_layar.py)
TAMU = "(()=>{const L=localStorage;if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname)}L.setItem('mk_tema','TEMA');L.setItem('mq:tj-sambut','1')})()"
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def satu(b, u, w, h, tema):
    n = f"{u or 'tamu'}_{w}_{tema}"; mode = {"x": "sama"}
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", service_workers="block"); await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}')" if u else TAMU.replace("TEMA", tema))
    pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, f"{n} galat {str(e)[:200]}"))
    async def jawab(r):
        if mode["x"] == "gagal": return await r.abort()
        j = await r.fetch(); t = await j.text()
        await r.fulfill(response=j, body=re.sub(r'(name="mq-build" content=")[^"]*', r'\g<1>versi-uji', t) if mode["x"] == "baru" else t)
    await pg.route("**/index.html?cek=*", jawab); await pg.goto(URL)
    if u:  # data contoh dibuat dulu, baru akunnya dipasang
        await pg.wait_for_timeout(1200)
        await pg.evaluate("([k,u])=>{const s=JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit||{};localStorage.setItem('mk_user',JSON.stringify({kind:k,id:k==='wali'?Object.keys(s)[0]:u}))}", ["wali" if u == "wali" else "staff", u]); await pg.goto(URL)
    await pg.wait_for_function("window.__nav&&document.querySelector('.bnav,.side')", timeout=20000); await pg.wait_for_timeout(2500)
    await pg.evaluate("__nav.setTab('akun')"); await pg.wait_for_timeout(900)
    br = pg.locator(".menu-row, .tmu-br", has_text="Pembaruan aplikasi"); cek(await br.count() == 1, f"{n} baris {await br.count()}")
    if await br.count() != 1: await pg.screenshot(path=str(OUT / f"pembaruan_{n}_galat.png")); return await c.close()
    async def ketuk(isi):
        await br.click()
        try: await pg.wait_for_function("t=>[...document.querySelectorAll('.menu-row,.tmu-br')].some(x=>x.textContent.includes(t))", arg=isi, timeout=8000)
        except Exception: cek(False, f"{n} tidak tampil: {isi} ({await br.inner_text()})")
    await ketuk("Sudah versi terbaru"); await br.scroll_into_view_if_needed(); await pg.screenshot(path=str(OUT / f"pembaruan_{n}.png"))
    mode["x"] = "gagal"; await ketuk("Belum bisa memeriksa")
    mode["x"] = "baru"; await ketuk("Versi baru siap"); await pg.screenshot(path=str(OUT / f"pembaruan_{n}_siap.png"))
    cek(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"{n} bergeser ke samping")
    mode["x"] = "sama"; await pg.evaluate("window.__lama=1"); await br.click()
    try: await pg.wait_for_function("!window.__lama", timeout=8000)
    except Exception: cek(False, f"{n} tidak dimuat ulang")
    await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        await asyncio.gather(*[satu(b, *x) for x in [("", 390, 844, "terang"), ("", 390, 844, "gelap"), ("admin", 1366, 768, "terang"), ("yudistira", 390, 844, "gelap"), ("wali", 390, 844, "terang")]])
        await b.close()
    print("PEMBARUAN SALAH", len(SALAH))
asyncio.run(main())
