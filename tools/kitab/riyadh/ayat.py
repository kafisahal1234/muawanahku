# Cocokkan kutipan ayat {…} [Surah: n] di teks Riyadhus Shalihin dengan Mushaf Standar Indonesia (aset_quran/arab.json).
# python3 tools/kitab/riyadh/ayat.py  → ayat.json {"<teks kutipan>": [s, a, "teks mushaf", rasio]}
import json, re, difflib, os
RY = os.path.dirname(os.path.abspath(__file__)); D = os.path.abspath(os.environ.get("KITAB_DIR") or RY)
Q = json.load(open(os.path.join(RY, "../../../aset_quran/arab.json")))["a"]
H = re.compile("[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]")
WAQF = re.compile("[\u06D6-\u06DC\u06DD\u06DE\u06E9\u06D5\u08D6\u06DF]")
def sk(w):
    w = H.sub("", w); w = w.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub("[اأإآٱء]", "", w)
nama = re.findall(r'"([^"]+)"', open(os.path.join(RY, "../../../src/quran_nama.js")).read().split("NAMA_AR = [")[1].split("]")[0])
NAMA = {sk(n).replace(" ", ""): i + 1 for i, n in enumerate(nama)}
NAMA.update({sk("آل عمران").replace(" ", ""): 3, sk("الإسراء"): 17, sk("المؤمنون"): 23, sk("المؤمنين"): 23})
LAIN = {"الدهر": 76, "القتال": 47, "المؤمن": 40, "حم السجدة": 41, "بني إسرائيل": 17, "براءة": 9, "ألم نشرح": 94, "تبت": 111, "الملائكة": 35, "يس": 36, "ص": 38, "ق": 50, "طه": 20, "الزلزلة": 99, "عم": 78, "الإخلاص": 112}
def surah(t):
    t = re.sub("سورة|الآية", "", t).strip()
    if "نساء" in t: return 4
    if t in LAIN: return LAIN[t]
    if t in ("ن", "القلم"): return 68
    k = sk(t).replace(" ", "")
    if k in NAMA: return NAMA[k]
    for kk, v in NAMA.items():
        if kk.replace("ال", "") == k.replace("ال", ""): return v
    return None
AWAL = {"إن في خلق السماوات والأرض واختلاف": (3, 190, 191), "ورأيت الناس يدخلون في دين الله": (110, 2, 3), "واعف عنا واغفر لنا": (2, 286, 286), "لعن الذين كفروا من بني إسرائيل": (5, 78, 81),
  "إذ انبعث أشقاها": (91, 12, 12), "وإذ قال موسى لفتاه": (18, 60, 60), "ألهاكم التكاثر": (102, 1, 1), "حتى إذا جاء أحدهم الموت": (23, 99, 115), "يا أيها الذين آمنوا إذا قمتم إلى الصلاة": (5, 6, 6),
  "الذين يأكلون الربا": (2, 275, 278), "رب إني أسكنت": (14, 37, 37)}   # awal kutipan tanpa rujukan yang huruf cetakannya sedikit berbeda
KUTIP = {"لقد تاب الله على النبي والمهاجرين والأنصار الذين اتبعوه في ساعة العسرة": (9, 117, 117), "إنه بهم رؤوف رحيم وعلى الثلاثة الذين خلفوا حتى إذا ضاقت عليهم الأرض بما رحبت": (9, 117, 118), "وعلى الثلاثة الذين خلفوا": (9, 118, 118),
  "ص": (38, 1, 1), "الشمس وضحاها": (91, 1, 1), "الليل إذا يغشى": (92, 1, 1), "هل أتاك حديث الغاشية": (88, 1, 1), "ق": (50, 1, 1), "يعملون": (32, 17, 17), "وأفوض أمري إلى الله إن الله بصير بالعباد * فوقاه الله سيئات ما مكروا": (40, 44, 45)}  # kutipan tanpa [rujukan]: teks → (surah, ayat awal, ayat akhir)
def bersih(w): return WAQF.sub("", w).strip()
def cocok(frag, s, a1, a2):
    frag = frag.replace("*", " "); ws = []
    a1 = max(1, a1 - 2); a2 = min(len(Q[s - 1]), a2 + 2)   # penomoran ayat cetakan kadang selisih 1–2
    for a in range(a1, a2 + 1): ws += [bersih(w) for w in Q[s - 1][a - 1].split()]
    ws = [w for w in ws if w and sk(w)]
    f = "".join(sk(x) for x in frag.split()); n = len(frag.split()); best = (0, 0, 0)
    for i in range(len(ws)):
        for j in range(i + max(1, n - 3), min(len(ws), i + n + 3) + 1):
            r = difflib.SequenceMatcher(None, f, "".join(sk(x) for x in ws[i:j])).ratio()
            if r > best[0]: best = (r, i, j)
    return " ".join(ws[best[1]:best[2]]), round(best[0], 3)
SEMUA = [(s + 1, a + 1, "".join(sk(bersih(w)) for w in t.split())) for s, S in enumerate(Q) for a, t in enumerate(S)]
def cari(fr):
    """kutipan tanpa rujukan: cari huruf yang sama persis di seluruh mushaf"""
    f = "".join(sk(x) for x in fr.split())
    for s, a, t in SEMUA:
        if f in t: return s, a, a
    gab = {}
    for i, (s, a, t) in enumerate(SEMUA):
        g = t + "".join(x[2] for x in SEMUA[i+1:i+5] if x[0] == s)
        k = g.find(f)
        if 0 <= k < len(t): return s, a, min(a + 4, len(Q[s-1]))
    return None
if __name__ == "__main__":
    src = json.load(open(os.path.join(D, "src.json")))
    out = {}
    for b in src:
        for u in [b["intro"]] + b["hadits"]:
            for p in u["p"]:
                for m in re.finditer(r"\{([^{}]+)\}\s*\[([^\]:]+):\s*([\d\s\-–،,]+)\]", p):
                    fr, sn, ay = m.group(1).strip(), m.group(2).strip(), m.group(3)
                    if fr in KUTIP: t, r = cocok(fr, *KUTIP[fr]); out[fr] = [KUTIP[fr][0], KUTIP[fr][1], t, r]; continue
                    s = surah(sn); nums = [int(x) for x in re.findall(r"\d+", ay)]
                    if not s: print("SURAH?", sn); continue
                    t, r = cocok(fr, s, nums[0], nums[-1])
                    if r < 0.93 and cari(fr):
                        c = cari(fr); t2, r2 = cocok(fr, *c)
                        if r2 > r: print("RUJUKAN SUMBER BEDA", sn, nums, "→", c[:2], fr[:50]); t, r, s, nums = t2, r2, c[0], [c[1]]
                    out[fr] = [s, nums[0], t, r]
                    if r < 0.93: print("LEMAH", r, s, nums, fr, "→", t)
                for m in re.finditer(r"\{([^{}]+)\}(?!\s*\[)", p):
                    fr = m.group(1).strip()
                    if fr in KUTIP: t, r = cocok(fr, *KUTIP[fr]); out[fr] = [KUTIP[fr][0], KUTIP[fr][1], t, r]
                    elif cari(re.sub(r"[.…]+", "", fr).strip()):
                        c = cari(re.sub(r"[.…]+", "", fr).strip()); t, r = cocok(re.sub(r"[.…]+", "", fr).strip(), *c); out.setdefault(fr, [c[0], c[1], t, r])
                    elif [k for k in AWAL if fr.startswith(k)]:
                        c = AWAL[[k for k in AWAL if fr.startswith(k)][0]]; t, r = cocok(re.sub("،", "", fr), *c); out.setdefault(fr, [c[0], c[1], t, r])
                    else: print("TANPA RUJUKAN", fr[:90])
    json.dump(out, open(os.path.join(D, "ayat.json"), "w"), ensure_ascii=False, indent=0)
    print(len(out), "kutipan"); print("lemah:", [(k[:40], v[0], v[1], v[3], v[2][:60]) for k, v in out.items() if v[3] < .93])
