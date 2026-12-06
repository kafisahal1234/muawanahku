# Uji v6.2 Pesan gaya IG: kotak ketik di dasar layar, ketuk dua kali = ❤, tekan lama = reaksi + Balas, kirim balasan berkutip,
# emoji saja = besar, tombol ❤ cepat, terang & gelap. Data fiktif → test/out/pesan62/
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST, OUT
from _demo import masuk
O = OUT / "pesan62"; O.mkdir(parents=True, exist_ok=True)
async def buka(pg, siapa):
    await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(700)
    await pg.locator(".ig-top [aria-label='Pesan']").click(); await pg.wait_for_timeout(500)
    if siapa: await pg.locator("[aria-label='Pesan baru']").click(); await pg.wait_for_timeout(300); await pg.locator(".dm-ke input").fill(siapa); await pg.wait_for_timeout(300)
    await pg.locator(".dm-row").first.click(); await pg.wait_for_timeout(700)
async def kirim(pg, t):
    await pg.locator(".dm-in textarea").fill(t); await pg.locator(".dm-kirim").click(); await pg.wait_for_timeout(350)
async def main():
    err = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tema in ["terang", "gelap"]:
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
            await ctx.add_init_script(f"try{{localStorage.setItem('mk_tema','{tema}')}}catch(e){{}}")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:200])); cdp = await ctx.new_cdp_session(pg)
            await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
            await masuk(pg, "kaafi"); await buka(pg, "syam")
            await kirim(pg, "Assalamu'alaikum ustadz, besok halaqah tetap jam 05.15?"); await kirim(pg, "Santri kelas 7 sudah siap murojaah juz 30"); await kirim(pg, "🤲")
            bb = await pg.locator(".dm-in").bounding_box(); print(tema, "kotak ketik bawah:", round(bb["y"] + bb["height"]), "dari 844")
            g = pg.locator(".dm-msg .dm-gel").first
            await g.tap(); await pg.wait_for_timeout(120); await g.tap(); await pg.wait_for_timeout(500)
            print(tema, "reaksi ❤ setelah ketuk dua kali:", await pg.locator(".dm-reaksi").count())
            box = await pg.locator(".dm-msg .dm-gel").nth(1).bounding_box()
            await pg.mouse.move(box["x"] + 20, box["y"] + 10); await pg.mouse.down(); await pg.wait_for_timeout(650); await pg.mouse.up(); await pg.wait_for_timeout(300)
            print(tema, "menu tekan lama:", await pg.locator(".dm-aksi").count()); await pg.screenshot(path=str(O / f"2_tekan_lama_{tema}.png"))
            await pg.locator(".dm-aksi-menu button:has-text('Balas')").click(); await pg.wait_for_timeout(300)
            await pg.locator(".dm-in textarea").fill("Tetap insyaAllah, nanti saya cek setorannya"); await pg.screenshot(path=str(O / f"3_balas_{tema}.png"))
            await pg.locator(".dm-kirim").click(); await pg.wait_for_timeout(400); await kirim(pg, "Jazakallah khairan sudah mengingatkan")
            print(tema, "kutipan balasan:", await pg.locator(".dm-kutip").count())
            await pg.locator(".dm-in-emo").click(); await pg.wait_for_timeout(200); await pg.screenshot(path=str(O / f"4_emoji_{tema}.png"))
            await pg.locator(".dm-in-emo").click(); await pg.locator(".dm-in-hati").click(); await pg.wait_for_timeout(500)
            print(tema, "emoji besar:", await pg.locator(".dm-gel.besar").count())
            await pg.screenshot(path=str(O / f"5_akhir_{tema}.png")); await ctx.close()
        print("ERR", err); await b.close()
asyncio.run(main())
