# Uji Pengaturan Murottal di layar mushaf: ulang ayat, jeda, satu surah, pilih ayat, sorotan, tanpa suara asli (nada tiruan).
# Jalankan setelah build: PYTHONPATH=test/pwseed python3 test/murottal_atur_layar.py → "MUROTTAL SALAH 0". Gambar: test/out/murottal/
import asyncio, io, json, re, sys, wave; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; O = OUT / "murottal"; O.mkdir(parents=True, exist_ok=True)
JML = {108: 3, 109: 6}; AYAT = 900; AWAL = 700  # ms: panjang tiap ayat dan basmalah
def suara(ms):
    b = io.BytesIO(); w = wave.open(b, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000); w.writeframes(b"\x10\x00" * (8 * ms)); w.close(); return b.getvalue()
async def berkas(r):
    s = int(re.search(r"/(\d+)\.wav", r.request.url).group(1)); d = suara(AWAL + AYAT * JML[s]); g = re.match(r"bytes=(\d+)-(\d*)", r.request.headers.get("range", ""))
    h = {"content-type": "audio/wav", "accept-ranges": "bytes", "access-control-allow-origin": "*"}
    if not g: return await r.fulfill(status=200, body=d, headers=h)
    a, b = int(g[1]), int(g[2] or len(d) - 1); await r.fulfill(status=206, body=d[a:b + 1], headers={**h, "content-range": f"bytes {a}-{b}/{len(d)}"})
async def waktu(r):
    s = int(re.search(r"/(\d+)\?", r.request.url).group(1))
    if s not in JML: return await r.abort()
    t = [{"verse_key": f"{s}:{i + 1}", "timestamp_from": AWAL + AYAT * i, "timestamp_to": AWAL + AYAT * (i + 1)} for i in range(JML[s])]
    await r.fulfill(status=200, body=json.dumps({"audio_file": {"audio_url": f"https://suara.uji/{s}.wav", "timestamps": t}}), headers={"content-type": "application/json", "access-control-allow-origin": "*"})
CATAT = """window.__log = []; addEventListener("mq-murottal", () => { const m = window.__murottal.M, h = window.__murottal.hit(), k = !m.s ? "henti" : m.basmalah ? "bas" : m.jeda ? "jeda" : m.main && !m.muat ? m.a + "#" + h.ayat + "/" + h.bagian : ""; if (k && __log[__log.length - 1] !== k) __log.push(k); });"""
salah = []
def cek(n, ada, harus):
    print("ok   " if ada == harus else "SALAH", n, ada, "" if ada == harus else f"seharusnya {harus}")
    if ada != harus: salah.append(n)
async def kasus(br, nama, atur, mulai, harus, per_ayat=False, detik=14):
    ctx = await br.new_context(viewport={"width": 390, "height": 844}); await ctx.add_init_script(CATAT)
    await ctx.route("**/suara.uji/**", berkas); await ctx.route("**/api.qurancdn.com/**", lambda r: r.abort())
    await ctx.route("**/api.quran.com/**", (lambda r: r.abort()) if per_ayat else waktu)
    await ctx.route("**/everyayah.com/**", lambda r: r.fulfill(status=200, body=suara(700), headers={"content-type": "audio/wav"}))
    pg = await ctx.new_page(); await pg.goto(URL); await pg.evaluate("a => { localStorage.setItem('mk_user', JSON.stringify({kind:'tamu',id:'tamu'})); localStorage.setItem('mq:quran', JSON.stringify(a)); }", atur)
    await pg.goto(URL); await pg.wait_for_function("window.__murottal"); await pg.evaluate("([s,a]) => window.__murottal.putar(s,a)", mulai)
    for _ in range(detik * 5):
        await pg.wait_for_timeout(200); l = await pg.evaluate("__log")
        if len(l) >= len(harus): break
    cek(nama, (await pg.evaluate("__log"))[:len(harus)], harus); await ctx.close()
async def layar(br, gelap, lebar):
    ctx = await br.new_context(viewport={"width": lebar, "height": 844}, device_scale_factor=2); err = []; await ctx.route("**/suara.uji/**", berkas); await ctx.route("**/api.quran.com/**", waktu)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:200])); await pg.goto(URL)
    t = ("gelap" if gelap else "terang") + str(lebar)
    await pg.evaluate("g => { localStorage.setItem('mk_user', JSON.stringify({kind:'tamu',id:'tamu'})); localStorage.setItem('mq:quran', JSON.stringify({mode:'halaman',murAyat:0,tema:g?'gelap':'terang'})); }", gelap)
    await pg.goto(URL); await pg.wait_for_timeout(1500)
    if await pg.locator(".sheet .x, .sheet [aria-label=Tutup]").count(): await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
    await pg.locator("button:has-text(\"Al-Qur'an\"):visible").first.click(); await pg.wait_for_timeout(1500)
    await pg.locator(".qr-row:has-text('Al-Fatihah')").click(); await pg.wait_for_timeout(1500)
    await pg.locator(".qr-pos").click(); await pg.locator(".qr-tab3 button:has-text('Halaman')").click(); await pg.locator(".qr-lb input").fill("602"); await pg.locator(".qr-b1:has-text('Oke')").click(); await pg.wait_for_timeout(1500)
    await pg.evaluate("window.__murottal.putar(108, 2)"); await pg.wait_for_timeout(1500)
    cek("sorotan " + t, await pg.evaluate("""() => { const b = [...document.querySelectorAll('.qr-br.sorot')]; return b.length > 0 && b.every(x => { const c = getComputedStyle(x, ':before'), w = x.getBoundingClientRect().width; return parseFloat(c.left) >= -6 && parseFloat(c.right) >= -6 && parseFloat(c.width) > 20 && parseFloat(c.width) < w + 12; }); }"""), True)
    await pg.screenshot(path=str(O / f"sorot_{t}.png"))
    await pg.locator("[aria-label='Pengaturan murottal']").click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / f"atur_{t}.png"))
    await pg.locator(".mr-at .seg button:has-text('Pilih ayat')").click(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / f"pilih_{t}.png"))
    cek("usulan pilih ayat " + t, await pg.evaluate("(() => { const d = JSON.parse(localStorage.getItem('mq:quran')); return [d.murLingkup, d.murDari, d.murSampai]; })()"), ["pilih", [108, 2], [108, 3]])
    await pg.locator(".mr-at-b:has-text('Dari')").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / f"ayat_{t}.png"))
    await pg.locator(".mr-pa-k.ayat button").first.click(); await pg.wait_for_timeout(300)
    await pg.locator(".mr-at-b:has-text('Jeda setelah ayat')").click(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(O / f"jeda_{t}.png"))
    await pg.locator(".mr-qori-b:has-text('2 detik')").click(); await pg.wait_for_timeout(300)
    cek("tersimpan " + t, await pg.evaluate("(() => { const d = JSON.parse(localStorage.getItem('mq:quran')); return [d.murDari, d.murSampai, d.murJeda]; })()"), [[108, 1], [108, 3], "2"])
    cek("tidak melebar " + t, await pg.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.mr-at .seg button')].every(b => b.scrollWidth <= b.clientWidth + 1)"), True)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / f"bar_{t}.png")); cek("galat " + t, err, []); await ctx.close()
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); P = {"murLingkup": "pilih", "murDari": [108, 1], "murSampai": [108, 2]}
        await asyncio.gather(
            kasus(br, "bawaan lanjut ke surah berikut", {}, [108, 2], ["2#1/1", "3#1/1", "bas", "1#1/1"]),
            kasus(br, "tiap ayat 2x lalu surah berikut", {"murAyat": 2}, [108, 2], ["2#1/1", "2#2/1", "3#1/1", "3#2/1", "bas", "1#1/1", "1#2/1"]),
            kasus(br, "jeda sepanjang ayat", {"murJeda": "ayat", "murLingkup": "surah"}, [108, 1], ["bas", "1#1/1", "jeda", "2#1/1", "jeda", "3#1/1", "henti"]),
            kasus(br, "satu surah 2x", {"murLingkup": "surah", "murBagian": 2}, [108, 2], ["2#1/1", "3#1/1", "bas", "1#1/2", "2#1/2", "3#1/2", "henti"]))
        await asyncio.gather(
            kasus(br, "pilih ayat 2x", {**P, "murBagian": 2}, [108, 1], ["bas", "1#1/1", "2#1/1", "bas", "1#1/2", "2#1/2", "henti"]),
            kasus(br, "per berkas ayat: ulang 2x, jeda, surah", {"murAyat": 2, "murJeda": "ayat", "murLingkup": "surah"}, [108, 2], ["2#1/1", "jeda", "2#2/1", "jeda", "3#1/1", "jeda", "3#2/1", "henti"], per_ayat=True))
        await asyncio.gather(layar(br, False, 390), layar(br, True, 390), layar(br, False, 1280))
        await br.close()
    print("MUROTTAL SALAH", len(salah)); sys.exit(1 if salah else 0)
asyncio.run(main())
