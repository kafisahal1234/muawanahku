# v25.4 formulir izin wali → WhatsApp Kesantrian pondoknya → pemeriksaan Kesantrian → surat izin. Harus "IZIN SALAH 0".
# Server dist :8765, data contoh; window.open diganti penampung, tidak ada pesan yang terkirim → test/out/izinwali_*.png
import asyncio, json
from urllib.parse import unquote
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/index.html"; SALAH = []; K = "muawanahku_demo_v1"; NO = {"29": "6281200000029", "21": "6281200000021"}
def cek(ok, apa):
    print("ok   " if ok else "SALAH", apa)
    if not ok: SALAH.append(apa)
async def satu(b, n, w, h, tema):
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", timezone_id="Asia/Jakarta"); g = await c.new_page(); g.on("pageerror", lambda e: cek(False, n + " galat " + str(e)[:200]))
    await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort()); await c.route("**://wa.me/**", lambda r: r.abort())
    await c.add_init_script("window.__wa=[];window.open=u=>{window.__wa.push(u);return null}")
    await g.clock.set_fixed_time("2027-01-07T10:00:00+07:00"); await g.goto(URL); await g.wait_for_timeout(600)
    foto = lambda f: g.screenshot(path=str(OUT / f"izinwali_{n}_{f}.png")); data = lambda k: g.evaluate(f"JSON.parse(localStorage.getItem('{K}')).{k}||{{}}")
    # nomor contoh: Kesantrian 29 dan 21 berbeda; satu santri tiap pondok
    sid = await g.evaluate(f"no=>{{localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');const d=JSON.parse(localStorage.getItem('{K}'));d.staffEdit.yudistira.hp=no['29'];d.staffEdit.izzudin.hp=no['21'];d.kalender={{setelan:{{mulaiPakai:'2026-12-01'}}}};localStorage.setItem('{K}',JSON.stringify(d));const e=Object.entries(d.santriEdit);return [e.find(x=>x[1].kelas==='8'&&x[1].asrama)[0],e.find(x=>x[1].kelas==='9A'&&x[1].asrama)[0]]}}", NO)
    async def akun(o):
        await g.evaluate("o=>localStorage.setItem('mk_user',JSON.stringify(o))", o); await g.goto(URL); await g.wait_for_timeout(2300)
    async def ajukan(jenis, sakit, isi, jepret=None):
        await g.evaluate("__nav.go('waliIzin')"); await g.wait_for_timeout(500); await g.locator("button", has_text="Ajukan izin").last.click(); await g.wait_for_timeout(400); l = g.locator(".sheet").last
        await l.locator("button", has_text=jenis).first.click()
        cek((await l.locator("button", has_text="Izin biasa").count() == 0) == (jenis == "Jenguk"), f"{n} {jenis}: pilihan Karena")
        if sakit: await l.locator("button", has_text="Sakit").first.click()
        cek(("Sakit apa" in await l.inner_text()) == sakit, f"{n} {jenis}: label isian"); await l.locator("textarea").fill(isi); waktu = [await x.input_value() for x in await l.locator("input[type=datetime-local]").all()]
        if jepret:
            await foto(jepret); await l.locator("button", has_text="Lihat isi pesan").click(); await g.wait_for_timeout(200); await l.locator(".aju-pesan").scroll_into_view_if_needed(); await foto(jepret + "_pesan"); cek("Assalamu'alaikum" in await l.locator(".aju-pesan").inner_text() and "*" not in await l.locator(".aju-pesan").inner_text(), f"{n} pratinjau pesan")
        cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"{n} {jenis}: tidak bergeser")
        await g.evaluate("window.__wa=[]"); await l.locator("button", has_text="Kirim").last.click(); await g.wait_for_timeout(600); return waktu, await g.evaluate("window.__wa")
    for i, p in [(0, "29"), (1, "21")]:
        await akun({"kind": "wali", "id": sid[i]}); _, wa = await ajukan("Pulang", True, "demam", "sakit" if p == "29" else None)
        t = unquote(wa[0]) if wa else ""; cek(len(wa) == 1 and wa[0].startswith(f"https://wa.me/{NO[p]}?text=") and f"Kesantrian Pondok {p}" in t and "*Sakit:* Demam" in t, f"{n} WhatsApp ke Kesantrian Pondok {p}")
    await akun({"kind": "wali", "id": sid[0]}); w1, wa = await ajukan("Keluar", False, "membuat paspor", "keluar"); cek(w1 == ["2027-01-08T08:00", "2027-01-08T11:00"] and "pukul 11.00" in unquote(wa[0]), f"{n} Keluar: usulan kembali 3 jam {w1}")
    w2, wa = await ajukan("Jenguk", False, "mengantar kebutuhan", "jenguk"); cek(len(w2) == 1 and "menjenguk ananda" in unquote(wa[0]) and "Penjemput" not in unquote(wa[0]), n + " Jenguk"); await foto("daftar")
    aju = await data("izinAju"); boleh = {"santri", "oleh", "jenis", "keluar", "kembali", "alasan", "penjemput", "status", "ts", "id"}; cek(len(aju) == 4 and all(set(a) <= boleh for a in aju.values()), n + " kolom sesuai aturan database")
    x = [a for a in aju.values() if a["santri"] == sid[0] and a["jenis"] == "Perpulangan"][0]; cek(x["alasan"] == "Sakit: demam" and x["keluar"] == "2027-01-08T01:00:00.000Z", n + " tersimpan sakit dan jam WIB")
    # Kesantrian 29: pilihan awal Sakit, setujui → surat izin sakit tanpa awalan
    await akun({"kind": "staff", "id": "yudistira"}); await g.evaluate("__nav.go('izinAjuan')"); await g.wait_for_timeout(600); k = g.locator(".card", has_text="demam"); cek(await k.count() == 1, n + " Kesantrian 29 hanya melihat pondoknya")
    cek("Sakit" in await k.locator("button[aria-selected=true],button.on,button[aria-pressed=true]").first.inner_text(), n + " pilihan awal Sakit"); await k.scroll_into_view_if_needed(); await foto("kesantrian")
    await k.locator("button", has_text="Setujui &").click(); await g.wait_for_timeout(700); iz = list((await data("izin")).values()); cek(len(iz) == 1 and iz[0]["sebab"] == "sakit" and iz[0]["alasan"] == "demam", n + f" surat izin {[(i['sebab'], i['alasan']) for i in iz]}")
    k = g.locator(".card", has_text="paspor"); cek("Izin biasa" in await k.locator("button[aria-selected=true],button.on,button[aria-pressed=true]").first.inner_text(), n + " pilihan awal Izin biasa")
    # Kesantrian 21 memutuskan izin biasa atas pengajuan sakit: rinciannya tidak ikut
    await akun({"kind": "staff", "id": "izzudin"}); await g.evaluate("__nav.go('izinAjuan')"); await g.wait_for_timeout(600); k = g.locator(".card", has_text="demam"); await k.locator("button", has_text="Izin biasa").click(); await k.locator("button", has_text="Setujui &").click(); await g.wait_for_timeout(700)
    i21 = [i for i in (await data("izin")).values() if i["santri"] == sid[1]]; cek(len(i21) == 1 and i21[0]["sebab"] == "biasa" and i21[0]["alasan"] == "Sakit", n + " diputuskan izin biasa")
    # nomor kosong: diberi tahu, tetap tersimpan, WhatsApp tidak terbuka, tidak lari ke pondok lain
    await g.evaluate(f"()=>{{const d=JSON.parse(localStorage.getItem('{K}'));d.staffEdit.yudistira.hp='';localStorage.setItem('{K}',JSON.stringify(d))}}"); await akun({"kind": "wali", "id": sid[0]}); await g.evaluate("__nav.go('waliIzin')"); await g.wait_for_timeout(500); await g.locator("button", has_text="Ajukan izin").last.click(); await g.wait_for_timeout(400); l = g.locator(".sheet").last
    cek("Kesantrian Pondok 29 belum tersedia" in await l.inner_text(), n + " nomor kosong diberi tahu"); await l.locator("textarea").fill("acara keluarga"); await foto("tanpa_nomor"); await g.evaluate("window.__wa=[]"); await l.locator("button", has_text="Kirim pengajuan").click(); await g.wait_for_timeout(600)
    cek(len(await data("izinAju")) == 5 and not await g.evaluate("window.__wa.length"), n + " nomor kosong tetap tersimpan"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await asyncio.gather(*[satu(b, *x) for x in [("hp", 390, 844, "terang"), ("hp_gelap", 340, 700, "gelap"), ("pc", 1280, 860, "terang")]])
        await b.close()
    print("IZIN SALAH", len(SALAH), SALAH)
asyncio.run(main())
