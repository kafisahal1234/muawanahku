# Sekali jalan: membuat tools/dzikir/arbain_ar.json (teks Arab 42 hadits Arba'in) dari data npm
# @kazishariar/nawawi-40-hadith-data (CC BY 4.0). Pakai: python3 tools/dzikir/arbain_siapkan.py <path data.json>
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from hadits import KOREKSI
A = json.load(open(sys.argv[1]))["data"]
SAW = "صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ"
out = []
for i, x in enumerate(A, 1):
    t = x["arabic"].replace("‫", "").replace("‬", "")
    t = re.sub(r"صلى الله عليه و ?سلم", SAW, t)
    for a, b in KOREKSI.get(i, []):
        assert a in t, (i, a); t = t.replace(a, b)
    # takhrij di ujung ("رواه ..." / "حديث حسن ..." / "بهذا اللفظ") → dipindah ke kolom sumber
    m = re.search(r'[\s".،]*(?:حديث حسن|حَدِيثٌ حَسَنٌ|حَدِيثٌ حَسَنٌ صَحِيحٌ|رَوَاهُ|رواه|بهذا اللفظ|في "صحيحيهما")', t[len(t) // 3:])
    if m: t = t[:len(t) // 3 + m.start()]
    t = t.strip().rstrip(".،, ").strip()
    if t.count('"') % 2: t += '"'
    t = re.sub(r"\s+([،.:؛])", r"\1", t); t = re.sub(r"\s{2,}", " ", t)
    out.append(t)
json.dump(out, open(os.path.join(os.path.dirname(__file__), "arbain_ar.json"), "w"), ensure_ascii=False, indent=0)
for i, t in enumerate(out, 1): print(i, "…" + t[-70:])
