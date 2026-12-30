# v25.3 status Terlambat di absen halaqah (layar Absen, lembar Beranda, Mutaba'ah, wali, rekap). Harus "TELAT SALAH 0".
# Server dist :8765, data contoh → test/out/telat_*.png
import asyncio
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/index.html"; SALAH = []; K = "muawanahku_demo_v1"
def cek(ok, apa):
    print("ok   " if ok else "SALAH", apa)
    if not ok: SALAH.append(apa)
async def masuk(g, u, tema):
    await g.goto(URL); await g.wait_for_timeout(500); await g.evaluate("t=>{localStorage.removeItem('mk_user');localStorage.setItem('mk_tema',t);localStorage.setItem('mq:adzan','0')}", tema)
    await g.goto(URL); await g.wait_for_timeout(900)
    ganti = g.locator("button", has_text="Ganti akun")
    if await ganti.count(): await ganti.first.click(); await g.wait_for_timeout(300)
    await g.fill("input[autocomplete=username]", u); await g.fill("input[type=password]", u + "-uji"); await g.click("button[type=submit]"); await g.wait_for_timeout(2600)
async def satu(b, n, w, h, tema):
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce"); g = await c.new_page(); g.on("pageerror", lambda e: cek(False, n + " galat " + str(e)[:200]))
    await g.clock.set_fixed_time("2026-12-31T20:40:00+07:00"); await g.goto(URL); await g.wait_for_timeout(500)
    await g.evaluate(f"()=>{{const d=JSON.parse(localStorage.getItem('{K}')||'{{}}');d.absenHalaqah={{}};d.mutabaah={{}};d.kalender={{...(d.kalender||{{}}),setelan:{{...((d.kalender||{{}}).setelan||{{}}),mulaiPakai:'2026-12-01'}}}};localStorage.setItem('{K}',JSON.stringify(d))}}")
    data = lambda: g.evaluate(f"JSON.parse(localStorage.getItem('{K}')).absenHalaqah"); foto = lambda f: g.screenshot(path=str(OUT / f"telat_{n}_{f}.png"))
    await masuk(g, "ugi", tema)
    await g.evaluate("__nav.go('absenHalaqah',{sesi:'Malam'})"); await g.wait_for_timeout(800); r = g.locator(".absen-row.ab9"); huruf = await r.nth(0).locator(".stpick button").all_inner_texts(); cek(huruf == ["H", "T", "S", "I", "A"], f"{n} pilihan {huruf}")
    for i, k in enumerate("TISA"): await r.nth(i).locator(".stpick button", has_text=k).click()
    cek("1 terlambat" in await g.locator(".sticky-act button").inner_text(), n + " tombol simpan"); await foto("absen"); cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " absen tidak bergeser")
    kotak = await r.nth(0).locator(".stpick").bounding_box(); cek(kotak["x"] >= 0 and kotak["x"] + kotak["width"] <= w, n + " tombol muat")
    await g.locator(".sticky-act button").click(); await g.wait_for_timeout(700); d = [x for x in (await data()).values() if x["sesi"] == "Malam"][0]; sid = [k for k, v in d.get("telat", {}).items() if v]
    cek(len(sid) == 1 and d["status"][sid[0]] == "H" and sorted(d["status"].values()).count("A") == 1, n + " tersimpan H + telat"); t = await g.locator(".scr").last.inner_text(); cek("Terlambat 1" in t, n + " ringkasan absen"); await foto("selesai")
    await g.evaluate("__nav.go('absenHalaqah',{sesi:'Malam',tgl:'2026-12-31',ubah:true})"); await g.wait_for_timeout(600); r = g.locator(".absen-row.ab9"); cek(await g.locator(".absen-row.v-T").count() == 1, n + " koreksi membaca T")
    # Mutaba'ah: tiga santri asrama ini diberi status Terlambat, Izin, Sakit di sesi Malam
    m = await g.evaluate(f"(()=>{{const K='{K}',d=JSON.parse(localStorage.getItem(K)),a=Object.values(d.asramaEdit||{{}});const l=Object.entries(d.santriEdit).filter(([k,v])=>v.asrama==='a7'&&v.halaqah).slice(0,3);['T','I','S'].forEach((v,i)=>{{const [k,s]=l[i],id=s.halaqah+'_2026-12-31_Malam';const x=d.absenHalaqah[id]=d.absenHalaqah[id]||{{halaqah:s.halaqah,tanggal:'2026-12-31',sesi:'Malam',status:{{}},ts:1}};x.status[k]=v==='T'?'H':v;x.telat={{...(x.telat||{{}}),[k]:v==='T'}}}});localStorage.setItem(K,JSON.stringify(d));return l.map(x=>x[0])}})()")
    await g.goto(URL); await g.wait_for_timeout(2500)
    for sid2, ket in zip(m, ["Terlambat", "Izin", "Sakit, tidak dihitung"]):
        await g.evaluate(f"__nav.go('mutabaah',{{sid:'{sid2}'}})"); await g.wait_for_timeout(500); x = g.locator("button.check", has_text="Halaqah Malam"); cek(await x.count() == 1 and ket in await x.inner_text(), n + " Mutaba'ah " + ket)
    await x.scroll_into_view_if_needed(); await foto("mutabaah"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); await asyncio.gather(*[satu(b, *x) for x in [("hp", 390, 844, "terang"), ("kecil", 340, 700, "terang"), ("hp_gelap", 390, 844, "gelap"), ("pc", 1280, 860, "terang")]]); await b.close()
    print("TELAT SALAH", len(SALAH), SALAH)
asyncio.run(main())
