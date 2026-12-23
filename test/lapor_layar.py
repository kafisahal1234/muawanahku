# v9.31 lapor & sembunyikan konten: komentar + story (wali), kata kasar ditolak, putusan Admin, dan iPhone tanpa ajakan pasang.
# PYTHONPATH=test/pwseed:test python3 test/lapor_layar.py (server dist :8765) → test/out/lapor/ , harus "SALAH 0"
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL_DIST = "http://localhost:8765/#masuk"
async def masuk(pg, u, p=None):
    await pg.evaluate("sessionStorage.clear();localStorage.removeItem('mk_user');localStorage.setItem('mq:adzan','0');location.hash='masuk'"); await pg.reload(); await pg.wait_for_timeout(800)
    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", p or u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(4000)
O = OUT / "lapor"; O.mkdir(parents=True, exist_ok=True); salah = []
def cek(n, ok, ket=""): print(("ok    " if ok else "SALAH ") + n, "" if ok else ket); ok or salah.append(n)
TANAM = """(() => { const k='muawanahku_demo_v1', d=JSON.parse(localStorage.getItem(k)), t=Date.now(), c=document.createElement('canvas'); c.width=360; c.height=640; const g=c.getContext('2d'); g.fillStyle='#2E6B4F'; g.fillRect(0,0,360,640);
  d.pengumuman={p1:{judul:'Pengumuman contoh',isi:'Santri hadir tepat waktu.',oleh:'kaafi',ts:t-6e5,untuk:'semua'}};
  d.story={stA:{oleh:'hidayat',foto:c.toDataURL('image/jpeg',.7),teks:'Murojaah pagi',untuk:'semua',ts:t-36e5,exp:t+72e6}}; localStorage.setItem(k, JSON.stringify(d)); })()"""
async def satu(b, nama, w, h, tema, ua=None):
    hp = w < 800; kw = {"user_agent": ua} if ua else {}
    c = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if hp else 1, has_touch=hp, is_mobile=hp, **kw)
    pg = await c.new_page(); err = []; pg.set_default_timeout(6000); pg.on("pageerror", lambda e: err.append(str(e)[:200]))
    await pg.goto(URL_DIST); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
    await pg.evaluate(TANAM); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')")
    foto = lambda n: pg.screenshot(path=str(O / f"{nama}_{n}.png"))
    async def gelap():
        if tema == "gelap": await pg.evaluate("document.documentElement.dataset.tema='gelap'")
    await masuk(pg, "ugi"); await gelap(); await pg.wait_for_timeout(800)
    await pg.evaluate("__nav.setTab('kabarTab')"); await pg.wait_for_timeout(900)
    await pg.locator(".ig-post .ig-ib[aria-label^=Komentar]").first.click(); await pg.wait_for_timeout(500)
    isi = pg.locator(".ig-ks-in input"); await isi.fill("dasar anjing kamu"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(400)
    cek(nama + " kata kasar ditolak", await pg.locator(".ig-km").count() == 0); cek(nama + " alasan ditolak terlihat", await pg.evaluate("(()=>{const e=[...document.querySelectorAll('.toast')].find(x=>/tidak pantas/.test(x.textContent));if(!e)return false;const r=e.getBoundingClientRect(),s=document.createElement('style');s.textContent='.toast{pointer-events:auto!important}';document.head.append(s);const x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);s.remove();return e.contains(x)})()")); await foto("1_kasar")
    await isi.fill("Komentar yang akan dilaporkan"); await pg.locator(".ig-ks-kirim").click(); await pg.wait_for_timeout(500)
    cek(nama + " komentar biasa terkirim", await pg.locator(".ig-km").count() == 1)
    cek(nama + " komentar sendiri tanpa Laporkan", await pg.locator(".ig-km button:text-is('Laporkan')").count() == 0)
    # akun lain membaca: komentar dipindah ke pemilik lain
    await pg.evaluate("""(()=>{const k='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(k));Object.values(d.kabarKomen).forEach(x=>x.oleh='hidayat');localStorage.setItem(k,JSON.stringify(d))})()""")
    await pg.reload(); await pg.wait_for_timeout(5000); await gelap()
    await pg.evaluate("__nav.setTab('kabarTab')"); await pg.wait_for_timeout(900)
    await pg.locator(".ig-post .ig-ib[aria-label^=Komentar]").first.click(); await pg.wait_for_timeout(500)
    await foto("2a");
    await pg.locator(".ig-km button:text-is('Laporkan')").click(); await pg.wait_for_timeout(500); await foto("2_lapor")
    cek(nama + " lembar lapor di atas komentar", await pg.evaluate("(()=>{const e=document.querySelector('.lpi'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+20))})()"))
    await pg.locator(".lpi-al button").first.click(); await pg.locator(".lpi button", has_text="Kirim laporan").click(); await pg.wait_for_timeout(700)
    cek(nama + " komentar yang dilaporkan tidak tampil", await pg.locator(".ig-km").count() == 0); await foto("3_setelah")
    await pg.keyboard.press("Escape"); await pg.evaluate("document.querySelector('.ig-ks-bg')&&document.querySelector('.ig-ks-bg').click()"); await pg.wait_for_timeout(500)
    await pg.locator(".sb-it").nth(1).click(); await pg.wait_for_timeout(700); await foto("4_story")
    await pg.locator(".sv [aria-label*=aporkan]").click(); await pg.wait_for_timeout(500); await foto("5_story_lapor")
    await pg.locator(".lpi-al button").first.click(); 
    await pg.locator(".lpi button", has_text="Kirim laporan").click(); await pg.wait_for_timeout(900)
    n = await pg.evaluate("JSON.parse(localStorage.getItem('mq:lapor-lokal')||'[]').length"); cek(nama + " dua laporan tercatat", n == 2, n)
    await pg.evaluate("localStorage.setItem('mq:kabar-sembunyi:ugi','[\"hidayat\"]')"); await pg.reload(); await pg.wait_for_timeout(4500); await gelap()
    await pg.evaluate("__nav.go('akunSembunyi')"); await pg.wait_for_timeout(600); await foto("6_sembunyi"); await pg.get_by_text("Tampilkan lagi").click(); await pg.wait_for_timeout(300); cek(nama + " akun ditampilkan lagi", await pg.get_by_text("Tampilkan lagi").count() == 0)
    await pg.evaluate("__nav.go('laporanIsi')"); await pg.wait_for_timeout(700); await foto("7_ditolak")
    cek(nama + " guru biasa tidak melihat laporan", await pg.locator(".lpi-k").count() == 0)
    if ua: await pg.evaluate("(__nav.unwind&&0, __nav.setTab('akun'))"); await pg.wait_for_timeout(600); cek(nama + " tanpa ajakan pasang", await pg.get_by_text("Pasang aplikasi").count() == 0); await foto("9_akun")
    await pg.evaluate("localStorage.removeItem('mk_user')"); await masuk(pg, "admin123", "contoh123"); await gelap()
    await pg.evaluate("__nav.go('laporanIsi')"); await pg.wait_for_timeout(700); await foto("8_admin"); cek(nama + " Admin melihat 2 laporan", await pg.locator(".lpi-k").count() == 2, await pg.locator(".lpi-k").count())
    await pg.locator(".lpi-k button", has_text="Hapus").first.click(); await pg.wait_for_timeout(500)
    if await pg.locator(".dialog").count(): await pg.locator(".dialog button", has_text="Hapus").click(); await pg.wait_for_timeout(600)
    cek(nama + " laporan diputuskan", await pg.locator(".lpi-k").count() == 1, await pg.locator(".lpi-k").count())
    cek(nama + " tanpa galat", not err, err); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await asyncio.gather(satu(b, "hp", 390, 844, "terang"), satu(b, "hp_gelap", 360, 740, "gelap", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 MuawanahQuiOS/1"), satu(b, "pc_gelap", 1440, 900, "gelap"))
        await b.close()
    print("SALAH", len(salah), salah)
asyncio.run(main())
