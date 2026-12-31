# Unggah berkas silabus: Word, Excel, PDF dibaca, diperiksa, diperbaiki, masuk silabus; berkas yang tidak bisa dibaca diberi jalan lain;
# jurnal dipilih atau ditulis sendiri; garis besar untuk orang tua. Harus "UNGGAH SALAH 0". Pakai: python3 test/silabus_unggah_layar.py [lebar] [terang|gelap]
# Server dist :8765, berkas contoh fiktif test/contoh/silabus/, gambar → test/out/unggah_*.png
import asyncio, datetime, os, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; C = Path(__file__).parent / "contoh" / "silabus"; SALAH = []; KIRIM = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def masuk(pg, u):
    await pg.evaluate("sessionStorage.clear();localStorage.removeItem('mk_user')")
    for i in range(3):
        try: await pg.goto(URL, wait_until="commit"); break
        except Exception: await pg.wait_for_timeout(500)
    await pg.wait_for_selector("input[autocomplete=username]", timeout=20000)
    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(1000)
async def main():
    lebar, tema = int(sys.argv[1]) if len(sys.argv) > 1 else 390, sys.argv[2] if len(sys.argv) > 2 else "terang"
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        c = await b.new_context(viewport={"width": lebar, "height": 844 if lebar < 700 else 820}, reduced_motion="reduce", timezone_id="Asia/Jakarta", service_workers="block", device_scale_factor=2 if lebar < 700 else 1)
        await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')")
        pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, "galat " + str(e)[:300])); pg.on("request", lambda r: KIRIM.append(r.url) if r.method != "GET" else None)
        jam = lambda *t: pg.clock.set_fixed_time(datetime.datetime(*t, 3, 0, tzinfo=datetime.timezone.utc)); await c.route("**/manifest.webmanifest?jam=*", lambda r: r.abort())
        await jam(2026, 12, 31); await pg.goto(URL)
        async def foto(n, penuh=True):
            cek(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " bergeser ke samping"); await pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.style.display='none')"); await pg.screenshot(path=str(OUT / f"unggah_{lebar}_{tema}_{n}.png"), full_page=penuh)
        isi = lambda: pg.locator(".scr").last.inner_text()
        async def ke(layar, q): await pg.evaluate(f"__nav.go('{layar}',{q})"); await pg.wait_for_timeout(500)
        async def unggah(f):
            await pg.locator(".scr input[type=file]").first.set_input_files(str(C / f))
            for _ in range(100):
                await pg.wait_for_timeout(100)
                if await pg.locator(".slu-berkas b", has_text=f).count() or await pg.locator(".slu-galat").count(): break
            await pg.wait_for_timeout(200)
        async def buka():
            if not await pg.locator(".slu-atur[open]").count(): await pg.locator(".slu-atur > summary").click(); await pg.wait_for_timeout(200)
        baris = lambda: pg.locator(".slu-daftar .slb-m").count()
        materi = lambda: pg.locator(".slu-daftar .slb-m > span > b").all_inner_texts()
        tersimpan = lambda k="7": pg.evaluate(f"((JSON.parse(localStorage.getItem('muawanahku_demo_v1')).silabus||{{}})['2026-2027_genap_bing_{k}']||{{}}).butir||[]")
        await masuk(pg, "khanza"); await ke("silabusEdit", "{mapel:'bing',kelas:'7'}"); cek("Unggah berkas silabus" in await isi(), "pilihan unggah"); await foto("1_mulai"); KIRIM.clear()
        # yang tidak bisa dibaca: sebab dan jalan lain
        for f, kata in [("scan.pdf", "hasil scan"), ("lama.doc", ".doc"), ("kosong.docx", "kosong"), ("terkunci.pdf", "terkunci")]:
            await unggah(f); t = await isi(); cek(kata in t and "Pilih berkas lain" in t and "Ketik satu per satu" in t, f"pesan {f}")
        await foto("2_tidak_terbaca"); await pg.locator(".scr button:has-text('Tempel dari Excel atau Word')").click(); await pg.wait_for_timeout(700); cek(await pg.locator(".slb-tempel").count() == 1, "jalan lain membuka tempel"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        # Word: salah mapel diperingatkan, JP ditanyakan dulu
        await unggah("k13.docx"); t = await isi(); cek(await baris() == 6, "K-13 6 materi"); cek("tertulis untuk Fiqih" in t, "peringatan mapel lain"); cek("1 pertemuan = 2 JP (perkiraan)" in t and "3 pertemuan (di berkas: 6 JP)" in t, "JP diperkirakan dari jadwal dan disebutkan"); cek(await pg.locator(".slu-tanya:visible").count() == 0 or lebar > 1000, "tidak ada pertanyaan sebelum hasilnya"); await foto("3_periksa_word")
        # yang meragukan dibuka satu per satu
        await pg.locator(".slu-saring").click(); await pg.wait_for_timeout(700); cek(await baris() == 3 and "Tampilkan semua" in await isi(), "hanya yang perlu dilihat"); await foto("3a_perlu_dilihat", False); await pg.locator(".slu-daftar .slb-m").first.click(); await pg.wait_for_timeout(300); await pg.locator(".sheet .btn:has-text('Selesai, lihat berikutnya')").click(); await pg.wait_for_timeout(300)
        cek(await pg.locator(".sheet textarea").first.input_value() == "Tayammum", "berpindah ke baris berikutnya"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400); cek("2 perlu dilihat" in await isi(), "jumlahnya berkurang"); await pg.locator("button:has-text('Tampilkan semua')").click(); await pg.wait_for_timeout(300)
        await buka(); cek("Perkiraan dari jadwal: satu pertemuan 90 menit, 1 JP 40 menit." in await isi(), "alasan perkiraan JP"); await foto("3b_cara_membaca")
        await pg.locator(".slu-chip button:has-text('3 JP')").click(); await pg.wait_for_timeout(200); cek("2 pertemuan (di berkas: 6 JP)" in await isi() and "(perkiraan)" not in await isi(), "JP bisa diganti")
        await pg.locator(".slu-chip button:has-text('2 JP')").click(); await pg.wait_for_timeout(200); cek("3 pertemuan (di berkas: 6 JP)" in await isi(), "JP menjadi pertemuan")
        # perbaiki, pecah, gabung, hapus
        await pg.locator(".slu-daftar .slb-m").first.click(); await pg.wait_for_timeout(300); await pg.locator(".sheet button:has-text('Pecah jadi 3')").click(); await pg.wait_for_timeout(400); cek(await baris() == 8, "dipecah")
        await pg.locator(".slu-daftar .slb-m").nth(1).click(); await pg.wait_for_timeout(300); await pg.locator(".sheet button:has-text('Gabung ke atas')").click(); await pg.wait_for_timeout(400); cek((await materi())[0] == "Pengertian thaharah, Macam-macam air", "digabung")
        await pg.locator(".slu-daftar .slb-m", has_text="Penilaian Akhir").click(); await pg.wait_for_timeout(300); await pg.locator(".sheet button:has-text('Hapus')").click(); await pg.wait_for_timeout(400)
        await pg.locator(".slu-daftar .slb-m", has_text="Tayammum").last.click(); await pg.wait_for_timeout(300); await foto("4_perbaiki", False); await pg.locator(".sheet textarea").first.fill("Tayammum dan sebabnya"); await pg.locator(".sheet input[type=number]").fill("2"); await pg.locator(".sheet .btn:has-text('Selesai')").click(); await pg.wait_for_timeout(400)
        await pg.locator(".slu-kolom").click(); await pg.wait_for_timeout(300); cek(await pg.locator(".sheet select").count() == 6, "pilihan kolom"); await foto("5_kolom", False); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
        await pg.locator(".slb-aksi .btn").click(); await pg.wait_for_timeout(700); s = await tersimpan(); cek([x["materi"] for x in s] == ["Pengertian thaharah, Macam-macam air", "Macam-macam najis", "Tata cara wudhu", "Tayammum dan sebabnya", "Syarat dan rukun shalat", "Shalat berjamaah dan makmum masbuq"], f"tersimpan {[x['materi'] for x in s]}")
        cek([x["jp"] for x in s] == [2, 1, 1, 2, 1, 2] and all(set(x) == {"id", "bab", "materi", "tujuan", "jp", "pekan"} for x in s), f"bentuk data {s[:1]}"); cek("Ajukan untuk disetujui" in await isi() and "Langkah berikutnya: ajukan ke Wadir Kurikulum" in await isi(), "kembali ke silabus, langkah berikutnya disebut"); await foto("6_masuk")
        # unggah lagi dari Tambah: yang sudah ada tidak dobel; ganti semua mempertahankan id
        lama = {x["materi"]: x["id"] for x in s}; await pg.locator(".slb-judul button").click(); await pg.wait_for_timeout(300); await pg.locator(".sheet input[type=file]").set_input_files(str(C / "k13.pdf")); await pg.wait_for_selector(".slu-berkas", timeout=15000); await pg.wait_for_timeout(300)
        cek(await baris() == 6, "PDF sama dengan Word"); cek("sudah ada di silabus" in await isi(), "yang sudah ada disebut")
        await pg.locator(".seg button:has-text('Ganti semua')").click(); await pg.wait_for_timeout(200); await foto("7_ganti"); await pg.locator(".slb-aksi .btn").click(); await pg.wait_for_timeout(700); s = await tersimpan(); cek(len(s) == 6 and next(x for x in s if x["materi"] == "Tata cara wudhu")["id"] == lama["Tata cara wudhu"], "ganti semua, id tetap")
        # kelas 8: PDF dua halaman, pekan, lalu Excel dua kelas dua semester, kolom asing, Arab, daftar
        await ke("silabusEdit", "{mapel:'bing',kelas:'8'}"); await unggah("merdeka.pdf"); t = await isi(); cek(await baris() == 9 and "mulai pekan 15" in t and "tertulis untuk" not in t, "PDF ATP dua halaman"); await foto("8_pdf")
        w = await materi(); await unggah("merdeka.docx"); cek(await materi() == w, "Word dan PDF sama")
        await unggah("prota.xlsx"); t = await isi(); cek(await baris() == 4 and "Kelas 8, semester Genap" in t and await pg.locator(".slu-chip button.on:has-text('Kelas 8')").count() == 1, "Excel kelas 8 semester genap"); await foto("9_excel")
        await buka(); await pg.locator(".seg button:has-text('Ganjil')").click(); await pg.wait_for_timeout(200); cek("Sejarah komputer kelas 8" in await isi(), "ganti semester")
        await unggah("kolom_asing.docx"); cek("Kolom mana yang berisi materi?" in await isi() and await pg.locator(".slb-aksi").count() == 0, "kolom asing ditanyakan"); await pg.locator(".slu-kolpilih button:has-text('Yang diajarkan')").click(); await pg.wait_for_timeout(200); cek(await materi() == ["Mim sukun", "Nun sukun", "Mad thabi'i"], "kolom dipilih")
        await unggah("arab.docx"); cek(await materi() == ["أقسام المياه", "فروض الوضوء", "شروط الصلاة"], "Word berbahasa Arab"); await unggah("arab.pdf"); cek("salah susunan hurufnya" in await isi(), "PDF Arab diberi peringatan")
        await unggah("daftar.docx"); w = await materi(); cek(len(w) == 7 and w[0] == "Pengertian hari akhir", "daftar tanpa tabel"); await unggah("daftar.pdf"); cek(await materi() == w, "daftar di PDF"); await unggah("daftar_otomatis.docx"); cek(await baris() == 4 and "Tes tulis" not in await isi(), "hanya bagian materi")
        await unggah("tanpa_garis.pdf"); cek(await baris() == 4 and "tanpa garis" in await isi(), "PDF tabel tanpa garis"); await unggah("garis_kotak.pdf"); cek(await baris() == 4 and "Shalat Jama' dan Qashar" in await isi(), "PDF bergaris tipis, bab digabung")
        cek(not KIRIM, f"tidak ada yang dikirim {KIRIM[:3]}")
        # bukan pengampu: tidak bisa mengunggah
        await masuk(pg, "ugi"); await ke("silabusUnggah", "{mapel:'bing',kelas:'7',smt:'genap'}"); await pg.wait_for_timeout(1500); cek("guru pengampunya" in await isi() and await pg.locator(".scr input[type=file]").count() == 0, "bukan pengampu")
        # jurnal: pilih, tulis sendiri, atau keduanya; materi lama tidak hilang
        await pg.evaluate("""()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)),st={};Object.keys(d.santriEdit).forEach(k=>st[k]='H');const b=(id,bab,materi)=>({id,bab,materi,tujuan:'',jp:1,pekan:''});
          d.silabus['2026-2027_genap_bing_7']={mapel:'bing',kelas:'7',tp:'2026-2027',smt:'genap',v:2,status:'disetujui',oleh:'khanza',ts:1,butir:[b('a','Unit 1 Greeting','Salam dan perkenalan'),b('b','Unit 1 Greeting','Praktik percakapan'),b('c','Unit 2 My Family','Anggota keluarga')]};
          d.absenKelas={};const j=(t,o)=>d.absenKelas['sen-j2-7_'+t]={jadwal:'sen-j2-7',kelas:'7',mapel:'bing',guru:'khanza',tanggal:t,status:st,materi:'',ts:1,...o};j('2027-01-11',{});j('2027-01-04',{materi:'Salam dan perkenalan; Materi lama; Latihan',silabus:['a','hilang'],materiLain:'Latihan',capai:'tuntas'});localStorage.setItem(K,JSON.stringify(d))}""")
        jr = lambda t: pg.evaluate(f"JSON.parse(localStorage.getItem('muawanahku_demo_v1')).absenKelas['sen-j2-7_{t}']"); simpan = lambda: pg.locator(".sticky-act .btn").click()
        await jam(2027, 1, 12); await masuk(pg, "khanza"); await ke("jurnalKelas", "{jid:'sen-j2-7',kelas:'7',mapel:'bing',tgl:'2027-01-11'}"); t = await isi(); cek("Dari silabus" in t and "Tulis sendiri" in t, "dua cara tampil")
        await pg.fill("#jr-tulis", "Latihan soal bebas"); await simpan(); await pg.wait_for_timeout(600); x = await jr("2027-01-11"); cek(x["materi"] == "Latihan soal bebas" and x["silabus"] == [] and x["tema"] == [], "ditulis sendiri saja")
        await ke("jurnalKelas", "{jid:'sen-j2-7',kelas:'7',mapel:'bing',tgl:'2027-01-11'}"); cek(await pg.input_value("#jr-tulis") == "Latihan soal bebas", "tulisan terbaca lagi"); await pg.locator(".slb-pb", has_text="Praktik percakapan").locator("button").first.click(); await pg.fill("#jr-tulis", "Anggota keluarga\nTanya jawab"); await pg.wait_for_timeout(200); await foto("10_jurnal")
        await pg.locator("button:has-text('Pindahkan ke pilihan silabus')").click(); await pg.wait_for_timeout(200); await simpan(); await pg.wait_for_timeout(600); x = await jr("2027-01-11"); cek(sorted(x["silabus"]) == ["b", "c"] and x["materiLain"] == "Tanya jawab" and x["tema"] == ["Greeting", "My Family"], f"keduanya {x.get('silabus')} {x.get('materiLain')} {x.get('tema')}")
        await ke("jurnalKelas", "{jid:'sen-j2-7',kelas:'7',mapel:'bing',tgl:'2027-01-04'}"); cek(await pg.input_value("#jr-tulis") == "Materi lama; Latihan", "materi yang sudah tidak ada di silabus tetap ada"); await simpan(); await pg.wait_for_timeout(600); cek("Materi lama" in (await jr("2027-01-04"))["materi"], "tidak hilang setelah disimpan")
        # orang tua: mati dulu, dinyalakan Wadir Kurikulum, tampil mulai Sabtu, tanpa tulisan guru
        async def wali(): await pg.evaluate("__nav.setUser({kind:'wali',id:'t029'})"); await pg.wait_for_timeout(1000); await pg.evaluate("__nav.setTab('ananda')"); await pg.wait_for_timeout(700)
        await jam(2027, 1, 16); await masuk(pg, "khanza"); await ke("silabus", "{}"); cek(await pg.locator(".tp-sakelar").count() == 0, "sakelar hanya untuk Wadir Kurikulum"); await wali(); cek(await pg.locator(".tp").count() == 0, "awalnya mati")
        await masuk(pg, "kaafi"); await ke("silabus", "{}"); await pg.locator(".tp-sakelar").click(); await pg.wait_for_timeout(500); await foto("11_sakelar"); await wali(); t = await pg.locator(".tp").inner_text(); cek("Greeting, My Family" in t and "menyesuaikan kondisi kelas" in t, "garis besar tampil"); semua = await pg.locator("body").inner_text(); cek(not any(k in semua for k in ["Tanya jawab", "Praktik percakapan", "Tuntas", "Tertinggal"]), "tanpa rincian"); await foto("12_orang_tua")
        await jam(2027, 1, 15); await masuk(pg, "kaafi"); await wali(); cek("My Family" not in await pg.locator("body").inner_text(), "pekan berjalan belum tampil")
        await b.close()
    print("UNGGAH SALAH", len(SALAH), SALAH)
asyncio.run(main())
