# Pola harakat yang mencurigakan di jadi.json (setelah susun): python3 cek_pola.py  → harus kosong
import json, re, os
b = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "jadi.json")))["jadi"]
POLA = [r'(?:^| )[«"]?[وف]?َ?لَأَنَّ', r' مَنْ (?:ال\S*ِ|ذٰلِكَ|بَعْدِ|أَجْلِ|غَيْرِ|قَبْلِ)', r' مِنْ (?:كَانَ|قَالَ|فَعَلَ|لَمْ) ', r' (?:عَنْ|إِلٰى|عَلٰى|مَعَ|عِنْدَ) رَسُوْلُ', r'(?:قَالَ|كَانَ) رَسُوْلَ اللهِ',
  r'(?:سَمِعْتُ|رَأَيْتُ|أَتَيْتُ|سَأَلْتُ) رَسُوْلُ', r'(?:قَالَ|كَانَ) النَّبِيِّ|(?:أَنَّ|أَتَيْتُ) النَّبِيُّ|(?:عَنِ|إِلَى|مَعَ) النَّبِيُّ', r'(?:عَنْ|وَعَنْ) \S+ بْنُ|(?:عَنْ|وَعَنْ) \S+ بْنَ', r'قَالَ: «أَنَّ ', r'(?:عَنْ|أَنَّ) عُمَرُ', r' فِيَّ (?:ال|رَسُ)']
for p in POLA:
    for k, (a, t) in b.items():
        for m in re.finditer(p, a): print(k, a[max(0, m.start()-30):m.end()+30])
for k, (a, t) in b.items():
    if t.count('"') % 2 or t.count("«") != t.count("»") or "\\" in t or "%" in t: print("PETIK", k)
