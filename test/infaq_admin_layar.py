# Uji data infaq: konfirmasi dari wali dan ustadz (dengan dan tanpa nama), daftar & pendapatan di Admin, tandai masuk, catat, hapus. Harus "SALAH 0".
# Perlu: python3 build.py, lalu python3 -m http.server 8765 -d dist
import asyncio, io, time
from PIL import Image
from pathlib import Path
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"; D = Path(__file__).parent / "out" / "infaq_admin"; D.mkdir(parents=True, exist_ok=True); salah = []
def cek(n, ok, x=""):
    if not ok: salah.append(n); print("SALAH", n, x)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def alur(nama, w, h, tema):
            c = await b.new_context(viewport={"width": w, "height": h}); g = await c.new_page(); await g.add_init_script("window.__AI_MOCK=async()=>JSON.stringify({berhasil:true,jumlah:50000,tanggal:new Date(Date.now()+252e5).toISOString().slice(0,10),penerima:'MUAWANAHQU',ref:'RRN 123456'})"); g.on("pageerror", lambda e: cek(nama + " galat", False, str(e)[:200]))
            async def akun(kind, uid):
                await g.goto(URL); await g.evaluate("([k,u,t])=>{localStorage.setItem('mk_user',JSON.stringify({kind:k,id:u}));localStorage.setItem('mk_tema',t);localStorage.setItem('mq:adzan','0')}", [kind, uid, tema]); await g.goto(URL); await g.wait_for_function("window.__nav&&window.__mqS&&window.__mqS.ready", timeout=30000); await g.wait_for_timeout(900)
            async def foto(f):
                await g.wait_for_timeout(450); await g.screenshot(path=str(D / f"{nama}_{f}.png")); cek(f"{nama} {f} meluber", await g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1)
            async def infaq(jml, isi, sembunyi=False):
                await g.evaluate("__nav.go('infaq')"); await g.click("text=Infaq sekarang"); await g.fill(".inf-isi input", jml)
                for k, v in isi.items(): await g.fill(f".field:has-text('{k}') .in", v)
                if sembunyi: await g.check(".inf-cek input")
                await g.click("text=Lanjut Pembayaran")
            uang = lambda: g.evaluate("[...document.querySelectorAll('.ia-uang b')].map(x=>x.textContent.replace(/\\s/g,''))")
            await akun("wali", "t002"); await infaq("50000", {"Nama": "Fulan bin Fulan", "Nomor HP": "123", "Email": "fulan@contoh.id"}); await g.wait_for_timeout(300); cek(nama + " nomor keliru ditolak", await g.locator(".inf-qris").count() == 0)
            await g.fill(".field:has-text('Nomor HP') .in", "0812 0000 0000"); await g.evaluate("window.scrollTo(0,9999)"); await foto("1_isi"); await g.click("text=Lanjut Pembayaran"); gb = io.BytesIO(); Image.new("RGB", (900, 1900), "#20A060").save(gb, "PNG")
            await g.set_input_files(".inf input[type=file]", {"name": "bukti.png", "mimeType": "image/png", "buffer": gb.getvalue()}); await g.wait_for_selector(".inf-bukti"); await g.evaluate("window.scrollTo(0,9999)"); await foto("1b_bukti"); await g.click("text=Kirim bukti"); await g.wait_for_selector("text=Jazakumullahu khairan")
            await akun("staff", "ugi"); await infaq("20000", {"Nama": "Zaid"}, True); await g.click("text=Saya sudah berinfaq"); await g.wait_for_selector("text=Jazakumullahu khairan")
            await g.evaluate("__nav.home()"); await g.wait_for_timeout(300); await g.evaluate("__nav.go('infaqAdmin')"); await g.wait_for_selector("text=Halaman ini hanya untuk Admin")
            d = await g.evaluate("Object.values(__mqS.data.infaq)"); cek(nama + " dua konfirmasi", len(d) == 2 and all(x["status"] == "baru" and "oleh" not in x for x in d), d)
            await akun("staff", "admin"); await g.evaluate("__nav.go('infaqAdmin')"); await g.wait_for_selector(".ia-baris"); cek(nama + " menunggu konfirmasi", await g.locator("text=Menunggu konfirmasi (2)").count() == 1)
            cek(nama + " belum dihitung", await uang() == ["Rp0", "Rp0"], await uang()); cek(nama + " tersembunyi ditandai", await g.locator(".ia-baris:has-text('Nama disembunyikan')").count() == 1); await g.wait_for_selector("text=Bukti cocok"); await foto("2_daftar")
            await g.click(".ia-baris:has-text('Fulan')"); await g.wait_for_selector(".ia-bukti li"); cek(nama + " lima pemeriksaan cocok", await g.locator(".ia-bukti li.ok").count() == 5, await g.locator(".ia-bukti li").all_inner_texts()); await foto("3_rinci"); cek(nama + " tautan WA", await g.locator("a[href^='https://wa.me/6281200000000']").count() == 1)
            await g.click("text=Uang sudah masuk"); await g.wait_for_timeout(500); cek(nama + " dihitung sesudah masuk", await uang() == ["Rp50.000", "Rp50.000"], await uang())
            await g.click("text=Catat sendiri"); await g.fill(".field:has-text('Jumlah') .in", "100000"); await g.fill(".field:has-text('Nama') .in", "Budi"); await g.fill(".field:has-text('Tanggal') .in", "2026-01-05"); await g.locator(".sheet .btn", has_text="Simpan").click(); await g.wait_for_timeout(500)
            cek(nama + " catatan bulan lalu", await uang() == ["Rp50.000", "Rp150.000"], await uang()); await foto("4_akhir")
            await g.click(".ia-baris:has-text('Zaid')"); await g.click("text=Uang sudah masuk"); await g.wait_for_timeout(500); t = await g.evaluate("Object.values(__mqS.data.infaqTampil)"); cek(nama + " data tampil tanpa kontak", len(t) == 3 and all(set(x) == {"nama", "jml", "ts"} for x in t) and "Zaid" not in str(t), t)
            await akun("wali", "t002"); K = ".inf-kapsul button"; await g.wait_for_selector(K, timeout=9000); t0 = time.time(); await foto("5_beranda"); nm = await g.locator(".inf-kapsul b").all_inner_texts(); cek(nama + " infaq sepekan, terbaru dulu, tanpa yang lama", nm == ["Hamba Allah", "Fulan bin Fulan"], nm)
            cek(nama + " kapsul di atas tab bawah", await g.evaluate("(()=>{const k=[...document.querySelectorAll('.inf-kapsul button')].map(e=>e.getBoundingClientRect()),n=document.querySelector('.bnav');if(k[1].top-k[0].bottom<3)return false;if(!n||!n.offsetHeight)return true;const b=n.getBoundingClientRect();return k[1].bottom<=b.top&&b.top-k[1].bottom<90})()"))
            await g.wait_for_selector(K, state="detached", timeout=11000); cek(nama + " hilang sekitar 7 detik", 6.5 < time.time() - t0 < 9, time.time() - t0); await g.wait_for_timeout(2500); cek(nama + " sekali tiap dibuka", await g.locator(K).count() == 0)
            await akun("tamu", "tamu"); await g.wait_for_selector(K, timeout=9000); await g.wait_for_timeout(400); await foto("7_tamu"); r = await g.locator(K).first.bounding_box(); x, y = r["x"] + r["width"] / 2, r["y"] + 20
            await g.mouse.move(x, y); await g.mouse.down(); await g.mouse.move(x + 30, y, steps=4); await g.mouse.move(x + 110, y, steps=5); await g.mouse.up(); await g.wait_for_timeout(500); cek(nama + " digeser menutup", await g.locator(K).count() == 0 and await g.evaluate("!__nav.top"))
            await akun("tamu", "tamu"); await g.wait_for_selector(K, timeout=9000); await g.locator(K).first.click(); await g.wait_for_timeout(500); cek(nama + " ditekan membuka Infaq", await g.evaluate("__nav.top&&__nav.top.screen") == "infaq"); await g.evaluate("__nav.back()")
            await akun("staff", "admin"); await g.evaluate("__nav.go('infaqAdmin')"); await g.click(".ia-baris:has-text('Zaid')"); await g.click("text=Tidak masuk"); await g.wait_for_timeout(500); cek(nama + " tidak masuk", await uang() == ["Rp50.000", "Rp150.000"], await uang())
            await g.click(".ia-baris:has-text('Budi')"); await g.locator(".sheet .btn", has_text="Hapus").click(); await g.wait_for_timeout(300); await g.locator("button", has_text="Hapus").last.click(); await g.wait_for_timeout(500); cek(nama + " tampil ikut terhapus", await g.evaluate("Object.keys(__mqS.data.infaqTampil).length") == 1); cek(nama + " terhapus", await g.locator(".ia-baris").count() == 2, await g.locator(".ia-baris").count())
            # catatan pemakaian dana: isi, ubah, tampil untuk wali, hapus
            await g.click("text=Catat pemakaian dana"); await g.wait_for_selector("text=Belum ada catatan"); await g.click(".btn:has-text('Catat pemakaian')"); simpan = g.locator(".sheet .btn", has_text="Simpan")
            await g.fill(".sheet .field:has-text('Judul') .in", "Contoh pemakaian"); await simpan.click(); await g.wait_for_timeout(300); cek(nama + " rincian wajib", await g.locator(".sheet").count() == 1)
            r = g.locator(".ik-isi > div"); await r.nth(0).locator("input").nth(0).fill("Server"); await r.nth(0).locator("input").nth(1).fill("250000"); await g.click("text=Tambah rincian"); await r.nth(1).locator("input").nth(0).fill("Domain"); await simpan.click(); await g.wait_for_timeout(300); cek(nama + " jumlah wajib", await g.locator(".sheet").count() == 1)
            await r.nth(1).locator("input").nth(1).fill("175000"); cek(nama + " total dijumlahkan", "Rp425.000" in await g.inner_text(".ik-jml")); await foto("8_pakai_isi"); await simpan.click(); await g.wait_for_selector(".sheet", state="detached"); cek(nama + " catatan tersimpan", "Rp425.000" in await g.inner_text(".ia-baris:has-text('Contoh pemakaian')")); await foto("9_pakai_daftar")
            await g.click(".ia-baris:has-text('Contoh pemakaian')"); await g.click("[aria-label='Hapus rincian 2']"); await simpan.click(); await g.wait_for_selector(".sheet", state="detached"); d = await g.evaluate("Object.values(__mqS.data.infaqPakai)"); cek(nama + " catatan diubah", len(d) == 1 and d[0]["butir"] == [{"n": "Server", "jml": 250000}] and set(d[0]) == {"judul", "ket", "tgl", "butir", "ts"}, d)
            await akun("wali", "t002"); await g.evaluate("__nav.go('infaqPakai')"); await g.wait_for_selector("text=Halaman ini hanya untuk Admin"); await g.evaluate("__nav.back()"); await g.wait_for_timeout(400); await g.evaluate("__nav.go('infaqKabar')"); await g.locator(".seg button", has_text="Pemakaian Dana").click(); await g.wait_for_selector(".ik li:has-text('Contoh pemakaian')"); cek(nama + " tampil untuk wali", "Rp250.000" in await g.inner_text(".ik-total"))
            await akun("staff", "admin"); await g.evaluate("__nav.go('infaqPakai')"); await g.click(".ia-baris:has-text('Contoh pemakaian')"); await g.locator(".sheet .btn", has_text="Hapus").click(); await g.wait_for_timeout(300); await g.locator("button", has_text="Hapus").last.click(); await g.wait_for_timeout(500); cek(nama + " catatan terhapus", await g.evaluate("Object.keys(__mqS.data.infaqPakai).length") == 0)
            await c.close()
        await asyncio.gather(alur("hp", 390, 844, "terang"), alur("hp_gelap", 360, 740, "gelap"), alur("pc", 1366, 860, "terang")); await b.close()
    print("SALAH", len(salah))
asyncio.run(main())
