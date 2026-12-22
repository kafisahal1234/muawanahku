# Cocokkan kutipan ayat {…} [Surah: n] di teks Riyadhus Shalihin dengan Mushaf Standar Indonesia (aset_quran/arab.json).
# python3 tools/kitab/riyadh/ayat.py  → ayat.json {"<teks kutipan>": [s, a, "teks mushaf", rasio]}
import json, re, difflib, os
D = os.path.dirname(os.path.abspath(__file__))
Q = json.load(open(os.path.join(D, "../../../aset_quran/arab.json")))["a"]
H = re.compile("[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]")
WAQF = re.compile("[\u06D6-\u06DC\u06DD\u06DE\u06E9\u06D5\u08D6\u06DF]")
def sk(w):
    w = H.sub("", w); w = w.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub("[اأإآٱء]", "", w)
nama = re.findall(r'"([^"]+)"', open(os.path.join(D, "../../../src/quran_nama.js")).read().split("NAMA_AR = [")[1].split("]")[0])
NAMA = {sk(n).replace(" ", ""): i + 1 for i, n in enumerate(nama)}
NAMA.update({sk("آل عمران").replace(" ", ""): 3, sk("الإسراء"): 17, sk("المؤمنون"): 23, sk("المؤمنين"): 23})
def surah(t):
    k = sk(t).replace(" ", "")
    if k in NAMA: return NAMA[k]
    for kk, v in NAMA.items():
        if kk.replace("ال", "") == k.replace("ال", ""): return v
    return None
KUTIP = {"لقد تاب الله على النبي والمهاجرين والأنصار الذين اتبعوه في ساعة العسرة": (9, 117, 117), "إنه بهم رؤوف رحيم وعلى الثلاثة الذين خلفوا حتى إذا ضاقت عليهم الأرض بما رحبت": (9, 117, 118), "وعلى الثلاثة الذين خلفوا": (9, 118, 118)}  # kutipan tanpa [rujukan]: teks → (surah, ayat awal, ayat akhir)
def bersih(w): return WAQF.sub("", w).strip()
def cocok(frag, s, a1, a2):
    ws = []
    a1 = max(1, a1 - 2); a2 = min(len(Q[s - 1]), a2 + 2)   # penomoran ayat cetakan kadang selisih 1–2
    for a in range(a1, a2 + 1): ws += [bersih(w) for w in Q[s - 1][a - 1].split()]
    ws = [w for w in ws if w and sk(w)]
    f = "".join(sk(x) for x in frag.split()); n = len(frag.split()); best = (0, 0, 0)
    for i in range(len(ws)):
        for j in range(i + max(1, n - 3), min(len(ws), i + n + 3) + 1):
            r = difflib.SequenceMatcher(None, f, "".join(sk(x) for x in ws[i:j])).ratio()
            if r > best[0]: best = (r, i, j)
    return " ".join(ws[best[1]:best[2]]), round(best[0], 3)
if __name__ == "__main__":
    src = json.load(open(os.path.join(D, "src.json")))
    out = {}
    for b in src:
        for u in [b["intro"]] + b["hadits"]:
            for p in u["p"]:
                for m in re.finditer(r"\{([^{}]+)\}\s*\[([^\]:]+):\s*([\d\s\-–]+)\]", p):
                    fr, sn, ay = m.group(1).strip(), m.group(2).strip(), m.group(3)
                    s = surah(sn); nums = [int(x) for x in re.findall(r"\d+", ay)]
                    if not s: print("SURAH?", sn); continue
                    t, r = cocok(fr, s, nums[0], nums[-1])
                    out[fr] = [s, nums[0], t, r]
                    if r < 0.93: print("LEMAH", r, s, nums, fr, "→", t)
                for m in re.finditer(r"\{([^{}]+)\}(?!\s*\[)", p):
                    fr = m.group(1).strip()
                    if fr in KUTIP: t, r = cocok(fr, *KUTIP[fr]); out[fr] = [KUTIP[fr][0], KUTIP[fr][1], t, r]
                    else: print("TANPA RUJUKAN", fr[:60])
    json.dump(out, open(os.path.join(D, "ayat.json"), "w"), ensure_ascii=False, indent=0)
    print(len(out), "kutipan")
