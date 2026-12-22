# v9.7 Kenaikan kelas (jalankan + batalkan) dan rapor per semester sesudah semester genap dimulai → test/out/naik/ (server dist :8765)
import asyncio, json
from _jalur import OUT
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
D = OUT / "naik"; D.mkdir(exist_ok=True)
SANTRI = "()=>JSON.stringify(Object.entries(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).santriEdit).filter(([,v])=>v.nama).map(([k,v])=>[k,v.kelas,v.asrama,v.halaqah||'',!!v.hapus]).sort())"
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def sesi(nama, w, h, tema, jam, akun):
            c = await b.new_context(viewport={"width": w, "height": h}); g = await c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
            await g.route("**/manifest.webmanifest*", lambda r: r.abort()); await g.clock.set_fixed_time(jam); await g.goto(URL + "#masuk"); await g.wait_for_timeout(500)
            await g.evaluate(f"localStorage.setItem('mq:adzan','0');localStorage.setItem('mk_tema','{tema}')"); await g.reload(); await g.wait_for_timeout(500)
            await g.fill("input[autocomplete=username]", akun); await g.fill("input[type=password]", "contoh123" if akun == "admin123" else akun + "-uji"); await g.click("button[type=submit]"); await g.wait_for_timeout(900)
            async def foto(f):
                await g.wait_for_timeout(350); await g.screenshot(path=str(D / f"{nama}_{f}.png"))
                if await g.evaluate("document.documentElement.scrollWidth-innerWidth") > 0: errs.append(f"{nama} {f} LUBER")
            return c, g, foto
        async def atur(g, kelas, asrama=None):
            await g.click(".nk-kep label"); await g.click(".nk-kep .btn"); await g.wait_for_timeout(400)
            await g.click(f".nk-kls button:has-text('{kelas}')")
            if asrama: await g.locator(".sheet-b select").first.select_option(asrama)
        for nama, w, h, tema in [("hp", 390, 844, "terang"), ("gelap", 360, 740, "gelap"), ("pc", 1280, 860, "terang")]:
            c, g, foto = await sesi(nama, w, h, tema, "2027-06-25T09:00:00+07:00", "admin123")
            await g.evaluate("__nav.go('naikKelas')"); await g.wait_for_timeout(700); await foto("1_kelas7")
            await g.click(".seg >> text=Kelas 8"); await foto("2_kelas8")
            await atur(g, "Kelas 9A", "a7"); await foto("3_atur"); await g.click("text=Simpan pilihan"); await foto("4_siap")
            for t in ["Kelas 7", "Kelas 9"]: # santri contoh tanpa halaqah
                await g.click(f".seg >> text={t}"); await g.wait_for_timeout(200)
                if await g.locator(".nk-row em.kr").count():
                    await g.click(".nk-kep label"); await g.click(".nk-kep .btn"); await g.wait_for_timeout(300); await g.locator(".sheet-b select").last.select_option(index=1); await g.click("text=Simpan pilihan"); await g.wait_for_timeout(200)
            awal = await g.evaluate(SANTRI); await g.click("text=Jalankan kenaikan kelas"); await foto("5_konfirmasi")
            await g.click(".dialog >> text=Jalankan >> nth=-1"); await g.wait_for_timeout(1500); await foto("6_selesai")
            a, z = json.loads(awal), json.loads(await g.evaluate(SANTRI)); lama = {x[0]: x for x in a}
            for k, kls, asr, hq, hps in z:
                l = lama[k]
                if l[4]: continue
                ok = {"7": kls == "8" and asr == l[2], "8": kls == "9A" and asr == "a7", "9": hps}[l[1][0]]
                if not ok: errs.append(f"{nama} {l} → {[kls, asr, hps]}")
            al = await g.evaluate("()=>Object.values(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).alumni||{}).length")
            print(nama, "santri", len(z), "alumni", al, "lulus", sum(1 for x in z if x[4]))
            if al != sum(1 for x in z if x[4] and not lama[x[0]][4]): errs.append("jumlah alumni")
            await g.click(".nk-lalu .btn"); await g.click(".dialog >> text=Batalkan kenaikan >> nth=-1"); await g.wait_for_timeout(1500)
            if await g.evaluate(SANTRI) != awal: errs.append(nama + " setelah dibatalkan berbeda")
            if await g.evaluate("()=>Object.keys(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).alumni||{}).length"): errs.append("alumni tersisa")
            await c.close()
        for nama, jam in [("des", "2026-12-18T09:00:00+07:00"), ("jan", "2027-01-15T09:00:00+07:00")]:
            c, g, foto = await sesi("rapor_" + nama, 390, 844, "terang", jam, "syamsul")
            sid = json.loads(await g.evaluate(SANTRI))[0][0]; await g.evaluate(f"__nav.go('raporView',{{sid:{sid!r}}})"); await g.wait_for_timeout(1500); await foto("a")
            print(nama, await g.locator(".rp-page").first.inner_text() if await g.locator(".rp-page").count() else "tanpa rapor")
            if nama == "jan": await g.click(".seg >> text=Ganjil"); await g.wait_for_timeout(1200); await foto("ganjil"); print((await g.locator(".rp-page").first.inner_text())[:260])
            await c.close()
        print("ERR", errs); await b.close()
asyncio.run(main())
