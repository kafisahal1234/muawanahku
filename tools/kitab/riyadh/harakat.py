# Bantu harakat Riyadhus Shalihin: tiap kata sumber dicocokkan (deret kata terpanjang) dengan hadits berharakat di kitab-kitab induk
# (fawazahmed0/hadith-api, lisensi Unlicense) + kitab-kitab yang sudah kita harakati (src/kitab_*.js). Hasil ditulis dalam gaya penulisan kita.
# python3 harakat.py <folder editions hadith-api>  <draf.json>  → {id: [[kata bare, kata berharakat, yakin(panjang deret), sepakat], ...]}
import sys, re, json, os, glob, pickle
from collections import Counter, defaultdict
RY = os.path.dirname(os.path.abspath(__file__)); D = os.path.abspath(os.environ.get("KITAB_DIR") or RY); AKAR = os.path.join(RY, "../../..")
HAR = "\u064B-\u0652\u0670\u0656\u0657\u0653-\u0655"
LET = "\u0621-\u063A\u0641-\u064A\u0671"
KATA = re.compile(f"[{LET}{HAR}\u0640]+")
def buang(w): return re.sub(f"[{HAR}\u0640]", "", w)
def kunci(w):
    w = buang(w); w = re.sub("[أإآٱ]", "ا", w); w = w.replace("ؤ", "و").replace("ى", "ي").replace("ئ", "ي").replace("ة", "ه")
    return w.replace("ء", "").replace("رحمان", "رحمن")
KH, FT, DM, KS, SD, SK = "\u064E\u064F\u0650", "\u064E", "\u064F", "\u0650", "\u0651", "\u0652"
def gaya(w):
    """ubah ke gaya penulisan kita"""
    w = w.replace("\u0640", "")
    w = re.sub("([\u064B-\u0650])\u0651", "\u0651\\1", w)            # syaddah dulu lalu harakat
    w = re.sub("ل\u0627(\u0651?[\u064E\u064B]\u0651?)", "ل\\1\u0627", w); w = re.sub("\u0627([\u064E\u064B])", "\\1\u0627", w) if not w.startswith("\u0627") else w[0] + re.sub("\u0627([\u064E\u064B])", "\\1\u0627", w[1:])
    w = re.sub("([\u064E\u064B])\\1+", "\\1", w); w = re.sub("([\u064B-\u0650])\u0651", "\u0651\\1", w)
    w = re.sub("\u0649([\u064E-\u0652\u064B-\u064D])", "\u064A\\1", w)     # ى berharakat = ي
    w = re.sub(f"^((?:[وفبك]{KS}|[وفبك]{FT}|[وفبك])?)ال(?=[أإآ])", "\\1الْ", w)   # الأ → الْأ
    w = re.sub(f"^((?:[وف]{FT})?ل{KS}?)ل(?=[أإآ])", "\\1لْ", w)
    w = re.sub("^بَِ", "بِ", w)
    if kunci(w).endswith("اللهم"): return re.sub(f"^(.*?)[{HAR}]*ا[{HAR}]*ل[{HAR}]*ل[{HAR}]*هُمَّ$", "\\1اللّٰهُمَّ", w) if kunci(w) != "اللهم" else "اَللّٰهُمَّ"
    w = re.sub(f"ا[{HAR}]*ل[{HAR}]*ل[{HAR}]*ه", "الله", w) if re.match("^[وفبتا]{0,2}الله$", kunci(w)) else w
    if kunci(w) in ("لله", "ولله", "فلله") and w.endswith(KS): w = re.sub(f"لِل[{HAR}]*هِ$", "لِلّٰهِ", w)
    w = re.sub(f"(?<={KS})ي(?![{HAR}])", "يْ", w)
    w = re.sub(f"(?<={DM})و(?![{HAR}])", "وْ", w)
    w = re.sub(f"(?<={FT})([وي])(?![{HAR}ا])", "\\1ْ", w)
    w = w.replace("هَذ", "هٰذ").replace("ذَلِك", "ذٰلِك").replace("لَكِن", "لٰكِن").replace("هَؤُل", "هٰؤُل").replace("أُولَئِك", "أُولٰئِك").replace("أُوْلَئِك", "أُولٰئِك").replace("أُوْلٰئِك", "أُولٰئِك").replace("رَّحْمَن", "رَّحْمٰن").replace("إِلَه", "إِلٰه").replace("هَكَذَا", "هٰكَذَا")
    w = re.sub("^((?:وَ|فَ)?)أُوْلِي", "\\1أُولِي", w)
    w = lamalif(w); w = re.sub("^إذ", "إِذ", w)
    w = re.sub(f"{FT}ى$", "ٰى", w); w = re.sub(f"{SD}ٰى$", f"{SD}ٰى", w)
    return w
LAM_JAR = re.compile("^(وَ|فَ)?لأ(َهْل|َخِي|َخَوَي|َحَد|َئِمَّة|َب|ُمّ|َصْحَاب|َجْل|َنَّ|َزْوَاج|َوْلَاد|َوَّل|َرْبَع|َنَس|َمْر|َمْرِ|َبْنَاء|ُنَاس|َعْرَاب|ُولِي|ُوْلِي|َكْل|َدَاء|َهْلِ|ُمَّت|َمَان|َحَبّ|ُخْت|َنْفُس|َصْبَح)")
def lengkap(w):
    """semua huruf mati sudah berharakat?"""
    x = re.sub(f"^((?:[وفبكل][{HAR}])*)ا?ل(?=[ء-ي]\u0651)", "\\1", w).replace("الله", "").replace("لله", ""); x = re.sub("ال(?=[ء-ي]\u0651)", "", x)
    return not re.search(f"[بتثجحخدذرزسشصضطظعغفقكلمنهءأإؤئة](?![{HAR}])", x)
def lamalif(w):
    """sumber sering tidak menulis harakat lam pada لأ / الا"""
    w = re.sub("^((?:وَ|فَ|وَا)?)الا\u0650", "\\1الِا", w); w = re.sub("^((?:وَ|فَ)?)لا\u0650", "\\1لِا", w)
    if LAM_JAR.match(w) or re.match("^(وَ|فَ)?لأ(َن|ُم|َو|َحَب|َئِم)\u0651", w): w = re.sub("لأ", "لِأ", w, count=1)
    w = re.sub("ل(?=[أ])", "لَ", w) if not re.match("^(?:وَ|فَ|بِ|كَ)*(?:ا|لِ)?ل[\u0652]?أ", w) or re.match("^(?:وَ|فَ)?لأ", w) else w
    return re.sub(f"^((?:وَ|فَ|بِ|كَ)?)ال(?=[بجحخعغفقكمهيوءأإ][{HAR}])", "\\1الْ", w)
def sambung(w, w2):
    """huruf mad di akhir kata sebelum hamzah washal: فِيْ → فِي, عَلٰى → عَلَى"""
    if not w2 or not re.match("^ا(?![\u064B-\u0650])", w2) and not w2.startswith("اَللّٰهُمَّ"): return w
    if w2.startswith("اَللّٰهُمَّ"): return w
    w = re.sub(f"{KS}يْ$", f"{KS}ي", w); w = re.sub(f"{DM}وْا$", f"{DM}وا", w); w = re.sub(f"{DM}وْ$", f"{DM}و", w)
    return re.sub("ٰى$", f"{FT}ى", w)
def token(t): return KATA.findall(t)
def muat_donor(dir_):
    W = []                                       # daftar kata donor (gaya kita)
    for f in sorted(glob.glob(os.path.join(dir_, "ara-*.min.json"))):
        for h in json.load(open(f))["hadiths"]:
            t = re.sub("[\u200e\u200f]", "", h["text"]).replace("رضى الله", "رَضِيَ اللهُ")
            ws = [w for w in token(t)]
            W += [(kunci(w), gaya(w), buang(w)) for w in ws] + [("|", "", "")]
    kita = []
    for f in sorted(glob.glob(os.path.join(AKAR, "src/kitab_*.js"))) :
        s = open(f).read()
        for m in re.finditer(r'"((?:[^"\\]|\\.)*)"', s):
            x = m.group(1)
            if re.search("[\u064B-\u0652]", x) and not re.search("[a-z]{3}", x):
                x = re.sub(r"\([^()]*[\u06D6-\u06ED][^()]*\)", " ، ", x)       # kutipan ayat (rasm mushaf) dilewati
                kita += [(kunci(w), re.sub("\u0640", "", w), buang(w)) for w in token(x)] + [("|", "", "")]
    return W + kita, len(W)
def bangun(W):
    tri, bi, uni = defaultdict(list), defaultdict(list), defaultdict(Counter)
    for i, (k, v, b) in enumerate(W):
        if k == "|" or not re.search("[\u064B-\u0652]", v): continue
        uni[k][v] += 1
        if i + 1 < len(W) and W[i+1][0] != "|":
            bi[(k, W[i+1][0])].append(i)
            if i + 2 < len(W) and W[i+2][0] != "|": tri[(k, W[i+1][0], W[i+2][0])].append(i)
    return tri, bi, uni
def cocok(W, idx, ks, bs, nkita):
    tri, bi, uni = idx; n = len(ks); hasil = []
    for i in range(n):
        cand = {}
        for o in (0, 1, 2):
            a = i - o
            if a >= 0 and a + 2 < n:
                for p in tri.get((ks[a], ks[a+1], ks[a+2]), ())[:4000]: cand[p + o] = 1
        if not cand:
            for o in (0, 1):
                a = i - o
                if a >= 0 and a + 1 < n:
                    for p in bi.get((ks[a], ks[a+1]), ())[:3000]: cand[p + o] = 1
        suara = Counter(); maks = 0
        for p in cand:
            l = 0
            while l < 9 and i - l - 1 >= 0 and W[p-l-1][0] == ks[i-l-1]: l += 1
            r = 0
            while r < 9 and i + r + 1 < n and p + r + 1 < len(W) and W[p+r+1][0] == ks[i+r+1]: r += 1
            L = l + r + 1; v = W[p][1]
            if not re.search("[\u064B-\u0652]", v): continue
            # i'rab ditentukan kata sebelum → bobot kiri lebih besar
            s = (l * 1.6 + r + 1) ** 3 * (3 if p >= nkita else 1) * (1.5 if W[p][2] == bs[i] else 1) * (1 if re.search(f"[{HAR}اويى]$", v) else .1) * (1 if lengkap(v) else .1)
            suara[v] += s; maks = max(maks, L)
        kiri = max([0] + [1 for p in cand if i and W[p-1][0] == ks[i-1]])
        if suara:
            tot = sum(suara.values()); v, s = suara.most_common(1)[0]; hasil.append((v, maks, round(s / tot, 2), kiri))
        elif uni.get(ks[i]):
            c = uni[ks[i]]; v, s = c.most_common(1)[0]; hasil.append((v, 1, round(s / sum(c.values()), 2), 0))
        else: hasil.append((bs[i], 0, 0, 0))
    return hasil
if __name__ == "__main__":
    W, nk = muat_donor(sys.argv[1]); print("kata donor", len(W), "kitab kita", len(W) - nk)
    idx = bangun(W)
    src = json.load(open(os.path.join(D, "src.json"))); out = {}
    for b in src:
        for pre, u in [(f"t{b['no']}.", {"p": [b["h"]]}), (f"b{b['no']}.i", b["intro"])] + [(f"h{h['no']}.", h) for h in b["hadits"]]:
            for j, p in enumerate(u["p"]):
                t = re.sub(r"\{[^{}]*\}", " \u06DD ", p)
                ws = token(t); ks = [kunci(w) for w in ws]; h = cocok(W, idx, ks, ws, nk)
                h = [(sambung(x[0], h[i+1][0] if i + 1 < len(h) else ""), *x[1:]) for i, x in enumerate(h)]
                out[f"{pre}{j}"] = [[ws[i], *h[i]] for i in range(len(ws))]
    json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False)
    n = sum(len(v) for v in out.values()); print("kata", n, "yakin≥4 & sepakat≥.8:", sum(1 for v in out.values() for w in v if w[2] >= 4 and w[3] >= .8), "tanpa:", sum(1 for v in out.values() for w in v if w[2] == 0))
