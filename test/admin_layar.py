# Akun Admin hanya admin & administrasi (keputusan pengguna 28 Des 2026, v21.3): menu Mudir & Wadir tidak muncul di Beranda, Cari, Data Master,
# dan Unduh Excel; akun Admin yang juga Wadir tetap mendapat menu Wadirnya. Harus "ADMIN SALAH 0".
# Server dist :8765, data contoh → test/out/admin_*.png
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
PIMPINAN = {"Tahfidz", "Pengelolaan Tahfidz", "Kurikulum", "Kesantrian", "Pantauan Santri", "Rapor", "Ujian Iqro'", "Hari Ini", "Laporan"}
LB = "[...document.querySelectorAll('.scr .tile-lb')].map(x=>x.textContent.trim())"
BARIS = "[...document.querySelectorAll('.scr .menu-row .mr-t')].map(x=>x.childNodes[0].textContent.trim())"
# peran akun contoh diganti di penyimpanan lokal peramban uji
PERAN = "([u,r])=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)),s=Object.values(d.staffEdit).find(x=>x.username===u);Object.assign(s,r);localStorage.setItem(K,JSON.stringify(d))}"
async def buka(b, u, w=390, h=844, tema="terang", peran=None):
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce"); await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')")
    pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, f"{u} galat {str(e)[:200]}")); await pg.goto(URL)
    await pg.wait_for_function("(JSON.parse(localStorage.getItem('muawanahku_demo_v1')||'{}').staffEdit)", timeout=20000)
    if peran: await pg.evaluate(PERAN, [u, peran]); await pg.goto(URL)
    await pg.wait_for_selector("input[autocomplete=username]"); await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", "contoh123" if u == "admin123" else u + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(3000); return c, pg
async def ke(pg, layar, p="{}"): await pg.evaluate(f"__nav.go('{layar}',{p})"); await pg.wait_for_timeout(700)
async def menu(pg): await ke(pg, "semuaMenu"); l = set(await pg.evaluate(LB)); await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(400); return l
async def cari(pg, q):
    await ke(pg, "cariSemua"); await pg.locator(".scr input").first.fill(q); await pg.wait_for_timeout(900)
    l = await pg.evaluate("[...document.querySelectorAll('.cr-g')].filter(g=>g.querySelector('.akun-sec').textContent.trim()==='Menu').flatMap(g=>[...g.querySelectorAll('.cr-t b')].map(x=>x.textContent.trim()))"); await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(300); return l
async def murni(b, w, h, tema):
    n = f"admin_{w}_{tema}"; foto = lambda k: pg.screenshot(path=str(OUT / f"{n}_{k}.png"))
    c, pg = await buka(b, "admin123", w, h, tema); await foto("beranda"); m = await menu(pg); print(n, "menu:", sorted(m))
    cek(not (m & PIMPINAN), f"{n} masih ada menu pimpinan {m & PIMPINAN}"); cek({"Data Master", "Infaq", "Kalender", "Saran & Survei Wali"} <= m | {"Data Master"}, f"{n} menu administrasi hilang")
    tugas = await pg.evaluate("[...document.querySelectorAll('.tg-kartu b')].map(x=>x.textContent.trim())"); print(n, "tugas:", tugas)
    cek(not any(k in " ".join(tugas) for k in ["jadwal", "guru tahfidz", "Izin santri", "alpa"]), f"{n} tugas pimpinan {tugas}")
    await ke(pg, "semuaMenu"); await foto("semua_menu"); await pg.evaluate("__nav.back()")
    await ke(pg, "dataMaster"); dm = await pg.evaluate(BARIS); print(n, "Data Master:", dm); await foto("data_master"); cek("Santri" in dm and "Akun" in dm and "Asrama & Kelas" in dm and "Hafalan" not in dm, f"{n} Data Master {dm}")
    for j in ["akun", "pondok", "berkas", "tahun", "tampilan", "tamu", "pantau"]: await ke(pg, "adminGabung", f"{{jenis:'{j}'}}"); cek(await pg.locator(".scr .wrap").count() > 0, f"{n} {j} kosong")
    await ke(pg, "unduhData"); ud = await pg.evaluate(BARIS); print(n, "Unduh:", ud); await foto("unduh"); cek(ud == ["Data santri", "Data ustadz", "Data alumni", "Riwayat perubahan data"], f"{n} unduh {ud}")
    await ke(pg, "kinerja"); await foto("kinerja"); cek(await pg.locator(".kj-tabs").count() == 0, f"{n} masih melihat kinerja semua ustadz")
    for s in ["kalender", "pengumuman", "saranWali", "halaqahAdmin", "logUbah", "rapatEvaluasi", "riwayatModul"]: await ke(pg, s)
    cek(await pg.locator("text=Semua guru").count() == 0, f"{n} masih mengoreksi input semua guru")
    if w == 390 and tema == "terang":
        for q, larang in [("bap", "Berita acara pelanggaran"), ("surat izin", "Buat surat izin"), ("ranking", "Ranking prestasi"), ("target hafalan", "Target hafalan"), ("kesehatan", "Cek kesehatan bulanan"), ("rekap nilai", "Rekap nilai"), ("keadaan pondok", "Hari Ini")]:
            l = await cari(pg, q); cek(larang not in l, f"cari '{q}' masih menampilkan {larang}")
        for q, wajib in [("kenaikan kelas", "Kenaikan kelas"), ("data santri", "Data santri"), ("daftar akun", "Daftar akun"), ("pengumuman", "Tulis pengumuman")]:
            l = await cari(pg, q); cek(wajib in l, f"cari '{q}' tidak menampilkan {wajib}: {l}")
        await ke(pg, "asisten"); await foto("asisten")
    await c.close()
async def rangkap(b):
    # Admin + Wadir: hanya menu Wadir miliknya; Admin + Mudir satu pondok: menu Mudir
    for peran, wajib, larang in [({"roles": ["admin", "wadir_kurikulum"]}, {"Kurikulum", "Data Master", "Hari Ini"}, {"Pengelolaan Tahfidz", "Kesantrian", "Pantauan Santri"}),
                                 ({"roles": ["admin", "wadir_tahfidz"]}, {"Pengelolaan Tahfidz", "Data Master"}, {"Kurikulum", "Kesantrian", "Pantauan Santri"}),
                                 ({"roles": ["admin", "wadir_kesantrian"], "pondok": "21"}, {"Kesantrian", "Data Master"}, {"Kurikulum", "Pengelolaan Tahfidz", "Pantauan Santri"}),
                                 ({"roles": ["admin", "mudir"], "mudirPondok": "21"}, {"Tahfidz", "Kurikulum", "Kesantrian", "Data Master"}, {"Pengelolaan Tahfidz"})]:
        n = "+".join(peran["roles"]); c, pg = await buka(b, "khanza", peran=peran); m = await menu(pg); print(n, sorted(m)); cek(wajib <= m, f"{n} hilang {wajib - m}"); cek(not (m & larang), f"{n} berlebih {m & larang}")
        await ke(pg, "unduhData"); print(n, "Unduh:", await pg.evaluate(BARIS)); await c.close()
    c, pg = await buka(b, "khanza"); m = await menu(pg); print("admin+guru_mapel", sorted(m)); cek({"Data Master", "Rapor"} <= m and not (m & {"Kurikulum", "Kesantrian", "Tahfidz", "Pantauan Santri", "Hari Ini"}), f"admin+guru {sorted(m)}"); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        for w, h, t in [(390, 844, "terang"), (390, 844, "gelap"), (1366, 768, "terang"), (1366, 768, "gelap")]: await murni(b, w, h, t)
        await rangkap(b); await b.close()
    print("ADMIN SALAH", len(SALAH), SALAH)
asyncio.run(main())
import base64, io; from PIL import Image
for f in sorted(OUT.glob("admin_*.png")):
    g = Image.open(f).convert("RGB"); g.thumbnail((900, 900)); b = io.BytesIO(); g.save(b, "JPEG", quality=78); t = base64.b64encode(b.getvalue()).decode()
    for i in range(0, len(t), 4000): print("GAMBAR", f.stem, t[i:i + 4000])
