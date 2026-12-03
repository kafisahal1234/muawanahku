# Uji poster v5.35: wali mengunggah foto setengah badan → latar dihapus di HP (MediaPipe, dist/seg) → poster Tasmi'/Selesai Juz/Milad
# tanpa bingkai + kaki (web, IG, TikTok). Foto uji = berkas lokal FOTO_UJI (tidak disimpan di repo). Server http lokal (seg/ perlu http).
import asyncio, os, sys, subprocess, time; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import DIST, OUT
FOTO = os.environ.get("FOTO_UJI", "/tmp/uji_foto.jpg")
O = OUT / "poster"; O.mkdir(parents=True, exist_ok=True)
SRV = subprocess.Popen([sys.executable, "-m", "http.server", "8781", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = "http://localhost:8781/index.html"
async def main():
    h, err = {}, []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        await pg.goto(URL); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
        await pg.evaluate("localStorage.setItem('mq:adzan','0')")
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(0).click(); await pg.wait_for_timeout(4000)
        sid = await pg.evaluate("(JSON.parse(localStorage.getItem('mk_user')||'{}').id)")
        # tasmi' lulus + selesai juz + milad? (milad = tanggal lahir hari ini tidak diubah) untuk santri ini
        await pg.evaluate(f"""(() => {{ const k='muawanahku_demo_v1', d=JSON.parse(localStorage.getItem(k)), t=Date.now(), T=new Date(t+7*3600e3).toISOString().slice(0,10);
          d.setoran = d.setoran||{{}}; d.setoran.ujiT = {{ santri:'{sid}', jenis:'tasmi', juz:8, lulus:true, nilai:92, tanggal:T, ts:t-60000, guru:'kaafi' }};
          d.setoran.ujiK = {{ santri:'{sid}', jenis:'ziyadah', juz:29, sebelum:280, sesudah:300, baris:20, lulus:true, tanggal:T, ts:t-120000, guru:'kaafi' }};
          localStorage.setItem(k, JSON.stringify(d)); }})()""")
        await pg.goto(URL); await pg.wait_for_timeout(2500)
        await pg.evaluate("location.hash = '#buka=' + encodeURIComponent(JSON.stringify({ s: 'waliProfil' }))"); await pg.wait_for_timeout(1200)
        t0 = time.time(); await pg.locator(".foto-edit input[type=file]").first.set_input_files(FOTO)
        await pg.wait_for_function("(() => { const d = JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}'); return Object.values(d.profil||{}).some(p => p.fotoBadan || p.foto); })()", timeout=60000)
        await pg.wait_for_timeout(800); h["detik_proses"] = round(time.time() - t0, 1)
        h["ada_badan"] = await pg.evaluate(f"!!(JSON.parse(localStorage.getItem('muawanahku_demo_v1')).profil['s_{sid}']||{{}}).fotoBadan")
        h["ukuran_kb"] = await pg.evaluate(f"(()=>{{const p=JSON.parse(localStorage.getItem('muawanahku_demo_v1')).profil['s_{sid}']; return [p.foto, p.fotoBadan, p.fotoMasker].map(x=>Math.round((x||'').length/1024))}})()")
        h["toast"] = await pg.locator(".toast").first.inner_text() if await pg.locator(".toast").count() else "-"
        await pg.locator("[aria-label=Kembali]").first.click(); await pg.wait_for_timeout(600)
        await pg.locator(".fab-tab").click(); await pg.wait_for_timeout(1500)
        for jenis in ["tasmi", "khatam"]:
            post = pg.locator(f".ig-post[data-id^='{jenis}-uji']").first
            if await post.count():
                await post.scroll_into_view_if_needed(); await pg.wait_for_timeout(600)
                await post.locator("svg").first.screenshot(path=str(O / f"{jenis}.png"))
        h["post"] = await pg.locator(".ig-post[data-id*='uji']").count()
        for k, v in h.items(): print(f"{k:14} {v}")
        print("ERR", err); await b.close()
try: asyncio.run(main())
finally: SRV.terminate()
