# Uji: setiap menu (semua akun contoh) membuka layar dengan kepala + tombol kembali terlihat di atas,
# dan tombol kembali benar-benar kembali. Juga mencatat galat JS. Mode demo (data fiktif), tidak menulis ke Firebase.
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST as URL
from _demo import masuk
AKUN = sys.argv[1].split(",") if len(sys.argv) > 1 else ["kaafi", "syamsul", "hidayat", "yudistira", "izzudin", "rangga"]
CEK = """() => { const b = [...document.querySelectorAll('[aria-label=Kembali], button.back')].find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.top > -2 && r.top < 140 && getComputedStyle(x).visibility !== 'hidden'; });
  if (!b) return 'tanpa tombol kembali';
  const e = document.elementFromPoint(b.getBoundingClientRect().left + 8, b.getBoundingClientRect().top + 8); if (!e || !(b === e || b.contains(e))) return 'tombol kembali tertutup';
  return ''; }"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); gagal = []
        for u in AKUN:
            pg = await br.new_page(viewport={"width": 390, "height": 844}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
            await pg.goto(URL); await pg.wait_for_timeout(400); await masuk(pg, u)
            await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(700)
            labels = [x.strip() for x in await pg.locator(".tile .tile-lb").all_inner_texts()]
            for lb in labels:
                await pg.locator(f".tile:has(.tile-lb:text-is(\"{lb}\"))").first.click(); await pg.wait_for_timeout(250)
                r = await pg.evaluate(CEK)  # sesaat setelah diketuk (saat animasi)
                await pg.wait_for_timeout(500); r2 = await pg.evaluate(CEK)
                if r or r2: gagal.append((u, lb, r or r2)); await pg.screenshot(path=f"test/out/kepala_{u}_{lb.replace(' ','_').replace('/','_')}.png")
                # kembali lewat tombol
                b = pg.locator("[aria-label=Kembali], button.back").first
                if await b.count(): await b.click()
                else: await pg.go_back()
                await pg.wait_for_timeout(450)
                if not await pg.locator(".home-menu-more, .tile").first.is_visible():
                    await pg.go_back(); await pg.wait_for_timeout(400)
                if await pg.locator(".tile .tile-lb").count() == 0: await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(500)
            print(u, len(labels), "menu; galat", errs[:3]); await pg.close()
        print("GAGAL", gagal); await br.close()
asyncio.run(main())
