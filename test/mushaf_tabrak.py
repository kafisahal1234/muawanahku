# Uji 604 halaman mushaf (v24.7): kata, tanda waqaf, dan baris tidak boleh saling menimpa. Tiap jenis diwarnai berbeda lalu dicampur;
# titik yang tertimpa berubah warna dan dihitung per halaman. Perlu server http dist :8765 (atau UJI_PORT) dan Pillow + numpy.
# Pakai: PYTHONPATH=test/pwseed python3 test/mushaf_tabrak.py [lebar] [tinggi] [dari] [sampai]
import asyncio, io, os, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from PIL import Image
import numpy as np
P = os.environ.get("UJI_PORT", "8765"); URL = f"http://localhost:{P}/index.html"
W, H, D, S = (int(x) for x in (sys.argv[1:] + ["390", "844", "1", "604"][len(sys.argv) - 1:]))
CSS = """.qr-br.teks *{transition:none!important}.qr-br.teks{color:transparent!important}.qr-br.teks .qr-aa{visibility:hidden}
.qr-15,.qr-15-isi,.qr-hal,.qr-pager{background:#fff!important}.uj .qr-k{mix-blend-mode:multiply;color:#0ff!important}.uj .qr-k.uj-gj{color:#ff0!important}.uj .qr-wq{mix-blend-mode:multiply;color:#f0f!important}
.ub .qr-br.teks{mix-blend-mode:multiply;color:#0ff!important}.ub .qr-br.teks.uj-gj{color:#ff0!important}"""
def noda(png, warna):
    a = np.asarray(Image.open(io.BytesIO(png)).convert("RGB")).astype(int); return [int((np.abs(a - np.array(w)).max(axis=2) < 70).sum()) for w in warna]
async def bagian(b, dari, sampai, hasil):
    c = await b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, has_touch=True, is_mobile=W < 1100); pg = await c.new_page()
    await pg.goto(URL); await pg.evaluate("localStorage.setItem('mk_tema','terang');localStorage.setItem('mq:adzan','0');localStorage.setItem('mq:bekal','0')"); await pg.goto(URL); await pg.wait_for_timeout(500)
    await pg.fill("input[autocomplete=username]", "kaafi"); await pg.fill("input[type=password]", "kaafi-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(3000)
    await pg.evaluate("p=>{localStorage.setItem('mq:quran',JSON.stringify({tajwid:false,mode:'halaman'}));__nav.go('quranHalaman',{p})}", dari); await pg.wait_for_selector(".qr-15.siap"); await pg.wait_for_timeout(1500); await pg.add_style_tag(content=CSS)
    k = await pg.evaluate("(()=>{const r=document.querySelector('.qr-pager').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()")
    for p in range(dari, sampai + 1):
        await pg.evaluate("""async n=>{const el=document.querySelector('.qr-pager'),t=x=>new Promise(r=>setTimeout(r,x));el.scrollTo({left:-(n-1)*el.clientWidth,behavior:'instant'});let h;
          for(let i=0;i<60;i++){await t(25);h=el.children[n-1]&&el.children[n-1].querySelector('.qr-15');if(h&&h.classList.contains('siap'))break}
          h.querySelectorAll('.qr-br.teks').forEach((b,i)=>{b.classList.toggle('uj-gj',i%2>0);b.querySelectorAll('.qr-k').forEach((x,j)=>x.classList.toggle('uj-gj',j%2>0))});document.documentElement.classList.remove('ub');document.documentElement.classList.add('uj')}""", p)
        kata, w1, w2 = noda(await pg.screenshot(clip=k), [(0, 255, 0), (0, 0, 255), (255, 0, 0)])
        await pg.evaluate("document.documentElement.classList.replace('uj','ub')"); baris = noda(await pg.screenshot(clip=k), [(0, 255, 0)])[0]
        hasil.append((p, kata, w1 + w2, baris))
    await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); h = []; n = 4 if S - D > 20 else 1; L = (S - D + n) // n
        await asyncio.gather(*[bagian(b, D + i * L, min(S, D + (i + 1) * L - 1), h) for i in range(n)]); await b.close()
    B = 12  # titik (skala 2×); di bawah ini hanya tepi huruf yang bersinggungan
    for i, nama in enumerate(["antarkata", "waqaf menimpa huruf", "antarbaris"], 1):
        x = sorted([(r[i], r[0]) for r in h if r[i] > B], reverse=True); print(f"{W}x{H} {nama}: {len(x)} halaman", x[:12])
    print("HALAMAN", len(h))
asyncio.run(main())
