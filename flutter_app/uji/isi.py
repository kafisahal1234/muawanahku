"""Mengisi emulator Firestore dengan data fiktif test/contoh/seed.json. Hanya untuk emulator (proyek demo-mq)."""
import json, sys, urllib.request

seed = json.load(open(sys.argv[1], encoding="utf-8"))
DASAR = "http://127.0.0.1:8085/v1/projects/demo-mq/databases/(default)/documents"

def nilai(v):
    if isinstance(v, bool): return {"booleanValue": v}
    if isinstance(v, int): return {"integerValue": str(v)}
    if isinstance(v, float): return {"doubleValue": v}
    if v is None: return {"nullValue": None}
    if isinstance(v, str): return {"stringValue": v}
    if isinstance(v, list):  # Firestore tidak menerima array di dalam array: dibungkus seperti di src/cloud.js
        return {"arrayValue": {"values": [{"mapValue": {"fields": {"_arr": nilai(x)}}} if isinstance(x, list) else nilai(x) for x in v]}}
    return {"mapValue": {"fields": {k: nilai(x) for k, x in v.items()}}}

def tulis(kol, id_, isi):
    req = urllib.request.Request(f"{DASAR}/{kol}/{urllib.request.quote(id_)}", method="PATCH",
        data=json.dumps({"fields": {k: nilai(v) for k, v in isi.items()}}).encode(),
        headers={"Authorization": "Bearer owner", "Content-Type": "application/json"})
    urllib.request.urlopen(req).read()

for kol in ("staffEdit", "akun", "santriEdit"):
    for id_, isi in seed[kol].items():
        tulis("mk_" + kol, id_, isi)

# Kunci wali: NIS + panggilan + tanggal lahir DDMMYY (sama dengan kodeNis() di src/logic.js)
s = next((i, x) for i, x in seed["santriEdit"].items() if x.get("nis") == "2600001")
tahun, bulan, hari = s[1]["lahir"].split("-")
tulis("mk_kodeWali", "2600001" + s[1]["panggilan"].lower() + hari + bulan + tahun[2:], {"santri": s[0]})
# satu santri halaqah h1 sedang izin, untuk menguji isian awal absen
i = sorted((x for x in seed["santriEdit"].items() if x[1].get("halaqah") == "h1"), key=lambda x: x[1]["nama"])[1][0]
tulis("mk_izin", "uji-izin", {"santri": i, "status": "aktif", "keluar": "2027-01-10T08:00:00+07:00"})
tulis("mk_video", "daftar", {"item": [{"i": "uji0000001a", "j": "Video contoh untuk uji", "t": 1}]})
tulis("mk_artikel", "daftar", {"item": [{"i": "uji1", "j": "Artikel contoh untuk uji", "u": "https://example.org/contoh", "t": 1}]})
print("data fiktif terisi")
