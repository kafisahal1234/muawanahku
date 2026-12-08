# v6.22 Asisten AI khusus ustadz: tanpa lampiran, jatah 15/hari, unduh jawaban sebagai PDF polos → test/out/ai622/
import asyncio, sys
sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import URL_DIST
from _demo import masuk
JAWAB = "## Santri belum setor pekan ini\\n\\nBerikut **daftar** santri yang belum setor ziyadah:\\n\\n| No | Nama | Kelas | Halaqah |\\n|---|---|---|---|\\n| 1 | Ahmad Fauzi | 7 | Ust. Rangga |\\n| 2 | Bilal Hakim | 8 | Ust. Ugi |\\n\\n- Mohon dibimbing pekan depan.\\n- Target: 1 halaman per hari.\\n\\n1. Cek absen\\n2. Hubungi wali"
MOCK = "window.__AI_MOCK = async () => \"" + JAWAB + "\";"
async def main():
    err = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tema in ["terang", "gelap"]:
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True); pg = await ctx.new_page(); pg.on("pageerror", lambda e: err.append(str(e)))
            await pg.add_init_script(MOCK); await pg.goto(URL_DIST); await pg.wait_for_timeout(800)
            await masuk(pg, "syamsul"); await pg.evaluate(f"document.documentElement.dataset.tema='{tema}'")
            await pg.evaluate("document.querySelector('.home-menu-more')?.click()"); await pg.wait_for_timeout(300)
            await pg.evaluate("[...document.querySelectorAll('.tile')].find(x=>x.textContent.includes('Asisten AI')).click()"); await pg.wait_for_timeout(800)
            plus = await pg.locator(".cb-plus, input[type=file]").count()
            await pg.screenshot(path=f"test/out/ai622/kosong_{tema}.png")
            await pg.fill("textarea", "daftar santri belum setor pekan ini"); await pg.click(".chat-send"); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f"test/out/ai622/jawab_{tema}.png")
            if tema == "terang":
                async with pg.expect_download() as d: await pg.locator(".cm-act button:has-text('PDF')").first.click()
                dl = await d.value; await dl.save_as("test/out/ai622/jawaban.pdf"); print("PDF:", dl.suggested_filename)
                await pg.evaluate("localStorage.setItem('mq:ai-jatah:'+JSON.parse(localStorage.getItem('mk_user')).id, JSON.stringify({t:new Date(Date.now()+7*3600e3).toISOString().slice(0,10), n:15}))")
                await pg.evaluate("document.querySelector('.hdr-btn[aria-label=\"Percakapan baru\"]').click()"); await pg.wait_for_timeout(400)
                await pg.screenshot(path="test/out/ai622/habis.png")
                print("textarea mati saat habis:", await pg.locator("textarea").is_disabled())
            print(tema, "tombol lampiran:", plus, "(harus 0)")
            await ctx.close()
        await b.close()
    print("ERR", err)
asyncio.run(main())
