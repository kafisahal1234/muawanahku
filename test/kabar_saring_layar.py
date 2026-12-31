# Uji v26.4 saringan Kabar: Ananda hanya wali dan hanya anaknya, tiap saringan berisi jenisnya. Harus "SARING SALAH 0". Data fiktif, server dist :8765.
# PYTHONPATH=test/pwseed python3 test/kabar_saring_layar.py  → test/out/saring_*.png
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
import _demo
U = "http://localhost:8765/index.html"; _demo.URL_DIST = U
SEED="""()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}'),me=JSON.parse(localStorage.getItem('mk_user')||sessionStorage.getItem('mk_user')||'{}');
const S=Object.keys(d.santriEdit).filter(k=>!d.santriEdit[k].hapus);const a=window.__nav.user.id,H=864e5,n=Date.now(),t=x=>new Date(x+7*36e5).toISOString().slice(0,10);
d.setoran={};const T=(id,s,h,juz,j)=>d.setoran[id]=j==='tasmi'?{santri:s,jenis:'tasmi',tanggal:t(n-h*H),juz,lulus:true,nilai:92,penguji:'Ustadz Penguji',ts:n-h*H}:{santri:s,jenis:'ziyadah',tanggal:t(n-h*H),juz,sebelum:0,sesudah:9999,baris:20,lulus:true,ts:n-h*H};
const lain=S.filter(x=>x!==a);T('a1',a,2,30,'tasmi');T('a2',a,6,30,'z');T('b1',lain[0],1,29,'z');T('b2',lain[1],3,30,'tasmi');
d.pengumuman={p1:{judul:'Jadwal kepulangan santri',isi:'Kepulangan dimulai pukul 08.00 WIB setelah pembagian rapor.',kategori:'resmi',ts:n-4*H}};
const c=document.createElement('canvas');c.width=c.height=800;const g=c.getContext('2d');g.fillStyle='#BFD8C8';g.fillRect(0,0,800,800);g.fillStyle='#4F7F67';g.beginPath();g.moveTo(0,620);g.lineTo(260,330);g.lineTo(470,560);g.lineTo(610,420);g.lineTo(800,640);g.lineTo(800,800);g.lineTo(0,800);g.fill();g.fillStyle='#F2D98A';g.beginPath();g.arc(600,200,70,0,7);g.fill();g.fillStyle='#fff';g.font='bold 38px sans-serif';g.textAlign='center';g.fillText('Contoh foto kegiatan',400,730);
d.album={k1:{teks:'Kerja bakti bersama di halaman asrama',ts:n-5*H}};d.albumFoto={f1:{album:'k1',i:0,foto:c.toDataURL('image/jpeg',.8)}};
localStorage.setItem(K,JSON.stringify(d));return a}"""
salah = []
def cek(ok, t):
    if not ok: salah.append(t); print("SALAH", t)
async def satu(b, akun, w, gelap):
    c = await b.new_context(viewport={"width": w, "height": 844}, service_workers="block"); g = await c.new_page(); n = f"{akun}_{w}"
    g.on("pageerror", lambda e: cek(False, n + " " + str(e)[:200]))
    await g.goto(U); await g.wait_for_timeout(800)
    if akun == "wali":
        await g.evaluate("sessionStorage.clear();localStorage.setItem('mq:adzan','0')"); await g.goto(U); await g.wait_for_timeout(500)
        await g.locator("text=Lihat semua akun demo").click(); await g.locator(".demo-acc").nth(3).click(); await g.wait_for_timeout(2500)
    else: await _demo.masuk(g, akun)
    await g.evaluate(SEED); await g.reload(); await g.wait_for_timeout(3500)
    if gelap: await g.evaluate("document.documentElement.dataset.tema='gelap'")
    await g.evaluate("__nav.setTab('kabarTab')"); await g.wait_for_selector(".ig-saring"); await g.wait_for_timeout(900)
    cek(await g.locator(".ig-saring button", has_text="Ananda").count() == (1 if akun == "wali" else 0), n + " tombol Ananda")
    cek(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"), n + " bergeser ke samping"); await g.screenshot(path=str(OUT / f"saring_{n}.png"))
    harus = {"Prestasi": ("tasmi-", "khatam-"), "Kegiatan": ("album-",), "Pengumuman": ("peng-",), "Milad": ("milad-",)}
    if akun == "wali": harus["Ananda"] = ("tasmi-a1", "khatam-a2", "milad-santri-" + await g.evaluate("__nav.user.id"))
    for t, awal in harus.items():
        await g.locator(".ig-saring button", has_text=t).click(); await g.wait_for_timeout(500)
        ids = await g.evaluate("[...document.querySelectorAll('.ig-post')].map(x=>x.dataset.id)")
        cek(all(i.startswith(awal) for i in ids) and (ids or (t == "Milad" and await g.locator(".kb-kosong-sec").count() == 1)), f"{n} {t}: {ids}")
        if t in ("Ananda", "Kegiatan"): await g.screenshot(path=str(OUT / f"saring_{n}_{t}.png"))
    print(n, "selesai"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); await asyncio.gather(satu(b, "wali", 390, True), satu(b, "syamsul", 1280, False)); await b.close()
    print("SARING SALAH", len(salah))
asyncio.run(main())
