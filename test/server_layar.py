# Akun Server terpisah dari Admin (31 Des 2026): Admin membuat Akun Server, Server masuk lalu pembagiannya berlaku, Admin tinggal akun dan data santri,
# menu umum hilang dari keduanya, ustadz tidak berubah. Harus "SERVER SALAH 0". Server dist :8765, data contoh → test/out/server_*.png
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
UMUM = {"Al-Qur'an", "Terjemah & Tafsir", "Dzikir & Doa", "Jadwal Sholat", "Tajwid", "Kitab", "Kamus Bahasa", "Games Islami"}
LB = "[...document.querySelectorAll('.scr .tile-lb')].map(x=>x.textContent.trim())"
BARIS = "[...document.querySelectorAll('.scr .menu-row .mr-t')].map(x=>x.childNodes[0].textContent.trim())"
TAB = "[...document.querySelectorAll('.bnav em')].map(x=>x.textContent.trim())"
TX = "document.querySelector('.scr').innerText"
SANDI = "server2027aman"
async def masuk(pg, u, p):
    await pg.evaluate("localStorage.removeItem('mk_user')"); await pg.goto(URL)
    await pg.wait_for_selector("input[autocomplete=username]", timeout=20000); await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", p); await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(2000)
async def ke(pg, layar, p="{}"): await pg.evaluate(f"__nav.go('{layar}',{p})"); await pg.wait_for_timeout(600)
async def menu(pg): await ke(pg, "semuaMenu"); l = set(await pg.evaluate(LB)); await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(300); return l
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        c = await b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce"); await c.add_init_script("localStorage.setItem('mq:adzan','0')")
        pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, f"galat {str(e)[:200]}")); await pg.goto(URL)
        foto = lambda k: pg.screenshot(path=str(OUT / f"server_{k}.png"))
        async def tema(k):
            await pg.evaluate("localStorage.setItem('mk_tema','gelap')"); await pg.reload(); await pg.wait_for_timeout(2500); await foto(k + "_gelap")
            await pg.evaluate("localStorage.setItem('mk_tema','terang')"); await pg.set_viewport_size({"width": 1366, "height": 768}); await pg.reload(); await pg.wait_for_timeout(2500); await foto(k + "_pc")
            await pg.set_viewport_size({"width": 390, "height": 844}); await pg.reload(); await pg.wait_for_timeout(2000)
        # 1. sebelum Akun Server ada: Admin utuh, tanpa menu umum
        await masuk(pg, "admin123", "contoh123"); m = await menu(pg); print("admin sebelum:", sorted(m)); cek(not (m & UMUM), f"admin masih menu umum {m & UMUM}"); cek({"Kalender", "Infaq", "Saran & Survei Wali"} <= m, "admin kehilangan menu sebelum Server aktif")
        await ke(pg, "dataMaster"); d = await pg.evaluate(BARIS); print("Data Master sebelum:", d); cek({"Suara Adzan", "Poster", "Artikel Islami", "Data Infaq", "Pantauan & Riwayat"} <= set(d), f"Data Master sebelum {d}")
        # 2. membuat Akun Server
        await ke(pg, "akunAdmin"); await pg.get_by_text("Buat Akun Server").click(); await pg.wait_for_timeout(500); await foto("buat")
        isi = pg.locator(".sheet input.in, .sheet input[autocomplete=new-password]"); await pg.get_by_placeholder("Ust. Nama Lengkap, S.Pd").fill("Server MuawanahQu"); await pg.get_by_placeholder("Ust. Nama", exact=True).fill("Server")
        await pg.locator(".sheet input[autocapitalize=none]").first.fill("mqserver"); s = pg.get_by_role("button", name="Simpan", exact=True); cek(await s.is_disabled(), "Akun Server bisa dibuat tanpa sandi")
        await pg.locator(".sheet input[autocomplete=new-password]").fill(SANDI); await s.click(); await pg.wait_for_timeout(1500); cek("mqserver sudah dibuat" in await pg.evaluate(TX), "kartu Akun Server tidak berubah")
        ak = await pg.evaluate("JSON.parse(localStorage.getItem('muawanahku_demo_v1')).akun.mqserver"); cek(ak.get("kuat") is True and ak.get("tk") == "server", f"tanda akun server {list(ak)}")
        # 3. Server masuk
        await masuk(pg, "mqserver", SANDI); m = await menu(pg); print("server:", sorted(m), await pg.evaluate(TAB)); await foto("beranda")
        cek(m == {"Poster", "Suara Adzan", "Absen Guru", "Artikel Islami", "Video Islami", "Tamu & Ulasan", "Koreksi Kitab", "Akun Admin", "Infaq"}, f"menu server {sorted(m)}"); cek((await pg.evaluate(TAB))[1] == "Pantauan", "tab Pantauan server")
        d = await pg.evaluate("JSON.parse(localStorage.getItem('muawanahku_demo_v1'))"); cek(bool((d.get("server") or {}).get("aktif")), "Akun Server tidak aktif"); cek(all((d["akun"].get(x["username"]) or {}).get("tk") for x in d["staffEdit"].values() if "admin" in x.get("roles", []) and x["username"] in d["akun"]), "akun Admin belum ditandai")
        await pg.locator(".bnav button").nth(1).click(); await pg.wait_for_timeout(800); await foto("pantauan"); cek("Biaya" in await pg.evaluate(TX), "Pantauan server kosong"); await pg.locator(".bnav button").first.click(); await pg.wait_for_timeout(500)
        for l, kata in [("aturAdzan", "Pilih rekaman"), ("absenGuruAtur", "Pondok 29"), ("berandaAtur", "Poster"), ("infaqAdmin", "nfaq"), ("daftarTamu", "amu"), ("ulasanAdmin", "lasan"), ("koreksiKitab", ""), ("artikel", ""), ("video", ""), ("logUbah", ""), ("laporanIsi", ""), ("ubahSandi", "sandi")]:
            await ke(pg, l); t = await pg.evaluate(TX); cek(kata in t and "hanya untuk" not in t.lower() and "mengalami kesalahan" not in t, f"server {l}: {t[:80]!r}")
        await ke(pg, "akunAdmin"); await foto("akun_admin"); cek("server dan admin" in (await pg.evaluate(TX)).lower(), "daftar akun server")
        await pg.evaluate("__nav.home()"); await tema("beranda")
        for i in (2, 3, 4): await pg.locator(".bnav button").nth(i).click(); await pg.wait_for_timeout(700); await foto(f"tab{i}")
        # 4. Admin sesudah aktif
        await masuk(pg, "admin123", "contoh123"); m = await menu(pg); print("admin sesudah:", sorted(m)); await foto("admin_beranda"); cek(not (m & (UMUM | {"Infaq", "Kalender", "Kinerja", "Artikel Islami", "Laporan"})), f"admin berlebih {sorted(m)}"); cek({"Saran & Survei Wali", "Info Pondok"} <= m, f"admin kehilangan {sorted(m)}")
        await ke(pg, "dataMaster"); d = await pg.evaluate(BARIS); print("Data Master sesudah:", d); await foto("admin_data_master"); cek(d == ["Santri", "Pendaftar Santri Baru", "Akun", "Impor & Unduh", "Akhir Tahun", "Asrama & Kelas"], f"Data Master sesudah {d}")
        for l in ["aturAdzan", "berandaAtur", "infaqAdmin", "infaqPakai", "pantauanAplikasi", "daftarTamu", "ulasanAdmin"]: await ke(pg, l); t = await pg.evaluate(TX); cek("Server" in t, f"admin masih membuka {l}: {t[:80]!r}")
        await ke(pg, "laporanIsi"); cek("khusus" in await pg.evaluate(TX), "admin masih membuka laporan konten")
        await ke(pg, "unduhData"); cek("Riwayat perubahan data" not in await pg.evaluate(TX), "admin masih mengunduh riwayat")
        await ke(pg, "pengumuman"); cek("Buat pengumuman" in await pg.evaluate(TX), "admin tidak bisa menulis pengumuman")
        await ke(pg, "adminGabung", "{jenis:'akun'}"); t = await pg.evaluate(TX); cek("mqserver" not in t, "Akun Server tampak di daftar Admin"); await foto("admin_akun")
        await pg.get_by_role("tab", name="HP masuk").or_(pg.locator(".gb-seg button", has_text="HP masuk")).first.click(); await pg.wait_for_timeout(600); await foto("admin_hp")
        await ke(pg, "akunAdmin"); await pg.get_by_role("button", name="Tambah akun guru").click(); await pg.wait_for_timeout(400); l = await pg.evaluate("[...document.querySelectorAll('.sheet .chips .pill')].map(x=>x.textContent.trim())"); cek("Admin" not in l and "Akun Server" not in l and "Mudir" in l, f"pilihan peran Admin {l}")
        await pg.reload(); await pg.wait_for_timeout(2000); await pg.evaluate("__nav.home()"); await tema("admin")
        # 5. ustadz dan ustadz yang merangkap Admin: menu umum tetap ada
        for u in ("syamsul", "khanza"): await masuk(pg, u, u + "-uji"); m = await menu(pg); print(u, sorted(m)); cek(UMUM <= m, f"{u} kehilangan {UMUM - m}")
        await b.close(); print("SERVER SALAH", len(SALAH))
asyncio.run(main())
