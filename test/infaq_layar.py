# Menu Infaq pengembangan aplikasi (QRIS) → test/out/infaq/   Harus "SALAH 0"
# Perlu: python3 build.py, lalu python3 -m http.server 8765 -d dist
import asyncio, json, re
from _jalur import OUT
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
D = OUT / "infaq"; D.mkdir(exist_ok=True); salah = []
# 24 infaq dan 2 catatan pemakaian CONTOH (nama dan angka karangan untuk uji)
CONTOH = """(() => { const S = __mqS, h = 864e5, n = ['Hamba Allah', 'Fulan bin Fulan', 'Contoh Satu', 'Hamba Allah', 'Contoh Dua', 'Fulanah'], t = {}; for (let i = 0; i < 24; i++) t['c' + i] = { nama: n[i % 6], jml: [10000, 50000, 20000, 100000, 25000, 150000][i % 6], ts: Date.now() - i * 2.6 * h }; S.data.infaqTampil = t;
  S.data.infaqPakai = { a: { judul: 'Contoh: Pemakaian dana Desember 2026', ket: 'Catatan contoh untuk uji tampilan.', tgl: '2026-12-28', butir: [{ n: 'Server dan penyimpanan', jml: 250000 }, { n: 'Nama domain muawanahqu.com', jml: 175000 }], ts: 2 }, b: { judul: 'Contoh: Pemakaian dana November 2026', ket: '', tgl: '2026-11-30', butir: [{ n: 'Perbaikan aplikasi', jml: 100000 }], ts: 1 } }; })()"""
def cek(n, ok, x=""):
    if not ok: salah.append((n, x))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def buka(w, h, tema, kind, uid, ua=None):
            c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", **({"user_agent": ua} if ua else {})); g = await c.new_page(); g.set_default_timeout(12000)
            g.on("pageerror", lambda e: salah.append(("JS", str(e)[:200])))
            await g.add_init_script("localStorage.setItem('mk_user',JSON.stringify(%s));localStorage.setItem('mq:adzan','0');localStorage.setItem('mk_tema','%s');localStorage.setItem('mq:panduan-lewati','1')" % (json.dumps({"kind": kind, "id": uid}), tema))
            await g.goto(URL); await g.wait_for_timeout(1500); return c, g
        async def alur(nama, w, h, tema, kind, uid):
            c, g = await buka(w, h, tema, kind, uid)
            async def foto(f):
                await g.wait_for_timeout(350); await g.screenshot(path=str(D / f"{nama}_{f}.png"), full_page=f != "0_akun")
                lu = await g.evaluate("document.documentElement.scrollWidth-innerWidth"); cek(f"{nama} {f} meluber", lu <= 1, lu)
            await g.evaluate("__nav.setTab('akun')"); await g.wait_for_timeout(500); baris = g.locator("button.menu-row", has_text="Infaq Pengembangan MuawanahQu"); cek(nama + " baris di Akun", await baris.count() == 1); await baris.scroll_into_view_if_needed(); await foto("0_akun")
            await baris.click(); await g.wait_for_selector(".inf-buka"); cek(nama + " riwayat kosong ramah", await g.locator("text=Belum ada infaq yang tercatat").count() == 1); cek(nama + " nominal belum tampil", await g.locator(".inf-pilih").count() == 0); await foto("0b_pembuka_kosong")
            await g.evaluate(CONTOH); await g.evaluate("__nav.back()"); await g.wait_for_timeout(500); await g.evaluate("__nav.go('infaq')"); await g.wait_for_selector(".inf-rw li"); t = await g.locator(".inf-rw li").all_inner_texts(); cek(nama + " riwayat 20 terbaru", len(t) == 20 and "Hamba Allah" in t[0] and "Berinfaq sebesar Rp10.000" in t[0], t[:2]); await foto("0c_pembuka")
            await g.click("text=Tampilkan lagi"); cek(nama + " riwayat lanjut", await g.locator(".inf-rw li").count() == 24)
            await g.click("text=Lihat kabar terbaru"); await g.wait_for_selector(".ik li"); t = await g.locator(".ik li").all_inner_texts(); cek(nama + " laporan per bulan", len(t) >= 2 and sum(int(re.search(r"Total transaksi\s*(\d+)", x).group(1)) for x in t) == 24, t); await foto("0d_laporan")
            await g.locator(".seg button", has_text="Pemakaian Dana").click(); await g.wait_for_selector(".ik-total"); t = await g.locator(".ik li").all_inner_texts(); cek(nama + " pemakaian dan total", len(t) == 2 and "Rp425.000" in t[0].replace("\n", " "), t); await foto("0e_pemakaian")
            await g.evaluate("__nav.back()"); await g.wait_for_selector(".inf-buka"); await g.wait_for_timeout(400); await g.click("text=Infaq sekarang"); await g.wait_for_selector(".inf-pilih"); cek(nama + " penjelasan tidak diulang", await g.locator("text=Insyaallah jadi amal jariyah").count() == 0); t = await g.locator(".inf-pilih button").all_inner_texts(); cek(nama + " nominal", t == ["20.000", "50.000", "100.000", "150.000", "200.000", "250.000"], t); await foto("1_pilih")
            lanjut = g.locator(".inf .btn", has_text="Lanjut"); cek(nama + " kosong tertahan", await lanjut.is_disabled()); await g.click(".inf-pilih button >> nth=1"); cek(nama + " tombol mengisi nominal", await g.input_value(".inf-isi input") == "50.000"); await foto("1b_tekan"); await g.fill(".inf-isi input", "9999"); cek(nama + " di bawah 10 ribu tertahan", await lanjut.is_disabled())
            await g.fill(".inf-isi input", "75000"); cek(nama + " titik ribuan", await g.input_value(".inf-isi input") == "75.000"); await foto("2_sendiri")
            await lanjut.click(); await g.wait_for_timeout(300); cek(nama + " nama wajib", await g.locator(".inf-qris").count() == 0); await g.fill(".field:has-text('Nama') .in", "Fulan"); await lanjut.click(); await g.wait_for_selector(".inf-qris"); await g.wait_for_timeout(500); cek(nama + " gambar QRIS tampil", await g.evaluate("document.querySelector('.inf-qris').naturalWidth") == 1080); cek(nama + " nominal di langkah", await g.locator(".inf-cara", has_text="Rp75.000").count() == 1); await foto("3_bayar")
            await g.evaluate("__nav.back()"); await g.wait_for_selector(".inf-buka"); await g.wait_for_timeout(400); await g.evaluate("__nav.back()"); await g.wait_for_timeout(400); await g.evaluate("__nav.go('infaq')"); await g.wait_for_selector(".inf-qris"); cek(nama + " pembayaran tertunda langsung dilanjutkan", await g.locator(".inf-buka").count() == 0)
            async with g.expect_download() as u: await g.click("text=Simpan gambar QRIS")
            cek(nama + " gambar tersimpan", (await u.value).suggested_filename == "QRIS Infaq MuawanahQu.png", (await u.value).suggested_filename)
            await g.reload(); await g.wait_for_function("window.__nav"); await g.wait_for_timeout(900); await g.evaluate("__nav.go('infaq')"); await g.wait_for_selector(".inf-qris"); await g.click("text=Saya sudah berinfaq"); await g.wait_for_selector("text=Jazakumullahu khairan"); await foto("4_selesai"); await c.close()
        async def tertutup(n, kind, uid, ua=None):
            c, g = await buka(390, 844, "terang", kind, uid, ua); await g.evaluate("__nav.setTab('akun')"); await g.wait_for_timeout(500); cek("tersembunyi: " + n, await g.locator("text=Infaq Pengembangan MuawanahQu").count() == 0)
            await g.evaluate("__nav.go('infaq')"); await g.wait_for_timeout(400); cek("layar tertutup: " + n, await g.locator(".inf-pilih,.inf-buka").count() == 0)
            for m in ["infaqIsi", "infaqKabar"]: await g.evaluate(f"__nav.go('{m}')"); await g.wait_for_timeout(400); cek(f"{m} tertutup: " + n, await g.locator(".inf-pilih,.seg").count() == 0)
            await c.close()
        # banner Beranda (selalu tampil), menu Infaq, dan pop-up tiap membuka Games/Kitab/Tajwid
        async def ajakan(nama, w, h, tema, kind, uid):
            c, g = await buka(w, h, tema, kind, uid); await g.evaluate("window.__ujiInfaq=1"); lb = g.locator(".inf-ajak"); kt = g.locator(".inf-banner")
            async def foto(f): await g.wait_for_timeout(450); await g.screenshot(path=str(D / f"{nama}_{f}.png")); cek(f"{nama} {f} meluber", await g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1)
            cek(nama + " kartu di Beranda", await kt.count() == 1); cek(nama + " menu Infaq", await g.locator(".home-menu .tile", has_text="Infaq").count() == 1 or await g.evaluate("[...document.querySelectorAll('.home-menu button')].some(b=>b.innerText.trim()==='Infaq')")); await foto("beranda")
            await g.evaluate("localStorage.setItem('mq:infaq-tutup',new Date(Date.now()+252e5).toISOString().slice(0,10))"); await g.reload(); await g.wait_for_selector(".inf-banner"); await g.evaluate("window.__ujiInfaq=1"); cek(nama + " banner tetap tampil", await kt.count() == 1 and await kt.locator("[aria-label^=Tutup]").count() == 0); cek(nama + " Beranda tanpa pop-up", await lb.count() == 0)
            for m in ["fiqih", "tajwid", "fiqih"]: # dibuka dua kali = muncul dua kali
                await g.evaluate(f"__nav.go('{m}')"); await lb.wait_for(timeout=6000); await foto(m); await g.click("text=Nanti saja"); await g.wait_for_timeout(500); cek(f"{nama} {m} pop-up tertutup", await lb.count() == 0)
                await g.evaluate("__nav.go('tentang')"); await g.wait_for_timeout(300); await g.evaluate("__nav.back()"); await g.wait_for_timeout(1300); cek(f"{nama} {m} kembali dari dalam tidak muncul lagi", await lb.count() == 0); await g.evaluate("__nav.back()"); await g.wait_for_timeout(400)
            await g.evaluate("__nav.go('tajwid')"); await g.wait_for_timeout(1500); cek(nama + " keempat kalinya tidak muncul", await lb.count() == 0); await g.evaluate("__nav.back()"); await g.wait_for_timeout(400)
            for m, n in [("dewasa", 1), ("balita", 0), ("anak", 0), ("remaja", 1)]:
                await g.evaluate("localStorage.removeItem('mq:infaq-kali')"); await g.evaluate("__nav.go('kuis')"); await g.wait_for_timeout(1300)
                if await lb.count(): await g.click("text=Nanti saja"); await g.wait_for_timeout(500)
                await g.locator(".gi-awal button, .gi-mode button").nth(["balita", "anak", "remaja", "dewasa"].index(m)).click(); await g.wait_for_timeout(500)
                if await lb.count(): await g.click("text=Nanti saja"); await g.wait_for_timeout(500)
                await g.evaluate("__nav.back()"); await g.wait_for_timeout(400); await g.evaluate("__nav.go('kuis')"); await g.wait_for_timeout(1500); k = await lb.count(); cek(f"{nama} Games {m}", k == n, k)
                if m == "dewasa": await foto("games")
                if k: await g.click("text=Infaq sekarang"); await g.wait_for_selector(".inf-buka"); await g.evaluate("__nav.back()"); await g.wait_for_timeout(1300); cek(f"{nama} kembali dari infaq tidak muncul lagi", await lb.count() == 0)
                await g.evaluate("__nav.home()"); await g.wait_for_timeout(500)
            await c.close()
        # tamu: kartu, menu, pop-up maksimal 3 kali, konfirmasi berperan tamu, data infaq tertutup
        async def tamu(nama, w, h, tema):
            c, g = await buka(w, h, tema, "tamu", "tamu"); await g.wait_for_selector(".tmh"); await g.evaluate("window.__ujiInfaq=1"); lb = g.locator(".inf-ajak")
            async def foto(f): await g.wait_for_timeout(450); await g.screenshot(path=str(D / f"tamu_{nama}_{f}.png")); cek(f"tamu {nama} {f} meluber", await g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1)
            cek(nama + " tamu: kartu", await g.locator(".inf-banner").count() == 1); cek(nama + " tamu: menu", await g.locator(".tm-ubin .tile", has_text="Infaq").count() == 1); await g.locator(".inf-banner").scroll_into_view_if_needed(); await foto("beranda")
            for m in ["fiqih", "maktabah", "tajwid"]:
                await g.evaluate(f"__nav.go('{m}')"); await lb.wait_for(timeout=6000); await g.click("text=Nanti saja"); await g.wait_for_timeout(500); await g.evaluate("__nav.back()"); await g.wait_for_timeout(400)
            await g.evaluate("__nav.go('fiqih')"); await g.wait_for_timeout(1500); cek(nama + " tamu: keempat kalinya tidak muncul", await lb.count() == 0); await g.evaluate("__nav.back()"); await g.wait_for_timeout(400)
            await g.evaluate(CONTOH); await g.click(".inf-banner"); await g.wait_for_selector(".inf-rw li"); await foto("pembuka"); await g.click("text=Lihat kabar terbaru"); await g.wait_for_selector(".ik li"); await foto("laporan"); await g.locator(".seg button", has_text="Pemakaian Dana").click(); await g.wait_for_selector(".ik-total"); await foto("pemakaian"); await g.evaluate("__nav.back()"); await g.wait_for_selector(".inf-buka"); await g.wait_for_timeout(400); await g.click("text=Infaq sekarang"); await g.fill(".inf-isi input", "25000"); await g.fill(".field:has-text('Nama') .in", "Tamu Baik"); await foto("isi"); await g.click("text=Lanjut Pembayaran"); await g.click("text=Saya sudah berinfaq"); await g.wait_for_selector("text=Jazakumullahu khairan")
            d = await g.evaluate("Object.values(__mqS.data.infaq)"); cek(nama + " tamu: konfirmasi", len(d) == 1 and d[0]["peran"] == "tamu" and d[0]["jml"] == 25000, d)
            await g.evaluate("__nav.home()"); await g.evaluate("__nav.go('infaqAdmin')"); await g.wait_for_timeout(500); cek(nama + " tamu: data infaq tertutup", await g.locator(".ia").count() == 0); await c.close()
        await asyncio.gather(tamu("hp", 390, 844, "terang"), tamu("gelap", 360, 740, "gelap"), tamu("pc", 1366, 860, "terang"))
        await asyncio.gather(ajakan("hp", 390, 844, "terang", "wali", "t002"), ajakan("hp_gelap", 390, 844, "gelap", "staff", "ugi"), ajakan("pc", 1366, 860, "terang", "staff", "admin"))
        await asyncio.gather(alur("hp", 390, 844, "terang", "wali", "t002"), alur("hp_gelap", 390, 844, "gelap", "staff", "ugi"), alur("kecil", 320, 640, "terang", "wali", "t002"), alur("pc", 1366, 860, "terang", "staff", "ugi"), alur("pc_gelap", 1366, 860, "gelap", "wali", "t002"),
            tertutup("aplikasi iPhone", "wali", "t002", "Mozilla/5.0 (iPhone) MuawanahQuiOS"))
        await b.close()
    print("SALAH", len(salah)); [print(x) for x in salah]
asyncio.run(main())
