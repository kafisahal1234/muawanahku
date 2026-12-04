# Uji kerapian mushaf 15 baris (v5.44): tiap halaman diukur — jarak antarkata terbesar (× ukuran huruf),
# selisih ukuran huruf antarbaris, baris luber. Daftar halaman terburuk dicetak. Perlu server http dist :8765.
import asyncio, sys, json; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
import _demo
_demo.URL_DIST = URL = "http://localhost:8765/index.html"
async def main(w=390, h=844):
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": w, "height": h})
        await pg.goto(URL); await pg.wait_for_timeout(500); await _demo.masuk(pg, "kaafi")
        await pg.evaluate("localStorage.setItem('mq:quran', JSON.stringify({mode:'halaman'}))")
        await pg.locator(".home-menu-more").click(); await pg.wait_for_timeout(400)
        await pg.locator(".tile:has(.tile-lb:text-is(\"Al-Qur'an\"))").first.click(); await pg.wait_for_timeout(1500)
        await pg.locator(".qr-row").first.click(); await pg.wait_for_timeout(2500)
        hasil = await pg.evaluate("""async () => { const el = document.querySelector('.qr-pager'), out = [], tunggu = t => new Promise(r => setTimeout(r, t));
          for (let n = 1; n <= 604; n++) { el.scrollTo({ left: -(n - 1) * el.clientWidth, behavior: 'instant' }); await tunggu(60);
            let h = el.children[n - 1] && el.children[n - 1].querySelector('.qr-hal-isi'); if (!h || !h.classList.contains('siap')) { await tunggu(300); h = el.children[n - 1].querySelector('.qr-hal-isi'); }
            let gap = 0, fs = [], luber = 0;
            h.querySelectorAll('.qr-br.teks').forEach(b => { const f = parseFloat(getComputedStyle(b).fontSize); fs.push(f);
              if (b.scrollWidth > b.clientWidth + 1) luber++;
              if (b.classList.contains('pendek')) return;
              const k = [...b.children].map(c => c.getBoundingClientRect()); for (let i = 1; i < k.length; i++) gap = Math.max(gap, (k[i-1].left - k[i].right) / f); });
            out.push([n, +gap.toFixed(2), fs.length ? +(Math.max(...fs) / Math.min(...fs)).toFixed(3) : 1, luber]); }
          return out; }""")
        json.dump(hasil, open("/tmp/rapi.json", "w"))
        g = sorted(hasil, key=lambda x: -x[1]); u = sorted(hasil, key=lambda x: -x[2])
        print(f"{w}x{h} jarak terbesar:", g[:8]); print("selisih ukuran terbesar:", u[:8]); print("luber:", [x for x in hasil if x[3]])
        print("halaman jarak > 1.0×huruf:", sum(1 for x in hasil if x[1] > 1.0), "· > 1.5×:", sum(1 for x in hasil if x[1] > 1.5), "· ukuran beda >10%:", sum(1 for x in hasil if x[2] > 1.10))
        await b.close()
asyncio.run(main(*([int(a) for a in sys.argv[1:3]] if len(sys.argv) > 2 else [])))
