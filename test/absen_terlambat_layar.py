# v25.3 status Terlambat, surat izin yang mengisi absen dan Mutaba'ah, menu Izin & Catatan, tampilan wali. Harus "TELAT SALAH 0".
# Server dist :8765, data contoh → test/out/telat_*.png
import asyncio, sys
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
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", timezone_id="Asia/Jakarta"); g = await c.new_page(); g.on("pageerror", lambda e: cek(False, n + " galat " + str(e)[:200]))
    await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort()) # jam server = hari ini, uji memakai 11 Januari 2027
    await g.clock.set_fixed_time("2027-01-11T20:40:00+07:00"); await g.goto(URL); await g.wait_for_timeout(500)
    await g.evaluate(f"()=>{{const d=JSON.parse(localStorage.getItem('{K}')||'{{}}');d.absenHalaqah={{}};d.mutabaah={{}};d.kalender={{...(d.kalender||{{}}),setelan:{{...((d.kalender||{{}}).setelan||{{}}),mulaiPakai:'2026-12-01'}}}};localStorage.setItem('{K}',JSON.stringify(d))}}")
    data = lambda: g.evaluate(f"JSON.parse(localStorage.getItem('{K}')).absenHalaqah"); foto = lambda f: g.screenshot(path=str(OUT / f"telat_{n}_{f}.png"))
    await masuk(g, "ugi", tema)
    await g.evaluate("__nav.go('absenHalaqah',{sesi:'Malam'})"); await g.wait_for_timeout(800); r = g.locator(".absen-row.ab9"); huruf = await r.nth(0).locator(".stpick button").all_inner_texts(); cek(huruf == ["H", "T", "S", "I", "A"], f"{n} pilihan {huruf}")
    for i, k in enumerate("TISA"): await r.nth(i).locator(".stpick button", has_text=k).click()
    cek("1 terlambat" in await g.locator(".sticky-act button").inner_text(), n + " tombol simpan"); await foto("absen"); cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " absen tidak bergeser")
    kotak = await r.nth(0).locator(".stpick").bounding_box(); cek(kotak["x"] >= 0 and kotak["x"] + kotak["width"] <= w, n + " tombol muat")
    await g.locator(".sticky-act button").click(); await g.wait_for_timeout(700); d = [x for x in (await data()).values() if x["sesi"] == "Malam"][0]; sid = [k for k, v in d.get("telat", {}).items() if v]
    cek(len(sid) == 1 and d["status"][sid[0]] == "H" and sorted(d["status"].values()).count("A") == 1, n + " tersimpan H + telat"); t = await g.locator(".scr").last.inner_text(); cek("Terlambat 1" in t, n + " ringkasan absen"); await foto("selesai")
    await g.evaluate("__nav.go('absenHalaqah',{sesi:'Malam',tgl:'2027-01-11',ubah:true})"); await g.wait_for_timeout(600); r = g.locator(".absen-row.ab9"); cek(await g.locator(".absen-row.v-T").count() == 1, n + " koreksi membaca T")
    # surat izin lewat formulir Kesantrian: satu sakit, satu izin biasa, keduanya santri ugi (asrama a2, halaqah yang sama)
    dua = await g.evaluate(f"(()=>{{const d=JSON.parse(localStorage.getItem('{K}'));const u=Object.entries(d.santriEdit).filter(([k,v])=>v.asrama==='a2'&&v.halaqah);const h=u[0][1].halaqah;d.absenHalaqah={{}};localStorage.setItem('{K}',JSON.stringify(d));return u.filter(x=>x[1].halaqah===h).slice(0,3).map(x=>[x[0],x[1].nama])}})()")
    await masuk(g, "yudistira", tema)
    for (sid1, nama), karena, alasan in [(dua[0], "Sakit", "Demam, berobat di rumah"), (dua[1], "Izin biasa", "Acara keluarga")]:
        await g.evaluate("__nav.go('suratIzin')"); await g.wait_for_timeout(700); l = g.locator(".scr").last
        await l.locator("button,input,select").filter(has_text="Pilih").first.click() if await l.locator("button", has_text="Pilih").count() else None
        await g.wait_for_timeout(300); cari = g.locator("input[placeholder*='ari']").last
        if await cari.count(): await cari.fill(nama); await g.wait_for_timeout(300)
        await g.locator("button", has_text=nama).last.click(); await g.wait_for_timeout(300)
        await l.locator("button", has_text=karena).first.click(); await l.locator("textarea").first.fill(alasan); await l.locator("input[type=datetime-local]").nth(0).fill("2027-01-11T07:00"); await l.locator("input[type=datetime-local]").nth(1).fill("2027-01-13T17:00")
        if karena == "Sakit": await l.locator("textarea").first.scroll_into_view_if_needed(); await foto("surat")
        await l.locator(".sticky-act button").click(); await g.wait_for_timeout(300); await g.locator("button", has_text="Simpan").last.click(); await g.wait_for_timeout(700)
    iz = await g.evaluate(f"Object.values(JSON.parse(localStorage.getItem('{K}')).izin||{{}}).map(x=>[x.santri,x.sebab,x.status])"); cek(sorted(iz) == sorted([[dua[0][0], "sakit", "aktif"], [dua[1][0], "biasa", "aktif"]]), f"{n} surat tersimpan {iz}")
    await masuk(g, "ugi", tema)
    await g.evaluate("__nav.go('absenHalaqah',{sesi:'Malam'})"); await g.wait_for_timeout(700); k = g.locator(".absen-row.kunci"); t = " | ".join(await k.all_inner_texts()); cek(await k.count() == 2 and "Sakit, izin pulang" in t and "Izin pulang" in t and await k.locator("button").count() == 0, n + " absen terkunci: " + t.replace("\n", " ")); await foto("terkunci")
    await g.locator(".sticky-act button").click(); await g.wait_for_timeout(700); d = [x for x in (await data()).values() if x["sesi"] == "Malam"][0]["status"]; cek(d[dua[0][0]] == "S" and d[dua[1][0]] == "I", n + " tersimpan S dan I")
    await g.evaluate("__nav.go('izinCatatan')"); await g.wait_for_timeout(600); t = await g.locator(".scr").last.inner_text(); cek("Sakit: Demam" in t and "Izin biasa: Acara keluarga" in t and "Masih pulang" in t and "Rencana kembali" in t, n + " Izin & Catatan"); await foto("catatan")
    await g.evaluate("__nav.go('asramaSaya')"); await g.wait_for_timeout(500); cek("Sedang di luar pondok (2)" in await g.locator(".scr").last.inner_text(), n + " Asrama Saya"); await foto("asrama")
    await g.evaluate("__nav.go('setorList',{jenis:'ziyadah'})"); await g.wait_for_timeout(500); cek("Sedang izin (2)" in await g.locator(".scr").last.inner_text(), n + " daftar setoran")
    await g.evaluate(f"__nav.go('mutabaah',{{sid:'{dua[1][0]}'}})"); await g.wait_for_timeout(500); x = g.locator("button.check"); t = await x.all_inner_texts(); cek(sum("Izin pulang" in y for y in t) >= 14 and "Halaqah Malam\nIzin pulang" in t, n + " Mutaba'ah hari berangkat terkunci sesudah jam 07.00"); await foto("mutabaah")
    await g.clock.set_fixed_time("2027-01-12T20:40:00+07:00"); await g.evaluate("__nav.go('mutabaah',{tgl:'2027-01-12'})"); await g.wait_for_timeout(500)
    await g.evaluate(f"__nav.go('mutabaah',{{sid:'{dua[1][0]}',tgl:'2027-01-12'}})"); await g.wait_for_timeout(600); t = await g.locator(".scr").last.inner_text(); cek("Tidak perlu diisi" in t and "Simpan" not in t, n + " Mutaba'ah hari penuh tertutup"); await foto("penuh")
    await g.evaluate("t=>{localStorage.setItem('mk_user',JSON.stringify({kind:'wali',id:t}))}", dua[0][0]); await g.goto(URL); await g.wait_for_timeout(2500); await g.evaluate("__nav.go('izinView',{id:Object.keys(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).izin)[0]})"); await g.wait_for_timeout(500); cek("Demam" in await g.locator("body").inner_text(), n + " orang tua melihat sakit apa")
    await masuk(g, "habib", tema); await g.evaluate("__nav.go('izinView',{id:Object.entries(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).izin).find(x=>x[1].sebab==='sakit')[0]})"); await g.wait_for_timeout(500); t = await g.locator(".scr").last.inner_text(); cek("Sakit" in t and "Demam" not in t, n + " guru lain hanya melihat Sakit")
    await g.evaluate("__nav.go('bapView',{id:'tidak-ada'})"); await g.wait_for_timeout(400); cek("Data tidak ditemukan" in await g.locator(".scr").last.inner_text(), n + " BAP tanpa hak: pesan rapi")
    cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " tidak bergeser"); await c.close()
# nilai yang bisa diketuk (src/rincian_nilai.js): guru, pimpinan, Yayasan, orang tua. Data: 4 pekan absen dan Mutaba'ah buatan
ISI = """k=>{const d=JSON.parse(localStorage.getItem(k)||'{}');d.absenHalaqah={};d.absenKelas={};d.mutabaah={};d.izin={};d.kalender={setelan:{mulaiPakai:'2026-12-01',ganjilMulai:'2026-07-13',ganjilSelesai:'2026-12-19',genapMulai:'2027-01-04',genapMid:'2027-03-06',genapSelesai:'2027-06-19'}};
 const h={};Object.entries(d.santriEdit).forEach(([i,s])=>{if(s.halaqah)(h[s.halaqah]=h[s.halaqah]||[]).push(i)});const P='HHHTHHIHHSHHAHHHH';let n=0;
 for(let t=new Date('2027-02-01T05:00:00Z');t<new Date('2027-02-27T00:00:00Z');t=new Date(+t+864e5)){const y=t.toISOString().slice(0,10),w=t.getUTCDay();if(!w)continue;
  Object.entries(h).forEach(([q,l],a)=>(w==6?['Shubuh']:['Shubuh','Dhuha','Malam']).forEach(se=>{const st={},te={};l.forEach((s,j)=>{const v=P[(n+++j*3)%P.length];st[s]=v==='T'?'H':v;if(v==='T')te[s]=true});d.absenHalaqah[q+'_'+y+'_'+se]={halaqah:q,tanggal:y,sesi:se,status:st,telat:te,guru:'ugi',ts:1}}));
  if(w<6)Object.values(h).flat().forEach((s,j)=>{const g=(j+t.getUTCDate())%9;d.mutabaah[s+'_'+y]={santri:s,tanggal:y,butir:21,ibadah:[...Array(21).keys()].filter(x=>x%9!==g),adab:[...Array(15).keys()].filter(x=>x!==g)}})}
 localStorage.setItem(k,JSON.stringify(d));return h}"""
async def rinci(b, n, w, h, tema):
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", timezone_id="Asia/Jakarta"); g = await c.new_page(); g.on("pageerror", lambda e: cek(False, n + " galat " + str(e)[:200]))
    await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort()); await g.clock.set_fixed_time("2027-02-26T20:40:00+07:00"); await g.goto(URL); await g.wait_for_timeout(500); hq = await g.evaluate(ISI, K)
    foto = lambda f: g.screenshot(path=str(OUT / f"telat_{n}_r_{f}.png")); isi = lambda: g.locator(".rcn").inner_text()
    async def tutup(): await g.keyboard.press("Escape"); await g.wait_for_timeout(400)
    async def ketuk(l, wajib, apa, f=None):
        try: await l.first.wait_for(timeout=10000)  # mesin GitHub yang sibuk kadang lebih lambat dari jeda tetapnya
        except Exception: pass
        cek(await l.count() > 0, f"{n} {apa}: ada yang bisa diketuk")
        if not await l.count(): return
        angka = (await l.first.inner_text()); await l.first.scroll_into_view_if_needed(); await l.first.click(); await g.wait_for_timeout(500); t = await isi(); cek(all(x in t for x in wajib), f"{n} {apa}: {t[:260]!r}"); f and await foto(f); return angka, t
    await masuk(g, "ugi", tema); sid = await g.evaluate(f"Object.entries(JSON.parse(localStorage.getItem('{K}')).santriEdit).find(([k,v])=>v.asrama==='a2'&&v.halaqah)[0]")
    await g.evaluate(f"__nav.go('santri',{{sid:'{sid}',tab:'hadir'}})"); await g.wait_for_timeout(600); await foto("santri"); a, t = await ketuk(g.locator("button.stat"), ["Hadir", "Terlambat", "nilai 80", "nilai 50", "tidak dihitung", "dibagi"], "guru, satu santri", "satu"); cek(a.split("\n")[1] in t, n + " angka sama dengan kartunya"); await tutup()
    await ketuk(g.locator("button.stat").nth(2) if await g.locator("button.stat").count() > 2 else g.locator("button.stat").nth(1), ["Ibadah", "Adab", "Hari yang diisi", "belum penuh", "tidak dihitung lagi di Ibadah"], "guru, Mutaba'ah", "mut"); await tutup()
    await g.evaluate("__nav.go('rekapTahfidz')"); await g.wait_for_timeout(1200); await foto("rekap"); a, t = await ketuk(g.locator("button.evx-t.bisa"), ["Rata-rata dari nilai", "Per santri"], "rekap halaqah", "grup"); cek(a.split("\n")[1] in t, n + " angka rekap sama"); await g.locator(".rcn-s button").first.click(); await g.wait_for_timeout(300); cek("Semua santri" in await isi() and "dibagi" in await isi(), n + " daftar santri membuka rinciannya"); await tutup()
    await masuk(g, "syamsul", tema); await foto("mudir"); await g.evaluate("__nav.go('hariIni')"); await g.wait_for_timeout(900); await ketuk(g.locator("li button", has_text="Kehadiran halaqah"), ["Hadir", "dibagi"], "Mudir, hari ini", "hariini"); await tutup()
    await g.evaluate("t=>{localStorage.setItem('mk_user',JSON.stringify({kind:'wali',id:t}))}", sid); await g.goto(URL); await g.wait_for_timeout(2600); await ketuk(g.locator(".ka-r"), ["Hadir", "nilai 100"], "orang tua, Beranda", "wali"); await tutup()
    await g.evaluate("__nav.setTab('ananda')"); await g.wait_for_timeout(900); await foto("ananda"); await ketuk(g.locator("button.aht-k"), ["Hadir", "dibagi"], "orang tua, tab Ananda"); await tutup(); await ketuk(g.locator("button.wr-row").first, ["Kehadiran halaqah", "Kehadiran kelas"], "orang tua, rekap", "waliRekap"); await tutup()
    cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " tidak bergeser"); await c.close()
# halaman "Cara nilai dihitung": isi menurut peran, dibuka dari "?", dari rincian, dan dari Bantuan
async def cara(b, n, w, h, tema):
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", timezone_id="Asia/Jakarta"); g = await c.new_page(); g.on("pageerror", lambda e: cek(False, n + " galat " + str(e)[:200]))
    await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort()); await g.clock.set_fixed_time("2027-02-26T20:40:00+07:00"); await g.goto(URL); await g.wait_for_timeout(500); await g.evaluate(ISI, K)
    foto = lambda f, p=False: g.screenshot(path=str(OUT / f"telat_{n}_c_{f}.png"), full_page=p)
    for u, ada in [("ugi", ["Untuk guru halaqah", "Untuk musyrif", "Bagian lain"]), ("jazulis", ["Untuk guru mapel"]), ("yudistira", ["Untuk Kesantrian", "Untuk pimpinan"]), ("syamsul", ["Untuk pimpinan", "Ranking Prestasi", "87"])]:
        await masuk(g, u, tema); await g.evaluate("__nav.go('caraNilai')"); await g.wait_for_timeout(500); t = await g.locator(".scr").last.inner_text(); cek(all(x in t for x in ada + ["4 Jan 2027", "semester ganjil tidak berubah", "96%"]), f"{n} {u}: {[x for x in ada if x not in t]}"); await foto(u, True)
        if u == "ugi":
            await g.locator(".cn-o").first.click(); cek(await g.locator(".cn-k").count() >= 4, n + " bagian lain terbuka"); await g.evaluate("__nav.go('absenHalaqah',{})"); await g.wait_for_timeout(500); await g.locator(".sub-tanya").last.click(); await g.wait_for_timeout(400); await foto("tanya"); await g.locator("button", has_text="Cara nilai dihitung").last.click(); await g.wait_for_timeout(500); cek("Cara nilai dihitung" in await g.locator(".sub-t h1").last.inner_text(), n + " dibuka dari tanda tanya")
    sid = await g.evaluate(f"Object.entries(JSON.parse(localStorage.getItem('{K}')).santriEdit).find(([k,v])=>v.asrama==='a2'&&v.halaqah)[0]"); await g.evaluate("t=>{localStorage.setItem('mk_user',JSON.stringify({kind:'wali',id:t}))}", sid); await g.goto(URL); await g.wait_for_timeout(2600)
    await g.locator(".ka-r").first.click(); await g.wait_for_timeout(400); await g.locator(".rcn button", has_text="Cara nilai dihitung").click(); await g.wait_for_timeout(500); t = await g.locator(".scr").last.inner_text(); cek("Bila ananda sakit" in t and "Untuk musyrif" not in t and "Bagian lain" not in t, n + " orang tua: dibuka dari rincian, hanya bagiannya"); await foto("wali", True)
    cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " tidak bergeser"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); bg = sys.argv[1:] or ["absen", "rinci", "cara"]; await asyncio.gather(*[satu(b, *x) for x in ["absen" in bg and y for y in [("hp", 390, 844, "terang"), ("kecil", 340, 700, "terang"), ("hp_gelap", 390, 844, "gelap"), ("pc", 1280, 860, "terang")]] if x], *[rinci(b, *x) for x in ([("hp", 390, 844, "terang"), ("hp_gelap", 390, 844, "gelap"), ("pc", 1280, 860, "terang")] if "rinci" in bg else [])], *[cara(b, *x) for x in ([("hp", 390, 844, "terang"), ("hp_gelap", 390, 844, "gelap"), ("pc", 1280, 860, "terang")] if "cara" in bg else [])]); await b.close()
    print("TELAT SALAH", len(SALAH), SALAH)
asyncio.run(main())
