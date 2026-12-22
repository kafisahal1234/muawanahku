# v8.97 Pantau Hafalan, jenis kesalahan, piagam → test/out/pantau/  (data contoh; perlu dist sudah dibangun)
import asyncio, json, re, sys
from _jalur import OUT
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"  # server: python3 -m http.server 8765 -d dist
D = OUT / "pantau"; D.mkdir(exist_ok=True)
HQ = {h["guru"]: h["id"] for h in json.loads(re.search(r'"halaqah": (\[.*?\])', (OUT.parents[1] / "src" / "data.js").read_text()).group(1))}
BUAT = """()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}');d.setoran={};d.absenHalaqah={};
d.kalender={...(d.kalender||{}),setelan:{...((d.kalender||{}).setelan||{}),mulaiPakai:'2026-10-05'}};
const hq='%s',sl=Object.entries(d.santriEdit).filter(([k,v])=>v.halaqah===hq).map(([k])=>k);let n=0;const Z=t=>new Date(t).toISOString().slice(0,10);
const hari=[];for(let t=Date.parse('2026-10-26T12:00:00Z');t<Date.parse('2026-12-17T00:00:00Z');t+=864e5){const w=new Date(t).getUTCDay();if(w>0&&w<6)hari.push([Z(t),t]);}
sl.forEach((s,i)=>{hari.forEach(([t,ts],j)=>{const alpa=i===1&&t>='2026-12-14';['Shubuh','Dhuha','Malam'].forEach(se=>{const k=hq+'_'+t+'_'+se;(d.absenHalaqah[k]=d.absenHalaqah[k]||{halaqah:hq,tanggal:t,sesi:se,status:{},ts}).status[s]=alpa?'A':'H';});
 if(alpa)return;d.setoran['m'+n++]={santri:s,jenis:'murojaah',tanggal:t,sesi:'Dhuha',juz:30,halDari:1,halSampai:5,salah:i%%3?2:0,...(i%%3?{salahJenis:['tajwid',...(i%%2?['ragu']:[])]}:{}),nilai:94,lulus:true,guru:'x',ts};});});
localStorage.setItem(K,JSON.stringify(d));return sl.length}"""
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for nama, w, h, tema in [("hp", 390, 844, "terang"), ("hp_gelap", 390, 844, "gelap"), ("pc", 1280, 860, "terang")]:
            c = await b.new_context(viewport={"width": w, "height": h}); g = await c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
            await g.clock.set_fixed_time("2026-12-16T09:10:00+07:00"); await g.goto(URL); await g.wait_for_timeout(500)
            akun = sys.argv[1] if len(sys.argv) > 1 else "ugi"
            await g.evaluate(f"localStorage.setItem('mq:adzan','0');localStorage.setItem('mk_tema','{tema}')")
            await g.fill("input[autocomplete=username]", akun); await g.fill("input[type=password]", akun + "-uji"); await g.click("button[type=submit]"); await g.wait_for_timeout(500)
            uid = await g.evaluate("JSON.parse(localStorage.getItem('mk_user')).id")
            hq = HQ[uid]
            print("hq", hq, "santri", await g.evaluate(BUAT % hq)); await g.reload(); await g.wait_for_timeout(3600)
            async def buka(s, par, f, tunggu=500):
                await g.evaluate(f"__nav.go({s!r},{json.dumps(par)})"); await g.wait_for_timeout(tunggu); await g.screenshot(path=str(D / f"{nama}_{f}.png"))
                lu = await g.evaluate("document.documentElement.scrollWidth-innerWidth"); print(nama, f, "luber" if lu > 0 else "ok")
            for t in ["tertinggal", "ulang", "rencana"]: await buka("pantauHafalan", {"hid": hq, "tab": t}, t, 900)
            sid = await g.evaluate(f"Object.keys(__mqS.data.santriEdit).find(k=>__mqS.data.santriEdit[k].halaqah==={hq!r})")
            await buka("rencanaIsi", {"sid": sid}, "rencana_isi"); await buka("santri", {"sid": sid}, "santri"); await buka("ziyadah", {"sid": sid}, "ziyadah")
            await g.evaluate(f"__mqS.data.setoran={{...__mqS.data.setoran,t1:{{id:'t1',santri:{sid!r},jenis:'tasmi',tanggal:'2026-12-15',juz:30,salah:2,nilai:94,lulus:true,penguji:'Kaafi',guru:{uid!r},ts:Date.now()}}}}")
            await buka("piagam", {"sid": sid, "juz": 30}, "piagam", 1500); await c.close()
        await b.close(); print("ERR", errs)
asyncio.run(main())
