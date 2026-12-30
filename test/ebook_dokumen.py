# Uji v24.10: Info Pondok = ebook. PDF & Word menjadi teks berdaftar isi, PDF lama diubah sendiri, hasil pindai disalin AI (tiruan),
# dan daftar Kitab Fiqih membuka ebook Maktabah. Data fiktif → test/out/ebook_dokumen/ (perlu server http dist :8765). Harus "EBOOK SALAH 0".
import asyncio, sys, base64, pathlib; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; O = OUT / "ebook_dokumen"; O.mkdir(parents=True, exist_ok=True)
CTH = pathlib.Path(__file__).parent / "contoh" / "dokumen"
url = lambda n: "data:application/pdf;base64," + base64.b64encode((CTH / n).read_bytes()).decode()
salah = []
def cek(nama, ok, ket=""):
    print("ok   " if ok else "SALAH", nama, ket)
    if not ok: salah.append(nama)
async def masuk(pg, u):
    await pg.goto(URL); await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(500)
    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(3500)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); err = []
        for tema, uk in [("terang", (390, 844)), ("gelap", (390, 844)), ("terang", (1280, 800))]:
            nm = f"{tema}_{uk[0]}"; ctx = await b.new_context(viewport={"width": uk[0], "height": uk[1]}, has_touch=uk[0] < 900, is_mobile=uk[0] < 900, service_workers="block"); pg = await ctx.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:200]))
            await pg.add_init_script("window.__AI_MOCK=async a=>a.berkas.length?'BAB I\\nHASIL PINDAI\\nIsi halaman pindai.':'';")
            await pg.goto(URL); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
            await pg.evaluate("""([t])=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K));const x=(j,ts)=>({judul:j,kategori:'SOP & panduan ustadz',untuk:'staf',isi:'',namaFile:j+'.pdf',ukuran:1,oleh:'khanza',ts});
              d.dokumen={l1:x('PDF lama',5),l2:x('Pindai lama',4)};localStorage.setItem(K,JSON.stringify(d));localStorage.setItem('mk_tema',t);}""", [tema])
            await masuk(pg, "khanza"); await pg.evaluate("([a,c])=>{__mqS.data.dokumenFile={l1:{file:a,untuk:'staf'},l2:{file:c,untuk:'staf'}};__nav.go('dokumen')}", [url("AD_ART_Contoh.pdf"), url("Pindai.pdf")]); await pg.wait_for_timeout(5000)
            d = await pg.evaluate("JSON.parse(localStorage.getItem('muawanahku_demo_v1')).dokumen")
            cek(nm + " PDF lama jadi teks", "Pasal 18" in d["l1"]["isi"], str(len(d["l1"]["isi"])))
            cek(nm + " hasil pindai jadi teks", "HASIL PINDAI" in d["l2"]["isi"]); await pg.screenshot(path=str(O / f"{nm}_1_daftar.png"))
            await pg.click("button:has-text('Tambah dokumen')"); await pg.set_input_files(".dk-unggah input", str(CTH / "AD_ART_Contoh.pdf")); await pg.wait_for_function("document.querySelector('.dk-unggah small').textContent.includes('Sudah menjadi ebook')")
            await pg.screenshot(path=str(O / f"{nm}_2_form.png")); cek(nm + " kategori AD/ART terpilih", await pg.locator(".dk-unggah ~ * select").first.input_value() == "AD/ART")
            await pg.click("button:text-is('Simpan')"); await pg.wait_for_timeout(900)
            d = await pg.evaluate("JSON.parse(localStorage.getItem('muawanahku_demo_v1'))"); k = [i for i, v in d["dokumen"].items() if v["judul"] == "AD ART Contoh"]
            cek(nm + " tersimpan teks saja", len(k) == 1 and not await pg.evaluate("k=>!!__mqS.data.dokumenFile[k]", k[0]) and "namaFile" not in d["dokumen"][k[0]]); isi = d["dokumen"][k[0]]["isi"]
            cek(nm + " kop & nomor halaman dibuang", "Dokumen Contoh Pondok" not in isi); cek(nm + " kalimat tersambung", "ditentukan lamanya dan berkedudukan di kota contoh, dengan" in isi)
            if nm == "terang_390": (O / "isi.txt").write_text(isi)
            await pg.evaluate("id=>__nav.go('dokumenBaca',{id})", k[0]); await pg.wait_for_timeout(700); await pg.screenshot(path=str(O / f"{nm}_3_baca.png"))
            await pg.click(".dk2-toc-k"); await pg.wait_for_timeout(200); n = await pg.locator(".dk2-toc>div button").count(); cek(nm + " daftar isi 6 bab 18 pasal", 24 <= n <= 26, str(n)); await pg.screenshot(path=str(O / f"{nm}_4_isi.png"))
            await pg.click(".dk2-toc>div button:has-text('Pasal 9')"); await pg.wait_for_timeout(700); y = await pg.evaluate("[...document.querySelectorAll('.dk2-isi h3')].find(x=>x.textContent==='Pasal 9').getBoundingClientRect().top"); cek(nm + " melompat ke Pasal 9", 40 < y < 260, str(y)); await pg.screenshot(path=str(O / f"{nm}_5_pasal.png"))
            cek(nm + " tidak meluber", await pg.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0)
            await pg.go_back(); await pg.wait_for_timeout(500); await pg.click("button:has-text('Tambah dokumen')"); await pg.set_input_files(".dk-unggah input", str(CTH / "Tata_Tertib.docx")); await pg.wait_for_function("document.querySelector('.dk-unggah small').textContent.includes('Sudah menjadi ebook')")
            t = await pg.input_value(".sheet textarea, textarea"); cek(nm + " Word terbaca", "# BAB I KETENTUAN" in t and "1. Bangun" in t and "Senin | Kamar 1" in t, repr(t[:160]))
            await pg.evaluate("__nav.go('fiqih')"); await pg.wait_for_timeout(1500); await pg.evaluate("[...document.querySelectorAll('button,[role=tab]')].filter(x=>x.textContent.trim()==='Kitab').pop()?.click()"); await pg.wait_for_timeout(900); await pg.screenshot(path=str(O / f"{nm}_6_kitab.png"))
            cek(nm + " tanpa Tambah PDF", await pg.locator("text=Tambah PDF").count() == 0); r = pg.locator(".fb-hk"); await r.first.scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / f"{nm}_6_kitab.png")); cek(nm + " 7 kitab ebook", await r.count() == 7, str(await r.count()))
            if await r.count():
                for i in range(await r.count()):
                    j = await r.nth(i).locator(".fq-baris-t b").inner_text(); await r.nth(i).click(); await pg.wait_for_timeout(700); s = await pg.evaluate("document.querySelector('#app,body').innerText"); cek(nm + " buka " + j, "tidak ditemukan" not in s and j.split()[-1] in s); await pg.go_back(); await pg.wait_for_timeout(600)
            await ctx.close()
        await b.close(); cek("tanpa galat", not err, str(err[:3])); print("EBOOK SALAH", len(salah))
asyncio.run(main())
