# Menyusun aset_tajwid/tajwid.json untuk menu Tajwid (v6.73).
# Isi: tools/tajwid/data.py (disusun sendiri, lihat catatan sumber di sana).
# Pakai: python3 tools/tajwid/siapkan.py
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import data as D

huruf_by_id = {h["id"]: h for h in D.HURUF}


def kelompok_keluar(k):
    out = {"id": k["id"], "nama": k["nama"], "arti": k["arti"], "penjelasan": k["penjelasan"]}
    if k.get("sub"):
        out["sub"] = [{"nama": s["nama"], "huruf": s["huruf"]} for s in k["sub"]]
    else:
        out["huruf"] = k.get("huruf", [])
    return out


def sifat_keluar():
    out = []
    for s in D.SIFAT:
        if s.get("mandiri"):
            out.append({"nama": s["nama"], "arti": s["arti"], "huruf": s["huruf"], "bait": s["bait"], "grup": s["nama"]})
        else:
            grup = " / ".join(s["pasangan"])
            out.append({"nama": s["a"]["nama"], "arti": s["a"]["arti"], "huruf": s["a"]["huruf"], "bait": s["bait"], "grup": grup, "lawan": s["b"]["nama"]})
            out.append({"nama": s["b"]["nama"], "arti": s["b"]["arti"], "huruf": s["b"]["huruf"], "bait": s["bait"], "grup": grup, "lawan": s["a"]["nama"]})
            if "t" in s:
                out.append({"nama": s["t"]["nama"], "arti": s["t"]["arti"], "huruf": s["t"]["huruf"], "bait": s["bait"], "grup": grup})
    return out


# huruf: pastikan field tetap sesuai urutan sumber, tambah nomor urut tampilan per kelompok klasik (17 titik)
URUTAN = ["mad", "hamzah", "ha-kecil", "ain", "ha-besar", "ghain", "kha", "qaf", "kaf", "jim", "syin", "ya",
          "dhad", "lam", "nun", "ra", "ta", "dal", "tha", "tsa", "dzal", "zha", "sin", "shad", "zay", "fa", "waw", "ba", "mim"]
assert set(URUTAN) == set(huruf_by_id), f"selisih: {set(URUTAN) ^ set(huruf_by_id)}"
huruf_urut = [huruf_by_id[i] for i in URUTAN]

out = {
    "versi": 1,
    "kelompokMakhraj": [kelompok_keluar(k) for k in D.KELOMPOK_MAKHRAJ],
    "huruf": huruf_urut,
    "sifat": sifat_keluar(),
    "nazham": D.NAZHAM,
    "catatanAlifLam": D.CATATAN_ALIF_LAM,
}

os.makedirs("aset_tajwid", exist_ok=True)
with open("aset_tajwid/tajwid.json", "w") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print("ok huruf:%d kelompok:%d sifat:%d bait:%d" % (len(out["huruf"]), len(out["kelompokMakhraj"]), len(out["sifat"]), len(out["nazham"]["bait"])),
      os.path.getsize("aset_tajwid/tajwid.json") // 1024, "KB")
