"""Pemantau kabar baru (alur kabar.yml): bila ada posting yang belum punya halaman di situs, alur deploy dijalankan ulang.
Hemat: hanya membaca 6 posting terbaru tiap 4 menit pada jam kegiatan (04.00–22.59 WIB); pemeriksaan lengkap sekali di awal."""
import json, os, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import umum
MENIT = float(os.environ.get("MENIT", "300")); akhir = time.time() + MENIT * 60; rilis = 0
def terbit():
    r = urllib.request.Request(umum.SITUS + f"kabar-daftar.json?cek={int(time.time())}", headers={"cache-control": "no-cache"})
    return json.load(urllib.request.urlopen(r, timeout=30))
pertama = True
while True:
    jam = (time.time() / 3600 + 7) % 24; tunggu = 240
    if pertama or 4 <= jam < 23:
        try:
            ada = terbit(); l = umum.kabar(400 if pertama else 6)
            perlu = [x for x in l if x["id"] not in ada or (pertama and ada[x["id"]] and ada[x["id"]] != umum.sidik(x))]
            pertama = False
            if perlu and rilis < 12:
                print(f"{len(perlu)} posting perlu halaman, rilis ulang", flush=True); rilis += 1; tunggu = 600
                if os.environ.get("GH_TOKEN"):
                    for alur in ("deploy.yml", "firebase-deploy.yml"): subprocess.run(["gh", "workflow", "run", alur, "--ref", "main"], check=True)
        except Exception as e: print("periksa gagal:", type(e).__name__, flush=True); pertama = False
    if time.time() + tunggu > akhir: break
    time.sleep(tunggu)
