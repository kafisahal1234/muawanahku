# v25.3 Halaqah Malam di Mutaba'ah (formulir, simpan, sudah diisi, rapor) dan Input Ziyadah tanpa kartu rencana. Harus "MALAM SALAH 0".
# Server dist :8765, data contoh → test/out/malam_*.png
import asyncio, json
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/index.html"; SALAH = []
def cek(ok, apa):
    print("ok   " if ok else "SALAH", apa)
    if not ok: SALAH.append(apa)
ISI = """()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}'),t='2026-12-31';d.absenHalaqah={};d.mutabaah={};d.kalender={...(d.kalender||{}),setelan:{...((d.kalender||{}).setelan||{}),mulaiPakai:'2026-12-01'}};
Object.entries(d.santriEdit).forEach(([k,v],i)=>{if(!v.halaqah||v.asrama==='a7')return;const id=v.halaqah+'_'+t+'_Malam';(d.absenHalaqah[id]=d.absenHalaqah[id]||{halaqah:v.halaqah,tanggal:t,sesi:'Malam',status:{},ts:1}).status[k]='H'});localStorage.setItem(K,JSON.stringify(d))}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for n, w, h, tema in [("hp", 390, 844, "terang"), ("hp_gelap", 390, 844, "gelap"), ("pc", 1280, 860, "terang")]:
            c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce"); g = await c.new_page(); g.on("pageerror", lambda e: cek(False, "galat " + str(e)[:200]))
            await g.clock.set_fixed_time("2026-12-31T20:40:00+07:00"); await g.goto(URL); await g.wait_for_timeout(800); await g.evaluate(ISI); await g.evaluate(f"localStorage.setItem('mk_tema','{tema}')"); await g.evaluate("localStorage.setItem('mq:adzan','0')"); await g.goto(URL); await g.wait_for_selector("input[autocomplete=username]", timeout=20000)
            await g.fill("input[autocomplete=username]", "ugi"); await g.fill("input[type=password]", "ugi-uji"); await g.click("button[type=submit]"); await g.wait_for_timeout(3000)
            foto = lambda f: g.screenshot(path=str(OUT / f"malam_{n}_{f}.png"), full_page=True)
            await g.evaluate("__nav.go('mutabaah')"); await g.wait_for_timeout(900); x = g.locator("button.check", has_text="Halaqah Malam"); cek(await x.count() == 1, n + " butir tampil"); cek("Dari absen halaqah" in await x.inner_text() and "on" in (await x.get_attribute("class")).split(), n + " terisi dari absen")
            l = [t.split("\n")[0] for t in await g.locator("button.check").all_inner_texts()]; cek(l[l.index("Halaqah Malam") - 1] == "Sholat Ba'diyah Isya", n + " sesudah Ba'diyah Isya"); await foto("form")
            await g.locator("button", has_text="Centang semua").first.click(); await g.locator(".sticky-act button").click(); await g.wait_for_timeout(700)
            r = await g.evaluate("Object.values(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).mutabaah)[0]"); print(json.dumps(r)); cek(r["butir"] == 21 and 20 in r["ibadah"] and len(r["ibadah"]) == 21, n + " tersimpan")
            await g.evaluate(f"__nav.go('mutabaah',{{sid:'{r['santri']}'}})"); await g.wait_for_timeout(700); cek("Ibadah 21/21" in await g.locator(".scr").last.inner_text(), n + " ringkasan 21/21"); await foto("sudah")
            z = await g.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('muawanahku_demo_v1'));const u=JSON.parse(localStorage.getItem('mk_user')).id;return Object.keys(d.santriEdit).filter(k=>d.santriEdit[k].halaqah&&d.santriEdit[k].asrama!=='a7')[0]})()")
            await g.evaluate(f"__nav.go('ziyadah',{{sid:'{z}'}})"); await g.wait_for_timeout(700); t = await g.locator(".scr").last.inner_text(); cek("Input Ziyadah" in t and "Rencana pekan ini" not in t, n + " ziyadah tanpa rencana"); await foto("ziyadah")
            await g.evaluate("__nav.go('khidmah')"); await g.wait_for_timeout(700); t = await g.locator(".scr").last.inner_text(); ch = await g.locator(".kh-multi", has_text="Takbiratul ihram").locator(".kh-chips button").all_inner_texts()
            cek("dengan tertib" not in t and ch == ["Shubuh", "Dhuhur", "Ashar", "Maghrib", "Isya"], n + f" ceklis shalat {ch}"); k = g.locator(".card", has_text="Shalat berjamaah").locator("button", has_text="Centang semua"); await k.click(); await g.wait_for_timeout(500)
            r = await g.evaluate("Object.values(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).khidmah).find(x=>x.tanggal==='2026-12-31').cek"); cek(sorted(r) == sorted("takbir:" + x for x in ch), n + f" centang semua {r}"); await foto("ceklis")
            await g.evaluate("__nav.go('khidmah',{tgl:'2026-12-30'})"); await g.wait_for_timeout(700); ch = await g.locator(".kh-multi", has_text="Takbiratul ihram").locator(".kh-chips button").all_inner_texts(); cek("dengan tertib" in await g.locator(".scr").last.inner_text() and len(ch) == 4, n + " hari sebelumnya tetap daftar lama")
            cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " tidak bergeser"); await c.close()
        await b.close()
    print("MALAM SALAH", len(SALAH), SALAH)
asyncio.run(main())
