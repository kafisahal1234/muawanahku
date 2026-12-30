# v24.7: judul kitab diapit garis tanpa bingkai, bilah alat kitab tidak menutupi tulisan, tombol kembali kiri bawah satu langkah,
# suara Games Islami (musik diam di sela kalimat, rekaman terlambat tidak menyusul), bekal tanpa internet. Harus "BACA SALAH 0". Server dist :8765 → test/out/baca/
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
O = OUT / "baca"; O.mkdir(parents=True, exist_ok=True); URL = "http://localhost:8765/index.html"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def masuk(b, w, h, tema="terang", awal=""):
    hp = w < 1100; c = await b.new_context(viewport={"width": w, "height": h}, has_touch=hp, is_mobile=hp)
    await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');" + awal); pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, f"{w} galat {str(e)[:200]}"))
    await pg.goto(URL); await pg.wait_for_selector("input[autocomplete=username]"); await pg.fill("input[autocomplete=username]", "syamsul"); await pg.fill("input[type=password]", "syamsul-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(3500); return c, pg
async def baca(b, w, h, tema):
    c, pg = await masuk(b, w, h, tema); n = f"{w}_{tema}"
    for k, hal in [("fathulqarib", 3), ("fathulqarib", 0), ("riyadh", 5), ("r-bajuri", 40)]:
        await pg.evaluate(f"__nav.go('maktabahBaca',{{k:'{k}',n:{hal}}})"); await pg.wait_for_selector(".mk-hal:not(.mk-kr)", timeout=20000); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("""(()=>{const b=document.querySelector('.mk-bilah').getBoundingClientRect(),j=[...document.querySelectorAll('.mk-hal-jd,.mk-hal-pita')].map(e=>getComputedStyle(e)),
          apung=[...document.querySelectorAll('.mk-baca *')].filter(e=>getComputedStyle(e).position==='fixed'&&!e.matches('.mk-bilah')&&e.offsetHeight).map(e=>e.className);
          return {bawah:Math.round(innerHeight-b.bottom),t:Math.round(b.height),judul:j.length,garis:j.every(s=>s.backgroundImage.includes('gradient')&&s.borderTopWidth==='0px'),apung,kmb:document.querySelectorAll('.kbw:not(.sembunyi)').length,geser:document.documentElement.scrollWidth-innerWidth}})()""")
        cek(r["bawah"] == 0 and r["t"] <= 60, f"{n} {k} bilah {r}"); cek(r["garis"], f"{n} {k} judul {r}"); cek(not r["apung"], f"{n} {k} masih ada tombol melayang {r['apung']}"); cek(r["kmb"] == 0, f"{n} {k} tombol kembali dobel"); cek(r["geser"] <= 0, f"{n} {k} meluber")
        await pg.screenshot(path=str(O / f"{n}_{k}{hal}.png"))
        await pg.locator(".mk-bilah [aria-label='Stabilo']").click(); await pg.wait_for_timeout(300); cek(await pg.locator(".mk-ab").count() == 1 and await pg.locator(".mk-bilah").count() == 0, f"{n} alat stabilo"); await pg.locator(".mk-ab-t.ok").click(); await pg.wait_for_timeout(200)
        await pg.locator(".mk-bilah [aria-label='Kembali ke layar sebelumnya']").click(); await pg.wait_for_timeout(600); cek(await pg.evaluate("__nav.depth") == 0, f"{n} kembali dari kitab")
    if w < 1100:
        await pg.evaluate("__nav.go('akunLainnya')"); await pg.wait_for_timeout(400); await pg.evaluate("__nav.go('penyimpanan')"); await pg.wait_for_timeout(1500); await pg.screenshot(path=str(O / f"{n}_kmb.png"))
        cek(await pg.locator(".kbw:not(.sembunyi)").count() == 1, f"{n} tombol kembali tidak tampil"); await pg.locator(".kbw").click(); await pg.wait_for_timeout(600); cek(await pg.evaluate("__nav.top.screen") == "akunLainnya", f"{n} kembali bukan satu langkah")
        await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(400); await pg.evaluate("__nav.go('quranHalaman',{s:2,a:6})"); await pg.wait_for_timeout(2500); await pg.screenshot(path=str(O / f"{n}_quran.png"))
        cek(await pg.locator(".mr-balik").is_visible(), f"{n} kembali di Al-Qur'an"); await pg.locator(".mr-balik").click(); await pg.wait_for_timeout(500); cek(await pg.evaluate("__nav.depth") == 0, f"{n} kembali dari Al-Qur'an")
    await c.close(); print("selesai", n)
async def suara(b):
    c, pg = await masuk(b, 390, 844); await pg.evaluate("__nav.go('kuis')"); await pg.wait_for_timeout(1500); await pg.mouse.click(195, 5); await pg.wait_for_timeout(3500)
    cek(await pg.evaluate("__kuisSuara.kerasMusik()") > 0.05, "musik tidak menyala")
    # tiga kalimat berurutan, rekaman kedua lambat 1,5 detik: musik tetap diam dari awal sampai akhir
    async def lambat(r): await asyncio.sleep(1.5); await r.continue_()
    ids = await pg.evaluate("__kuisSuara.muatKata().then(k=>Object.keys(k).filter(i=>!k[i].k&&k[i].d&&k[i].d<2.2).slice(5,8))"); await pg.route(f"**/kata/{ids[1]}.mp3*", lambat)
    await pg.evaluate("""ids=>{const K=__kuisSuara;window._r=[];window._t=setInterval(()=>_r.push([K.bicaraKini(),K.kerasMusik()]),60);window._ids=ids;K.uji(ids)}""", ids); await pg.wait_for_timeout(9500)
    r = await pg.evaluate("(clearInterval(_t),_r)"); i = [x for x, (a, _) in enumerate(r) if a]; cek(bool(i), "kalimat tidak dibacakan")
    if i: tengah = r[i[0] + 9:i[-1] + 1]; cek(max(v for _, v in tengah) < 0.03, f"musik menyala di sela kalimat {max(v for _, v in tengah):.3f}"); cek(await pg.evaluate("__kuisSuara.kerasMusik()") > 0.05, "musik tidak kembali")
    cek(await pg.evaluate("__kuisSuara.isi()") < 90, "terlalu banyak rekaman di memori"); await c.close(); print("selesai suara")
async def bekal(b):  # unduhan otomatis (mulai 10 detik sesudah dibuka) dimatikan dulu: di mesin lambat ia sudah berjalan, lalu mulai(5) langsung kembali
    c, pg = await masuk(b, 390, 844, awal="localStorage.setItem('mq:bekal','0');"); await pg.evaluate("navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>1)")
    await pg.evaluate("(async()=>{localStorage.removeItem('mq:bekal');for(let i=0;i<50&&!navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,200));await __bekal.mulai(5)})()"); s = await pg.evaluate("__bekal.periksa()")
    print("bekal", s); cek(s["total"] > 130 and s["selesai"] == s["total"], f"bekal belum lengkap {s}"); cek(not await pg.evaluate("__bekal.daftar().some(u=>/mp3|suara/.test(u))"), "murottal ikut terunduh")
    await c.set_offline(True); await pg.evaluate("__nav.go('maktabahBaca',{k:'r-jaziri',n:9})"); await pg.wait_for_timeout(5000); cek(await pg.locator(".mk-ar").count() > 0, "kitab besar tidak terbuka tanpa internet"); await c.close()
async def aman(x):
    try: await x
    except Exception as e: cek(False, f"{x.__name__}: {str(e)[:300]}")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        await asyncio.gather(*[aman(x) for x in (baca(b, 390, 844, "terang"), baca(b, 820, 1180, "gelap"), baca(b, 1366, 768, "terang"), suara(b), bekal(b))]); await b.close()
    print("BACA SALAH", len(SALAH))
asyncio.run(main())
