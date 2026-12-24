"""Draf harakat (tools/kitab/draf.py) + harakat yang sudah ada di teks sumber: harakat sumber didahulukan.
   python3 tools/kitab/minhaj/lekat.py <draf.json>"""
import json, re, sys
M = "[\u064B-\u0652\u0670]"
def pecah(w): return [[c, m] for c, m in re.findall("([^\u064B-\u0652\u0670])(" + M + "*)", w.replace("\u0640", ""))]
def lekat(asli, draf):
    A, B = pecah(asli), pecah(draf)
    if len(A) != len(B): return draf, False
    beda = False
    for x, y in zip(A, B):
        if not x[1]: continue
        sh = "\u0651" if "\u0651" in x[1] + y[1] else ""
        v = x[1].replace("\u0651", "") or y[1].replace("\u0651", "")
        if v.replace("\u0652", "") != y[1].replace("\u0651", "").replace("\u0652", ""): beda = True
        y[1] = sh + v
    return "".join(a[0] + y[1] for a, y in zip(A, B)), beda   # huruf tetap huruf sumber
R = json.load(open(sys.argv[1])); n = 0
for k, ws in R.items():
    for w in ws:
        w[1], b = lekat(w[0], w[1]); n += b
        if re.search(M, w[0]) and w[2] == 0: w[2] = 1 if len(re.findall(M, w[0])) >= 2 else 0
json.dump(R, open(sys.argv[1], "w"), ensure_ascii=False); print("diperbaiki dari sumber", n, "ragu tersisa", sum(w[2] == 0 for v in R.values() for w in v))
