# Pemeriksa kedua harakat kitab: teks berharakat kita dibandingkan dengan tebakan model CATT (github.com/abjadai/catt, Apache-2.0).
# Model hanya dipakai untuk MENCARI kata yang perlu dilihat lagi; keputusan tetap memakai kaidah nahwu & teks kitab induk (model juga sering salah).
# Persiapan (sekali; ±72 MB, tidak disimpan di repo):
#   pip install onnxruntime tqdm; pip download --no-deps catt-tashkeel -d /tmp/catt; cd /tmp/catt && unzip -q *.whl
#   curl -LO https://github.com/abjadai/catt/releases/download/v2/eo_model_onnx.zip && mkdir -p catt_tashkeel/onnx_models/eo_model && unzip -q eo_model_onnx.zip -d catt_tashkeel/onnx_models/eo_model
# Pakai:  python3 tools/kitab/banding_harakat.py teks.json /tmp/catt > beda.txt
#   teks.json = {"id paragraf": "teks Arab berharakat"}; hasil: "id  konteks *kata* konteks  harakat kita>model" (±100 ribu kata = 4 menit)
import sys, json, re, unicodedata, contextlib
HAR = re.compile("[\u064B-\u0652\u0670]"); N = lambda s: unicodedata.normalize("NFC", s)
NAMA = {"": "·", "\u064E": "a", "\u064F": "u", "\u0650": "i", "\u064B": "an", "\u064C": "un", "\u064D": "in"}
def huruf(w):
    w = re.sub("\u064B(ا|ى)$", "\\1\u064B", N(w).replace("\u0652", "").replace("\u0670", "").replace("\u0640", ""))
    return re.findall("([\u0621-\u064A\u0671])([\u064B-\u0651]*)", w)
def beda(a, b):
    """(harakat akhir kita, model) bila berbeda, daftar huruf dalam kata yang berbeda"""
    A, B = huruf(a), huruf(b); v = lambda x: "".join(c for c in x if c != "\u0651"); akhir = None; dalam = []
    if len(A) != len(B): return None, []
    for i, ((x, h), (_, g)) in enumerate(zip(A, B)):
        if x in "اىآ" and i < len(A) - 1: continue
        p, q = v(h), v(g)
        if p == q: continue
        if i >= len(A) - 1 or (i == len(A) - 2 and A[-1][0] in "اى" and not v(A[-1][1])): akhir = (p, q)
        elif p and q: dalam.append(i)
    return akhir, dalam
def tebak(P, folder):
    sys.path.insert(0, folder)
    with contextlib.redirect_stdout(sys.stderr):
        from catt_tashkeel import CATTEncoderOnly
        M = CATTEncoderOnly(); jobs = []; K = {}
        for k, t in P.items():
            t = re.sub(r"\([^()]*[\u0670\u06D6-\u06ED][^()]*\)", " ", t)          # ayat (rasm mushaf) dilewati
            K[k] = ws = [w for w in re.findall("[\u0621-\u0652\u0670\u0671]+", N(t)) if re.search("[\u0621-\u064A]", w)]
            i = 0
            while i < len(ws):
                jobs.append((k, i, [HAR.sub("", w).replace("\u0640", "") for w in ws[i:i+40]]))
                if i + 40 >= len(ws): break
                i += 28
        jobs.sort(key=lambda j: -sum(map(len, j[2]))); T = [" ".join(j[2]) for j in jobs]; R = []
        for a in range(0, len(T), 32): R += M.do_tashkeel_batch(T[a:a+32], batch_size=32, verbose=False)
    H = {k: [[w, None, -1] for w in ws] for k, ws in K.items()}
    for (k, i, b), r in zip(jobs, R):
        rs = N(r).split()
        if len(rs) != len(b): continue
        for u, w in enumerate(rs):                                                   # kata di pinggir potongan: pakai potongan yang konteksnya lebih lengkap
            tepi = min(u if i else 99, len(rs) - 1 - u if i + len(rs) < len(K[k]) else 99); o = H[k][i+u]
            if tepi > o[2]: o[1:] = [w, tepi]
    return H
if __name__ == "__main__":
    for k, ws in tebak(json.load(open(sys.argv[1])), sys.argv[2]).items():
        b = [HAR.sub("", w[0]) for w in ws]
        for i, (a, m, _) in enumerate(ws):
            if not m: continue
            ak, dl = beda(a, m)
            if ak and "" not in ak: print(k, " ".join(b[max(0, i-3):i]), f"*{b[i]}*", " ".join(b[i+1:i+4]), f"{NAMA.get(ak[0], '?')}>{NAMA.get(ak[1], '?')}")
            elif dl: print(k, " ".join(b[max(0, i-2):i]), f"*{a}*", " ".join(b[i+1:i+3]), "|", m)
