# Menyusun aset_iqra/iqra.json untuk menu Buku Iqra (v6.73).
# Isi: tools/iqra/data.py (disusun sendiri, lihat catatan sumber di sana).
# Pakai: python3 tools/iqra/siapkan.py
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import data as D

jilid_keluar = []
for no in sorted(D.JILID):
    j = D.JILID[no]
    jilid_keluar.append({
        "no": no,
        "judul": j["judul"],
        "ringkas": j["ringkas"],
        "konsep": [{"hal": k["hal"], "topik": k["topik"], "contoh": k["contoh"], "penanaman": k["penanaman"]} for k in j["konsep"]],
        "hafalan": D.HAFALAN_JILID.get(no, []),
    })

out = {"versi": 1, "metode": D.METODE, "jilid": jilid_keluar}

os.makedirs("aset_iqra", exist_ok=True)
with open("aset_iqra/iqra.json", "w") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
n = sum(len(j["konsep"]) for j in jilid_keluar)
print("ok jilid:%d total_konsep:%d" % (len(jilid_keluar), n), os.path.getsize("aset_iqra/iqra.json") // 1024, "KB")
