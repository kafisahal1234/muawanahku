"""Rakit Nashaihul 'Ibad: jadi.json (hasil tools/kitab/tulis.py susun dari t_*.txt) -> src/kitab_nashaih.js.
   urai.py, bagi.py: teks -> src.json. Dari akar repo: python3 tools/kitab/nashaih/rakit.py"""
import json, re, unicodedata
D = "tools/kitab/nashaih/"
N = lambda s: unicodedata.normalize("NFC", s)
POL = lambda s: re.sub("[\u064B-\u0652\u0670]", "", N(s))
# perbaikan harakat & salah ketik sumber setelah disusun: (halaman, huruf tanpa harakat yang dicari, pengganti berharakat)
BETUL = [
    (3, "يقضي له", "يَقْضِيَ لَهُ"),
    (8, "العاقلأن", "الْعَاقِلِ أَنْ"),
    (13, "سفيان بن عيينة", "سُفْيَانَ بْنِ عُيَيْنَةَ"),
    (18, "والش، غل", "وَالشُّغْلُ"),
    (18, "•نادى", "نَادَى"), (18, "الرحيل الرحيال", "الرَّحِيْلَ الرَّحِيْلَ"),
    (19, "ب هن في شغلونه", "بِهِنَّ فَيَشْغَلُوْنَهُ"),
    (20, "قال أحنف بن قيس", "قَالَ أَحْنَفُ بْنُ قَيْسٍ"),
    (21, "والدون ع لي", "وَالدُّوْنِ عَلَى"),
    (25, "وحب إلا خرة", "وَحُبُّ الْآخِرَةِ"), (25, "اوحينآ اليك", "أَوْحَيْنَا إِلَيْكَ"),
    (26, "فاء دخلوها", "فَادْخُلُوْهَا"), (26, "بعد ذ ألك", "بَعْدَ ذٰلِكَ"),
    (26, "وأن يقول إذا دخل", "وَأَنْ يَقُوْلَ إِذَا دَخَلَ"), (26, "الصلاة في الجماعة", "الصَّلَاةِ فِي الْجَمَاعَةِ"),
    (26, "تعالى أن يدخل أهل الجنة", "تَعَالٰى أَنْ يُدْخِلَ أَهْلَ الْجَنَّةِ"), (26, "الله أن يدخل أهل النار", "اللهُ أَنْ يُدْخِلَ أَهْلَ النَّارِ"),
]
# (halaman, lama, baru): harakat satu kata dalam frasa
HARAKAT = [
    (5, "إِحْيَاءُ اللهِ", "إِحْيَاءِ اللهِ"), (8, "مِنْ أَحَدُ", "مِنْ أَحَدِ"), (14, "وَلٰكِنَّ أَرْبَعَةٌ", "وَلٰكِنَّ أَرْبَعَةً"),
]
def ganti(a, lama, baru):
    """cari `lama` menurut huruf tanpa harakat, ganti potongan berharakatnya"""
    a = N(a); peta = [i for i, c in enumerate(a) if not re.match("[\u064B-\u0652\u0670]", c)]
    p = "".join(a[i] for i in peta); k = POL(lama); z = p.find(k)
    if z < 0: return None
    i = peta[z]; j = peta[z + len(k)] if z + len(k) < len(peta) else len(a)
    return a[:i] + N(baru) + a[j:]
h = json.load(open(D + "jadi.json", encoding="utf-8"))
kena = set()
for n, x in enumerate(h):
    for p in x["isi"]:
        for k, (m, lama, baru) in enumerate(BETUL):
            if m == n and ("B", k) not in kena:
                t = ganti(p["ar"], lama, baru)
                if t is not None: p["ar"] = t; kena.add(("B", k))
        for k, (m, lama, baru) in enumerate(HARAKAT):
            if m == n and N(lama) in N(p["ar"]): p["ar"] = N(p["ar"]).replace(N(lama), N(baru)); kena.add(("H", k))
luput = [b for k, b in enumerate(BETUL) if ("B", k) not in kena] + [b for k, b in enumerate(HARAKAT) if ("H", k) not in kena]
if luput: print("TIDAK KENA", luput)
# ringkasan penjelasan (kalimat sendiri, bukan syarah): baris "halaman.paragraf teks"
for l in open(D + "ringkasan.txt", encoding="utf-8").read().splitlines():
    if not l.strip(): continue
    k, t = l.split(" ", 1); a, b = map(int, k.split(".")); h[a]["isi"][b]["r"] = t
# syarah asli Syekh Nawawi (disalin dari pindaian kiriman pemilik) menggantikan matan: "@halaman awal jumlah" lalu baris A (Arab) & T (terjemah)
import glob
ganti_syarah = []
for fn in sorted(glob.glob(D + "syarah_*.txt")):
    for l in open(fn, encoding="utf-8").read().splitlines():
        if l.startswith("@"): ganti_syarah.append((*map(int, l[1:].split()), []))
        elif l.startswith("A "): ganti_syarah[-1][3].append({"ar": l[2:]})
        elif l.startswith("T "): ganti_syarah[-1][3][-1]["tr"] = l[2:]
for n, awal, jumlah, baru in ganti_syarah:
    h[n]["isi"][awal:awal + jumlah] = baru
CATATAN = "(Catatan, bukan isi kitab: syarah Arab Syekh Nawawi yang sudah disalin baru sampai di sini. Mulai di sini yang ada matannya, disertai ringkasan penjelasan yang disusun dengan bantuan AI, bukan syarah beliau.) "
x = next((p for f in h for p in f["isi"] if "r" in p), None)   # paragraf pertama yang masih berupa ringkasan
if x: x["tr"] = CATATAN + x["tr"]
ARAB = ["", "", "الثُّنَائِيِّ", "الثُّلَاثِيِّ", "الرُّبَاعِيِّ", "الْخُمَاسِيِّ", "السُّدَاسِيِّ", "السُّبَاعِيِّ", "الثُّمَانِيِّ", "التُّسَاعِيِّ", "الْعُشَارِيِّ"]
JUDUL = ["", "", "Dua Perkara", "Tiga Perkara", "Empat Perkara", "Lima Perkara", "Enam Perkara", "Tujuh Perkara", "Delapan Perkara", "Sembilan Perkara", "Sepuluh Perkara"]
fasal, bagian = [], []
for x in h:
    m = re.match(r"Bab (\d+)", x["j"]); b = int(m.group(1)) if m else 0
    i = ("mukadimah", "Mukadimah", "مُقَدِّمَةٌ") if not b else (f"bab{b}", f"Bab {b}: {JUDUL[b]}", "بَابُ " + ARAB[b])
    if not bagian or bagian[-1]["id"] != i[0]: bagian.append({"id": i[0], "j": i[1], "ar": i[2], "fasal": []})
    bagian[-1]["fasal"].append(len(fasal))
    fasal.append({"n": len(fasal), "j": x["j"], "ar": x["ar"], "isi": [{"ar": p["ar"], "tr": p["tr"], **({"r": p["r"]} if "r" in p else {})} for p in x["isi"]]})
assert len({b["id"] for b in bagian}) == len(bagian)
K = {"id": "nashaih", "judul": "Nashaihul 'Ibad", "ar": "نَصَائِحُ الْعِبَادِ", "satuan": "Bagian", "satuanJamak": "bagian", "bagian": bagian, "fasal": fasal}
import importlib.util
_s = importlib.util.spec_from_file_location("halaman", D + "halaman.py"); _m = importlib.util.module_from_spec(_s); _s.loader.exec_module(_m)
K["hlm"], _taksir = _m.potong(fasal, D + "halaman.txt")
print("halaman", len(K["hlm"]), "ditaksir", _taksir)
# halaman yang disalin ulang utuh (penuh_*.txt: @halaman, A = Arab, T = terjemah) menggantikan potongan lamanya
import glob as _g
K["penuh"] = {}
for _f in sorted(_g.glob(D + "penuh_*.txt")):
    _b = None
    for _l in open(_f, encoding="utf-8").read().split("\n"):
        if _l.startswith("@"): _b = K["penuh"][_l[1:].strip()] = []
        elif _l.startswith("J "): _b.append({"ar": _l[2:].strip(), "jd": 1})
        elif _l.startswith("A "): _b.append({"ar": _l[2:].strip()})
        elif _l.startswith("T "): assert "tr" not in _b[-1]; _b[-1]["tr"] = _l[2:].strip()
        else: assert not _l.strip(), _l[:60]
    assert all("tr" in x or x.get("jd") for v in K["penuh"].values() for x in v)
print("halaman disalin utuh", len(K["penuh"]))
open("src/kitab_nashaih.js", "w", encoding="utf-8").write(
    "// Nashaihul 'Ibad — Syekh Nawawi Al-Bantani, syarah Al-Munabbihat. Teks dari PDF kiriman; harakat & terjemah dengan bantuan AI.\n"
    "export const NASHAIH = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bagian", len(fasal), "paragraf", sum(len(f["isi"]) for f in fasal), [(b["id"], len(b["fasal"])) for b in bagian])
