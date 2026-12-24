# Kitab tebal sebagai ebook teks Arab (tanpa terjemah): teks OpenITI → aset_kitab/<k>.json
# python3 tools/kitab/teks/urai.py <nihayah|bidayah|ianah> <berkas OpenITI> [--judul]   (--judul = tampilkan daftar judul saja)
# Judul Indonesia: judul_<k>.txt, satu baris per judul: "<nomor>|<tingkat 1/2/->|<judul Indonesia>[|judul Arab pengganti]"
#   tingkat 1 = bagian besar (daftar isi), 2 = fasal, - = bukan judul (disambung ke isi).
# Kutipan ayat dicocokkan huruf demi huruf dengan Mushaf Standar Indonesia; yang sama persis ditulis dengan teks mushaf dalam ﴿ ﴾,
# yang tidak sama dibiarkan apa adanya dalam « » (tidak ditebak).
import difflib, json, os, re, sys
AK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."); SN = os.path.dirname(os.path.abspath(__file__))
k, src = sys.argv[1], sys.argv[2]
L = open(src, encoding="utf-8").read().split("#META#Header#End#")[1].split("\n")

# ---------- mushaf ----------
Q = json.load(open(os.path.join(AK, "aset_quran/arab.json")))["a"]
HR = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]")
WQ = re.compile("[\u06D6-\u06DC\u06DD\u06DE\u06E9\u06D5\u08D6\u06DF]")
def sk(w):
    w = HR.sub("", w).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub("[^\u0621-\u064A]|[اأإآٱء]", "", w)
kata, awal, buf, pos = [], {}, [], 0
for s, S in enumerate(Q):
    for a, t in enumerate(S):
        for w in t.split():
            w = WQ.sub("", w).strip(); x = sk(w)
            if not x: continue
            awal[pos] = len(kata); kata.append((s + 1, a + 1, w)); buf.append(x); pos += len(x)
    buf.append("|"); pos += 1
MUS = "".join(buf)
ujung = {}
p = 0
for i, (s, a, w) in enumerate(kata):
    if i and kata[i - 1][0] != s: p += 1
    p += len(sk(w)); ujung[p] = i
NAMA = re.findall(r'"([^"]+)"', open(os.path.join(AK, "src/quran_nama.js"), encoding="utf-8").read().split("NAMA_AR = [")[1].split("]")[0])
NAMA = [HR.sub("", n) for n in NAMA]
st = {"ayat": 0, "tidak": 0}
def rasm(w):
    """huruf kata termasuk alif (alif kecil mushaf dihitung alif), untuk memilih di antara tempat yang kerangkanya sama"""
    w = HR.sub("", w.replace("\u0670", "ا")).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub("[^\u0621-\u064A]|ء", "", re.sub("[أإآٱ]", "ا", w))
def ujung_alif(w): w = rasm(w); return w[-1:] == "ا"
def beda(t, m): return round(1 - difflib.SequenceMatcher(None, "".join(map(rasm, t.split())), "".join(map(rasm, m.split())), False).ratio(), 4)
def semua_ayat(t):
    """semua tempat di mushaf yang huruf & batas katanya sama persis (juga jumlah kata)"""
    f = "".join(sk(w) for w in t.split()); n = len([w for w in t.split() if sk(w)]); r = []
    if len(f) < 4: return r
    i = MUS.find(f)
    while i >= 0:
        if i in awal and i + len(f) in ujung:
            a, b = awal[i], ujung[i + len(f)]
            if kata[a][0] == kata[b][0] and abs((b - a + 1) - n) <= (2 if n > 2 else 1 if n == 2 else 0):
                r.append((" ".join(x[2] for x in kata[a:b + 1]), kata[a][0], kata[a][1], kata[b][1]))
        i = MUS.find(f, i + 1)
    r = [x for x in r if ujung_alif(x[0].split()[-1]) == ujung_alif(t.split()[-1]) or n > 2]      # "تنزيل" bukan "تنزيلا"
    b = [beda(t, x[0]) for x in r]
    return [x for _, x in sorted(zip(b, r), key=lambda z: z[0])]
def ayat(t, minta=None):
    """satu tempat saja; minta = (surah, ayat awal, ayat akhir) yang ditulis kitabnya. Kalimat yang ada di beberapa surah tidak ditebak surahnya."""
    r = semua_ayat(t)
    if minta:
        s, y, z = minta; c = [x for x in r if x[1] == s]
        if c: return next((x for x in c if y and x[2] <= z and x[3] >= y), None) or next((x for x in c if x[2] >= y), c[0])      # "… sampai firman-Nya" = ayat sesudahnya
    if not r: return None
    r = [x for x in r if beda(t, x[0]) == beda(t, r[0][0])]
    return r[0] if len({x[1:] for x in r}) == 1 else (r[0][0], None, None, None)
def kutip(t, minta=None):
    r = ayat(t, minta)
    if r: st["ayat"] += 1; return f"﴿{r[0]}﴾", r
    st["tidak"] += 1; return "«" + t.strip() + "»", None
def rujuk(t):
    """rujukan "[البقرة: 222]" yang ditulis tepat sesudah kutipan"""
    m = re.match(r"\s*\[(?:سورة )?([^\]:\d]+?)\s*:?\s*(\d+)(?:\s*-\s*(\d+))?\]", t)
    if not m or m[1].strip() not in NOMOR: return None
    return NOMOR[m[1].strip()], int(m[2]), int(m[3] or m[2])
NOMOR = {n: i + 1 for i, n in enumerate(NAMA)}
def rapi(t):
    t = re.sub(r"\bms\d+\b", " ", t); t = re.sub(r"PageV\d+P\d+", " ", t); t = re.sub(r"<[^>]*>", " ", t)
    t = re.sub(r"\s+", " ", t)
    if k == "ianah":
        t = re.sub(r"\*\s*\(([^()]{3,900})\)\s*\*(\s*\(\d\))?", lambda m: kutip(m[1])[0], t)
        t = re.sub(r"(?<=[\u0621-\u064A.،»﴾])\s*\((\d)\)(?=[\s.،:]|$)", "", t)          # tanda catatan kaki penyunting
        t = re.sub(r"\*\s*\(", "«", t); t = re.sub(r"\)\s*(\(\d\))?\s*\*", "»", t); t = re.sub(r"([»﴾]:?)\s*\(\d\)", r"\1", t)   # kutipan yang terpotong halaman
        t = re.sub(r"^\((\d)\)\s*", "", t); t = t.replace(" * * ", " ۞ ").replace("* *", "۞")
    if k == "nihayah":
        t = t.replace("59 {الحشر}", "59 الحشر الآية 22")      # nomor ayatnya terpisah ke catatan halaman berikut
        def g(m):
            d = [int(x) for x in re.findall(r"\d+", m[2] or "")]
            x, r = kutip(m[1], (d[0], d[1] if len(d) > 1 else 0, d[-1] if len(d) > 1 else 0) if d else None)
            return x + (f" [{NAMA[r[1]-1]}: {r[2]}" + (f"-{r[3]}" if r[3] != r[2] else "") + "]" if r and r[1] else (m[2] or "")) + " "
        t = re.sub(r"\{([^{}]+)\}(\s*(?:##? \| )?\d+ (?:- )?(?:[\u0621-\u064A]+ ){1,3}\(?الآية(?: \d+)?(?: \d+)?|\s*[\u0621-\u064A]+ \(\d+ الآية \d+(?: \d+)?\))?", g, t)
    if k == "bidayah":
        t = re.sub(r"\{([^{}]+)\}", lambda m: kutip(m[1], rujuk(m.string[m.end():]))[0], t); t = t.replace(" ;", "؛").replace(";", "؛")
    t = re.sub(r"\s+([.،؛:؟)\]»﴾])", r"\1", t); t = re.sub(r"([(\[«﴿])\s+", r"\1", t)
    return re.sub(r"\s+", " ", t).strip()

# ---------- judul ----------
J = {}
fj = os.path.join(SN, f"judul_{k}.txt")
if os.path.exists(fj):
    for l in open(fj, encoding="utf-8"):
        l = l.rstrip("\n")
        if l.strip() and not l.startswith("//"):
            x = l.split("|"); J[x[0] if x[0][0] == "+" else int(x[0])] = x[1:]
bersihJ = lambda t: re.sub(r"\s+", " ", re.sub(r"\bms\d+\b|[\[\]•…]", " ", t)).strip(" .:")

def susun_biasa():
    """nihayah & bidayah: paragraf disambung lintas halaman cetak, dipecah ± 650 kata per halaman baca"""
    unit, par, hal, baru, no = [], None, "", False, -1       # unit = [no, judul, [(teks, halaman cetak)]]
    def tutup():
        nonlocal par
        if par and unit and par[0].strip(): unit[-1][2].append((par[0], par[1]))
        par = None
    # penanda PageV..P.. ada di AKHIR halaman cetak: halaman suatu baris = penanda berikutnya
    H, akhir = [None] * len(L), None
    for i in range(len(L) - 1, -1, -1):
        m = re.search(r"PageV(\d+)P(\d+)", L[i])
        if m and int(m[2]): akhir = (int(m[1]), int(m[2]))
        H[i] = akhir
    H = [h or (int(re.findall(r"PageV(\d+)P", "\n".join(L))[-1]), int(re.findall(r"PageV\d+P(\d+)", "\n".join(L))[-1]) + 1) for h in H]
    for i, l in enumerate(L):
        hal = H[i]
        if re.match(r"# PageV", l): baru = True; continue
        # hiasan judul cetakan yang terbaca sebagai "- صلى الله عليه وسلم - باب … -" = judul bab
        m = re.match(r"# - صلى الله عليه وسلم - (باب [^-]+?) - صلى الله عليه وسلم -?\s*(.*)", l)
        if m:
            tutup(); unit.append(["+" + m[1], m[1], []]); baru = False; par = [m[2], hal]; continue
        if l.startswith("### |"):
            t = bersihJ(l[5:]); no += 1
            if (J.get(no) or ["2"])[0] == "-": baru = True; continue
            tutup(); unit.append([no, t, []]); baru = False; continue
        if l.startswith("# "):
            if not unit: unit.append([-1, "", []])
            if baru and par and not re.search(r"[.؟!:]\s*(ms\d+)?\s*$", par[0]) : par[0] += " " + l[2:]; baru = False; continue
            baru = False; tutup(); par = [l[2:], hal]; continue
        if l.startswith("~~"):
            if par is None: par = ["", hal]
            par[0] += " " + l[2:]
    tutup(); return unit

if k in ("nihayah", "bidayah"):
    U = susun_biasa()
    if "--judul" in sys.argv:
        for no, t, p in U: print(no, t, "|", sum(len(x[0].split()) for x in p))
        sys.exit()
    bagian, hal = [], []; tunda = None
    for no, t, ps in U:
        j = J.get(no) or (["1", "Muqaddimah"] if no == -1 else None)
        if j is None:
            if ps: print("BELUM", no, t)
            continue
        ar = bersihJ(j[2]) if len(j) > 2 else t
        if j[0] == "1": bagian.append([j[1], ar])
        ps = [(rapi(a), h) for a, h in ps]; ps = [x for x in ps if len(re.sub("[^\u0621-\u064A]", "", x[0])) > 1]
        if not ps: tunda = (j[1], ar) if j[0] == "1" else tunda; continue
        # paragraf sangat panjang dipecah di akhir kalimat
        kl = []
        for a, h in ps:
            if len(a.split()) > 260:
                b = []
                for z in re.split(r"(?<=[.؟])\s+", a) if k == "bidayah" else re.split(r"(?<=\S)\s+(?=\([^()]{2,}\))", a):
                    b.append(z)
                    if sum(len(q.split()) for q in b) > 120: kl.append((" ".join(b), h)); b = []
                if b: kl.append((" ".join(b), h))
            else: kl.append((a, h))
        bel, n, ke = [], 0, 0
        def simpan():
            global bel, n, ke
            h1, h2 = bel[0][1], bel[-1][1]
            c = f"{h1[0]}/{h1[1]}" if k == "bidayah" else str(h1[1])
            hal.append([len(bagian) - 1, j[1], ar, ke, c, [x[0] for x in bel]]); bel, n, ke = [], 0, ke + 1
        for x in kl:
            w = len(x[0].split())
            if n and n + w > 750: simpan()
            bel.append(x); n += w
        if bel: simpan()
else:
    # I'anah: satu halaman cetak = satu halaman baca. Kotak atas = Fathul Mu'in (matan Qurratul 'Ain dalam kurung), bawah = hasyiyah
    P, cur, mt = [], None, False
    kini, tanda = None, {}
    for ln, l in enumerate(L):
        m = re.search(r"PageV(\d+)P(\d+)", l)
        teks = re.sub(r"PageV\d+P\d+.*$", "", l)
        def isi(x, mulai):
            global mt
            for pot in re.split(r"(<span[^>]*matn-hr[^>]*>\s*</span>|<span[^>]*class=\"matn\"[^>]*>|</span>)", x):
                if not pot: continue
                if "matn-hr" in pot: mt = False; continue
                if pot.startswith("<span"): mt = True; mulai = True; continue
                if pot == "</span>": mt = False; mulai = True; continue
                pot = re.sub(r"<div[^>]*>", " ", pot)
                if not re.search("[\u0621-\u064A]", pot): continue
                b = cur["m" if mt else "h"]
                if mulai or not b: b.append(pot); mulai = False
                else: b[-1] += " " + pot
        if cur is None: cur = {"m": [], "h": [], "c": None, "t": []}
        if teks.startswith("### |"):
            t = bersihJ(teks[5:]); cur["t"].append((ln, t)); isi(t, True)
        elif teks.startswith("# "): 
            x = teks[2:]; isi(x, True)
        elif teks.startswith("~~"): isi(" " + teks[2:], False)
        if m:
            cur["c"] = (int(m[1]), int(m[2])); P.append(cur); cur = {"m": [], "h": [], "c": (4, 999), "t": []}; mt = False
    P.append(cur)
    if "--judul" in sys.argv:
        for i, p in enumerate(P):
            for b in p["m"]:
                b = rapi(b)
                if re.match(r"\(?(فصل|باب|كتاب|فرع|تتمة|خاتمة|تنبيه)", b): print(i, p["c"], b[:90])
        print(len(P)); sys.exit()
    bagian, hal, j, ar, ke, kosong = [], [], None, "", 0, 0
    for i, p in enumerate(P):
        if i in J:
            x = J[i]
            if x[0] == "1": bagian.append([x[1], x[2] if len(x) > 2 else x[1]])
            j, ar, ke = x[1], x[2] if len(x) > 2 else "", 0
        if j is None: continue
        s = " ".join(p["m"] + p["h"])
        if re.search("حقوق إعادة الطبع|دار الفكر للطباعة|book-container", s) and len(s.split()) < 90 or re.search("^\\s*فتح المعين -? ?المليباري", s): continue
        kosong += not p["m"]
        a = [[1, rapi(b)] for b in p["m"]]; b = [[0, rapi(b)] for b in p["h"]]
        # kalimat hasyiyah yang sangat pendek digabung menjadi paragraf; paragraf baru dimulai di "(قوله:"
        g = []
        for f, t in a + b:
            if not t: continue
            if g and g[-1][0] == f and not t.startswith("(قوله") and len(g[-1][1].split()) < 90: g[-1][1] += " " + t
            else: g.append([f, t])
        if not g: continue
        hal.append([len(bagian) - 1, j, ar, ke, f"{p['c'][0]}/{p['c'][1]}", ["§" + t if f else t for f, t in g]]); ke += 1
n = sum(len(t.split()) for h in hal for t in h[5])
os.makedirs(os.path.join(AK, "aset_kitab"), exist_ok=True)
o = os.path.join(AK, "aset_kitab", k + ".json")
for h in hal:  # sisa tanda bintang kutipan ayat (pembatas syair " * " dibiarkan)
    h[5] = [re.sub(r" ?«الهامش \*\) \(1\) سورة القصص، الاية: 27", "", re.sub(r": \*$", ":", re.sub(r"\* \(", "«", re.sub(r"﴾ \*(?=[ .])", "﴾", t)))) for t in h[5]]
json.dump({"bagian": bagian, "hal": hal}, open(o, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
if k == "ianah": print("halaman tanpa kotak matan", kosong)
print(k, "halaman", len(hal), "bagian", len(bagian), "kata", n, "ayat cocok mushaf", st["ayat"], "tidak", st["tidak"], "ukuran", os.path.getsize(o) // 1024, "KB")
