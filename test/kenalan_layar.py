# Uji v9.32: tamu mengisi nama sebelum membuka Kuis, ubah/hapus, Daftar Tamu Admin → test/out/kenalan/ (server dist :8765, harus "SALAH 0")
import asyncio, json, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; O = OUT / "kenalan"; O.mkdir(parents=True, exist_ok=True); SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
async def satu(b, w, h, tema):
    n = f"{w}_{tema}"; hp = w < 1000; ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=hp, is_mobile=hp)
    await ctx.add_init_script("(()=>{const L=localStorage;L.setItem('mq:kenalan-uji','1');if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');L.removeItem('mq:tamu-id');if(window.__mqMasuk)history.replaceState(null,'',location.pathname)}"
        f"L.setItem('mk_tema','{tema}');L.setItem('mq:adzan','0');L.setItem('mq:tamu-cara',JSON.stringify({{google:true,email:true,t:Date.now()}}))}})()")
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: cek(False, f"{n} galat {str(e)[:200]}"))
    foto = lambda x: pg.screenshot(path=str(O / f"{n}_{x}.png"))
    await pg.goto(URL); await pg.wait_for_selector(".tmh", timeout=20000); await pg.wait_for_timeout(3700); cek(await pg.locator(".ti").count() == 0, n + " formulir muncul sebelum menu dibuka")
    await pg.evaluate("__nav.setTab('kabarTab')"); await pg.wait_for_timeout(500); await pg.evaluate("__nav.setTab('info')"); await pg.wait_for_timeout(500); cek(await pg.locator(".ti").count() == 0, n + " Kabar/Pondok harus bebas")
    await pg.evaluate("__nav.setTab('home')"); await pg.wait_for_timeout(500)
    kuis = pg.locator(".tm-ubin .tile", has_text="Games Islami"); lain = pg.locator(".tm-ubin .tile").filter(has_not_text="Games Islami").first
    await lain.click(); await pg.wait_for_timeout(900); cek(await pg.locator(".ti").count() == 0, n + " menu selain Kuis harus langsung terbuka"); await pg.evaluate("__nav.home()"); await pg.wait_for_timeout(500)
    await kuis.click(); await pg.wait_for_selector(".ti"); await pg.wait_for_timeout(600); await foto("1_isi")
    await pg.locator(".ti button[type=submit]").click(); cek(await pg.locator(".ti-e").count() == 1, n + " pesan isian kosong"); await pg.wait_for_timeout(200); await foto("2_salah")
    await pg.fill("#ti-nama", "Fulan Contoh"); await foto("3_terisi"); await pg.locator(".ti button[type=submit]").click()
    await pg.wait_for_timeout(1500); cek(await pg.locator(".ti").count() == 0 and await pg.locator(".tmh").count() == 0, n + " tidak lanjut ke menu tujuan")
    await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(900); cek(await pg.locator(".tmh").count() == 1, n + " Kembali harus ke Beranda")
    await pg.reload(); await pg.wait_for_selector(".tmh"); await pg.wait_for_timeout(3700); await kuis.click(); await pg.wait_for_timeout(900); cek(await pg.locator(".ti").count() == 0, n + " ditanya dua kali")
    await pg.evaluate("__nav.home();__nav.setTab('akun')"); await pg.wait_for_timeout(700); r = pg.locator(".tmu-pf-b button", has_text="Ubah data"); cek(await pg.locator(".tmu-pf h2", has_text="Fulan Contoh").count() == 1, n + " Data Anda"); await r.scroll_into_view_if_needed(); await foto("5_pondok")
    await r.click(); await pg.wait_for_selector(".ti"); await pg.fill("#ti-nama", "Fulanah"); await pg.locator(".ti button[type=submit]").click(); await pg.wait_for_timeout(600); cek("Fulanah" in await pg.evaluate("localStorage.getItem('mq:tamu-id')"), n + " ubah nama")
    x = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); cek(x <= 0, f"{n} meluber {x}")
    await pg.locator(".tmu-pf-b button", has_text="Ubah data").click(); await pg.wait_for_selector(".ti"); await pg.wait_for_timeout(500); await foto("6_ubah"); await pg.locator(".ti-t.merah").click(); await pg.wait_for_timeout(400); await foto("7_hapus")
    await pg.get_by_role("button", name="Hapus", exact=True).click(); await pg.wait_for_timeout(700); cek(await pg.evaluate("localStorage.getItem('mq:tamu-id')") is None, n + " hapus data"); await ctx.close()
    # Admin
    ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=hp, is_mobile=hp); l = [{"id": f"u{i}", "nama": f"Tamu Contoh {i}", "gol": ["anak", "remaja", "dewasa"][i % 3], "ts": 1797900000000, "terakhir": 1798000000000 - i * 9e6} for i in range(80)]; l[1]["email"] = "tamu.contoh.panjang@contoh.id"
    await ctx.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0');localStorage.setItem('mq:tamu-lokal',{json.dumps(json.dumps(l))})")
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: cek(False, f"{n} admin galat {str(e)[:200]}")); await pg.goto(URL + "#masuk"); await pg.wait_for_selector(".l3-form", timeout=15000); await pg.wait_for_timeout(3600)
    await pg.locator(".l3-isi input").nth(0).fill("admin123"); await pg.locator(".l3-isi input").nth(1).fill("contoh123"); await pg.keyboard.press("Enter"); await pg.wait_for_selector(".bnav,.side", timeout=15000); await pg.wait_for_timeout(900)
    await pg.evaluate("__nav.go('daftarTamu')"); await pg.wait_for_selector(".dt-b"); await pg.wait_for_timeout(4500); await pg.screenshot(path=str(O / f"{n}_8_admin.png")); cek(await pg.locator(".dt-b").count() == 60, n + " 60 baris dulu")
    await pg.locator(".dt-c input").fill("Tamu Contoh 7"); await pg.wait_for_timeout(300); cek(await pg.locator(".dt-b").count() == 11, n + " cari nama"); x = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); cek(x <= 0, f"{n} admin meluber {x}"); await ctx.close(); print(n, "selesai")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for a in [(390, 844, "terang"), (360, 700, "gelap"), (820, 1180, "terang"), (1440, 900, "gelap")]: await satu(b, *a)
        await b.close()
    print("SALAH", len(SALAH)); sys.exit(1 if SALAH else 0)
asyncio.run(main())
