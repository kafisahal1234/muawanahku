# Kelonggaran mencatat santri kembali: belum dicatat, bukan terlambat; yang dinilai jam tiba, bukan jam menekan. Harus "LONGGAR SALAH 0".
# Server dist :8765, data contoh → test/out/longgar_*.png
import asyncio, re, pathlib
from datetime import datetime, timedelta
from playwright.async_api import async_playwright
from _jalur import OUT, ROOT
URL = "http://localhost:8765/index.html"; SALAH = []; K = "muawanahku_demo_v1"
JAM = int(re.search(r"LONGGAR_KEMBALI = (\d+) \* 36e5", (ROOT / "src/logic.js").read_text()).group(1)); BATAS = datetime(2027, 1, 13, 17)
def cek(ok, apa):
    print("ok   " if ok else "SALAH", apa)
    if not ok: SALAH.append(apa)
async def satu(b, n, w, h, tema):
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", timezone_id="Asia/Jakarta"); g = await c.new_page(); g.on("pageerror", lambda e: cek(False, n + " galat " + str(e)[:200])); await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort())
    jam = lambda lewat: g.clock.set_fixed_time((BATAS + timedelta(hours=lewat)).strftime("%Y-%m-%dT%H:%M:00+07:00")); foto = lambda f: g.screenshot(path=str(OUT / f"longgar_{n}_{f}.png"))
    await jam(-5); await g.goto(URL); await g.wait_for_timeout(500)
    sid = await g.evaluate(f"()=>{{localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');const d=JSON.parse(localStorage.getItem('{K}'));const u=Object.entries(d.santriEdit).filter(x=>x[1].asrama==='a2'&&x[1].halaqah).slice(0,3).map(x=>x[0]);d.kalender={{setelan:{{mulaiPakai:'2026-12-01',genapMulai:'2027-01-04'}}}};d.izin=Object.fromEntries(u.map((s,i)=>['i'+i,{{santri:s,jenis:'Perpulangan',sebab:'biasa',alasan:'Acara keluarga',keluar:'2027-01-11T09:00:00.000Z',kembali:'2027-01-13T10:00:00.000Z',status:'aktif',oleh:'yudistira',ts:1}}]));localStorage.setItem('{K}',JSON.stringify(d));return u}}")
    izin = lambda: g.evaluate(f"JSON.parse(localStorage.getItem('{K}')).izin")
    async def akun(o, layar, p={}):
        await g.evaluate("o=>localStorage.setItem('mk_user',JSON.stringify(o))", o); await g.goto(URL); await g.wait_for_timeout(2000); await g.evaluate("([l,p])=>__nav.go(l,p)", [layar, p]); await g.wait_for_timeout(500); return await g.locator(".scr").last.inner_text()
    async def catat(ubah=None, tepat=False, jepret=None):
        await g.locator("button", has_text="Sudah kembali").first.click(); await g.wait_for_timeout(300); l = g.locator(".sheet").last; j = l.locator("input[type=datetime-local]"); awal = await j.input_value(); teks = await l.inner_text()
        if ubah: await j.fill(ubah)
        if tepat: await l.locator("button", has_text="Tiba tepat waktu").click()
        if jepret: await foto(jepret)
        await l.locator("button", has_text="Catat sudah kembali").click(); await g.wait_for_timeout(500); return awal, teks
    kes, mus, wali = {"kind": "staff", "id": "yudistira"}, {"kind": "staff", "id": "ugi"}, {"kind": "wali", "id": sid[0]}
    await jam(JAM - 1); t = await akun(kes, "catatKembali"); cek(t.count("belum dicatat") == 3 and "terlambat" not in t.lower(), f"{n} lewat {JAM - 1} jam: belum dicatat, bukan terlambat"); await foto("daftar")
    awal, teks = await catat(jepret="catat"); iz = await izin(); s = [i for i in iz.values() if i["status"] == "kembali"]; cek(awal == "2027-01-13T17:00" and "Tepat waktu" in teks and len(s) == 1 and s[0]["telat"] is False and s[0]["kembaliAktual"].startswith("2027-01-13T10:00"), f"{n} baru dicatat kemudian: tepat waktu {awal}")
    await catat(ubah="2027-01-13T19:30"); s = [i for i in (await izin()).values() if i["status"] == "kembali"]; cek(sum(i["telat"] for i in s) == 1, n + " memang datang terlambat: tetap tercatat terlambat")
    sisa = [i["santri"] for i in (await izin()).values() if i["status"] == "aktif"][0]
    t = await akun(mus, "izinCatatan"); cek("Belum dicatat kembali" in t and "Lewat batas" not in t, n + " Asrama: belum dicatat"); t = await akun({**wali, "id": sisa}, "waliIzin"); cek("menunggu dicatat pondok" in t and "Terlambat" not in t, n + " orang tua: tidak tertulis terlambat"); await foto("wali")
    await jam(JAM + 1); t = await akun({**wali, "id": sisa}, "waliIzin"); cek("Terlambat" in t, f"{n} lewat {JAM + 1} jam: terlambat"); await akun(kes, "catatKembali")
    awal, teks = await catat(tepat=True); s = [i for i in (await izin()).values() if i["santri"] == sisa]; cek("terlambat" in teks and s[0]["telat"] is False and s[0]["status"] == "kembali", n + " dicatat sesudah kelonggaran: jam tiba masih bisa dibetulkan")
    cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " tidak bergeser"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); await asyncio.gather(*[satu(b, *x) for x in [("hp", 390, 844, "terang"), ("hp_gelap", 340, 700, "gelap"), ("pc", 1280, 860, "terang")]]); await b.close()
    print("LONGGAR SALAH", len(SALAH), SALAH)
asyncio.run(main())
