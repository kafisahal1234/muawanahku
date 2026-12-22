# v9.4 kesehatan, prestasi (+ rapor), guru pengganti, alpa berturut-turut → test/out/catatan/ (data contoh; server dist :8765)
import asyncio, json, sys
from _jalur import OUT
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
D = OUT / "catatan"; D.mkdir(exist_ok=True)
BUAT = """()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}'),S=Object.entries(d.santriEdit),ts=Date.now(),T='2026-12-16';
d.kalender={...(d.kalender||{}),setelan:{...((d.kalender||{}).setelan||{}),mulaiPakai:'2026-10-05'}};d.absenHalaqah={};d.setoran={};
const hq='h2',l=S.filter(([k,v])=>v.halaqah===hq).map(([k])=>k);
['2026-12-14','2026-12-15'].forEach(t=>['Shubuh','Dhuha','Malam'].forEach(se=>{d.absenHalaqah[hq+'_'+t+'_'+se]={halaqah:hq,tanggal:t,sesi:se,ts,status:Object.fromEntries(l.map((s,i)=>[s,i===1?'A':'H']))}}));
d.kesehatan={k1:{santri:l[0],mulai:'2026-12-15',keluhan:'Demam dan batuk',penanganan:'berobat',tempat:'Puskesmas',obat:'Parasetamol',sembuh:'',oleh:'x',ts},k2:{santri:l[0],mulai:'2026-11-20',keluhan:'Sakit gigi',penanganan:'istirahat',tempat:'',obat:'',sembuh:'2026-11-22',oleh:'x',ts}};
d.prestasi={p1:{santri:l[0],tanggal:'2026-11-10',lomba:"Musabaqah Hifdzil Qur'an 5 juz",capaian:'Juara 1',tingkat:'Kabupaten/Kota',penyelenggara:'LPTQ',rapor:true,oleh:'x',ts}};
const g=Object.values({}),G=window.__guru;d.izinGuru={g1:{guru:G[0],tanggal:T,jenis:'Sakit',alasan:'Demam',pengganti:G[1],penggantiTs:ts,ts},g2:{guru:G[2],tanggal:T,jenis:'Izin',alasan:'Acara keluarga',ts}};
localStorage.setItem(K,JSON.stringify(d));return l[0]}"""
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for nama, w, h, tema in [("hp", 390, 844, "terang"), ("hp_gelap", 390, 844, "gelap"), ("pc", 1280, 860, "terang")]:
            c = await b.new_context(viewport={"width": w, "height": h}); g = await c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
            await g.route("**/manifest.webmanifest*", lambda r: r.abort()); await g.clock.set_fixed_time("2026-12-16T09:10:00+07:00"); await g.goto(URL); await g.wait_for_timeout(400)
            async def masuk(u):
                await g.evaluate(f"localStorage.setItem('mq:adzan','0');localStorage.setItem('mk_tema','{tema}');localStorage.removeItem('mk_user')"); await g.goto("about:blank"); await g.goto(URL + "#masuk"); await g.wait_for_timeout(500)
                await g.fill("input[autocomplete=username]", u); await g.fill("input[type=password]", u + "-uji"); await g.click("button[type=submit]"); await g.wait_for_timeout(900)
                return await g.evaluate("JSON.parse(localStorage.getItem('mk_user')).id")
            id = {u: await masuk(u) for u in ["ugi", "habib", "yudistira"]}
            await g.evaluate(f"window.__guru={json.dumps([id['ugi'], id['habib'], id['yudistira']])}"); sid = await g.evaluate(BUAT)
            async def foto(f, sel=None):
                await g.screenshot(path=str(D / f"{nama}_{f}.png")); lu = await g.evaluate("document.documentElement.scrollWidth-innerWidth"); print(nama, f, "LUBER" if lu > 0 else "ok")
            async def buka(s, par, f): await g.evaluate(f"__nav.go({s!r},{json.dumps(par)})"); await g.wait_for_timeout(600); await foto(f)
            async def muat(): await g.reload(); await g.wait_for_timeout(3400)
            # guru pengganti
            await masuk("habib"); await muat(); (await g.locator(".tg-lagi").count()) and await g.click(".tg-lagi"); t = await g.inner_text(".tg-kartu"); assert "Menggantikan" in t, (t, await g.evaluate("JSON.stringify([__mqS.data.izinGuru,__mqS.data.kesehatan,localStorage.mk_user])"))
            await g.evaluate("document.querySelector('.tg-kartu').scrollIntoView({block:'center'})"); await foto("tugas_pengganti")
            await buka("absenHalaqah", {"sesi": "Dhuha", "ganti": "h2"}, "absen_ganti"); assert "Tercatat sakit" in await g.inner_text("#app, body")
            await g.click(".sticky-act button"); await g.wait_for_timeout(500); assert await g.evaluate("!!__mqS.data.absenHalaqah['h2_2026-12-16_Dhuha']||Object.keys(__mqS.data.absenHalaqah).some(k=>k.includes('2026-12-16')&&k.includes('h2'))"), "absen pengganti tidak tersimpan"
            await buka("tahfidz", {"ganti": "h2"}, "tahfidz_ganti"); await buka("izinGuru", {}, "izin_guru")
            # pimpinan
            await g.evaluate("(()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K));Object.keys(d.absenHalaqah).forEach(k=>k.includes('2026-12-16')&&delete d.absenHalaqah[k]);localStorage.setItem(K,JSON.stringify(d))})()")
            await masuk("syamsul"); await muat(); t = await g.inner_text(".tg-kartu"); print(nama, "tugas mudir:", [x for x in t.split("\n") if "alpa" in x or "pengganti" in x])
            for s, a, f in [("alpaBeruntun", {}, "alpa"), ("rekapIzinGuru", {}, "rekap_izin"), ("kesantrian", {"pondok": "all"}, "kesantrian"), ("kesehatan", {}, "kesehatan"), ("prestasi", {}, "prestasi"), ("santri", {"sid": sid, "tab": "catatan"}, "santri")]: (await buka(s, a, f), f == 'alpa' and print(nama, 'alpa:', (await g.inner_text('.scr'))[:120].replace(chr(10), ' | ')))
            await g.evaluate("__nav.go('kesehatan',{})"); await g.wait_for_timeout(500); await g.click(".cs-br"); await g.wait_for_timeout(500); await foto("form_sehat")
            await g.get_by_text("Sudah sembuh", exact=True).last.click(); await g.wait_for_timeout(500); assert await g.evaluate("__mqS.data.kesehatan.k1.sembuh") == "2026-12-16"
            await g.evaluate("__nav.go('prestasi',{})"); await g.wait_for_timeout(500); await g.click(".cs-br"); await g.wait_for_timeout(500); await foto("form_prestasi")
            await g.evaluate("__nav.home()"); await g.wait_for_timeout(400); await buka("raporView", {"sid": sid}, "rapor")
            w4 = await g.evaluate("(()=>{const f=[...document.querySelectorAll('.rp-p4')][0];return f?f.innerText.includes('Prestasi semester ini'):null})()"); print(nama, "prestasi di rapor:", w4)
            # wali
            await g.evaluate(f"localStorage.setItem('mk_user',JSON.stringify({{kind:'wali',id:{sid!r}}}))"); await g.goto("about:blank"); await g.goto(URL); await g.wait_for_timeout(3400)
            await buka("waliIzin", {}, "wali_izin"); await g.evaluate("__nav.home()"); await g.evaluate("[...document.querySelectorAll(\"button\")].filter(b=>b.offsetParent&&b.innerText.trim()===\"Ananda\").pop().click()"); await g.wait_for_timeout(700); await foto("wali_ananda")
            await c.close()
        await b.close(); print("ERR", errs)
if __name__ == "__main__": asyncio.run(main())
