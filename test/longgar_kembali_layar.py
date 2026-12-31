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
    sid = await g.evaluate(f"()=>{{localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');const d=JSON.parse(localStorage.getItem('{K}'));const u=Object.entries(d.santriEdit).filter(x=>x[1].asrama==='a2'&&x[1].halaqah).slice(0,3).map(x=>x[0]);d.kalender={{setelan:{{mulaiPakai:'2026-12-01',genapMulai:'2027-01-04'}}}};d.izin=Object.fromEntries(u.map((s,i)=>['i'+i,{{santri:s,jenis:'Perpulangan',sebab:'biasa',alasan:'Acara keluarga',keluar:'2027-01-11T09:00:00.000Z',kembali:'2027-01-13T10:00:00.000Z',status:'aktif',oleh:'yudistira',ts:Date.parse('2027-01-11T08:00:00Z')}}]));localStorage.setItem('{K}',JSON.stringify(d));return u}}")
    izin = lambda: g.evaluate(f"JSON.parse(localStorage.getItem('{K}')).izin")
    async def akun(o, layar, p={}):
        await g.evaluate("o=>localStorage.setItem('mk_user',JSON.stringify(o))", o); await g.goto(URL); await g.wait_for_timeout(2000); await g.evaluate("([l,p])=>__nav.go(l,p)", [layar, p]); await g.wait_for_timeout(500); return await g.locator(".scr").last.inner_text()
    lembar = lambda: g.locator(".sheet").last
    async def buka(k=0):
        await g.locator("button", has_text="Catat").filter(has_not_text="Kembali").nth(k).click(); await g.wait_for_timeout(350); return await lembar().inner_text()
    async def pilih(t): await lembar().locator(".ck-op button", has_text=t).click(); await g.wait_for_timeout(150)
    simpan = lambda t="Simpan": lembar().locator("button.btn", has_text=t); surat = lambda s, d: [i for i in d.values() if i["santri"] == s][0]
    async def klik(t="Simpan"): await simpan(t).click(); await g.wait_for_timeout(600)
    kes, mus, wali = {"kind": "staff", "id": "yudistira"}, {"kind": "staff", "id": "ugi"}, {"kind": "wali", "id": sid[0]}
    await jam(-4); t = await akun(kes, "catatKembali"); t = await buka(); cek("Terlambat" not in t and "Sudah kembali" in t and "Tambah waktu" in t, n + " sebelum batas: tanpa pilihan Terlambat"); await lembar().locator("button[aria-label*=utup]").first.click()
    await jam(JAM - 9); t = await akun(kes, "catatKembali"); cek(t.count("Belum dicatat kembali") == 3 and "Terlambat" not in t, f"{n} lewat {JAM - 9} jam: belum dicatat, bukan terlambat"); await foto("daftar")
    # tepat waktu: tinggal simpan
    t = await buka(); cek("13 Jan · 17.00" in t and await simpan().is_enabled(), n + " Tepat waktu langsung bisa disimpan"); await foto("tepat"); await klik(); s = [i for i in (await izin()).values() if i["status"] == "kembali"]; cek(len(s) == 1 and s[0]["telat"] is False and s[0]["kembaliAktual"].startswith("2027-01-13T10:00"), n + " tercatat tepat waktu")
    # terlambat: jam semalam, dicatat besoknya
    await buka(); await pilih("Terlambat"); cek(await simpan().is_disabled(), n + " Terlambat meminta jam tiba"); j = lembar().locator("input[type=datetime-local]"); await j.fill("2027-01-13T16:00"); cek("Pilih Tepat waktu" in await lembar().inner_text() and await simpan().is_disabled(), n + " jam sebelum batas ditolak")
    await j.fill("2027-01-13T20:00"); await foto("telat"); await klik(); s = [i for i in (await izin()).values() if i["status"] == "kembali" and i["telat"]]; cek(len(s) == 1 and s[0]["kembaliAktual"].startswith("2027-01-13T13:00"), n + " tercatat terlambat pukul 20.00 semalam")
    sisa = [i["santri"] for i in (await izin()).values() if i["status"] == "aktif"][0]
    t = await akun(mus, "izinCatatan"); cek("Belum dicatat kembali" in t and "Lewat batas" not in t, n + " Asrama: belum dicatat"); t = await akun({**wali, "id": sisa}, "waliIzin"); cek("menunggu dicatat pondok" in t and "Terlambat" not in t, n + " orang tua: tidak tertulis terlambat"); await foto("wali")
    # tambah waktu dari halaman surat
    iid = [k for k, i in (await izin()).items() if i["santri"] == sisa][0]; await akun(kes, "izinView", {"id": iid}); await g.locator("button", has_text="Catat kembali atau tambah waktu").click(); await g.wait_for_timeout(500)
    await pilih("Tambah waktu"); await lembar().locator(".ck-chip button", has_text="+2 hari").click(); cek(await simpan("Tambah waktu").is_disabled(), n + " Tambah waktu meminta alasan"); await lembar().locator("input[maxlength]").fill("kakek ananda wafat"); await foto("tambah"); await klik("Tambah waktu")
    s = surat(sisa, await izin()); t = await g.locator(".scr").last.inner_text(); cek(s["status"] == "aktif" and s["kembali"].startswith("2027-01-15T10:00") and s["perpanjang"][0]["dari"].startswith("2027-01-13T10:00") and "15 Jan · 17.00" in t and "/I/2027" in t and "Semula 13 Jan" in t and "kakek" in t, n + " surat ikut berubah"); await foto("surat")
    await g.evaluate("i=>__nav.go('surat',{jenis:'izin',id:i})", iid); await g.wait_for_timeout(900); t = await g.frame_locator("iframe[title='Pratinjau surat']").locator("body").inner_text(); cek("15 Januari 2027" in t and "waktu ditambah" in t.lower(), n + " surat cetak ikut berubah")
    t = await akun({**wali, "id": sisa}, "waliIzin"); cek("Kembali 15 Jan" in t and "Terlambat" not in t and "menunggu" not in t, n + " orang tua melihat batas baru")
    # lewat kelonggaran: baru terlambat, dan masih bisa dibetulkan menjadi tepat waktu
    await jam(48 + JAM + 1); t = await akun({**wali, "id": sisa}, "waliIzin"); cek("Terlambat" in t, f"{n} lewat {JAM + 1} jam: terlambat"); await akun(kes, "catatKembali"); await buka(); await pilih("Tepat waktu"); await klik()
    s = surat(sisa, await izin()); cek(s["telat"] is False and s["status"] == "kembali" and s["kembaliAktual"].startswith("2027-01-15T10:00"), n + " dicatat sesudah kelonggaran: masih bisa tepat waktu")
    cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " tidak bergeser"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); await asyncio.gather(*[satu(b, *x) for x in [("hp", 390, 844, "terang"), ("hp_gelap", 340, 700, "gelap"), ("pc", 1280, 860, "terang")]]); await b.close()
    print("LONGGAR SALAH", len(SALAH), SALAH)
asyncio.run(main())
