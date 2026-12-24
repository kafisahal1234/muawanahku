# Harakat kitab "Teks Arab" (v11.2): draf kata demi kata = kitab berharakat kita + model CATT (../draf.py, persiapan: ../banding_harakat.py).
# Harakat yang sudah ada di sumber (shamela/OpenITI memberi sebagian) diutamakan huruf demi huruf; kutipan ayat ﴿…﴾ (teks Mushaf Kemenag) tidak disentuh.
# Perbaikan tangan: tools/kitab/teks/<k>/betul*.txt ("kata_keliru|kata_benar" atau "halaman.paragraf|frasa|ganti").
# python3 tools/kitab/teks/harakat.py <k> [folder CATT]   (dari akar repo; teks gundul asli disimpan sekali di /home/claude/kerja/<k>_asli.json)
#   lalu python3 tools/kitab/teks/daftar.py
import sys, os, re, json, unicodedata
D = os.path.dirname(os.path.abspath(__file__)); AK = os.path.join(D, "../../..")
sys.path[:0] = [os.path.join(D, ".."), os.path.join(D, "../riyadh")]
import draf, harakat as H, banding_harakat as B
N = lambda s: unicodedata.normalize("NFC", s)
k = sys.argv[1]; KERJA = os.environ.get("KERJA", "/home/claude/kerja"); os.makedirs(KERJA, exist_ok=True)
f = os.path.join(AK, f"aset_kitab/{k}.json"); d = json.load(open(f, encoding="utf8"))
a = os.path.join(KERJA, f"{k}_asli.json")
if not os.path.exists(a): json.dump([h[5] for h in d["hal"]], open(a, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
ASLI = json.load(open(a, encoding="utf8"))
AYAT = re.compile("﴿[^﴾]*﴾")
def lindung(p):
    """ayat diganti penanda tanpa huruf Arab; dikembalikan sesudah diberi harakat"""
    L = AYAT.findall(p); i = iter(range(len(L)))
    return AYAT.sub(lambda m: f"⟦{next(i)}⟧", p), L
P, LIN = {}, {}
for i, h in enumerate(ASLI):
    for j, p in enumerate(h):
        P[f"{i}.{j}"], LIN[f"{i}.{j}"] = lindung(N(p))
C = os.path.join(KERJA, f"{k}_draf.json")
if os.path.exists(C): R = json.load(open(C, encoding="utf8"))
else:
    R = draf.buat(P, sys.argv[2] if len(sys.argv) > 2 else "/tmp/catt"); json.dump(R, open(C, "w", encoding="utf8"), ensure_ascii=False)
LONGGAR = k in ("bajuri",)                                          # teks hasil baca mesin: hamzah alif sering tidak tertulis
ALIF = lambda c: "ا" if c in "أإآا" else c
HURUF = re.compile("([\u0621-\u064A\u0671])([\u064B-\u0652\u0670]*)")
def gabung(asli, baru):
    """harakat sumber dipertahankan huruf demi huruf (termasuk sukun); huruf yang tidak berharakat di sumber diisi dari draf"""
    A, Bh = HURUF.findall(N(asli.replace("\u0640", ""))), HURUF.findall(N(baru.replace("\u0640", "")))
    if [x[0] for x in A] != [y[0] for y in Bh]:                      # draf mengganti huruf (mis. بحرا → بحراء): sumber tetap dipakai,
        if LONGGAR and [ALIF(x[0]) for x in A] == [ALIF(y[0]) for y in Bh]: return baru   # kecuali hamzah alif yang tidak ditulis hasil baca mesin (اسقاط → إِسْقَاطُ)
        return asli
    if not re.search("[\u064B-\u0652]", asli): return baru
    def satu(ha, hb):
        if not ha: return hb
        if ha == "\u0651": return "\u0651" + hb.replace("\u0651", "")      # sumber hanya tasydid: harakatnya dari draf
        return ha
    return "".join(c + satu(ha, hb) for (c, ha), (_, hb) in zip(A, Bh))
# huruf jar bersukun sebelum hamzah washal
UMUM = [(r"(?<!\S)(مِنْ|مِّنْ) (?=ال)", "مِنَ "), (r"(?<!\S)مِنْ (?=ا[^\u064B-\u0652\u0670])", "مِنِ "), (r"(?<!\S)(عَنْ|أَيْ) (?=ا[^\u064B-\u0652\u0670])", lambda m: m.group(1)[:-1] + "\u0650 ")]
UMUM2 = [(r"(?<!\S)((?:[وف]\u064E)?)(عَنْ|أَيْ|أَوْ|لَوْ|قَدْ|بَلْ|إِنْ|مَنْ|هَلْ|إِذْ|لَمْ) (?=ا[^\u064B-\u0652\u0670])", lambda m: m.group(1) + m.group(2)[:-1] + "\u0650 ")]
UMUM, UMUM2 = [[(N(x), y if callable(y) else N(y)) for x, y in U] for U in (UMUM, UMUM2)]
betul, khusus = {}, {}
import glob
for b in sorted(glob.glob(os.path.join(D, k, "betul*.txt"))):
    for l in open(b, encoding="utf8").read().split("\n"):
        x = l.split("|")
        if len(x) == 2: betul[N(x[0])] = N(x[1])
        elif len(x) == 3: khusus.setdefault(x[0], []).append((N(x[1]), N(x[2])))
jadi, gagal, nk, ns = {}, [], 0, 0
for key, p in P.items():
    pos = list(H.KATA.finditer(p)); r = R[key]; assert len(pos) == len(r), key
    ganti = []
    for i, m in enumerate(pos):
        w = N(gabung(m.group(), r[i][1])); ganti.append((m.start(), m.end(), betul.get(w, w))); nk += 1; ns += r[i][2] > 0
    q = p
    for s, e, t in sorted(ganti, reverse=True): q = q[:s] + t + q[e:]
    for x, y in UMUM: q = re.sub(x, y, N(q))
    q = re.sub(r"⟦(\d+)⟧", lambda m: LIN[key][int(m.group(1))], N(q))
    for x, y in khusus.get(key, []):
        if x in q: q = q.replace(x, y); continue
        pola = "".join(re.escape(c) + "[\u064B-\u0652\u0670]*" for c in re.sub("[\u064B-\u0652\u0670\u0640]", "", y))   # draf mengganti huruf: cari menurut huruf frasa benar
        m = re.search(pola, q)
        if m: q = q[:m.start()] + y + q[m.end():]
        else: gagal.append((key, x))
    for x, y in UMUM2: q = re.sub(x, y, q)
    jadi[key] = q
for i, h in enumerate(d["hal"]): h[5] = [jadi[f"{i}.{j}"] for j in range(len(ASLI[i]))]
json.dump(d, open(f, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(k, "kata", nk, "yakin", ns, f"({ns / max(nk, 1):.1%})", "betul gagal", gagal[:10])
