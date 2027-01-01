# v9.48 Pantauan Aplikasi (Admin): Pengguna, Galat, Biaya + pencatatan pemakaian → test/out/pantauan_app/ (data contoh; server dist :8765)
import asyncio, json
from _jalur import OUT
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
D = OUT / "pantauan_app"; D.mkdir(exist_ok=True)
ISI = """()=>{const st=Object.keys(__mqS.data.staffEdit||{}).slice(0,9),wl=Object.keys(__mqS.data.santriEdit||{}).slice(0,40),t=new Date('2027-01-19T09:10:00+07:00').getTime(),l={},h=[];let r=7;const a=()=>(r=(r*16807)%2147483647)/2147483647;
[...st.map(x=>[x,'staff']),...wl.map(x=>['w_'+x,'wali']),...Array.from({length:12},(_,i)=>['t_tm'+i,'tamu'])].forEach(([p,j],k)=>{['2026-12','2027-01'].forEach(b=>{const o={pelaku:p,jenis:j,bln:b,ts:t,h:{},mn:{quran:5,waliRekap:j==='wali'?9:0,absenHalaqah:j==='staff'?20:0,laporan:3}};if(!o.mn.waliRekap)delete o.mn.waliRekap;if(!o.mn.absenHalaqah)delete o.mn.absenHalaqah;
for(let d=b==='2026-12'?23:1;d<=(b==='2026-12'?31:19);d++)if(a()<.45)o.h[String(d).padStart(2,'0')]={d:Math.round(a()*1500)+20,b:1+Math.round(a()*3)};if(j!=='tamu'&&k%2){o.tanya=k;o.ai={'gemini-3.6-flash':{n:k*2,i:k*9000,o:k*1200},'gemini-3.5-flash-lite':{n:3,i:3000,o:900}}}if(Object.keys(o.h).length)l[p+'_'+b]=o})});
st.slice(0,3).forEach((p,i)=>h.push({id:'a'+i,pelaku:p,jenis:'staff',on:true,sejak:t-i*6e5,ts:t-6e4}));wl.slice(0,5).forEach((p,i)=>h.push({id:'b'+i,pelaku:'w_'+p,jenis:'wali',on:i!==4,sejak:t-i*3e5,ts:t-(i===3?9e5:3e4)}));h.push({id:'tm1',pelaku:'',jenis:'tamu',on:true,sejak:t,ts:t});
localStorage.setItem('mq:pakai-lokal',JSON.stringify(l));localStorage.setItem('mq:hadir-lokal',JSON.stringify(h));
const hr={};for(let d=1;d<=19;d++)hr[String(d).padStart(2,'0')]={r:Math.round(18000+a()*46000),w:3000,d:200};localStorage.setItem('mq:biaya-lokal',JSON.stringify([{id:'2027-01',izin:'ok',hari:hr,simpan:{db:41e6,berkas:910e6},tagihan:{biaya:124500,batas:150000,uang:'IDR',ts:t-36e5},ts:t},{id:'2026-12',izin:'ok',hari:{'23':{r:9000,w:800,d:10}},ts:t}]));
localStorage.setItem('mq:galat-lokal',JSON.stringify([{id:'x1_h1',pesan:"Cannot read properties of null (reading 'nama')",lokasi:'app.js:1',stack:'',layar:'rapor',versi:'v9.48',jenis:'staff',akun:st[0],hp:'Android · Chrome · Layar Utama',n:3,pertama:t-9e6,ts:t-4e5}]))}"""
async def lebar(b, errs, nama, w, h, tema):
    c = await b.new_context(viewport={"width": w, "height": h}); g = await c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
    await g.route("**/manifest.webmanifest*", lambda r: r.abort()); await g.clock.install(time="2027-01-19T09:10:00+07:00"); await g.goto(URL + "#masuk"); await g.wait_for_timeout(500)
    async def lewat(ms): await g.clock.run_for(ms); await g.wait_for_timeout(150)
    async def masuk(u, s):
        await g.evaluate(f"localStorage.setItem('mq:adzan','0');localStorage.setItem('mk_tema','{tema}');localStorage.removeItem('mk_user')"); await g.goto("about:blank"); await g.goto(URL + "#masuk"); await lewat(600)
        await g.fill("input[autocomplete=username]", u); await g.fill("input[type=password]", s); await g.click("button[type=submit]"); await lewat(1500)
    async def foto(f): await g.screenshot(path=str(D / f"{nama}_{f}.png"), full_page=True); lu = await g.evaluate("document.documentElement.scrollWidth-innerWidth"); lu > 0 and errs.append(f"luber {nama} {f}")
    # pencatatan: buka, 60 detik dipakai, 10 menit tanpa sentuhan, menu
    await masuk("ugi", "ugi-uji"); await g.evaluate("localStorage.removeItem('mq:pakai-lokal');localStorage.removeItem('mq:pakai-antre')"); await g.reload(); await lewat(6000)
    await g.evaluate("__nav.go('quran')"); await g.evaluate("window.dispatchEvent(new Event('scroll'))"); await lewat(60000); q = "JSON.stringify([Object.values(JSON.parse(localStorage.getItem('mq:pakai-antre')||'{}')),Object.values(JSON.parse(localStorage.getItem('mq:pakai-lokal')||'{}')),JSON.parse(localStorage.getItem('mq:hadir-lokal')||'[]')])"
    satu = json.loads(await g.evaluate(q)); await lewat(1200000); dua = json.loads(await g.evaluate(q)); print(nama, json.dumps(satu)[:500]); print(nama, json.dumps(dua)[:400])
    x = dua[1][0]; v = x["h"]["19"]; assert 280 <= v["d"] <= 400 and v["b"] == 1 and x["mn"]["quran"] == 1, x; assert dua[2][0]["on"] is False and not dua[0], dua
    assert satu[2][0]["on"] is True and satu[2][0]["jenis"] == "staff"
    # layar
    await masuk("admin123", "contoh123"); await g.reload(); await lewat(3500); await g.clock.set_system_time("2027-01-19T09:10:00+07:00"); await g.evaluate(ISI); await g.evaluate("__nav.go('pantauanAplikasi')"); await lewat(900); await foto("pengguna")
    t = await g.inner_text(".ap"); print(nama, " | ".join(t.split("\n"))[:700]); assert await g.inner_text(".ap-kini .ap-org b") == "7", "aktif sekarang"
    for r in ["Hari ini", "30 hari", "3 bulan", "7 hari"]: await g.get_by_role("button", name=r, exact=True).click(); await lewat(400); await foto("p_" + r.replace(" ", ""))
    for i, k in enumerate(["ustadz", "wali", "tamu"]):
        await g.locator(".ap-kl button").nth(i).click(); await lewat(500); await foto("k_" + k)
        if k == "wali": await g.locator(".seg button", has_text="Belum").click(); await lewat(300); await foto("k_wali_belum")
        await g.evaluate("__nav.back()"); await lewat(400)
    await g.locator(".ap-ke").first.click(); await lewat(400); await foto("menu"); await g.evaluate("__nav.back()"); await lewat(400)
    # Pengguna, Galat, dan Biaya baris sendiri di Pantauan & Riwayat; tautan notifikasi lama tetap membuka layar yang benar
    await g.evaluate("__nav.go('pantau')"); await lewat(500); await foto("daftar"); r = await g.evaluate("[...document.querySelectorAll('.scr .menu-row .mr-t')].map(x=>x.childNodes[0].textContent.trim())"); assert r == ["Pengguna", "Galat", "Biaya", "Riwayat perubahan", "Laporan konten"], r
    for x in r: await g.locator(".scr .menu-row", has_text=x).first.click(); await lewat(500); j = await g.inner_text(".sub-h h1"); assert j.lower() == x.lower(), (x, j); await foto("b_" + x.split()[0].lower()); await g.evaluate("__nav.back()"); await lewat(400)
    for k, x in [("galat", "Galat"), ("biaya", "Biaya")]: await g.evaluate(f"__nav.go('pantauanAplikasi',{{tab:'{k}'}})"); await lewat(500); assert await g.inner_text(".sub-h h1") == x; 
    await g.get_by_role("button", name="Desember 2026").click(); await lewat(300); await foto("biaya_lalu")
    await g.evaluate("localStorage.removeItem('mq:biaya-lokal');__nav.back()"); await lewat(400); await g.evaluate("__nav.go('pantauBiaya')"); await lewat(600); await foto("biaya_kosong"); await c.close()
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); r = await asyncio.gather(*[lebar(b, errs, *x) for x in [("hp", 390, 844, "terang"), ("gelap", 360, 740, "gelap"), ("pc", 1280, 860, "terang")]], return_exceptions=True)
        errs += [repr(x)[:700] for x in r if isinstance(x, Exception)]; await b.close()
    print("ERR", errs)
if __name__ == "__main__": asyncio.run(main())
