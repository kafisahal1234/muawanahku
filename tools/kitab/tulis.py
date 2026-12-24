# Menampilkan draf untuk diterjemahkan, lalu menyusun hasilnya (dipakai Fathul Qarib bab sholat dst., Ihya' lanjutan).
#   python3 tools/kitab/tulis.py tampil <src.json> <draf.json> <awal> <akhir>
#   python3 tools/kitab/tulis.py susun  <src.json> <draf.json> <folder t_*.txt> <hasil.json>
# Bentuk t_*.txt:
#   @31 Judul Indonesia | judul Arab berharakat      (@+32 = digabung ke halaman sebelumnya, tanpa judul)
#   31.0 terjemah …
#   = frasa | frasa …     koreksi harakat; tiap frasa (≥1 kata) mengenai tempat pertama yang masih berbeda
#   + teks Arab lengkap   paragraf ditulis berharakat seluruhnya
#   s salah > benar       salah ketik sumber (kata polos > kata berharakat)
#   p teks > teks         ganti tanda baca pada hasil akhir (teks berharakat apa adanya)
#   x awal .. akhir       potongan yang tidak dimuat (diganti "…"); awal & akhir = kata polos
import sys, os, re, json, glob, unicodedata
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), "riyadh"), os.path.dirname(os.path.abspath(__file__))]
import harakat as H
K = H.kunci
from ayat import sk, bersih
Q = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../aset_quran/arab.json")))["a"]
def mushaf(t):
    """kutipan ayat → teks mushaf Kemenag (dicari menurut kerangka huruf, boleh menyeberang ayat)"""
    f = "".join(sk(w) for w in re.sub(r"[*،]", " ", t).split())
    for s in Q:
        for a in range(len(s)):
            ws = [w for y in range(a, min(len(s), a + 4)) for w in s[y].split()]; g = [sk(bersih(w)) for w in ws]
            for i in range(len(s[a].split())):
                if "".join(g[i:]).startswith(f):
                    j = i; n = 0
                    while n < len(f): n += len(g[j]); j += 1
                    if n == len(f): return "(" + " ".join(ws[i:j]) + ")"
    return None
def ringkas(w):
    """harakat yang pasti (sukun, panjang) tidak ditampilkan"""
    w = w.replace("\u0652", "").replace("\u0670", ""); w = re.sub("\u064E(?=[اى])", "", w); w = re.sub("\u0650(?=ي(?![\u064B-\u0651]))", "", w); w = re.sub("\u064F(?=و(?![\u064B-\u0651]))", "", w)
    return re.sub("\u064E(?=ة)", "", w)
def tampil(S, R, a, b):
    for i in range(a, b + 1):
        print(f"\n@{i} {S[i]['h']}")
        for j, p in enumerate(S[i]["p"]):
            it = iter(R[f"{i}.{j}"])
            def g(m):
                w = next(it); return ringkas(w[1]) if w[2] == 2 else "‹" + ringkas(w[1]) + "›"
            print(f"{i}.{j}", H.KATA.sub(g, p).replace("› ‹", " "))
def washal(t):
    """huruf mad dipendekkan & sukun diberi harakat penyambung sebelum hamzah washal"""
    S = "( [«(\\[]*ا[\u0621-\u064A])"
    t = re.sub("ٰى" + S, "\u064Eى\\1", t); t = re.sub("\u0650يْ" + S, "\u0650ي\\1", t); t = re.sub("\u064Fوْ(ا?)" + S, "\u064Fو\\1\\2", t)
    def g(m):
        x, y = m.group(1), m.group(2)
        v = "\u064E" if re.search(r"(?:^|[«(\[])[وف]?\u064E?مِن$", x) and re.match(r"[ «(\[]*ال", y) else "\u064F" if re.search(r"(?:هُم|كُم|تُم|\u064Eو)$", x) else "\u0650"
        return x + v + y
    t = re.sub(r"(\S*[\u0621-\u064A]\u0651?)\u0652( [«(\[]*(?=ا[\u0621-\u064A]))(?=( ?[«(\[]*ا.))", lambda m: g(type("M", (), {"group": lambda _, i: m.group(1) if i == 1 else m.group(2) + "ا" + t[m.end() + 1:m.end() + 2]})())[:-2], t)
    t = re.sub("ٰى(?=[\u064B-\u0650])", "ى", t)
    return re.sub("([\u0621-\u0626\u0628\u062A-\u064A]\u0651?)[\u064F\u0650](?=ة)", "\\1\u064E", t)
def rapi(x):
    x = re.sub(r"\s*\(\d+\)", "", x); x = re.sub(r"\d", lambda m: "٠١٢٣٤٥٦٧٨٩"[int(m.group(0))], x)
    x = re.sub(r"\s+([،.؛:؟!»)\]])", r"\1", x); x = re.sub(r"([«(\[])\s+", r"\1", x); x = re.sub(r"\s+", " ", x); x = re.sub(r"([،؛:.])(?=[(«" + H.LET + "])", r"\1 ", x)
    x = re.sub(r"(…\s*)+", "… ", x); x = re.sub(r"\)(?=[" + H.LET + "])", ") ", x); return re.sub(r"(?<=[" + H.LET + H.HAR + r"])\(", " (", x).strip()
def susun(S, R, folder, keluar):
    hal, isi, salah, lewat = [], [], 0, set()
    for f in sorted(glob.glob(os.path.join(folder, "t_*.txt"))):
        for l in open(f):
            l = l.strip()
            if not l or l.startswith("#"): continue
            m = re.match(r"@(\+?)(\d+)\s*(?:([^|]*)\|\s*(.*))?$", l)
            if m: hal.append([int(m.group(2)), bool(m.group(1)), (m.group(3) or "").strip(), H.gaya(m.group(4) or "") if False else (m.group(4) or "").strip()]); continue
            m = re.match(r"(\d+\.\d+) -$", l)                      # paragraf yang hanya mengulang judul
            if m: lewat.add(m.group(1)); continue
            m = re.match(r"(\d+\.\d+)\s+(.*)", l)
            if m: isi.append([m.group(1), m.group(2), []]); continue
            assert l[0] in "=+sxp" and l[1] == " ", (f, l[:80]); isi[-1][2].append((l[0], l[2:].strip()))
    jadi = {}
    for id_, tr, kor in isi:
        i, j = map(int, id_.split(".")); p = S[i]["p"][j]; ws = [list(w) for w in R[id_]]; buang = set()
        if id_ in jadi: print("DOBEL", id_); salah += 1
        for jn, x in kor:
            if jn == "p": continue
            if jn == "+":
                t = H.token(x)
                if [K(w) for w in t] != [K(w[0]) for w in ws]:
                    n = next((z for z in range(min(len(t), len(ws))) if K(t[z]) != K(ws[z][0])), -1); print("BEDA", id_, " ".join(t[max(0, n-2):n+3]), "| sumber", " ".join(w[0] for w in ws[max(0, n-2):n+3])); salah += 1; continue
                for z, w in enumerate(t): ws[z][1] = w
            elif jn == "s":
                a, b = [y.strip() for y in x.split(">")]; A = [K(w) for w in H.token(a)]; z = next((z for z in range(len(ws)) if [K(w[0]) for w in ws[z:z+len(A)]] == A), None)
                if z is None: print("SALAH KETIK?", id_, a); salah += 1; continue
                ws[z][1] = b; ws[z] = [b, b, 9]
                for u in range(1, len(A)): ws[z+u] = ["", "", 9]
            elif jn == "x":
                a, b = [[K(w) for w in H.token(y)] for y in x.split("..")]; k = [K(w[0]) for w in ws]
                z = next((z for z in range(len(k)) if k[z:z+len(a)] == a and not z in buang), None); y = next((y for y in range(z or 0, len(k)) if k[y:y+len(b)] == b), None) if z is not None else None
                if y is None: print("POTONG?", id_, x); salah += 1; continue
                buang |= set(range(z, y + len(b)))
            else:
                for fr in x.split("|"):
                    t = [H.lamalif(w) for w in H.token(fr)]; kt = [K(w) for w in t]; c = [z for z in range(len(ws) - len(t) + 1) if [K(w[0]) for w in ws[z:z+len(t)]] == kt]
                    z = next((z for z in c if any(H.gaya(ws[z+u][1]) != H.gaya(w) for u, w in enumerate(t))), None)
                    if z is None: print("KOREKSI?" if not c else "sudah sama", id_, fr); salah += not c; continue
                    for u, w in enumerate(t): ws[z+u][1] = w
        n = -1; out = []; pos = 0; AY = [(m.start(), m.end(), mushaf(m.group(1))) for m in re.finditer(r"\{([^{}]*)\}", p)]
        for _, _, q in AY:
            if not q: print("AYAT?", id_)
        for m in H.KATA.finditer(p):
            n += 1; antara = p[pos:m.start()]; pos = m.end()
            ay = next((y for y in AY if y[0] <= m.start() < y[1] and y[2]), None)
            if ay:                                             # kutipan ayat ditulis menurut mushaf
                if ay[0] >= m.start() - len(antara): out.append(antara.replace("{", "") + ay[2])
                p_ = p; continue
            antara = antara.replace("}", "")
            if ws[n][2] == 9 and not ws[n][1]: continue
            if n in buang:
                if n - 1 not in buang: out.append(antara + "…")
                continue
            w = ws[n]
            if w[0] in ("و", "ف", "ب", "ل", "ك"): w[1] = {"و": "وَ", "ف": "فَ", "ب": "بِ", "ل": "لِ", "ك": "كَ"}[w[0]]
            w[1] = re.sub("^((?:[وف]\u064E)?)إ(?![\u064E-\u0652])", "\\1إِ", w[1]); out.append(((" " if not re.search("[()]", antara) else antara) if n - 1 in buang else antara) + (H.gaya(w[1]).replace("الْاِ", "الِا") if w[2] != 9 else w[1]))
            if not re.search("[\u064B-\u0652\u0670]", out[-1]) and K(w[0]) not in ("الخ", "ق", "الم"): print("TANPA HARAKAT", id_, w[0]); salah += 1
        ar = rapi(washal("".join(out) + p[pos:])).replace("}", "")
        for jn, x in kor:
            if jn == "p":
                a, b = x.split(" > ")
                if a not in ar:                                   # urutan tanda (tasydid/harakat) bisa berbeda
                    nf = lambda t: unicodedata.normalize("NFC", t)
                    if nf(a) in nf(ar): ar, a, b = nf(ar), nf(a), nf(b)
                if a not in ar: print("TANDA BACA?", id_, a); salah += 1
                ar = ar.replace(a, b, 1)
        jadi[id_] = [ar, tr]
        if re.search("[\u0621-\u064A]", tr): print("HURUF ARAB di terjemah", id_)
    ada = {h[0] for h in hal}
    for i in sorted({int(k.split(".")[0]) for k in jadi}):                     # ditulis tetapi tidak punya judul @ / @+ → dulu hilang diam-diam
        if i not in ada: print("TANPA JUDUL", i); salah += 1
    for i in ada:
        for j in range(len(S[i]["p"])):
            if f"{i}.{j}" not in jadi and f"{i}.{j}" not in lewat: print("BELUM", f"{i}.{j}")
    halaman = []
    for i, gabung, j, a in hal:
        isi_ = []
        for q in range(len(S[i]["p"])):
            if f"{i}.{q}" not in jadi: continue
            a_, t_ = jadi[f"{i}.{q}"]
            if isi_ and (re.search("[" + H.LET + H.HAR + "،]$", isi_[-1]["ar"]) or isi_[-1]["ar"].count("(") > isi_[-1]["ar"].count(")")): isi_[-1]["ar"] += " " + a_; isi_[-1]["tr"] += " " + t_      # paragraf sumber terpotong di tengah kalimat
            else: isi_.append({"ar": a_, "tr": t_})
        for x in isi_:
            for z in ("ar", "tr"):
                if x[z].count("(") != x[z].count(")"): print("kurung", z, i, x[z].count("("), x[z].count(")"), x[z][:50])
        if gabung: halaman[-1]["isi"] += isi_
        else: halaman.append({"b": i, "j": j, "ar": washal(a), "isi": isi_})
    json.dump(halaman, open(keluar, "w"), ensure_ascii=False, indent=0); print("halaman", len(halaman), "paragraf", len(jadi), "kata", sum(len(v[0].split()) for v in jadi.values()), "salah", salah)
if __name__ == "__main__":
    S, R = json.load(open(sys.argv[2])), json.load(open(sys.argv[3]))
    tampil(S, R, int(sys.argv[4]), int(sys.argv[5])) if sys.argv[1] == "tampil" else susun(S, R, sys.argv[4], sys.argv[5])
