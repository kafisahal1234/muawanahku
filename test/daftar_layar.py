# Pendaftaran santri baru: situs SMA (HP) dan SMP (PC) diisi sampai terkirim, lalu masuk ke layar Admin, bukti dibaca AI tiruan, status, catatan, hapus.
# Kiriman ke Firebase dicegat, tidak ada yang sampai ke database pondok. Harus "DAFTAR SALAH 0". Perlu python3 build.py dan server dist :8765.
import asyncio, functools, io, json, threading; from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image; from playwright.async_api import async_playwright
from _jalur import OUT, ROOT
SALAH = []; AKTIF = "aktif: true" in (ROOT / "src/psb_data.js").read_text()
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
class Diam(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def layani(j):
    s = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Diam, directory=str(ROOT / "dist-daftar" / j))); threading.Thread(target=s.serve_forever, daemon=True).start(); return f"http://127.0.0.1:{s.server_port}/"
def gambar(): b = io.BytesIO(); Image.effect_noise((2400, 3200), 60).convert("RGB").save(b, "JPEG", quality=80); return b.getvalue()
ISI = {"nama": "Fulan Contoh", "panggilan": "Fulan", "tempat": "Metro", "sekolah": "SMP Contoh", "alamat": "Jalan Contoh 1"}; ALAMAT = {"prov": "Lampung", "kab": "Kota Metro", "kec": "Metro Utara", "desa": "Banjarsari"}
ORTU = {"ayah": "Ayah Contoh", "kerjaAyah": "Petani", "ibu": "Ibu Contoh", "kerjaIbu": "Guru", "hpIbu": "0812 0000 1234"}
async def situs(b, j, w, h, tema):
    n = f"{j}_{w}_{tema}"; c = await b.new_context(viewport={"width": w, "height": h}, color_scheme=tema, device_scale_factor=2); pg = await c.new_page(); pg.set_default_timeout(9000); pg.on("pageerror", lambda e: cek(False, f"{n} galat {str(e)[:200]}"))
    terima, jawab = [], [503]
    async def cegat(r): terima.append(json.loads(r.request.post_data)); await r.fulfill(status=jawab[0], content_type="application/json", body="{}")
    await pg.route("https://firestore.googleapis.com/**", cegat); await pg.goto(layani(j.lower()))
    # setelah ditolak, fokus pindah ke isian pertama yang salah; ditunggu dulu supaya ketikan berikutnya tidak nyasar saat mesin lambat
    async def tolak(): await pg.click("text=Lanjut"); await pg.wait_for_function("(e=>e&&document.activeElement&&document.activeElement.id==='f-'+e.id.slice(2))(document.querySelector('.g'))")
    async def pilih(k, v):
        await pg.click("#f-" + k); await pg.wait_for_selector(".lbr[open]")
        if await pg.locator(".cari input").count(): await pg.fill(".cari input", v[:6].lower())
        await pg.locator(".dft button", has_text=v).first.click(); cek(await pg.locator(".lbr").count() == 0 and v.replace("Kabupaten", "Kab.") in await pg.inner_text("#f-" + k), f"{n} {k} tidak langsung terpilih")
    async def foto(k): await pg.wait_for_timeout(200); await pg.screenshot(path=str(OUT / f"daftar_{n}_{k}.png"), full_page=True); cek(await pg.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"{n} {k} melebar")
    cek(j in await pg.inner_text("h1"), f"{n} judul"); await foto("1")
    await tolak(); cek(await pg.locator(".g").count() == 10, f"{n} isian wajib {await pg.locator('.g').count()}")
    for k, v in ISI.items(): await pg.fill("#f-" + k, v)
    await pilih("prov", "Bali"); await pilih("kab", "Kabupaten Badung")
    for k, v in ALAMAT.items(): await pilih(k, v); cek(k != "prov" or "Badung" not in await pg.inner_text("#f-kab"), f"{n} kabupaten lama tertinggal")
    await foto("1b")
    await pg.click("#f-prov"); await pg.fill(".cari input", "zzz"); cek("Tidak ditemukan" in await pg.inner_text(".lbr"), f"{n} cari kosong"); await pg.fill(".cari input", ""); await pg.wait_for_timeout(300); await pg.screenshot(path=str(OUT / f"daftar_{n}_panel.png")); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(100); cek(await pg.locator(".lbr").count() == 0, f"{n} panel tidak tertutup")
    await pg.click("#f-lahir"); await pg.click(".kisi >> text=2012"); await pg.click(".kisi >> text=Februari"); cek(await pg.locator(".kisi button").count() == 29, f"{n} Februari 2012"); await pg.click(".tahap >> text=Februari"); await pg.click(".kisi >> text=Mei"); await pg.wait_for_timeout(300); await pg.screenshot(path=str(OUT / f"daftar_{n}_tanggal.png")); await pg.locator(".kisi button").nth(3).click(); cek(await pg.inner_text("#f-lahir") == "4 Mei 2012", f"{n} tanggal lahir")
    await pg.click("text=Lanjut"); await pg.wait_for_selector("#f-ayah"); await tolak(); cek(await pg.locator(".g").count() == 6, f"{n} orang tua wajib, HP cukup satu")
    for k, v in ORTU.items(): await pg.fill("#f-" + k, v)
    await tolak(); cek(await pg.locator(".g").count() == 1, f"{n} rekomendasi wajib"); await pilih("rekomendasi", "Tidak ada"); cek(await pg.locator("#n-rekomendasi").count() == 0, f"{n} nama tidak perlu")
    for x in ["0812 345", "0812 0000 0000", "7123456789"]: await pg.fill("#f-hpIbu", x); await tolak(); cek(await pg.locator(".g").count() == 1, f"{n} nomor {x} diterima")
    await pg.fill("#f-hpIbu", ORTU["hpIbu"])
    await pilih("rekomendasi", "Lainnya"); await pilih("rekomendasi", "Teman"); await pg.fill("#n-rekomendasi", "Teman Contoh"); await pg.wait_for_timeout(300)
    await pg.reload(); await pg.wait_for_selector("#f-ayah"); cek(await pg.input_value("#f-hpIbu") == ORTU["hpIbu"], f"{n} isian hilang saat dimuat ulang"); await foto("2")
    await pg.click("text=Lanjut"); await pg.wait_for_selector(".bayar"); g = gambar(); await foto("3a"); await pg.check(".setuju input"); await pg.click("text=Kirim pendaftaran"); cek("bukti" in await pg.inner_text(".gp") and not terima, f"{n} bukti wajib"); await pg.uncheck(".setuju input")
    await pg.locator("input[type=file]").nth(0).set_input_files({"name": "bukti.jpg", "mimeType": "image/jpeg", "buffer": g})
    await pg.wait_for_function("document.querySelectorAll('.u .ok').length===1"); await foto("3")
    await pg.click("text=Kirim pendaftaran"); cek("Centang" in await pg.inner_text(".gp") and not terima, f"{n} pernyataan wajib")
    await pg.check(".setuju input"); await pg.click("text=Kirim pendaftaran"); await pg.wait_for_selector("text=ada gangguan"); jawab[0] = 200
    await pg.click("text=Kirim pendaftaran"); await pg.wait_for_selector(".nomor"); await foto("4"); a, z = terima[-2]["writes"], terima[-1]["writes"]
    cek(len(z) == 2 and a[0]["update"]["name"] == z[0]["update"]["name"], f"{n} kiriman ulang harus id yang sama"); cek(z[1]["update"]["name"].endswith("_bukti") and len(z[1]["update"]["fields"]["isi"]["stringValue"]) <= 900000, f"{n} bukti")
    cek(await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('mqd:')).length") == 0, f"{n} isian tertinggal di HP"); wa = await pg.get_attribute(".jadi a", "href"); cek("6281244254425" in wa and (await pg.inner_text(".nomor")) in wa, f"{n} tautan WA"); await c.close()
    pol = lambda v: v.get("stringValue", int(v["integerValue"]) if "integerValue" in v else [x["stringValue"] for x in v.get("arrayValue", {}).get("values", [])])
    return {x["update"]["name"].split("/documents/mk_")[1]: {k: pol(v) for k, v in x["update"]["fields"].items()} for x in z}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.gstatic.com 127.0.0.1"]); d = {**await situs(b, "SMA", 390, 844, "light"), **await situs(b, "SMP", 1366, 768, "dark")}
        for w, h, tema in [(390, 844, "terang"), (1366, 768, "gelap")]:
            c = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2); g = await c.new_page(); g.on("pageerror", lambda e: cek(False, f"admin galat {str(e)[:200]}")); await g.goto("http://localhost:8765/")
            await g.add_init_script("window.__AI_MOCK=async()=>JSON.stringify({berhasil:true,jumlah:250000,tanggal:new Date(Date.now()+252e5).toISOString().slice(0,10),penerima:'YAYASAN WAKAF HARTATI SUYOKO',rekening:'7158558558',ref:'FT123'})")
            async def akun(k, u): await g.evaluate("([k,u,t])=>{localStorage.setItem('mk_user',JSON.stringify({kind:k,id:u}));localStorage.setItem('mk_tema',t);localStorage.setItem('mq:adzan','0')}", [k, u, tema]); await g.goto("http://localhost:8765/"); await g.wait_for_function("window.__nav&&window.__mqS&&window.__mqS.ready", timeout=30000); await g.wait_for_timeout(900)
            foto = lambda k: g.screenshot(path=str(OUT / f"daftar_admin_{w}_{k}.png"))
            await akun("tamu", "tamu"); await g.evaluate("__nav.setTab('info')"); await g.wait_for_selector("#tm-psb"); cek(await g.locator("#tm-psb a[href*='daftars']").count() == (2 if AKTIF else 0), "tombol daftar tamu"); await g.locator("#tm-psb a").last.scroll_into_view_if_needed(); await g.wait_for_timeout(400); await foto("tamu")
            await akun("staff", "syamsul"); await g.evaluate("__nav.go('pendaftarAdmin')"); await g.wait_for_selector("text=Halaman ini hanya untuk Admin")
            await akun("staff", "admin"); await g.evaluate("""d=>{const k='muawanahku_demo_v1',o=JSON.parse(localStorage.getItem(k)||'{}');for(const [n,v] of Object.entries(d)){const [c,i]=n.split('/');(o[c]=o[c]||{})[i]=v}localStorage.setItem(k,JSON.stringify(o))}""", d); await akun("staff", "admin")
            await g.evaluate("__nav.go('dataMaster')"); await g.click("text=Pendaftar Santri Baru"); await g.wait_for_selector(".ia-baris"); cek(await g.locator(".ia-baris").count() == 2, "dua pendaftar"); await g.wait_for_selector("text=Bukti berbeda", timeout=8000); await foto("daftar")
            cek(await g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, "admin melebar")
            await g.locator(".seg button", has_text="SMA").click(); await g.wait_for_timeout(400); cek(await g.locator(".ia-baris").count() == 1, "saring SMA"); await g.click(".ia-baris"); await g.wait_for_selector(".ia-bukti li"); await g.wait_for_timeout(700); await foto("rincian")
            t = await g.inner_text(".sheet"); cek(all(x in t for x in ["2012", "SMP Contoh", "Metro Utara", "Banjarsari", "Ayah Contoh", "Teman: Teman Contoh", "Rp250.000"]), "rincian kurang")
            wa = await g.get_attribute(".psb-t a", "href"); cek("6281200001234" in wa and "sudah%20kami%20terima" in wa, "pesan WA bayar"); await g.evaluate("document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true)")
            await g.click("text=Sudah masuk, kabari ibu"); await g.wait_for_selector("text=Diterima di pondok?"); await g.wait_for_timeout(300); await foto("langkah2"); await g.click("text=Diterima, kabari ibu"); await g.wait_for_selector("text=Kirim lagi kabarnya"); await g.wait_for_timeout(300); await foto("langkah3"); await g.click("text=Kembali ke keputusan"); await g.wait_for_selector("text=Diterima di pondok?"); await g.fill(".sheet textarea", "Lunas"); await g.click("text=Simpan catatan"); await g.wait_for_timeout(500); x = [v for k, v in (await g.evaluate("__mqS.data.pendaftar")).items() if v["jenjang"] == "SMA"][0]; cek(x["status"] == "bayar" and x["catatan"] == "Lunas" and x["nama"] == "Fulan Contoh", f"status {x['status']}")
            await g.click("text=Hapus pendaftar"); await g.wait_for_timeout(300); await g.locator("button", has_text="Hapus").last.click(); await g.wait_for_timeout(800); cek(await g.evaluate("Object.keys(__mqS.data.pendaftar).length+'/'+Object.keys(__mqS.data.pendaftarBerkas).length") == "1/1", "hapus beserta berkas"); await c.close()
        await b.close()
    print("DAFTAR SALAH", len(SALAH))
asyncio.run(main())
