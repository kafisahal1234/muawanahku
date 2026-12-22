# v8.97: saran & survei, kabar alumni, unduh Excel, pencarian menyeluruh, petunjuk menu, laporan PDF bulanan → test/out/v897/ (server dist :8765)
# Pakai: PYTHONPATH=test/pwseed python3 test/v897_layar.py [wali|admin|guru|tamu]
import asyncio, os, sys
from playwright.async_api import async_playwright
from _demo import SEED_KEGIATAN
U = "http://localhost:8765/"; OUT = "test/out/v897/"; os.makedirs(OUT, exist_ok=True)
SURVEI = """()=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}');d.survei={sv1:{judul:'Kunjungan bulan ini',soal:[{t:'Bagaimana pelayanan saat kunjungan?',j:'bintang'},{t:'Hari yang paling sesuai',j:'pilih',o:['Sabtu','Ahad']},{t:'Usulan lain',j:'isian'}],pondok:'',ts:Date.now()}};
 const S=Object.keys(d.santriEdit).filter(k=>!d.santriEdit[k].hapus);d.surveiJawab={};S.slice(5,25).forEach((s,i)=>d.surveiJawab['sv1__'+s]={survei:'sv1',santri:s,j:[5-i%3,i%3?'Ahad':'Sabtu',i%4?'':'Tambah tempat duduk'],ts:Date.now()});
 d.saran={sr1:{santri:S[6],oleh:'w_'+S[6],kat:'Makan',teks:'Mohon menu sayur ditambah.',ts:Date.now()-9e6,status:'baru'}};
 d.alumni={a1:{nama:'Alumni Contoh Satu',lulus:'2025',kelas:'9A',kota:'Metro',lanjut:'MA Contoh',hp:'0800000001',ts:1},a2:{nama:'Alumni Contoh Dua',lulus:'2024',ts:1}};
 d.alumniKabar={k1:{alumni:'a1',nama:'Alumni Contoh Satu',judul:'Diterima di MA Contoh',teks:'Alhamdulillah.',publik:true,oleh:'admin',ts:Date.now()-8e7}};d.izin={iz1:{santri:S[3],jenis:'Pulang',keluar:'2026-12-01T09:00',kembali:'2026-12-02T17:00',kembaliAktual:'2026-12-02T18:00',telat:true,keperluan:'Acara keluarga'}};
 d.log={l1:{ts:Date.now()-7e5,oleh:'syamsul',aksi:'Mengubah',col:'santriEdit',id:S[3],ket:'Santri contoh',beda:[{k:'kelas',a:'7',b:'8'}]}};localStorage.setItem(K,JSON.stringify(d))}"""
async def main(cuma):
    async with async_playwright() as p:
        b = await p.chromium.launch(); err = []
        async def buka(u, sandi, lebar=390, gelap=False, extra=""):
            c = await b.new_context(viewport={"width": lebar, "height": 844}, device_scale_factor=1, accept_downloads=True); pg = await c.new_page()
            pg.on("pageerror", lambda e: err.append(str(e)[:300])); pg.on("console", lambda m: err.append(m.text[:300]) if m.type == "error" and "ERR_" not in m.text and "Failed to load" not in m.text else None)
            await pg.add_init_script("localStorage.setItem('mq:adzan','0');" + ("localStorage.setItem('mk_tema','gelap');" if gelap else "") + extra)
            await pg.goto(U); await pg.evaluate(SEED_KEGIATAN); await pg.evaluate(SURVEI); await pg.goto(U + "?a#masuk"); await pg.wait_for_timeout(700)
            if u:
                if u == "wali":
                    sid = await pg.evaluate("()=>{const d=JSON.parse(localStorage.muawanahku_demo_v1).santriEdit;return Object.keys(d).filter(k=>!d[k].hapus)[0]}")
                    await pg.evaluate("s=>localStorage.setItem('mk_user',JSON.stringify({kind:'wali',id:s}))", sid); await pg.goto(U + "?b"); await pg.wait_for_timeout(4200)
                else:
                    await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", sandi); await pg.click("button[type=submit]"); await pg.wait_for_timeout(4200)
            return c, pg
        async def ke(pg, s, par="{}", t=700): await pg.evaluate(f"window.__nav.go('{s}',{par})"); await pg.wait_for_timeout(t)
        async def foto(pg, n):
            lu = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); print(n, "LUBER %d" % lu if lu > 0 else "ok"); await pg.screenshot(path=OUT + n + ".png", full_page=False)
        async def cari(pg, n, daftar):
            for i, q in enumerate(daftar):
                await pg.fill(".cr input", q); await pg.wait_for_timeout(700); print("  cari", q, "→", await pg.eval_on_selector_all(".cr-g", "e=>e.map(x=>x.querySelector('.akun-sec').textContent+': '+[...x.querySelectorAll('.cr-t b')].slice(0,2).map(y=>y.textContent).join(' / ')).join(' | ')")); await foto(pg, f"{n}-{i}") if i < 2 else None
        async def unduh(pg, klik, nama):
            async with pg.expect_download(timeout=40000) as d: await klik()
            x = await d.value; await x.save_as(OUT + nama + os.path.splitext(x.suggested_filename)[1]); print("  unduh", x.suggested_filename, os.path.getsize(OUT + nama + os.path.splitext(x.suggested_filename)[1]))
        async def wali():
            for lb, gl in ((390, False), (390, True), (1280, False)):
                t = f"wali{lb}{'g' if gl else ''}"; c, pg = await buka("wali", "", lb, gl); await foto(pg, t + "-beranda")
                await ke(pg, "saran"); 
                if not gl and lb == 390:
                    await pg.click(".sr-kat button:nth-child(2)"); await pg.fill("textarea", "Mohon jadwal makan ditempel."); await pg.click("text=Kirim saran"); await pg.wait_for_timeout(600)
                await foto(pg, t + "-saran"); await ke(pg, "surveiIsi", "{id:'sv1'}"); await foto(pg, t + "-survei")
                if not gl and lb == 390:
                    await pg.click(".sr-bin button:nth-child(4)"); await pg.click(".sr-pilih button:nth-child(2)"); await foto(pg, t + "-survei2"); await pg.click(".btn.primary"); await pg.wait_for_timeout(600); print("  jawaban", await pg.evaluate("Object.values(JSON.parse(localStorage.muawanahku_demo_v1).surveiJawab).slice(-1)[0].j"))
                await ke(pg, "cariSemua"); await foto(pg, t + "-cari"); await cari(pg, t + "-cari", ["izin", "safar", "syamsul", "Al Kahfi"] if lb == 390 and not gl else ["izin"])
                await ke(pg, "ringkasBulan"); await foto(pg, t + "-ringkas")
                if not gl and lb == 390: await unduh(pg, lambda: pg.locator("button", has_text="PDF").first.click(), "laporan-ananda")
                await c.close()
        async def admin():
            for lb, gl in ((390, False), (390, True), (1280, False)):
                t = f"admin{lb}{'g' if gl else ''}"; c, pg = await buka("admin123", "contoh123", lb, gl)
                for s, q in (("saranWali", "{}"), ("surveiHasil", "{id:'sv1'}"), ("alumni", "{}"), ("unduhData", "{}"), ("logUbah", "{}"), ("panduanMenu", "{}")): await ke(pg, s, q); await foto(pg, t + "-" + s)
                if lb == 390 and not gl:
                    await ke(pg, "saranWali"); await pg.click(".sr-baris"); await pg.wait_for_timeout(500); await foto(pg, t + "-tanggapi")
                    await ke(pg, "unduhData"); print("  tombol", await pg.eval_on_selector_all(".ud button, .ud .menu-row", "e=>e.map(x=>x.innerText.split('\\n')[0])"))
                    n = await pg.locator(".ud .menu-row").count()
                    for i in range(n):
                        try: await unduh(pg, lambda i=i: pg.locator(".ud .menu-row").nth(i).click(), f"excel{i}")
                        except Exception as e: print("  GAGAL", i, str(e)[:100])
                await pg.evaluate("window.__nav.setTab('cari')"); await pg.wait_for_timeout(600); await foto(pg, t + "-tabcari"); await cari(pg, t + "-cari", ["abdullah", "izin", "wudhu", "alumni contoh", "ikhfa", "excel"] if lb == 390 and not gl else ["abdullah"]); await c.close()
        async def guru():
            c, pg = await buka("yudistira", "yudistira-uji", 390, False, "localStorage.setItem('mq:petunjuk-uji','1');localStorage.setItem('mq:panduan-lewati','1');")
            await ke(pg, "tahfidz"); await foto(pg, "guru-petunjuk"); print("  petunjuk", await pg.locator(".ptj").count()); await pg.evaluate("window.__nav.back()"); await pg.wait_for_timeout(500); await ke(pg, "tahfidz"); print("  kedua kali", await pg.locator(".ptj").count())
            await ke(pg, "quran", "{}", 1500); await foto(pg, "guru-apung"); await ke(pg, "tajwid", "{}", 1500); await foto(pg, "guru-apung2"); await ke(pg, "cari", "{}") if 0 else None
            await pg.evaluate("window.__nav.setTab('akun')"); await pg.wait_for_timeout(500); await foto(pg, "guru-akun"); print("  boleh excel", await pg.locator("text=Unduh data ke Excel").count(), "saran", await pg.locator("text=Saran & Survei").count()); await c.close()
        async def tamu():
            c, pg = await buka(None, None, 390, False, "localStorage.setItem('mq:tamu-uji','1');"); await pg.goto(U + "?t"); await pg.wait_for_timeout(3500); await foto(pg, "tamu-beranda"); await pg.locator(".tm-menu").scroll_into_view_if_needed(); await foto(pg, "tamu-menu"); await pg.click(".tm-menu button:has-text('Cari')"); await pg.wait_for_timeout(600); await foto(pg, "tamu-cari"); await cari(pg, "tamu-cari", ["doa", "kahfi", "abdullah", "izin", "alumni"]); await c.close()
        for f in (wali, admin, guru, tamu):
            if not cuma or f.__name__ in cuma: await f()
        print("ERR", err); await b.close()
asyncio.run(main(sys.argv[1:]))
