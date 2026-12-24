# Harakat Nurul Yaqin: draf (kitab kita + model CATT, lihat ../draf.py), kutipan ayat >= 5 kata diganti teks Mushaf Standar Indonesia,
# lalu perbaikan tangan dari betul.txt ("kata_keliru|kata_benar" atau "halaman.paragraf|frasa|ganti"). Teks gundul asli disimpan di asli.json.
# python3 tools/kitab/nurulyaqin/harakat.py [folder CATT]   (jalankan dari akar repo, sesudah itu gabung.py tidak perlu diulang)
import sys, os, re, json, unicodedata
D = os.path.dirname(os.path.abspath(__file__)); AK = os.path.join(D, "../../..")
sys.path[:0] = [os.path.join(D, ".."), os.path.join(D, "../riyadh")]
import draf, harakat as H
N = lambda s: unicodedata.normalize("NFC", s)
f = os.path.join(AK, "aset_kitab/nurulyaqin.json"); d = json.load(open(f, encoding="utf8"))
a = os.path.join(D, "asli.json")
if not os.path.exists(a): json.dump([h[5] for h in d["hal"]], open(a, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
ASLI = json.load(open(a, encoding="utf8"))
P = {f"{i}.{j}": p for i, h in enumerate(ASLI) for j, p in enumerate(h)}
C = "/home/claude/kerja/nur/draf.json"          # simpanan sementara agar model tidak dijalankan ulang
if os.path.exists(C): R = json.load(open(C, encoding="utf8"))
else:
    R = draf.buat(P, sys.argv[1] if len(sys.argv) > 1 else "/tmp/catt")
    if os.path.isdir(os.path.dirname(C)): json.dump(R, open(C, "w", encoding="utf8"), ensure_ascii=False)
UMUM = [(r"(وَسَلَّمَ|السَّلَامُ) مَنْ (?=ال)", r"\1 مِنَ "), (r"(وَسَلَّمَ|السَّلَامُ) مَنْ (?=ذٰلِكَ)", r"\1 مِنْ "),
        (r"(\S\u064F) بْنِ(?= )", r"\1 بْنُ"), (r"(فِيْ|فِي|مِنْ|عَلٰى|عَنْ) أَمَرَ(?= )", r"\1 أَمْرِ"), (r"رَضِيَ اللهُ وَرَسُوْلِهِ", "رِضَى اللهِ وَرَسُوْلِهِ")]
UMUM = [(N(x), N(y)) for x, y in UMUM]
# ---- mushaf ----
Q = json.load(open(os.path.join(AK, "aset_quran/arab.json"), encoding="utf8"))["a"]
HR = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]")
def sk(w):
    w = HR.sub("", w).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub("[^\u0621-\u064A]|[اأإآٱء]", "", w)
M = []
for s, S in enumerate(Q):
    for t in S:
        for w in t.split():
            w = re.sub("[\u06D6-\u06DC\u06DD\u06DE\u06E9\u06D5\u08D6\u06DF]", "", w).strip()
            if sk(w): M.append((s, w, sk(w)))
awal = {}
for i in range(len(M) - 4):
    if M[i][0] == M[i + 4][0]: awal.setdefault(tuple(x[2] for x in M[i:i + 5]), []).append(i)
def ayat(K):
    """[(kata awal, kata akhir, teks mushaf)]"""
    out, i = [], 0
    while i + 5 <= len(K):
        best = 0
        for m in awal.get(tuple(K[i:i + 5]), []):
            n = 5
            while i + n < len(K) and m + n < len(M) and M[m + n][0] == M[m][0] and M[m + n][2] == K[i + n]: n += 1
            if n > best and len("".join(K[i:i + n])) >= 15: best, bm = n, m
        if best: out.append((i, i + best - 1, " ".join(x[1] for x in M[bm:bm + best]))); i += best
        else: i += 1
    return out
betul = {}; khusus = {}
b = os.path.join(D, "betul.txt")
if os.path.exists(b):
    for l in open(b, encoding="utf8").read().split("\n"):
        x = l.split("|")
        if len(x) == 2: betul[N(x[0])] = N(x[1])
        elif len(x) == 3: khusus.setdefault(x[0], []).append((N(x[1]), N(x[2])))
nayat = 0; jadi = {}; gagal = []
for k, p in P.items():
    pos = list(H.KATA.finditer(p)); r = R[k]; assert len(pos) == len(r), k
    A = ayat([sk(m.group()) for m in pos]); ganti = []
    lompat = set()
    for i, j, t in A:
        ganti.append((pos[i].start(), pos[j].end(), f"﴿{t}﴾")); lompat.update(range(i, j + 1)); nayat += 1
    for i, m in enumerate(pos):
        if i not in lompat:
            w = N(r[i][1]); ganti.append((m.start(), m.end(), betul.get(w, w)))
    q = p
    for s, e, t in sorted(ganti, reverse=True): q = q[:s] + t + q[e:]
    q = N(q)
    for x, y in UMUM: q = re.sub(x, y, q)
    for x, y in khusus.get(k, []):
        if x in q: q = q.replace(x, y)
        else: gagal.append((k, x))
    jadi[k] = q
SAMPAI = 109          # halaman 0..SAMPAI-1 sudah diperiksa; sisanya tetap gundul sampai diperiksa
for i, h in enumerate(d["hal"]): h[5] = [jadi[f"{i}.{j}"] for j in range(len(ASLI[i]))] if i < SAMPAI else ASLI[i]
json.dump(d, open(f, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
json.dump({"jadi": {k: [v, ""] for k, v in jadi.items()}}, open("/home/claude/kerja/nur/jadi.json", "w"), ensure_ascii=False)
n = [w[2] for r in R.values() for w in r]
print("kata", len(n), "sepakat", n.count(2), "satu", n.count(1), "ragu", n.count(0), "ayat", nayat, "betul gagal", gagal[:10])
