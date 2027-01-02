# Menu diringkas (permintaan pengguna 28 Des 2026, v21.4): Prestasi & Lomba dan Pantau Hafalan dilepas, menu yang fungsinya sama hanya sekali,
# dan halaman gabungannya tetap berisi. Harus "RINGKAS SALAH 0". Server dist :8765, data contoh → test/out/ringkas_*.png
import asyncio, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
from playwright.async_api import async_playwright
from _jalur import OUT
URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
MENU = "[...document.querySelectorAll('.scr .tile-lb, .scr .ev-t b, .scr .menu-row .mr-t, .scr .lm-b b')].map(x=>(x.childNodes[0]||x).textContent.trim())"
LEPAS = {"Prestasi & Lomba", "Pantau Hafalan", "Rekap Izin", "Rekap Pelanggaran", "Peringkat Santri", "Rekap Tasmi'", "Mapel & Pengampu", "Jam Pelajaran", "Rapat Evaluasi", "Kinerja", "Hari Ini"}
async def buka(b, u, w=390, h=844, tema="terang"):
    c = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce"); await c.add_init_script(f"localStorage.setItem('mk_tema','{tema}');localStorage.setItem('mq:adzan','0')")
    pg = await c.new_page(); pg.on("pageerror", lambda e: cek(False, f"{u} galat {str(e)[:200]}")); await pg.goto(URL)
    await pg.wait_for_selector("input[autocomplete=username]", timeout=20000); await pg.fill("input[autocomplete=username]", u); await pg.fill("input[type=password]", "contoh123" if u == "admin123" else u + "-uji"); await pg.click("button[type=submit]")
    await pg.wait_for_selector(".ubin", timeout=20000); await pg.wait_for_timeout(2500); return c, pg
async def ke(pg, layar, p="{}"): await pg.evaluate(f"__nav.go('{layar}',{p})"); await pg.wait_for_timeout(800)
async def isi(pg): return await pg.evaluate(MENU)
async def cari(pg, q):
    await ke(pg, "cariSemua"); await pg.locator(".scr input").first.fill(q); await pg.wait_for_timeout(900)
    l = await pg.evaluate("[...document.querySelectorAll('.cr-t b')].map(x=>x.textContent.trim())"); await pg.evaluate("__nav.back()"); await pg.wait_for_timeout(300); return l
async def periksa(b, u, layar, ada, w=390, h=844, tema="terang"):
    n = f"{u}_{w}_{tema}"; c, pg = await buka(b, u, w, h, tema); foto = lambda k: pg.screenshot(path=str(OUT / f"ringkas_{n}_{k}.png"), full_page=True)
    for s, p, wajib in layar:
        await ke(pg, s, p); l = await isi(pg); print(n, s, l); await foto(s)
        cek(not (set(l) & LEPAS), f"{n} {s} masih ada {set(l) & LEPAS}"); cek(len(l) == len(set(l)), f"{n} {s} dobel"); cek(set(wajib) <= set(l), f"{n} {s} hilang {set(wajib) - set(l)}")
        cek(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"{n} {s} bergeser ke samping")
    for jenis, p, tab in ada:
        await ke(pg, "gabung", f"{{jenis:'{jenis}'{p}}}")
        for i in range(tab):
            await pg.locator(".gb-seg button").nth(i).click(); await pg.wait_for_timeout(500); cek(await pg.locator(".scr .wrap .card, .scr .wrap .ev, .scr .wrap section").count() > 0, f"{n} {jenis} tab {i} kosong"); await foto(f"{jenis}{i}")
            cek(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"{n} {jenis} tab {i} bergeser")
        cek(await pg.locator(".gb-seg button").count() == tab, f"{n} {jenis} jumlah tab")
    return c, pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--host-resolver-rules=MAP *.googleapis.com 127.0.0.1, MAP www.gstatic.com 127.0.0.1, MAP *.firebaseio.com 127.0.0.1"])
        ro = "{ro:true}"
        for w, h, t in [(390, 844, "terang"), (390, 844, "gelap"), (1366, 768, "terang")]:
            # Mudir umum: Rapat Evaluasi sekali saja, Pantauan hanya di tab bawah
            c, pg = await periksa(b, "syamsul", [("semuaMenu", "{}", ["Laporan", "Tahfidz", "Kurikulum", "Kesantrian"]), ("pengelolaan", ro, ["Peringkat & Tasmi'"]), ("kurikulum", ro, ["Jadwal & Pengampu"]), ("kesantrian", "{pondok:'all'}", ["Izin & Pelanggaran"]), ("laporan", "{}", ["Rapat evaluasi bulanan"])], [("jadwalPengampu", "", 3)], w, h, t)
            await ke(pg, "semuaMenu"); cek("Pantauan Santri" not in await isi(pg), "Pantauan Santri dobel")
            cek(await pg.locator("text=Pantauan").count() > 0 or w == 390, "Pantauan hilang dari panel"); await pg.evaluate("__nav.setTab('pantauan')"); await pg.wait_for_timeout(900); await pg.screenshot(path=str(OUT / f"ringkas_syamsul_{w}_{t}_pantauan.png"), full_page=True)
            j = await pg.evaluate("[...document.querySelectorAll('.rp-ht b')].map(x=>x.textContent)"); print("pantauan mudir:", j); cek("Pelanggaran" not in j and "Sedang di luar pondok" in j, f"pantauan mudir {j}")
            await ke(pg, "laporan"); await pg.locator(".lm-b:has-text('Rapat evaluasi')").click(); await pg.wait_for_timeout(1200); cek("Rapat Evaluasi" in await pg.locator(".sub-h").first.inner_text(), "Rapat Evaluasi tidak terbuka"); await c.close()
            c, pg = await periksa(b, "yudistira", [("kesantrian", "{}", ["Izin & Pelanggaran", "Surat Izin", "Form BAP", "Riwayat & Koreksi"]), ("asramaSaya", "{}", ["Mutaba'ah", "Biodata Santri"]), ("laporan", "{}", ["Rapat evaluasi bulanan"])], [("izinPelanggaran", ",pondok:'29'", 2)], w, h, t); await c.close()
        c, pg = await periksa(b, "hidayat", [("pengelolaan", "{}", ["Peringkat & Tasmi'", "Ujian Iqro'", "Data Awal Hafalan", "Koreksi Input Tahfidz"])], [("peringkatTasmi", "", 2)]); await c.close()
        # Wadir Kurikulum tetap bisa mengubah jadwal dari halaman gabungan
        c, pg = await periksa(b, "kaafi", [("kurikulum", "{}", ["Jadwal & Pengampu", "Silabus", "Kalender", "Koreksi Input Mapel"])], [("jadwalPengampu", ",ro:false", 3)])
        await pg.locator(".gb-seg button").first.click(); await pg.wait_for_timeout(400); await pg.locator(".jd-grid .cell").first.click(); await pg.wait_for_timeout(400); cek(await pg.locator(".sheet select").count() > 0, "Wadir Kurikulum tidak bisa mengubah jadwal"); await c.close()
        # guru: koreksi lewat tab Riwayat
        c, pg = await periksa(b, "rangga", [("tahfidz", "{}", ["Ziyadah", "Tasmi'"]), ("asramaSaya", "{}", ["Mutaba'ah"])], [])
        await ke(pg, "tahfidz"); cek("Riwayat & Koreksi" not in await isi(pg), "guru: Riwayat dobel"); await pg.evaluate("__nav.setTab('riwayat')"); await pg.wait_for_timeout(700); cek("Riwayat" in await pg.locator(".sub-h").first.inner_text(), "tab Riwayat guru hilang")
        for q, larang in [("prestasi", "Prestasi & lomba"), ("pantau hafalan", "Pantau hafalan")]: l = await cari(pg, q); cek(larang not in l, f"cari {q}: {l}")
        # santri & ziyadah tetap memuat rencana pekan
        await c.close()
        # Admin: tab Akun tidak mengulang isi Data Master
        c, pg = await buka(b, "admin123"); await pg.evaluate("__nav.setTab('akun')"); await pg.wait_for_timeout(700); l = await isi(pg); print("akun admin", l); await pg.screenshot(path=str(OUT / "ringkas_admin_akun.png"), full_page=True)
        cek(not (set(l) & {"Data Infaq", "Riwayat perubahan data", "Unduh data ke Excel"}), f"akun admin dobel {l}"); cek({"Profil", "Keamanan", "Tema"} <= set(l), f"akun admin hilang {l}"); await ke(pg, "dataMaster"); d = await isi(pg); cek({"Data Infaq", "Impor & Unduh", "Pantauan & Riwayat"} <= set(d), f"Data Master {d}"); await c.close()
        await c.close()
        # Notifikasi satu pintu (31 Des 2026): lonceng → tombol gerigi, tidak ada barisnya di tab Akun; tidak ada pilihan suara adzan per orang
        for u in ("syamsul", "admin123"):
            c, pg = await buka(b, u); await pg.evaluate("__nav.setTab('akun')"); await pg.wait_for_timeout(700); cek("Notifikasi" not in await isi(pg), f"{u}: Notifikasi masih di Akun")
            await ke(pg, "kotakNotif"); await pg.locator("[aria-label='Pengaturan notifikasi']").click(); await pg.wait_for_timeout(700)
            cek("Pengaturan notifikasi" in await pg.locator(".sub-h").first.inner_text(), f"{u}: gerigi tidak membuka pengaturan"); await pg.screenshot(path=str(OUT / f"ringkas_{u}_notif.png"), full_page=True)
            await ke(pg, "sholat"); cek(await pg.locator(".shj-adzan").count() == 1, f"{u}: pilihan adzan"); await pg.screenshot(path=str(OUT / f"ringkas_{u}_sholat.png"), full_page=True); await c.close()
        await b.close()
    print("RINGKAS SALAH", len(SALAH), SALAH)
asyncio.run(main())
