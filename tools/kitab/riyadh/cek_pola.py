# Pola harakat yang mencurigakan di jadi.json (setelah susun): python3 cek_pola.py  → harus kosong
import json, re, os, unicodedata
b = json.load(open(os.path.join(os.environ.get("KITAB_DIR") or os.path.dirname(os.path.abspath(__file__)), "jadi.json")))["jadi"]
b = {k: [unicodedata.normalize("NFC", v[0]), v[1]] for k, v in b.items()}   # urutan tanda (harakat lalu tasydid) disamakan dengan pola di bawah
POLA = [r'(?:^| )[«"]?[وف]?َ?لَأَنَّ', r' مَنْ (?:ال\S*ِ|ذٰلِكَ|بَعْدِ|أَجْلِ|غَيْرِ|قَبْلِ)', r' مِنْ (?:كَانَ|قَالَ|فَعَلَ|لَمْ) ', r' (?:عَنْ|إِلٰى|عَلٰى|مَعَ|عِنْدَ) رَسُوْلُ', r'(?:قَالَ|كَانَ) رَسُوْلَ اللهِ',
  r'(?:سَمِعْتُ|رَأَيْتُ|أَتَيْتُ|سَأَلْتُ) رَسُوْلُ', r'(?:قَالَ|كَانَ) النَّبِيِّ|(?:أَنَّ|أَتَيْتُ) النَّبِيُّ|(?:عَنِ|إِلَى|مَعَ) النَّبِيُّ', r'(?:عَنْ|وَعَنْ) \S+ بْنُ|(?:عَنْ|وَعَنْ) \S+ بْنَ', r'قَالَ: «أَنَّ ', r'(?:عَنْ|أَنَّ) عُمَرُ', r' فِيَّ (?:ال(?!ْ?جَبَّار)|رَسُ)']
for p in POLA:
    for k, (a, t) in b.items():
        for m in re.finditer(p, a): print(k, a[max(0, m.start()-30):m.end()+30])
for k, (a, t) in b.items():
    if t.count('"') % 2 or t.count("«") != t.count("»") or "\\" in t or "%" in t: print("PETIK", k)
# i'rab nama & "rasul Allah": vokal kata sebelum بن harus sama (kecuali isim ghairu munsharif ـَ + بْنِ); kata kerja/huruf yang menentukan harakat رسول/النبي
for k, v in b.items():
    a = v[0] if isinstance(v, list) else v
    for m in re.finditer(r"(\S+[\u064B-\u0650])،? بْن([َُِ])", a):
        v1 = m.group(1)[-1]; v2 = m.group(2)
        pas = {"ُ": "ُ", "َ": "َ", "ِ": "ِ", "ٌ": "ُ", "ً": "َ", "ٍ": "ِ"}[v1]
        if pas != v2 and not (v1 == "َ" and v2 == "ِ") and not re.search(r"(?:عَبْد|أَبُو|أَبِي)\S* \S+$", a[:m.end(1)]): print("NASAB", k, a[max(0, m.start()-12):m.end()+14])
    for pola in [r"(?:سَمِعْتُ|سَأَلْتُ|رَأَيْتُ|أَتَيْتُ|أَتٰى|بَايَعْتُ|بَايَعَ|أَنَّ|إِنَّ) (?:رَسُوْل[ُِ]|النَّبِي[ُِّ]*[ُِ])",
                 r"(?:قَالَ|كَانَ|سُئِلَ|فَقَالَ|نَهٰى|أَمَرَ|بَعَثَنِيْ|بَعَثَنَا|خَرَجَ) (?:رَسُوْل[َِ]|النَّبِي[َِّ]*[َِ])",
                 r"(?:عَنْ|عَنِ|إِلٰى|إِلَى|مِنْ|مِنَ|عَلٰى|عَلَى|مَعَ|عِنْدَ|بِ|يَا أَصْحَابَ|أَصْحَابِ|أَصْحَابُ) (?:رَسُوْل[َُ]|النَّبِي[َُّ]*[َُ])"]:
        for m in re.finditer(pola, a): print("RASUL", k, a[max(0, m.start()-20):m.end()+20])
# kata benda setelah huruf jar tidak boleh berakhiran rafa' (atau nashab dengan kata ganti); fi'il setelah لَمْ/لَنْ/أَنْ tidak boleh rafa'
KECUALI = {"حَيْثُ", "قَبْلُ", "بَعْدُ", "نَحْنُ", "مُنْذُ", "تَحْتُ", "فَوْقُ", "أَعْلَاهُ"}
KG = r"(?:هُ|هَا|هُمْ|هُمَا|هُنَّ|كَ|كِ|كُمْ|نَا)"
for k, v in b.items():
    a = re.sub(r"\([^)]*\)", " ◊ ", v[0] if isinstance(v, list) else v); a = re.sub(r"[«»:،؛.؟!\"-]", " ◊ ", a); w = a.split()
    for i in range(len(w) - 1):
        x, y = w[i], w[i+1]
        if x in ("مِنْ", "مِنَ", "وَمِنْ", "فِي", "فِيْ", "وَفِيْ", "عَنْ", "عَنِ", "إِلٰى", "إِلَى", "عَلٰى", "عَلَى", "وَعَلٰى", "عِنْدَ", "بَيْنَ", "مَعَ", "قَبْلَ", "بَعْدَ", "تَحْتَ", "فَوْقَ", "حَوْلَ", "خَلْفَ", "بَعْضِ", "بَعْضُ", "بَعْضَ", "كُلِّ", "كُلُّ", "كُلَّ", "غَيْرِ", "غَيْرَ", "غَيْرُ") and y not in KECUALI:
            if re.search(r"[ٌُ]ّ?$", y) or re.search(r"[َُ]ّ?" + KG + "$", y) and not re.search(r"(?:[اى]هُ|اهَا|[كه][ُِ]مُ)$|^هَاهُنَا$|^أَنَّ", y): print("JAR", k, " ".join(w[max(0, i-2):i+4]))
            if y.startswith("ال") and re.search(r"َ$|ََّ$", y) and not re.search(r"(?:يْنَ|ِيْنَ|َيْنَ|تَ)$", y): print("JAR2", k, " ".join(w[max(0, i-2):i+4]))
        if x in ("لَمْ", "لَنْ", "أَنْ", "وَلَمْ", "فَلَمْ", "وَأَنْ") and re.match(r"[يتنأ][َُ]", y) and re.search(r"(?<!ه)ُ$", y) and not re.search(r"مُ$", y) and y not in ("يَغْزُ", "يَخْطُ", "يَدْعُ"): print("FIIL", k, " ".join(w[max(0, i-2):i+4]))
# huruf mirip: إِنَّ/أَنَّ + rafa', مِنْ/مَنْ, lam/ba' + rafa'
for k, v in b.items():
    a = re.sub(r"\([^)]*\)", " ◊ ", v[0]); a = re.sub(r"[«»:،؛.؟!\"-]", " ◊ ", a); w = a.split()
    for i in range(len(w) - 1):
        x, y = w[i], w[i+1]; c = " ".join(w[max(0, i-2):i+4])
        if x in ("إِنَّ", "أَنَّ", "فَإِنَّ", "وَإِنَّ", "وَأَنَّ", "لٰكِنَّ", "وَلٰكِنَّ", "كَأَنَّ", "لَعَلَّ") and re.search(r"(?:^ال\S*[ُِ]ّ?$)|[ٌٍ]$|[ُِ]" + KG + "$", y) and not re.match(r"[لب]ِ|ذٰلِكَ|إِنَّ|هَاهُنَا", y): print("INNA", k, c)
        if x in ("إِنَّ", "أَنَّ", "فَإِنَّ", "وَأَنَّ") and re.match(r"(?:قَالَ|كَانَ|كُنْ|لَمْ)", y): print("INNA-FIIL", k, c)
        if x in ("أَنْ", "وَأَنْ", "إِنْ", "وَإِنْ") and y.startswith("ال"): print("AN", k, c)
        if x in ("مَنْ", "وَمَنْ", "فَمَنْ") and re.search(r"[ِ]" + KG + "$|ٍ$", y): print("MAN", k, c)
        if x in ("مِنْ", "وَمِنْ", "فَمِنْ") and re.search(r"^\S[َُِ]\S[َُِ]\S[َ]$|تَ$|وْا$", y) and y not in ("مُضَرَ", "هَجَرَ", "ثَلَاثَ"): print("MIN", k, c)
        if re.match(r"[وف]?َ?(?:بِال|لِل)", x) and re.search(r"[َُ]ّ?$", x) and not re.search(r"يْنَ$", x): print("BI", k, c)
