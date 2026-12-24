"""Minhajul 'Abidin -> src_N.json [{h, p}] (tahap demi tahap). Dari akar repo: python3 tools/kitab/minhaj/urai.py
   Tahap 1 (khutbah, rintangan ilmu dan taubat): sumber_1.txt = teks ketikan yang sudah dibersihkan dari hasil pindai
   (github.com/manassa-study/manassa-study.github.io, books/minhaj-1/source/text.txt).
   Tahap 2 dan seterusnya: sumber_N.txt dibuat ocr.py; jalankan dengan nomor tahap."""
import json, re, sys, os
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(D, ".."), os.path.join(D, "../riyadh")]
def bersih(t):
    t = re.sub(r"﴿([^﴾]*)﴾", r"{\1}", t)
    t = t.replace("[من البسيط]", "").replace("[من الكامل]", "").replace("[من المتقارب]", "").replace(" / ", " * ").replace(" ... ", " * ")
    return re.sub(r"\s+", " ", t.replace("..", "،")).strip()
def pecah(x, batas=90):
    """paragraf panjang dipotong di akhir kalimat"""
    out, buf = [], []
    for k in re.split(r"(?<=[.؟!])\s+(?![^{}]*\})", x):
        buf.append(k)
        if len(" ".join(buf).split()) >= batas: out.append(" ".join(buf)); buf = []
    if buf:
        s = " ".join(buf)
        if out and len(s.split()) < 30: out[-1] += " " + s
        else: out.append(s)
    return out
def baca(f):
    t = re.sub(r"\n== \d+(?=\n)", "", open(f, encoding="utf-8").read())
    t = re.sub(r"^== \d+\n", "", t)
    P = []
    for blok in re.split(r"\n\s*\n", t):
        blok = " ".join(l for l in blok.split("\n") if l.strip() and not l.startswith("#"))
        if blok: P += pecah(bersih(blok))
    return P
def susun(P, H, keluar):
    mulai = []
    N = lambda s: re.sub("[\u064B-\u0652\u0670]", "", s)
    for awal, j, ar in H:
        i = next(i for i, p in enumerate(P) if N(p).startswith(N(awal)))
        mulai.append(i)
    assert mulai == sorted(mulai) and mulai[0] == 0, mulai
    out = [{"h": H[n][1], "ar": H[n][2], "p": P[a:(mulai[n+1] if n+1 < len(mulai) else len(P))]} for n, a in enumerate(mulai)]
    json.dump(out, open(keluar, "w"), ensure_ascii=False, indent=0)
    for i, s in enumerate(out): print(i, s["h"], len(s["p"]), sum(len(p.split()) for p in s["p"]))
if __name__ == "__main__":
    n = next((a for a in sys.argv[1:] if a.isdigit()), "1")     # nomor tahap
    P = baca(f"{D}/sumber_{n}.txt")
    if "-p" in sys.argv:
        for i, p in enumerate(P): print(i, len(p.split()), p[:70])
    else:
        susun(P, json.load(open(f"{D}/judul_{n}.json")), f"{D}/src_{n}.json")
