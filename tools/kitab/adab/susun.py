"""Bab 2 dst.: babN/kerja/*.txt -> babN/src.json + babN/jadi.json. Dari akar repo: python3 tools/kitab/adab/susun.py 2
   Bentuk kerja: "N terjemah" (N = nomor paragraf sumber) lalu "+ teks Arab berharakat". Singkatan: lihat AR/ID;
   {} = ayat (disalin dari sumber, lalu diganti teks mushaf). "s salah > benar" seperti tulis.py."""
import json, re, sys, os, glob, shutil, tempfile
sys.path[:0] = ["tools/kitab", "tools/kitab/riyadh"]
import harakat as H, tulis
D = "tools/kitab/adab/"
exec(open(D + "bab%s/halaman.py" % sys.argv[1], encoding="utf-8").read())  # BARIS=(a,b) baris sumber, HAL=[(paragraf awal, judul, judul Arab)]
AR = {"%s": "صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ", "%r": "رَضِيَ اللهُ عَنْهُ", "%a": "عَلَيْهِ السَّلَامُ", "%t": "اللهُ تَعَالَى",
      "%h": "وَقَالَ بَعْضُ الْحُكَمَاءِ", "%u": "وَقَالَ بَعْضُ الْعُلَمَاءِ", "%b": "وَقَالَ بَعْضُ الْبُلَغَاءِ", "%d": "وَقَالَ بَعْضُ الْأُدَبَاءِ",
      "%n": "وَرُوِيَ عَنِ النَّبِيِّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ أَنَّهُ قَالَ"}
ID = {"%s": "shallallahu 'alaihi wa sallam", "%r": "radhiyallahu 'anhu", "%a": "'alaihis salam", "%h": "Sebagian ahli hikmah berkata,",
      "%u": "Sebagian ulama berkata,", "%b": "Sebagian ahli balaghah berkata,", "%d": "Sebagian ahli sastra berkata,",
      "%n": "Diriwayatkan dari Nabi shallallahu 'alaihi wa sallam bahwa beliau bersabda,"}
L = open(D + "sumber.txt", encoding="utf-8").read().split("\n")
P = []
for l in L[BARIS[0]:BARIS[1]]:
    l = l.strip()
    if not l or re.match(r"# PageV\d+P\d+$", l): continue
    if l.startswith("### "): P.append("§")
    elif l.startswith("~~"): P[-1] += " " + l[2:]
    else: P.append(l.lstrip("# "))
P = [re.sub(r"</?span[^>]*>", " ", re.sub(r"PageV\d+P\d+|ms\d+", "", x)) for x in P]
P = [re.sub(r"\s*\.\.\.\s*", " * ", re.sub(r"\s+", " ", x)).strip() for x in P]
P = [x for x in P if x]
P = [x if x.count("{") == x.count("}") else x.replace("{", "(").replace("}", ")") for x in P]
for i, x in globals().get("GANTI", {}).items():  # ayat yang tidak ketemu di mushaf: ditulis sendiri
    assert "{" + x + "}" in P[i], i
    P[i] = P[i].replace("{" + x + "}", "(" + x + ")")
isi = {}
for f in sorted(glob.glob(D + "bab%s/kerja/*.txt" % sys.argv[1])):
    n = None
    for l in open(f, encoding="utf-8"):
        l = l.strip()
        if not l: continue
        m = re.match(r"(\d+) (.*)", l)
        if m:
            n = int(m.group(1)); assert n not in isi, ("dobel", n)
            isi[n] = [m.group(2), []]; continue
        k, v = l[0], l[2:]
        if k == "+":
            for a, b in AR.items(): v = v.replace(a, b)
            ay = iter(re.findall(r"\{([^{}]*)\}", P[n]))
            v = re.sub(r"\{\}", lambda _: re.sub(r"[*،.]", " ", next(ay)), v)
        isi[n][1].append(k + " " + v)
P = [x + "." if " * " in x and re.search("[\u0621-\u064A]$", x) else x for x in P]
ujung = max(isi) + 1
S, R, T, peta = [], {}, [], []
for i, (a, j, ar) in enumerate(HAL):
    b = HAL[i + 1][0] if i + 1 < len(HAL) else len(P)
    ids = [x for x in range(a, b) if P[x] != "§"]
    if not ids or ids[0] >= ujung: break
    S.append({"h": j, "p": [P[x] for x in ids]}); T.append("@%d %s | %s" % (i, j, ar))
    for q, x in enumerate(ids):
        id_ = "%d.%d" % (i, q); R[id_] = [[w, w, 2] for w in H.token(P[x])]
        if x not in isi: print("BELUM PARAGRAF", x); continue
        tr = isi[x][0]
        for k, v in ID.items(): tr = tr.replace(k, v)
        T.append("%s %s" % (id_, tr)); T += isi[x][1]; peta.append((id_, x))
print("peta:", " ".join("%s=%d" % p for p in peta[::10]))
tmp = tempfile.mkdtemp()
open(tmp + "/t_01.txt", "w", encoding="utf-8").write("\n".join(T) + "\n")
json.dump(S, open(D + "bab%s/src.json" % sys.argv[1], "w"), ensure_ascii=False, indent=0)
tulis.susun(S, R, tmp, D + "bab%s/jadi.json" % sys.argv[1])
shutil.rmtree(tmp)
