# Kitab tebal sebagai ebook teks Arab (tanpa terjemah) dari halaman shamela.ws → aset_kitab/<k>.json
# python3 -I tools/kitab/teks/urai_shamela.py <jaziri|iqna> <folder berisi 1.html, 2.html, …>
# Satu halaman cetakan = satu halaman baca. Awalan paragraf: "§" = isi utama (kotak krem), "#" = judul di dalam halaman.
# Judul Indonesia: judul_<k>.txt "<halaman Syamilah>|<tingkat 1/2>|<judul Indonesia>[|judul Arab bagian]".
# jaziri: hanya juz 1–4 (halaman 1–1821). Juz 5 terbit setelah penulisnya wafat dengan tambahan orang lain, jadi tidak dimuat.
#   Catatan di bawah garis adalah rincian tiap mazhab yang ditulis Al-Jaziri sendiri, bukan catatan penyunting.
import difflib, html, json, os, re, sys
SN = os.path.dirname(os.path.abspath(__file__)); AK = os.path.join(SN, "../../..")
k, src = sys.argv[1], sys.argv[2]
AKHIR = {"jaziri": 1821, "iqna": 661}[k]

# ---------- mushaf (sama dengan urai.py) ----------
Q = json.load(open(os.path.join(AK, "aset_quran/arab.json"), encoding="utf8"))["a"]
HR = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]")
WQ = re.compile("[\u06D6-\u06DC\u06DD\u06DE\u06E9\u06D5\u08D6\u06DF]")
def sk(w):
    w = HR.sub("", w).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub("[^\u0621-\u064A]|[اأإآٱء]", "", w)
kata, awal, ujung, buf, pos = [], {}, {}, [], 0
for s, S in enumerate(Q):
    for a, t in enumerate(S):
        for w in t.split():
            w = WQ.sub("", w).strip(); x = sk(w)
            if not x: continue
            awal[pos] = len(kata); kata.append((s + 1, a + 1, w)); buf.append(x); pos += len(x); ujung[pos] = len(kata) - 1
    buf.append("|"); pos += 1
MUS = "".join(buf); st = {"ayat": 0, "tidak": 0}
def rasm(w):
    """huruf kata termasuk alif (alif kecil mushaf dihitung alif), untuk memilih di antara tempat yang kerangkanya sama"""
    w = HR.sub("", w.replace("\u0670", "ا")).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub("[^\u0621-\u064A]|ء", "", re.sub("[أإآٱ]", "ا", w))
def ujung_alif(w): w = rasm(w); return w[-1:] == "ا"
def beda(t, m): return round(1 - difflib.SequenceMatcher(None, "".join(map(rasm, t.split())), "".join(map(rasm, m.split())), False).ratio(), 4)
def kutip(t):
    """teks mushaf bila huruf & batas katanya sama persis; kalau tidak, kutipan dibiarkan apa adanya"""
    f = "".join(sk(w) for w in t.split()); n = len([w for w in t.split() if sk(w)])
    i = MUS.find(f) if len(f) >= 4 else -1; r = []
    while i >= 0:
        if i in awal and i + len(f) in ujung:
            a, b = awal[i], ujung[i + len(f)]
            if kata[a][0] == kata[b][0] and abs((b - a + 1) - n) <= 2:
                m = " ".join(x[2] for x in kata[a:b + 1])
                if n > 2 or ujung_alif(m) == ujung_alif(t): r.append(m)
        i = MUS.find(f, i + 1)
    if r: st["ayat"] += 1; return "﴿" + min(r, key=lambda m: beda(t, m)) + "﴾"      # yang alifnya paling sama, bukan yang pertama ketemu
    st["tidak"] += 1; return "«" + t.strip() + "»"

def rapi(t):
    t = html.unescape(re.sub(r"<[^>]+>", "", t)).replace("\u200c", "").replace("\u200f", "")
    t = re.sub(r"\{([^{}]+)\}", lambda m: " " + kutip(m[1]) + " ", t).replace("{", "«").replace("}", "»")
    if k == "jaziri":
        # "=" = tanda sambungan halaman cetak; nomor catatan dan kurung pembuka "(الحنفية قالوا" dirapikan
        t = re.sub(r"^\s*=+|=+\s*$", "", t); t = re.sub(r"^\s*\(([٠-٩]+)\)\s*\(?", r"(\1) ", t)
        t = re.sub(r"^\s*\((?=(?:الحنفية|المالكية|الشافعية|الحنابلة)\b)", "", t).replace("@", "").replace(" * ", " ۞ ")
    # kurung yang tidak berpasangan dibuang (pembaca menebalkan isi kurung)
    while t.count(")") != t.count("("): i = t.rfind(")" if t.count(")") > t.count("(") else "("); t = t[:i] + t[i + 1:]
    t = re.sub(r"\s+([.،؛:؟)\]»﴾])", r"\1", t); t = re.sub(r"([(\[«﴿])\s+", r"\1", t)
    return re.sub(r"\s+", " ", t).strip()
huruf = lambda t: len(re.sub("[^\u0621-\u064A]", "", t))
kunci = lambda t: re.sub("[^\u0621-\u064A]", "", HR.sub("", t))

J = {}
for l in open(os.path.join(SN, f"judul_{k}.txt"), encoding="utf8"):
    l = l.rstrip("\n")
    if l.strip() and not l.startswith("//"): x = l.split("|"); J[int(x[0])] = x[1:]

bagian, hal, j, ke, nj, kosong = [], [], "", 0, 0, []
for p in range(1, AKHIR + 1):
    h = open(os.path.join(src, f"{p}.html"), encoding="utf8").read()
    a = h.index('<div class="nass'); s = h[h.index(">", a) + 1:h.index('id="appended_pages"', a)]
    no = re.search(r'data-page-num="(\d+)"', h[a:a + 200])[1]; juz = re.search(r"<title>\s*ج(\d+)", h)[1]
    s = re.sub(r'<a href="#p\d+"[^>]*>.*?</a>', "", s, flags=re.S); s = s[:s.rfind("</p>") + 4]
    atas, _, bawah = s.partition("<hr>"); isi = []
    for x in re.findall(r"<p[^>]*>(.*?)</p>", atas, re.S):
        m = re.fullmatch(r"\s*(?:<span[^>]*></span>)*\s*<span class=\"c4\">(.*?)</span>\s*", x, re.S)
        m = rapi(m[1]) if m else rapi(x) if re.search(r'class="c4"', x) and re.fullmatch(r"\[[^\n]{3,160}\][ـ .]*", rapi(x)) else None
        if m: isi.append("#" + re.sub(r"[\[\]ـ]", "", m).strip(" -.")); nj += 1; continue
        if k == "iqna":
            t = rapi(x); m = re.match(r"= (.+?) =\s*(.*)", t, re.S)
            if m: isi += ["#" + m[1], m[2]]; nj += 1; continue
            if p in J and huruf(t) < 40 and re.match("(كتاب|فصل|باب)", kunci(t)): isi.append("#" + t); nj += 1; continue
            isi.append(t); continue
        isi += ["§" + t for t in map(rapi, re.split(r"<br\s*/?>", x)) if t]
    for x in re.findall(r"<p[^>]*>(.*?)</p>", bawah, re.S): isi += [rapi(y) for y in re.split(r"<br\s*/?>", x)]
    isi = [t for t in isi if huruf(t) > 1]
    if p in J:
        x = J[p]; j, ke = x[1].strip(), 0
        if x[0] == "1": bagian.append([j, x[2] if len(x) > 2 else next((t[1:] for t in isi if t[0] == "#"), "")])
    if not isi: kosong.append(p); continue
    hal.append([len(bagian) - 1, j, "", ke, f"{juz}/{no}", isi]); ke += 1
json.dump({"bagian": bagian, "hal": hal}, open(os.path.join(AK, f"aset_kitab/{k}.json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(k, "halaman", len(hal), "bagian", len(bagian), "judul dalam halaman", nj, "kutipan ayat", st, "halaman kosong", kosong)
print([b for b in bagian if not b[1]], [J[p] for p in J if J[p][0] == "1"].__len__())
