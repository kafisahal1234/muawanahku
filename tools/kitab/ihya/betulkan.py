# Ubah semua BEDA (tulisan kita lawan sumber) menjadi baris betul.txt: python3 tools/kitab/ihya/betulkan.py <bagian…>
# Jalankan HANYA setelah tiap BEDA dari rakit.py dibaca dan tulisan kita dipastikan yang benar; lalu ulangi urai.py dan rakit.py (beda harus 0).
import re, sys, os, json, difflib, io, contextlib
D = os.path.dirname(os.path.abspath(__file__)); kode = open(os.path.join(D, "rakit.py"), encoding="utf-8").read().split("beda = 0\n")[0]
g = {"__file__": os.path.join(D, "rakit.py"), "__name__": "x"}
with contextlib.redirect_stdout(io.StringIO()): exec(kode, g)
polos, src = g["polos"], g["src"]
BATAS = eval(re.search(r"BATAS = (\{.*?\})", open(os.path.join(D, "urai.py"), encoding="utf-8").read(), re.S).group(1))
bersih = lambda w: re.sub("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]", "", w)
def kata(t):  # [(bentuk pembanding, kata aslinya)]
    H = []
    for w in re.sub(r"\{[\d:\-]+\|([^}]*)\}", r"\1", t).split():
        for i, p in enumerate(polos(w)): H.append((p, re.sub("[^\u0621-\u064A]", "", bersih(w)) if i == 0 else ""))
    return H
for k in sys.argv[1:]:
    A = kata(src[k]); B = []; bg = ""
    for r in g["baris"]:
        if r[0] == "#": bg = r[1]
        elif bg == k: B += kata(" ".join(r[1:3]) if r[0] == "~" else r[0])
    a, b = [x[0] for x in A], [x[0] for x in B]; teks = " ".join(x[1] for x in A); print("@", BATAS[k][0])
    for t, i, j, x, y in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if t == "equal" or "".join(a[i:j]) == "".join(b[x:y]) or " ".join(b[x:y]) in g["KOR"].get(" ".join(a[i:j]), ()): continue
        n = 1
        while n < 8:
            p, q = max(0, i - n), j + n; s = " ".join(w[1] for w in A[p:q])
            if teks.count(s) == 1: break
            n += 1
        print(s, "→", " ".join([w[1] for w in A[p:i]] + [w[1] for w in B[x:y]] + [w[1] for w in A[j:q]]))
