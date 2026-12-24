# Judul kitab di HP & laptop, terang & gelap: tidak goyang, tulisan judul tidak terpotong. Server dist :8765.
import asyncio, json, sys
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
D = json.load(open("test/out/judul/daftar.json"))
FOTO = {"kasyifah", "r-bidayah", "r-ianah", "safinah", "bulugh", "jalalain", "jazariyah", "riyadh", "ihya", "arbain"}
UKUR = """(i) => { const de = document.documentElement, out = []; if (de.scrollWidth > de.clientWidth) out.push('goyang +' + (de.scrollWidth - de.clientWidth));
  const h = document.getElementById('mkh-' + i); if (!h) return ['halaman tidak tampil'];
  const r = h.getBoundingClientRect();
  for (const e of h.querySelectorAll('.mk-tutup-l, .mk-hal-pita, .mk-hal-jd, .mk-hal-pita span, .mk-hal-jd span, .mk-hal-jd small, .mk-hal-pita small, .mk-blok.jd .mk-ar, .mk-kj')) {
    const b = e.getBoundingClientRect(); if (b.width && (b.right > r.right + 1 || b.left < r.left - 1 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth)) out.push('terpotong ' + e.className + ' ' + e.textContent.slice(0, 30)); }
  return out; }"""
async def main():
    salah, n = [], 0
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (390, 1440):
            for tema in ("terang", "gelap"):
                c = await b.new_context(viewport={"width": w, "height": 860}); pg = await c.new_page()
                await pg.goto(URL); await pg.evaluate(f"localStorage.setItem('mq:adzan','0'); localStorage.setItem('mq:kitab.tema', '{tema}')")
                await pg.goto(URL); await pg.wait_for_timeout(900)
                await pg.fill("input[autocomplete=username]", "syamsul"); await pg.fill("input[type=password]", "syamsul-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(4000)
                for x in D:
                    try:
                        await pg.evaluate("([k, n, tr]) => window.__nav.go('maktabahBaca', {k, n, tr})", [x["k"], x["n"], x.get("tr", 0)])
                        await pg.wait_for_selector(f"#mkh-{x['i']} .mk-blok", timeout=20000); await pg.wait_for_timeout(700); n += 1
                        for m in await pg.evaluate(UKUR, x["i"]): salah.append(f"{x['k']} n={x['n']} {w} {tema}: {m}")
                        if x.get("foto"): await pg.evaluate("(i) => { const h = document.getElementById('mkh-' + i); (h.querySelector('.mk-tutup-l, .mk-kj') || h).scrollIntoView({block: 'center'}) }", x["i"]); await pg.wait_for_timeout(300)
                        if x["k"] in FOTO or x.get("foto"): await pg.screenshot(path=f"test/out/judul/{x['k']}-{x['n']}-{x.get('tr', 0)}-{w}-{tema}.jpg", type="jpeg", quality=60)
                    except Exception as e: salah.append(f"{x['k']} n={x['n']} {w} {tema}: galat {str(e)[:120]}")
                    await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(150)
                await c.close()
        await b.close()
    print("diukur:", n); print("JUDUL SALAH", len(salah)); print("\n".join(salah[:80]))
asyncio.run(main())
