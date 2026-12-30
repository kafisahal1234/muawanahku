# v25.2: isi dan tombol di bagian bawah tidak tertutup navigasi HP (tiga tombol Android 48px, garis bawah iPhone 34px).
# Jarak aman (env safe-area-inset-bottom) ditiru lewat CDP. Tiap layar digulir sampai habis, lalu dicari tulisan atau tombol yang masuk ke pita navigasi.
# Data contoh, tidak menulis ke Firebase. Pakai: PYTHONPATH=test/pwseed python3 test/bawah_layar.py [semua]   Hasil yang diharapkan: BAWAH SALAH 0
import asyncio, sys
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"; W, H = 360, 740
PINTAR = {"tamu": ["infaq", "infaqIsi", "semuaMenu", "tajwid", "maktabah", "dzikir", "tasbih", "quran", "quranHalaman", "sholat", "quranAtur", "kuis"], "wali": ["izinWali", "infaq", "kabarSemua"], "staff": ["kabarSemua", "pengaturan", "absenHalaqah", "ziyadah", "semuaMenu"]}
CEK = """async (B) => {
  const tidur = ms => new Promise(r => setTimeout(r, ms)), H = innerHeight, batas = H - B, hasil = new Map();
  const semua = r => [...r.querySelectorAll('*')].flatMap(e => e.shadowRoot ? [e, ...semua(e.shadowRoot)] : [e]);
  const gul = () => [document.scrollingElement, ...semua(document.body)].filter(e => e.scrollHeight > e.clientHeight + 4 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)));
  for (let i = 0; i < 3; i++) { gul().forEach(e => e.scrollTop = 1e7); await tidur(120); }
  for (const e of semua(document.body)) {
    const tombol = /^(BUTTON|A|INPUT|TEXTAREA|SELECT)$/.test(e.tagName), teks = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
    if (!tombol && !teks) continue;
    let r = e.getBoundingClientRect();
    if (teks) { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }
    if (!r.width || !r.height || r.bottom <= batas + 1 || r.top >= H || r.right <= 0 || r.left >= innerWidth) continue;
    if (tombol && r.height > H * .6) continue;
    const y = Math.min(H - 1, Math.max(r.top + 1, r.bottom - 3)), x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2));
    let t = document.elementFromPoint(x, y); while (t && t.shadowRoot) { const d = t.shadowRoot.elementFromPoint(x, y); if (!d || d === t) break; t = d; }
    if (!t || !(t === e || e.contains(t) || t.contains(e) && getComputedStyle(e).pointerEvents === 'none')) continue;
    const k = (e.className && e.className.baseVal === undefined ? String(e.className) : '') || e.tagName, p = e.parentElement;
    hasil.set((p ? String(p.className).slice(0, 30) + ' > ' : '') + k.slice(0, 40), (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30).replace(/\\n/g, ' ') + ' ' + Math.round(r.bottom - batas) + 'px');
  }
  return [...hasil].slice(0, 6);
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); salah = []
        async def alur(kind, uid, B, bagian=0, dari=1):
            c = await b.new_context(viewport={"width": W, "height": H}, has_touch=True, is_mobile=True)
            g = await c.new_page(); d = await c.new_cdp_session(g); await d.send("Emulation.setSafeAreaInsetsOverride", {"insets": {"bottom": B, "bottomMax": B}})
            await g.goto(URL); await g.wait_for_timeout(1200)  # data contoh dibuat dulu, baru akunnya dipasang
            await g.evaluate("([k,u])=>{localStorage.setItem('mk_user',JSON.stringify({kind:k,id:u}));localStorage.setItem('mk_tema','terang');localStorage.setItem('mq:adzan','0')}", [kind, uid])
            await g.goto(URL); await g.wait_for_function("window.__nav&&window.__mqS&&window.__mqS.ready", timeout=30000); await g.wait_for_timeout(1500)
            if await g.evaluate("(window.__nav.user||{}).kind") != kind: salah.append((kind, uid, "akun contoh tidak masuk")); print("SALAH", kind, uid, "akun contoh tidak masuk", await g.evaluate("JSON.stringify(window.__nav.user)"), flush=True)
            aman = await g.evaluate("(()=>{const x=document.createElement('i');x.style.cssText='position:fixed;height:env(safe-area-inset-bottom,0px)';document.body.append(x);const h=x.offsetHeight;x.remove();return h})()")
            if aman != B: salah.append((kind, uid, "jarak aman tidak tertiru", aman))
            async def cek(nama):
                h = await g.evaluate(CEK, B)
                if h: salah.append((kind, uid, nama, h)); print("SALAH", kind, uid, nama, h, flush=True)
            layar = await g.evaluate("window.__layar") if "semua" in sys.argv else PINTAR[kind]
            if bagian == 0: await cek("Beranda")
            for s in layar[bagian::dari]:
                try:
                    await g.evaluate("s=>__nav.go(s,{})", s); await g.wait_for_timeout(700); await cek(s)
                    if await g.locator(".sheet-bg").count(): await g.keyboard.press("Escape"); await g.wait_for_timeout(300)
                    await g.goto(URL); await g.wait_for_function("window.__nav&&window.__mqS&&window.__mqS.ready", timeout=30000); await g.wait_for_timeout(350)
                except Exception as e: print("lewat", kind, s, str(e)[:90].replace("\n", " "), flush=True); await g.goto(URL); await g.wait_for_timeout(1500)
            if kind == "tamu":  # pop-up infaq ("Nanti saja")
                await g.evaluate("window.__ujiInfaq=1;__nav.go('tajwid',{})"); await g.wait_for_selector(".sheet:has-text('Nanti saja')"); await g.wait_for_timeout(500); await cek("pop-up infaq")
            if kind == "staff":  # papan tanda tangan (diputar di HP)
                await g.evaluate("__nav.go('tandaTangan',{})"); await g.locator("button:has-text('Tulis di layar')").first.click(); await g.wait_for_selector(".pad-lb"); await g.wait_for_timeout(500); await cek("papan tanda tangan")
            await c.close()
        if "semua" in sys.argv: await asyncio.gather(*[alur("tamu", "tamu", 48, i, 2) for i in range(2)], *[alur("staff", "syamsul", 48, i, 4) for i in range(4)], alur("wali", "t002", 48))
        else: await asyncio.gather(alur("tamu", "tamu", 48), alur("wali", "t002", 34), alur("staff", "yudistira", 48))
        await b.close(); print("BAWAH SALAH", len(salah)); sys.exit(1 if salah else 0)
asyncio.run(main())
