# Uji v6.5: ringkasan bulanan wali (kartu + layar + kirim musyrif), jadwal kunjungan, dokumen pondok (wali hanya "semua").
# Data fiktif → test/out/v65/   (perlu server http dist :8765)
import asyncio, sys; sys.path.insert(0, "test")
from playwright.async_api import async_playwright
from _jalur import OUT
from _demo import SEED_KEGIATAN
URL = "http://localhost:8765/"
O = OUT / "v65"; O.mkdir(parents=True, exist_ok=True)
SIAP = """()=>{const K='muawanahku_demo_v1';const d=JSON.parse(localStorage.getItem(K)||'{}');const t=new Date(Date.now()+3*864e5+7*3600e3).toISOString().slice(0,10);
 d.kunjungan={kj1:{pondok:'',tanggal:t,mulai:'08.00',selesai:'11.00',catatan:'Wali menunggu di aula, santri dipanggil per asrama',oleh:'khanza',ts:1}};
 d.dokumen={dk1:{judul:'Tata Tertib Santri 2026/2027',kategori:'Aturan santri',untuk:'semua',isi:'Pasal 1. Santri wajib mengikuti halaqah tiga kali sehari.\\nPasal 2. HP hanya boleh dipakai saat kunjungan wali.',oleh:'khanza',ts:2},
  dk2:{judul:'SOP Musyrif Asrama',kategori:'SOP & panduan ustadz',untuk:'staf',isi:'Musyrif mengisi mutabaah setiap malam pukul 20.30.',oleh:'khanza',ts:3}};
 localStorage.setItem(K,JSON.stringify(d));}"""
async def masuk(pg, u):
    await pg.goto(URL); await pg.wait_for_timeout(300)
    await pg.evaluate("sessionStorage.clear(); localStorage.removeItem('mk_user'); localStorage.setItem('mq:adzan','0')"); await pg.goto(URL); await pg.wait_for_timeout(500)
    if u == "wali":
        await pg.locator("text=Wali Santri").first.click(); await pg.locator("text=Lihat semua akun demo").click(); await pg.wait_for_timeout(300)
        await pg.locator(".demo-acc").nth(3).click(); await pg.wait_for_timeout(4000); return
    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", u + "-uji"); await pg.click("button[type=submit]"); await pg.wait_for_timeout(3500)
async def menu(pg, label):
    await pg.evaluate("document.querySelector('.home-menu-more')?.click()"); await pg.wait_for_timeout(400)
    await pg.evaluate(f"[...document.querySelectorAll('.tile')].find(x=>x.querySelector('.tile-lb').textContent.trim()==={label!r}).click()"); await pg.wait_for_timeout(700)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); err = []
        for tema in ["terang", "gelap"]:
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:200]))
            await pg.goto(URL); await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').santriEdit)", timeout=20000)
            await pg.evaluate(SEED_KEGIATAN); await pg.evaluate(SIAP); await pg.evaluate(f"localStorage.setItem('mk_tema','{tema}')")
            # musyrif / Wadir Kesantrian
            await masuk(pg, "yudistira"); await menu(pg, "Jadwal Kunjungan"); await pg.screenshot(path=str(O / f"{tema}_1_kunjungan_staf.png"))
            await pg.locator("button:has-text('Tambah jadwal kunjungan')").click(); await pg.wait_for_timeout(400)
            await pg.evaluate("()=>{const i=document.querySelector('.sheet input[type=date]');const t=new Date(Date.now()+10*864e5).toISOString().slice(0,10);const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,t);i.dispatchEvent(new Event('input',{bubbles:true}))}")
            await pg.screenshot(path=str(O / f"{tema}_2_kunjungan_form.png")); await pg.locator(".sheet button:has-text('Simpan')").click(); await pg.wait_for_timeout(600)
            print(tema, "jadwal kunjungan:", await pg.locator(".kj-row").count(), "(harus 2)")
            await pg.goto(URL); await pg.wait_for_timeout(2500)
            await masuk(pg, "yudistira"); await menu(pg, "Asrama Saya"); await pg.evaluate("[...document.querySelectorAll('.tile')].find(x=>x.textContent.includes('Ringkasan ke Wali')).click()"); await pg.wait_for_timeout(800)
            await pg.screenshot(path=str(O / f"{tema}_3_kirim_ringkas.png")); print(tema, "baris kirim ringkasan:", await pg.locator(".rb-row").count())
            # admin: dokumen
            await masuk(pg, "khanza"); await menu(pg, "Dokumen Pondok"); await pg.screenshot(path=str(O / f"{tema}_4_dokumen_staf.png"))
            print(tema, "dokumen admin:", await pg.locator(".dk-row").count(), "(harus 2)")
            await pg.locator(".dk-row").first.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=str(O / f"{tema}_5_dokumen_baca.png"))
            await pg.go_back(); await pg.wait_for_timeout(300); await pg.locator("button:has-text('Tambah dokumen')").click(); await pg.wait_for_timeout(400); await pg.screenshot(path=str(O / f"{tema}_6_dokumen_form.png"))
            # wali
            await masuk(pg, "wali"); await pg.wait_for_timeout(1000); await pg.screenshot(path=str(O / f"{tema}_7_wali_beranda.png"), full_page=True)
            print(tema, "wali kartu kunjungan:", await pg.locator(".kj-kartu").count(), "| kartu ringkasan:", await pg.locator(".rb-kartu").count())
            if await pg.locator(".rb-kartu").count():
                await pg.locator(".rb-kartu").click(); await pg.wait_for_timeout(800); await pg.screenshot(path=str(O / f"{tema}_8_wali_ringkas.png"), full_page=True); await pg.go_back(); await pg.wait_for_timeout(400)
            await pg.evaluate("[...document.querySelectorAll('.bnav button')].pop().click()"); await pg.wait_for_timeout(600)
            await pg.locator(".menu-row:has-text('Dokumen pondok')").click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / f"{tema}_9_wali_dokumen.png"))
            print(tema, "dokumen wali:", await pg.locator(".dk-row").count(), "(harus 1)")
            await pg.go_back(); await pg.wait_for_timeout(400); await pg.locator(".menu-row:has-text('Jadwal kunjungan')").click(); await pg.wait_for_timeout(600); await pg.screenshot(path=str(O / f"{tema}_10_wali_kunjungan.png"))
            print(tema, "tombol tambah untuk wali:", await pg.locator("button:has-text('Tambah jadwal')").count(), "(harus 0)")
            ov = await pg.evaluate("document.documentElement.scrollWidth - innerWidth"); print(tema, "meluber:", ov)
            await ctx.close()
        await b.close(); print("ERR", err)
asyncio.run(main())
