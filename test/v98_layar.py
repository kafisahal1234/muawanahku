# v9.8 Hari Ini (pimpinan), Urungkan, Penyimpanan HP → test/out/v98/ (data contoh; server dist :8765)
import asyncio, json, re
from _jalur import OUT
from playwright.async_api import async_playwright
from catatan_layar import BUAT, URL
D = OUT / "v98"; D.mkdir(exist_ok=True)
async def lebar(b, errs, nama, w, h, tema):
    c = await b.new_context(viewport={"width": w, "height": h}); g = await c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
    await g.route("**/manifest.webmanifest*", lambda r: r.abort()); await g.clock.set_fixed_time("2026-12-16T09:10:00+07:00"); await g.goto(URL); await g.wait_for_timeout(400)
    async def masuk(u, s=None):
        await g.evaluate(f"localStorage.setItem('mq:adzan','0');localStorage.setItem('mk_tema','{tema}');localStorage.removeItem('mk_user')"); await g.goto("about:blank"); await g.goto(URL + "#masuk"); await g.wait_for_timeout(500)
        await g.fill("input[autocomplete=username]", u); await g.fill("input[type=password]", s or u + "-uji"); await g.click("button[type=submit]"); await g.wait_for_timeout(900); return await g.evaluate("JSON.parse(localStorage.getItem('mk_user')).id")
    async def muat(): await g.reload(); await g.wait_for_timeout(3400)
    async def foto(f): await g.screenshot(path=str(D / f"{nama}_{f}.png")); lu = await g.evaluate("document.documentElement.scrollWidth-innerWidth"); print(nama, f, "LUBER" if lu > 0 else "ok"); lu > 0 and errs.append("luber " + f)
    id = {u: await masuk(u) for u in ["ugi", "habib", "yudistira"]}
    await g.evaluate(f"window.__guru={json.dumps([id['ugi'], id['habib'], id['yudistira']])}"); await g.evaluate(BUAT)
    # urungkan: absen baru dihapus lagi, absen yang diubah kembali ke isi lama
    await masuk("ugi"); await muat(); K = "JSON.stringify(Object.entries(__mqS.data.absenHalaqah).filter(([k])=>k.includes('2026-12-16')))"
    awal = await g.evaluate(K); await g.evaluate("__nav.go('absenHalaqah',{sesi:'Dhuha'})"); await g.wait_for_timeout(500); await g.click(".sticky-act button"); await g.wait_for_timeout(400)
    isi = await g.evaluate(K); assert isi != awal; await foto("urungkan"); await g.click(".t-urung"); await g.wait_for_timeout(500); assert await g.evaluate(K) == awal, "absen baru tidak terurungkan"
    await g.wait_for_timeout(1000)
    log = await g.evaluate("Object.values(__mqS.data.log).filter(x=>(x.ket||'').startsWith('Diurungkan')).length"); assert log, "Urungkan tidak tercatat di riwayat"
    await g.evaluate("__nav.home()"); await g.wait_for_timeout(500); await g.evaluate("__nav.go('absenHalaqah',{sesi:'Dhuha'})"); await g.wait_for_timeout(500); await g.click(".sticky-act button"); await g.wait_for_timeout(300); assert await g.locator(".t-urung").count(); await g.wait_for_timeout(6800); assert not await g.locator(".t-urung").count(), "tombol Urungkan tidak hilang"
    # Hari Ini
    for u, s in [("syamsul", None), ("hidayat", None)] + ([("admin123", "contoh123")] if nama == "hp" else []):
        await masuk(u, s); await muat()
        if u == "syamsul": await g.evaluate("document.querySelector('.tg-hari').scrollIntoView({block:'center'})"); await foto("beranda"); await g.click(".tg-hari")
        else: await g.evaluate("__nav.go('hariIni')")
        await g.wait_for_timeout(600); await foto("hari_" + u); print(nama, u, " | ".join((await g.inner_text(".hin")).split("\n"))[:900])
        if nama == "hp":
            n = await g.locator(".hi-l button").count()
            for i in range(n):
                await g.locator(".hi-l button").nth(i).click(); await g.wait_for_timeout(350); j = re.sub(r"\s+", " ", await g.inner_text(".sub-h, .scr"))[:50]; print("  →", j); assert not await g.locator(".hin").count(), "baris tidak membuka apa pun"
                await g.evaluate("__nav.back()"); await g.wait_for_timeout(350)
    if nama == "gelap": # malam: kelas dan mutaba'ah sudah lewat jamnya
        await g.clock.set_fixed_time("2026-12-16T21:00:00+07:00"); await masuk("syamsul"); await muat(); await g.evaluate("__nav.go('hariIni')"); await g.wait_for_timeout(600); await foto("hari_malam"); print(nama, " | ".join((await g.inner_text(".hin")).split("\n")))
        await g.evaluate("(()=>{const a=performance.now.bind(performance);let n=0;performance.now=()=>a()+(n++?4000:0);__nav.go('bantuan');})()"); await g.wait_for_timeout(500); assert await g.evaluate("(localStorage.getItem('mq:galat-lokal')||'').includes('Layar lambat dibuka: bantuan')"), "layar lambat tidak tercatat"
    # Penyimpanan HP
    await g.evaluate("(async()=>{const c=await caches.open('mk-gambar-v1');await c.put('/uji.jpg',new Response(new Blob([new Uint8Array(3e6)])));const d=await caches.open('mk-v18');await d.put('/kitab/uji.json',new Response('x'.repeat(2e6)));await d.put('/app.uji.js',new Response('inti'))})()")
    await g.evaluate("__nav.go('penyimpanan')"); await g.wait_for_timeout(900); await foto("simpan"); print(nama, " | ".join((await g.inner_text(".ph-l")).split("\n")))
    await g.get_by_text("Kosongkan semua", exact=True).click(); await g.wait_for_timeout(300); await foto("simpan_tanya"); await g.get_by_role("button", name="Hapus", exact=True).last.click(); await g.wait_for_timeout(900)
    r = await g.evaluate("(async()=>[!!await caches.match('/uji.jpg'),!!await caches.match('/kitab/uji.json'),!!await caches.match('/app.uji.js')])()"); assert r == [False, False, True], r; await foto("simpan_kosong"); await c.close()
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        r = await asyncio.gather(*[lebar(b, errs, *x) for x in [("hp", 390, 844, "terang"), ("gelap", 360, 740, "gelap"), ("pc", 1280, 860, "terang")]], return_exceptions=True)
        errs += [repr(x)[:600] for x in r if isinstance(x, Exception)]; await b.close()
    print("ERR", errs)
if __name__ == "__main__": asyncio.run(main())
