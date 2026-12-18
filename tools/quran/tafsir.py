# v8.9 Terjemah & Tafsir: Tafsir Kemenag RI (Tafsir Wajiz = ringkas, Tafsir Tahlili = lengkap) dari paket npm "quran-kemenag"
# (data quran.kemenag.go.id — Lajnah Pentashihan Mushaf Al-Qur'an). Teks tidak diubah isinya, hanya dirapikan spasinya.
# Jalan: npm pack quran-kemenag@1.0.12 && tar xzf ... ; python3 tools/quran/tafsir.py <folder package> aset_tafsir
import json, os, re, sys
qk, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
meta = json.load(open("aset_quran/meta.json"))
def rapi(t):
    t = (t or "").replace("\r", "").replace("\u00a0", " ").replace("\u00ad", "")
    # "¦" di data sumber = penanda potongan ayat yang dihilangkan (sisa huruf Arab) → elipsis
    t = t.replace("¦", "…"); t = re.sub(r"…\.", "…", t); t = re.sub(r"…(?=[\w(])", "… ", t); t = re.sub(r"(?<=[\w,.])…", " …", t)
    t = re.sub(r"(?m)^(\d{1,2})\.(?=\S)", r"\1. ", t)          # "1.Basmalah" -> "1. Basmalah"
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" *\n *", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()
n = 0
for s in range(1, 115):
    v = sorted(json.load(open(f"{qk}/data/verses/{s}.json")), key=lambda x: x["verse_number"])
    assert len(v) == meta["surah"][s - 1][3], s
    json.dump([[rapi(x["tafsir"]["short"]), rapi(x["tafsir"]["long"])] for x in v], open(f"{out}/{s}.json", "w"), ensure_ascii=False, separators=(",", ":"))
    n += len(v)
print("ok", n)
