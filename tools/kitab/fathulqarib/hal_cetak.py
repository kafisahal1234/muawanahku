# Halaman cetakan (Al-Halabi 1343 H, 72 halaman) untuk tiap halaman kitab di aplikasi: awal teks dicocokkan dengan OCR halaman (tesseract ara).
# python3 hal_cetak.py <folder p-NN.txt>  → hal_lanjut.json {bagian awal: halaman}
import sys, re, json, os
D = os.path.dirname(os.path.abspath(__file__))
def b(t): return re.sub("[ىيئ]", "ي", re.sub("[أإآٱا]", "ا", re.sub("[^\u0621-\u064A]", "", re.sub("[\u064B-\u065F\u0670\u0640]", "", t)))).replace("ة", "ه").replace("ؤ", "و")
g = lambda s, k=5: [s[i:i+k] for i in range(len(s)-k+1)]
P = {n: set(g(b(open(f"{sys.argv[1]}/p-{n:02d}.txt").read()))) for n in range(1, 73) if os.path.exists(f"{sys.argv[1]}/p-{n:02d}.txt")}
J = json.load(open(D + "/lanjut/jadi.json")); S = []
for h in J:
    t = b("".join(x["ar"] for x in h["isi"]))[:160]; G = g(t); S.append({n: sum(x in P[n] for x in G) / len(G) for n in P})
N = sorted(P); best = {n: (S[0][n] if n >= 10 else -9, [n]) for n in N}
for s in S[1:]:
    nb = {}; a = (-9e9, None)
    for n in N:
        if best[n][0] > a[0]: a = best[n]
        nb[n] = (a[0] + s[n], a[1] + [n])
    best = nb
jalur = max(best.values(), key=lambda x: x[0])[1]
json.dump({str(h["b"]): p for h, p in zip(J, jalur)}, open(D + "/hal_lanjut.json", "w"))
for h, p, s in zip(J, jalur, S): print(p, round(s[p], 2), h["j"], "" if s[p] > .45 else "  <-- lemah")
