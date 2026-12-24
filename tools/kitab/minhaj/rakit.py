"""Rakit Minhajul 'Abidin: jadi.json (hasil tools/kitab/tulis.py susun dari t_*.txt) -> src/kitab_minhajul.js.
   urai.py: teks sumber -> src_N.json (tahap 1: teks ketikan; tahap 2: OCR dibersihkan ocr.py); draf.py + lekat.py: draf harakat. Dari akar repo: python3 tools/kitab/minhaj/rakit.py"""
import json, re, unicodedata
D = "tools/kitab/minhaj/"
h = json.load(open(D + "jadi.json", encoding="utf-8")) + json.load(open(D + "jadi_2.json", encoding="utf-8")) + json.load(open(D + "jadi_3.json", encoding="utf-8")) + json.load(open(D + "jadi_4.json", encoding="utf-8")) + json.load(open(D + "jadi_5.json", encoding="utf-8")) + json.load(open(D + "jadi_6.json", encoding="utf-8")) + json.load(open(D + "jadi_7.json", encoding="utf-8")) + json.load(open(D + "jadi_8.json", encoding="utf-8")) + json.load(open(D + "jadi_9.json", encoding="utf-8")) + json.load(open(D + "jadi_10.json", encoding="utf-8")) + json.load(open(D + "jadi_11.json", encoding="utf-8")) + json.load(open(D + "jadi_12.json", encoding="utf-8")) + json.load(open(D + "jadi_13.json", encoding="utf-8")) + json.load(open(D + "jadi_14.json", encoding="utf-8")) + json.load(open(D + "jadi_15.json", encoding="utf-8")) + json.load(open(D + "jadi_16.json", encoding="utf-8"))
BETUL = [("مُحَمَّدِ الغزالي", "مُحَمَّدٍ الْغَزَالِيُّ"), ("هذا الكتاب، وهو آخر", "هٰذَا الْكِتَابَ، وَهُوَ آخِرُ"), ("ولا صفاوة", "وَلَا صَفَاوَةَ"), ("لذكر الله", "لِذِكْرِ اللّٰهِ"),
         ("يقرب للمناجاة", "يُقَرَّبُ لِلْمُنَاجَاةِ"), ("وحدها", "وَحَدُّهَا"), ("لا يعود إلى الذنب البتة", "لَا يَعُوْدُ إِلَى الذَّنْبِ اَلْبَتَّةَ")]
HAR = "[\u064B-\u0652\u0670]"
def ganti(a, lama, baru):
    N = lambda s: unicodedata.normalize("NFC", s)
    a = N(a); peta = [i for i, c in enumerate(a) if not re.match(HAR, c)]
    p = "".join(a[i] for i in peta); l = re.sub(HAR, "", N(lama)); z = p.find(l)
    if z < 0: return None
    i = peta[z]; j = peta[z + len(l)] if z + len(l) < len(peta) else len(a)
    s = a[i:j]; ekor = " " if s.endswith(" ") else ""
    return a[:i] + N(baru) + ekor + a[j:]
for lama, baru in BETUL:
    for q in [q for x in h for q in x["isi"]]:
        t = ganti(q["ar"], lama, baru)
        if t is not None: q["ar"] = t; break
    else: print("TIDAK KENA", lama)
def rapi(s):
    s = re.sub("ب(?:\u064E\u0650|\u0650\u064E)", "ب\u0650", s).replace("\u064B\u064E\u0627", "\u064B\u0627")
    s = re.sub("\\{(إِنَّمَا[^}]*?الْعُلَمَاءُ)", "(\\1)", s)
    # kata ganti orang kedua (laki-laki) di akhir kata yang belum berharakat
    s = re.sub("([\u0621-\u064A][\u064B-\u0652]*[\u0643\u062A])(?![\u0621-\u0655\u0670\u06D6-\u06ED])", lambda m: m.group(1) + "\u064E", s)
    for a, b in (("اغْتَبْته", "اغْتَبْتَهُ"), ("بَهَتَّه", "بَهَتَّهُ"), ("شَتَمْته", "شَتَمْتَهُ"), ("خُنْتَه", "خُنْتَهُ"), ("قَوْله", "قَوْلَهُ"), ("بِخَطِرَةٍ", "بِخَطْرَةٍ"), ("تَخْفُّ", "تَخِفُّ"), ("\u08D6 ", ""), ("\u08D6", "")):
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s.replace("{", "(").replace("}", ")")).strip()
fasal = []
for n, x in enumerate(h):
    fasal.append({"n": n, "j": x["j"], "ar": x["ar"], "isi": [{"ar": rapi(p["ar"]), "tr": p["tr"]} for p in x["isi"]]})
assert len(fasal) == 111, len(fasal)
KEL = [("mukadimah", "Mukadimah", "الْمُقَدِّمَةُ", list(range(0, 7))), ("ilmu", "Tanjakan Pertama: Ilmu", "الْعَقَبَةُ الْأُوْلَى: عَقَبَةُ الْعِلْمِ", list(range(7, 13))),
       ("taubat", "Tanjakan Kedua: Taubat", "الْعَقَبَةُ الثَّانِيَةُ: عَقَبَةُ التَّوْبَةِ", list(range(13, 20))),
       ("penghalang", "Tanjakan Ketiga: Penghalang", "الْعَقَبَةُ الثَّالِثَةُ: عَقَبَةُ الْعَوَائِقِ", list(range(20, 63))),
       ("gangguan", "Tanjakan Keempat: Gangguan", "الْعَقَبَةُ الرَّابِعَةُ: عَقَبَةُ الْعَوَارِضِ", list(range(63, 81))),
       ("pendorong", "Tanjakan Kelima: Pendorong", "الْعَقَبَةُ الْخَامِسَةُ: عَقَبَةُ الْبَوَاعِثِ", list(range(81, 90))),
       ("perusak", "Tanjakan Keenam: Perusak Amal", "الْعَقَبَةُ السَّادِسَةُ: عَقَبَةُ الْقَوَادِحِ", list(range(90, 100))),
       ("syukur", "Tanjakan Ketujuh: Pujian dan Syukur", "الْعَقَبَةُ السَّابِعَةُ: عَقَبَةُ الْحَمْدِ وَالشُّكْرِ", list(range(100, 110))),
       ("penutup", "Penutup Kitab", "خَاتِمَةُ الْكِتَابِ", list(range(110, 111)))]
bagian = [{"id": i, "j": j, "ar": a, "fasal": f} for i, j, a, f in KEL]
K = {"id": "minhajul", "judul": "Minhajul 'Abidin", "ar": "مِنْهَاجُ الْعَابِدِيْنَ", "satuan": "Bagian", "satuanJamak": "bagian", "bagian": bagian, "fasal": fasal}
open("src/kitab_minhajul.js", "w", encoding="utf-8").write(
    "// Minhajul 'Abidin — Imam Al-Ghazali. Harakat & terjemah dengan bantuan AI (tools/kitab/minhaj).\n"
    "export const MINHAJUL = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bagian", len(fasal), "paragraf", sum(len(f["isi"]) for f in fasal))
