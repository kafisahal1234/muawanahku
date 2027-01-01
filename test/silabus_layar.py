# Silabus (v22.5): guru menyusun semester Genap saat libur → ajukan → Wadir minta revisi → perbaiki → setujui → salin ke kelas lain →
# jurnal per materi → kemajuan di daftar dan Rapat Evaluasi. HP & PC, terang & gelap, tanpa geser samping. Harus "SILABUS SALAH 0".
# Server dist :8765, data contoh → test/out/silabus_*.png
import asyncio, datetime, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def masuk(pg, u):
    await pg.evaluate("sessionStorage.clear();localStorage.removeItem('mk_user')"); 
    for i in range(3): # muat ulang otomatis aplikasi kadang mendahului
        try: await pg.goto(URL, wait_until="commit"); break
        except Exception: await pg.wait_for_timeout(500)
    await pg.wait_for_selector("input[autocomplete=username]", timeout=20000)
    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(1200)
async def ke(pg, layar, p="{}"): await pg.evaluate(f"__nav.go('{layar}',{p})"); await pg.wait_for_timeout(600)
async def ketuk(pg, teks): await pg.locator(f".scr button:has-text(\"{teks}\"), .sheet button:has-text(\"{teks}\")").last.click(); await pg.wait_for_timeout(500)
async def isi(pg): return await pg.locator(".scr").last.inner_text()
async def main():
    lebar, tema = int(sys.argv[1]) if len(sys.argv) > 1 else 390, sys.argv[2] if len(sys.argv) > 2 else "terang"
    async with async_playwright() as p:
        import os
        b = await p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        c = await b.new_context(viewport={"width": lebar, "height": 844 if lebar < 700 else 820}, reduced_motion="reduce", timezone_id="Asia/Jakarta", service_workers="block", device_scale_factor=2 if lebar < 700 else 1)
        await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')")
        pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, "galat " + str(e)[:300])); jam = lambda *t: pg.clock.set_fixed_time(datetime.datetime(*t, 3, 0, tzinfo=datetime.timezone.utc))
        await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort()) # tanpa jam server: jam palsu yang dipakai
        await jam(2026, 12, 29); await pg.goto(URL)
        async def foto(n, penuh=True):
            cek(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " bergeser ke samping"); await pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.style.display='none')"); await pg.screenshot(path=str(OUT / f"silabus_{lebar}_{tema}_{n}.png"), full_page=penuh)
        await masuk(pg, "khanza"); await ke(pg, "silabusEdit", "{mapel:'bing',kelas:'7'}"); t = await isi(pg)
        cek("Mulai menyusun materi" in t and "Semester Genap" in t and await pg.locator(".sub-h .seg button.on").inner_text() == "Semester Genap", "kosong: tidak membuka Genap"); cek(await pg.locator(".slb-pandu li").count() == 3, "panduan pertama kali"); await foto("1_kosong")
        await ketuk(pg, "Tempel dari Excel"); BAB = ["Greeting", "My Family", "Descriptive Text", "Daily Activity", "Recount Text", "Announcement"]
        await pg.fill(".slb-tempel", "\n".join(f"Unit {i+1} {x} | {x}: {k} | {'Santri mampu mempraktikkan percakapan sederhana' if k=='praktik percakapan' else ''} | {n}" for i, x in enumerate(BAB) for k, n in [("kosakata dan ungkapan", 1), ("praktik percakapan", 2), ("menulis", 1)])); await foto("2_tempel", False)
        await ketuk(pg, "Masukkan 18 materi"); cek(await pg.locator(".slb-m").count() == 18, "materi tertempel"); await ketuk(pg, "Ajukan untuk disetujui"); cek("Menunggu diperiksa" in await isi(pg), "ajukan"); await foto("3_diajukan")
        await pg.locator(".slb-m").nth(1).click(); await pg.wait_for_timeout(400); await foto("4_ubah", False); await pg.keyboard.press("Escape")
        await masuk(pg, "kaafi"); await ke(pg, "kurikulum"); cek(await pg.locator(".tile:has-text('Silabus') .badge").count() == 1, "lencana Wadir")
        await ke(pg, "silabus"); cek("Perlu Anda periksa" in await isi(pg), "antrean Wadir"); await foto("5_daftar_wadir"); await pg.locator(".slb-mini").first.click(); await pg.wait_for_timeout(500); await foto("6_periksa", False)
        await ketuk(pg, "Minta revisi"); await pg.fill(".sheet textarea", "Unit 5 cukup 3 pertemuan. Tambahkan latihan listening."); await ketuk(pg, "Kirim catatan"); cek("Unit 5 cukup" in await isi(pg), "catatan revisi")
        await masuk(pg, "khanza"); await ke(pg, "mapel", "{mapel:'bing'}"); cek(await pg.locator(".lm-b:has-text('perlu diperbaiki')").count() == 1, "lencana guru"); await ke(pg, "silabusEdit", "{mapel:'bing',kelas:'7'}"); await foto("7_revisi", False)
        await ketuk(pg, "Tambah"); await ketuk(pg, "Ketik satu per satu"); await pg.locator(".sheet input").first.fill("Listening practice"); await pg.locator(".sheet .btn", has_text="Simpan").last.click(); await pg.wait_for_timeout(500); cek(await pg.locator(".slb-m").count() == 19, "tambah satu"); await ketuk(pg, "Ajukan lagi")
        await masuk(pg, "kaafi"); await ke(pg, "silabusEdit", "{mapel:'bing',kelas:'7'}"); await ketuk(pg, "Setujui silabus"); cek("Disetujui Ust" in await isi(pg), "disetujui")
        await ke(pg, "silabusEdit", "{mapel:'bing',kelas:'8'}"); cek(await pg.locator(".slb-pandu").count() == 0, "panduan hanya untuk pengampu"); await ketuk(pg, "Salin dari kelas lain"); await ketuk(pg, "Kelas 7, semester Genap"); cek(await pg.locator(".slb-m").count() == 19, "salin ke kelas 8")
        # berjalan sampai 9 Feb: sebagian jurnal terisi
        await pg.evaluate("""()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)),s=d.silabus['2026-2027_genap_bing_7'],k=Object.keys(d.santriEdit).slice(0,1);d.absenKelas=d.absenKelas||{};
          ['2027-01-04','2027-01-08','2027-01-11','2027-01-15'].forEach((t,i)=>{const j=new Date(t).getDay()===1?'sen-j2-7':'jum-j2-7',b=[0,1,1,2,3,4][i];d.absenKelas[j+'_'+t]={jadwal:j,kelas:'7',mapel:'bing',guru:'khanza',tanggal:t,status:{},materi:s.butir[b].materi,silabus:[s.butir[b].id],capai:i===1?'sebagian':'tuntas',ts:1}});
          d.absenKelas['sen-j2-7_2027-02-08']={jadwal:'sen-j2-7',kelas:'7',mapel:'bing',guru:'khanza',tanggal:'2027-02-08',status:{},materi:'',ts:1};localStorage.setItem(K,JSON.stringify(d))}""")
        await jam(2027, 2, 9); await masuk(pg, "khanza"); await ke(pg, "silabusEdit", "{mapel:'bing',kelas:'7'}"); t = await isi(pg); cek("Tertinggal" in t and "erlewat" not in t, "satu istilah: tertinggal"); await foto("8_berjalan"); await ke(pg, "mapel", "{mapel:'bing'}"); await foto("9_mapel")
        await ke(pg, "jurnalKelas", "{jid:'sen-j2-7',kelas:'7',mapel:'bing',tgl:'2027-02-08'}"); await pg.locator(".slb-pb button").first.click(); await pg.locator(".slb-pb:not(.on) button").first.click(); await pg.wait_for_timeout(300); await foto("10_jurnal"); cek(await pg.locator(".slb-arti").count() == 2, "arti pilihan"); cek(await pg.locator(".slb-pb .seg").count() == 2, "ketercapaian per materi")
        await ketuk(pg, "Simpan jurnal"); x = await pg.evaluate("JSON.parse(localStorage.getItem('muawanahku_demo_v1')).absenKelas['sen-j2-7_2027-02-08']"); cek(len(x.get("capaiPer", {})) == 2 and len(x["silabus"]) == 2 and x["materi"], f"jurnal tersimpan {x}")
        await masuk(pg, "kaafi"); await ke(pg, "silabus"); await foto("11_daftar_berjalan"); await ke(pg, "rapatEvaluasi", "{p:'29'}"); await pg.wait_for_selector(".slb-rapat", timeout=20000); await pg.wait_for_timeout(800); await foto("12_rapat"); await ke(pg, "papanRinci", "{mapel:'bing',kelas:'7'}"); await foto("13_papan")
        await b.close()
    print("SILABUS SALAH", len(SALAH), SALAH)
asyncio.run(main())
