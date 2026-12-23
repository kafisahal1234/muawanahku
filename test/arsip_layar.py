# v9.44 Tutup tahun pelajaran, arsip per tahun, santri keluar & diaktifkan lagi → test/out/arsip/ (server dist :8765)
import asyncio, json, sys
from _jalur import OUT
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
D = OUT / "arsip"; D.mkdir(exist_ok=True)
BACA = "()=>JSON.parse(localStorage.getItem('muawanahku_demo_v1'))"
ISI = """()=>{const d=JSON.parse(localStorage.getItem('muawanahku_demo_v1')),A=Object.keys(d.santriEdit).filter(k=>d.santriEdit[k].nama&&!d.santriEdit[k].hapus);
 d.setoran=d.setoran||{};d.prestasi=d.prestasi||{};d.raporCatatan=d.raporCatatan||{};
 const s=A[0],z=(tanggal,x)=>{d.setoran['uji'+Object.keys(d.setoran).length]={santri:s,tanggal,nilai:88,lulus:true,...x}};
 z('2026-12-01',{jenis:'ziyadah',juz:1,sebelum:270,sesudah:300});z('2026-12-02',{jenis:'tasmi',juz:1});z('2027-02-01',{jenis:'ziyadah',juz:2,sebelum:0,sesudah:45});
 d.prestasi.p1={santri:s,tanggal:'2027-03-02',lomba:'MTQ Kota',capaian:'Juara 2',tingkat:'Kota',ts:1};
 localStorage.setItem('muawanahku_demo_v1',JSON.stringify(d));return s}"""
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def sesi(nama, w, h, tema, jam, akun):
            c = await b.new_context(viewport={"width": w, "height": h}, accept_downloads=True); g = await c.new_page(); g.on("pageerror", lambda e: errs.append(f"{nama} {e}"))
            await g.route("**/manifest.webmanifest*", lambda r: r.abort()); await g.clock.set_fixed_time(jam); await g.goto(URL + "#masuk"); await g.wait_for_timeout(500)
            await g.evaluate(f"localStorage.setItem('mq:adzan','0');localStorage.setItem('mk_tema','{tema}')"); await g.reload(); await g.wait_for_timeout(500)
            await g.fill("input[autocomplete=username]", akun); await g.fill("input[type=password]", "contoh123" if akun == "admin123" else akun + "-uji"); await g.click("button[type=submit]"); await g.wait_for_timeout(900)
            async def foto(f):
                await g.wait_for_timeout(400); await g.screenshot(path=str(D / f"{nama}_{f}.png"), full_page=f not in ("4_daftar", "ingat"))
                if await g.evaluate("document.documentElement.scrollWidth-innerWidth") > 0: errs.append(f"{nama} {f} LUBER")
            return c, g, foto
        async def alur(nama, w, h, tema):
            c, g, foto = await sesi(nama, w, h, tema, "2027-06-25T09:00:00+07:00", "admin123")
            sid = await g.evaluate(ISI); await g.reload(); await g.wait_for_timeout(5000)
            if not await g.locator("text=Tutup tahun pelajaran").count(): errs.append(nama + " pengingat Beranda tidak tampil")
            await g.evaluate("__nav.go('dataMaster')"); await foto("0_master")
            await g.evaluate("__nav.go('tutupTahun')"); await g.wait_for_selector(".ttp-link", timeout=25000); await foto("1_awal")
            await g.click(".ttp-link"); await foto("2_belum_lengkap"); await g.click(".ttp-link")
            await g.click("text=Simpan arsip >> nth=-1"); await g.wait_for_selector("text=Perbarui arsip", timeout=90000); await foto("3_tersimpan")
            d = await g.evaluate(BACA); a = d["arsip"]; aktif = [k for k, v in d["santriEdit"].items() if v.get("nama") and not v.get("hapus")]
            print(nama, "arsip", len(a), "santri", len(aktif)); x = a["2026__" + sid]
            if len(a) != len(aktif) or d["kalender"]["setelan"]["arsip"]["2026"]["n"] != len(aktif): errs.append(nama + " jumlah arsip")
            if set(x["sem"]) != {"g", "n"} or not x["prestasi"] or x["sem"]["g"]["baru"] <= 0 or x["sem"]["n"]["baru"] <= 0: errs.append(f"{nama} isi arsip {json.dumps(x)[:500]}")
            async with g.expect_download(timeout=60000) as dl: await g.click("text=Unduh Excel")
            await (await dl.value).save_as(str(D / f"{nama}.xlsx"))
            await g.click("text=Lihat arsip"); await foto("4_daftar")
            await g.evaluate(f"__nav.go('arsipRinci',{{sid:'{sid}',th:'2026'}})"); await g.wait_for_selector(".ars-t"); await foto("5_rinci")
            async with g.expect_download(timeout=60000) as dl: await g.click("text=Unduh ringkasan PDF")
            await (await dl.value).save_as(str(D / f"{nama}.pdf"))
            # keluarkan lewat Data Santri
            nm = x["nama"]; await g.evaluate("__nav.go('santriAdmin')"); await g.wait_for_timeout(500); await g.locator(".scr input").first.fill(nm); await g.wait_for_timeout(300)
            await g.locator(".row", has_text=nm).first.click(); await g.wait_for_timeout(400); await g.click(".sheet-b >> text=Keluarkan"); await g.wait_for_timeout(400)
            await g.click(".nk-kls >> text=Lulus"); await g.fill(".sheet-b input[placeholder]", "MA Contoh"); await foto("6_keluarkan")
            await g.click(".sheet-b .btn >> text=Keluarkan"); await g.wait_for_timeout(1500)
            d = await g.evaluate(BACA); e = d["santriEdit"][sid]
            if not e.get("hapus") or e["keluar"]["jenis"] != "lulus" or "al_" + sid not in d.get("alumni", {}) or d["arsip"]["2026__" + sid]["hasil"] != "Lulus" or len(d["setoran"]) < 3: errs.append(nama + " keluarkan")
            await g.evaluate("__nav.go('arsipSantri',{tab:'keluar'})"); await foto("7_keluar"); await g.locator(".row", has_text=nm).click(); await g.wait_for_selector(".ars-t"); await foto("8_rinci_keluar")
            await g.evaluate("__nav.go('alumni')"); await foto("9_alumni"); await g.evaluate(f"__nav.go('arsipRinci',{{sid:'{sid}'}})"); await g.wait_for_timeout(500)
            await g.click("text=Aktifkan lagi"); await g.click(".dialog .btn >> text=Aktifkan"); await g.wait_for_timeout(700)
            d = await g.evaluate(BACA); e = d["santriEdit"][sid]
            if e.get("hapus") or e.get("keluar") or "al_" + sid in d.get("alumni", {}): errs.append(nama + " aktifkan lagi")
            await c.close()
        async def lain():
            # Kalender: mengganti tahun sebelum arsip disimpan → diingatkan
            c, g, foto = await sesi("kal", 390, 844, "terang", "2027-06-25T09:00:00+07:00", "admin123")
            await g.evaluate("__nav.go('kalender')"); await g.wait_for_timeout(500); await g.click("text=Ubah >> nth=0"); await g.locator("input[type=date]").first.fill("2027-07-12"); await g.click(".card .btn >> text=Simpan"); await foto("ingat")
            if not await g.locator("text=Arsip belum disimpan").count(): errs.append("Kalender tidak mengingatkan")
            await c.close()
            c, g, foto = await sesi("guru", 390, 844, "terang", "2027-06-25T09:00:00+07:00", "ridho"); await g.wait_for_timeout(4000)
            await g.evaluate("__nav.go('arsipSantri')"); await foto("arsip")
            if not await g.locator("text=Arsip dibuka oleh").count(): errs.append("guru bisa membuka arsip")
            await c.close()
        await asyncio.gather(alur("hp", 390, 844, "terang"), alur("gelap", 360, 740, "gelap"), alur("pc", 1280, 860, "terang"), lain())
        await b.close()
    print("SALAH", len(errs), errs)
    sys.exit(1 if errs else 0)
asyncio.run(main())
