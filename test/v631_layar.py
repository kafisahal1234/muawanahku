# Uji v6.31: menu Beranda 4×3 + Lainnya (tanpa folder), menu jarang di dalam menu induknya, Jadwal Kunjungan dihapus,
# menu langsung di bawah kartu sholat. Tangkapan layar terang & gelap → test/out/v631/
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0, str(Path(__file__).parent))
from _jalur import URL_DIST
from _demo import masuk, buka_menu
O = Path(__file__).parent / "out" / "v631"; O.mkdir(parents=True, exist_ok=True)
async def main():
    gagal, err = [], []
    cek = lambda nama, ok: (print(("OK  " if ok else "GAGAL ") + nama), None if ok else gagal.append(nama))
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tema in ["terang", "gelap"]:
            c = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await c.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:200]))
            await pg.goto(URL_DIST); await pg.wait_for_timeout(500); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')")
            labels = lambda: pg.evaluate("[...document.querySelectorAll('.home-menu .tiles > .tile')].map(t=>t.textContent.trim())")
            for u in ["syamsul", "kaafi", "rangga", "khanza", "ridho"]:
                await masuk(pg, u); await pg.wait_for_timeout(800)
                lb = await labels()
                cek(f"{tema} {u}: ≤12 kotak, terakhir Lainnya, tanpa Jadwal Mengajar/Kunjungan", 0 < len(lb) <= 12 and lb[-1] == "Lainnya" and not any(x in lb for x in ["Jadwal Mengajar", "Jadwal Kunjungan"]))
                pertama = await pg.evaluate("(()=>{const w=document.querySelector('.scr .wrap');return w&&w.firstElementChild&&w.firstElementChild.classList.contains('home-menu')})()")
                cek(f"{tema} {u}: menu langsung di bawah kartu sholat", pertama)
                await pg.screenshot(path=str(O / f"{tema}_beranda_{u}.png"))
            # Semua Menu + Atur
            await masuk(pg, "syamsul"); await pg.wait_for_timeout(600)
            await pg.locator(".home-menu .home-menu-more").click(); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / f"{tema}_semua_menu.png"), full_page=True)
            sem = await pg.evaluate("[...document.querySelectorAll('.scr .tile-lb')].map(t=>t.textContent.trim())")
            cek(f"{tema}: Semua Menu tanpa Kalender/Ceklis Musyrif (Mudir)", "Kalender" not in sem and "Ceklis Musyrif" not in sem)
            await pg.locator(".menu-atur-btn").click(); await pg.wait_for_timeout(500); await pg.screenshot(path=str(O / f"{tema}_atur.png"), full_page=True)
            cek(f"{tema}: Atur 11 menu", "dari 11 menu" in await pg.locator(".sub-h").inner_text())
            # Mudir: Kalender di Kurikulum, Ceklis Musyrif di Kesantrian
            await pg.go_back(); await pg.wait_for_timeout(700)
            await buka_menu(pg, "Kurikulum"); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / f"{tema}_mudir_kurikulum.png"), full_page=True)
            cek(f"{tema}: Mudir Kurikulum berisi Kalender", await pg.locator(".ev-row:has(b:text-is('Kalender'))").count() == 1)
            await pg.go_back(); await pg.wait_for_timeout(600); await buka_menu(pg, "Kesantrian"); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / f"{tema}_mudir_kesantrian.png"), full_page=True)
            cek(f"{tema}: Mudir Kesantrian berisi Ceklis Musyrif", await pg.locator(".ev-row:has(b:text-is('Ceklis Musyrif'))").count() == 1)
            await pg.locator(".ev-row:has(b:text-is('Ceklis Musyrif'))").click(); await pg.wait_for_timeout(700)
            cek(f"{tema}: Ceklis Musyrif terbuka", "Ceklis" in await pg.locator(".sub-h").first.inner_text())
            # Wadir Kurikulum: Kalender & Jadwal Mengajar di dalam Kurikulum
            await masuk(pg, "kaafi"); await pg.wait_for_timeout(600); await buka_menu(pg, "Kurikulum"); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / f"{tema}_wadir_kurikulum.png"), full_page=True)
            t = await pg.evaluate("[...document.querySelectorAll('.scr .tile-lb')].map(t=>t.textContent.trim())")
            cek(f"{tema}: Wadir Kurikulum berisi Kalender & Jadwal Mengajar", "Kalender" in t and "Jadwal Mengajar" in t)
            # Admin: Tampilan Beranda & Laporan Galat di dalam Data Master
            await masuk(pg, "admin123", "contoh123"); await pg.wait_for_timeout(600)
            await pg.locator(".bnav button:has-text('Data Master'), .tile:has(.tile-lb:text-is('Data Master'))").first.click(); await pg.wait_for_timeout(700)
            await pg.screenshot(path=str(O / f"{tema}_admin_datamaster.png"), full_page=True)
            t = await pg.evaluate("[...document.querySelectorAll('.scr .menu-row')].map(t=>t.textContent.trim()).join(' ')")
            cek(f"{tema}: Data Master berisi Tampilan Beranda & Laporan Galat", "Poster & Slogan" in t and "galat" in t)
            # wali: pintasan langsung di bawah kartu sholat, tanpa kartu kunjungan
            await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user')"); await pg.goto(URL_DIST); await pg.wait_for_timeout(600)
            await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300); await pg.locator(".demo-acc").nth(2).click(); await pg.wait_for_timeout(3500); await pg.screenshot(path=str(O / f"{tema}_wali_beranda.png"))
            cek(f"{tema}: wali pintasan pertama di bawah kartu sholat", await pg.evaluate("(()=>{const w=document.querySelector('.scr .wrap');return !!w && w.firstElementChild.classList.contains('pintas')})()"))
            ov = await pg.evaluate("document.documentElement.scrollWidth - innerWidth"); cek(f"{tema}: tidak meluber", ov <= 0)
            await c.close()
        await b.close()
    print("ERR", err, "| GAGAL", gagal)
asyncio.run(main())
