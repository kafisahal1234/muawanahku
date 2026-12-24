"""Urai Nashaihul 'Ibad dari PDF Shamela kiriman pemilik (ekspor Word, 62 halaman) -> src.json.
   Perlu PyMuPDF. Ligatur lam-alif di PDF terbaca terbalik, dibetulkan dengan kosakata kitab yang sudah ada.
   python3 tools/kitab/nashaih/urai.py <berkas.pdf>   (dari akar repo)"""
import sys, re, json, glob, collections, fitz
V = collections.Counter()
HAR = "[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]"
for f in glob.glob("src/kitab_*.js"):
    if "nashaih" in f: continue
    V.update(re.findall("[\u0621-\u064A]+", re.sub(HAR, "", open(f, encoding="utf-8").read())))
def balik(w):
    """semua kemungkinan menukar 'ال' <-> 'لا' (ligatur)"""
    out = {w}
    for m in re.finditer("(?=(ا[لـ]|أل|إل|آل))", w):
        i = m.start(); out |= {x[:i] + x[i+1] + x[i] + x[i+2:] for x in list(out)}
    return out
def betul(w):
    if w in ("ال",): return "لا"
    w = w.replace("اهلل", "الله")
    if w.startswith("هلل"): w = "لله" + w[3:]
    w = re.sub("^([وف]?)هلل", "\\1لله", w)
    for a, b in (("اال", "الا"), ("األ", "الأ"), ("اإل", "الإ"), ("اآل", "الآ"), ("إال", "إلا")): w = w.replace(a, b)
    for a, b in (("ألن", "لأن"), ("ألجل", "لأجل")): w = re.sub("^([وف]?)" + a, "\\1" + b, w)
    c = max(balik(w), key=lambda x: (V[x], x == w))
    return c if V[c] > 3 * V[w] else w
def kata(t):
    ws = re.findall("[\u0621-\u064A]+|[^\u0621-\u064A]+", t); ws = [betul(x) if re.match("[\u0621-\u064A]", x) else x for x in ws]
    return "".join(ws)
d = fitz.open(sys.argv[1]); P = []
for hal, pg in enumerate(d, 1):
    for b in pg.get_text("blocks"):
        t = b[4]
        if "____" in t: t = t.split("____")[0]
        t = re.sub(HAR, "", " ".join(t.split()))
        if re.match(r"^\(\s*\d\s*\)\s", t) and len(t) < 200: continue          # catatan kaki
        t = re.sub(r"\(\s*\d+\s*\)", " ", t)
        # sambung kata yang terpotong spasi
        w = t.split(); i = 0
        while i < len(w) - 1:
            a, b_ = w[i], re.match("[\u0621-\u064A]*", w[i+1]).group(0)
            if re.fullmatch("[\u0621-\u064A]+", a) and b_ and V[a + b_] > 3 and (V[a] < 3 or V[b_] < 3): w[i] = a + w.pop(i+1)
            else: i += 1
        t = kata(" ".join(w))
        t = re.sub(r"\(\s+", "(", t); t = re.sub(r"\s+\)", ")", t); t = re.sub(r"\s*([،؛:؟!.])", r"\1", t); t = re.sub(r"([،؛:؟!.])(?=[^\s\d.)\"»:!؟])", r"\1 ", t).strip()
        if not re.search("[\u0621-\u064A]", t): continue
        if P and not re.search(r"[.:!؟\"»\])]\s*$", P[-1][1]) and not re.match(r"^(\(?و\)?\s*المقالة|باب|\(?وعن|\(?وقال|\(?وقيل)", t): P[-1] = (P[-1][0], P[-1][1] + " " + t)
        else: P.append((hal, t))
json.dump(P, open("tools/kitab/nashaih/semua.json", "w"), ensure_ascii=False, indent=0)
print("paragraf", len(P), "kata", sum(len(t.split()) for _, t in P))
for i, (h, t) in enumerate(P):
    if len(t) < 40 or re.match(r"باب", t): print(i, h, t)
