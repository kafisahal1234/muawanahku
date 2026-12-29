# Uji v9.40: menu Beranda 2 baris untuk semua akun (HP 7 + Lainnya, PC 15 + Lainnya), Atur (urutan, lepas, tambah) tersimpan per ukuran layar,
# Beranda PC selebar layar. Harus "SALAH 0". Server dist :8765 → test/out/menu_beranda/
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
O = OUT / "menu_beranda"; O.mkdir(parents=True, exist_ok=True); URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
KOTAK = "[...document.querySelectorAll('.ubin .tiles')].map(b=>[...b.querySelectorAll('.tile-lb')].map(x=>x.textContent.trim()))"
async def satu(b, w, h, tema, ak):
    hp = w < 1000 or ak == "x"; n = f"{ak}_{w}_{tema}"; c = await b.new_context(viewport={"width": w, "height": h}, has_touch=hp, is_mobile=hp)
    init = f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');"
    if ak == "tamu": init += "(()=>{const L=localStorage;if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname)}})();"
    await c.add_init_script(init); pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, f"{n} galat {str(e)[:160]}"))
    await pg.goto(URL)
    if ak == "wali": await pg.wait_for_timeout(700); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300); await pg.locator(".demo-acc").nth(2).click()
    elif ak != "tamu":
        await pg.wait_for_selector("input[autocomplete=username]"); await pg.fill("input[autocomplete=username]", ak); await pg.fill("input[type=password]", "contoh123" if ak == "admin123" else ak + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(3800)
    br = await pg.evaluate(KOTAK); isi = sum(br, []); maks = 8 if w < 1024 else 16
    cek(len(br) <= 2 and len(isi) <= maks, f"{n} lebih dari 2 baris / {maks} kotak: {br}")
    cek(all(len(x) <= maks // 2 for x in br), f"{n} kolom {[len(x) for x in br]}"); cek(not (len(isi) == maks and "Lainnya" in isi) or isi[-1] == "Lainnya", f"{n} Lainnya bukan terakhir")
    lb = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); cek(lb <= 0, f"{n} meluber {lb}")
    if w < 1024: # tab bawah mengambang di semua akun (permintaan pemilik 29 Des 2026): ada jarak kiri, kanan, dan bawah
        nv = await pg.evaluate("(()=>{const e=document.querySelector('nav.bnav'),r=e.getBoundingClientRect(),s=getComputedStyle(e);return [s.position,Math.round(r.left),Math.round(innerWidth-r.right),Math.round(innerHeight-r.bottom),parseFloat(s.borderTopLeftRadius)]})()"); print(n, "tab bawah", nv)
        cek(nv[0] == "fixed" and min(nv[1:]) > 0, f"{n} tab bawah tidak mengambang {nv}")
    if w >= 1024:
        kiri, kanan = await pg.evaluate("(()=>{const r=(document.querySelector('.ht-pin header.ht')||document.querySelector('.tm')).getBoundingClientRect();return [r.left-272,innerWidth-r.right]})()"); cek(kiri <= 1 and kanan <= 16, f"{n} tidak selebar layar {kiri},{kanan}")
    await pg.screenshot(path=str(O / f"{n}.jpg"), type="jpeg", quality=75)
    # Atur: naikkan menu ke-2, lepas menu terakhir pilihan, simpan → kembali ke Beranda dengan urutan baru
    await pg.locator(".atur-menu").click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / f"{n}_atur.jpg"), type="jpeg", quality=70)
    awal = await pg.evaluate("[...document.querySelectorAll('.ma-row:not(.redup) b')].map(x=>x.textContent.trim())"); cek(awal == [x for x in isi if x != "Lainnya"], f"{n} isi Atur beda")
    await pg.locator(".ma-row:not(.redup)").nth(1).locator(".ma-ib").first.click(); await pg.locator(".ma-row:not(.redup)").last.locator(".ma-ib.merah").click()
    await pg.locator(".sticky-act button").click(); await pg.wait_for_timeout(900)
    harap = [awal[1], awal[0]] + awal[2:-1] + ["Lainnya"]; kini = sum(await pg.evaluate(KOTAK), []); cek(kini == harap, f"{n} urutan sesudah Atur {kini}")
    await pg.reload(); await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(1500); cek(sum(await pg.evaluate(KOTAK), []) == harap, f"{n} urutan hilang setelah dibuka lagi")
    await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(600)
    sem = await pg.evaluate("[...document.querySelectorAll('.scr .tile-lb')].map(x=>x.textContent.trim())"); cek(awal[-1] in sem and len(sem) >= len(awal), f"{n} Semua Menu tidak lengkap"); await pg.screenshot(path=str(O / f"{n}_semua.jpg"), type="jpeg", quality=70)
    await c.close(); print("selesai", n, [len(x) for x in br])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h, t in [(390, 844, "terang"), (1920, 945, "gelap"), (1366, 660, "terang"), (360, 740, "gelap"), (1100, 760, "terang"), (820, 1180, "terang")]:
            await asyncio.gather(*[satu(b, w, h, t, a) for a in ["admin123", "syamsul", "wali", "tamu"]])
        await b.close()
    print("SALAH", len(SALAH))
asyncio.run(main())
