"""Rakit Adabud Dunya wad Din: jadi.json (hasil tools/kitab/tulis.py susun dari t_*.txt) -> src/kitab_adabdunya.js.
   urai.py, bagi.py: teks OpenITI -> src.json (mukadimah & bab 1). Bab 2 dst.: susun.py N -> babN/jadi.json. Dari akar repo: python3 tools/kitab/adab/rakit.py"""
import json, re, unicodedata
D = "tools/kitab/adab/"
h = json.load(open(D + "jadi.json", encoding="utf-8"))
assert len(h) == 10
BETUL = [('لا يصلح النفس', 'لَا يُصْلِحُ النَّفْسَ'), ('لم ينكرا قوله', 'لَمْ يُنْكِرَا قَوْلَهُ'), ('حوى الآباء', 'حَوَى الْآبَاءُ'), ('سليمان بن عبد الملك', 'سُلَيْمَانَ بْنَ عَبْدِ الْمَلِكِ'), ('أيعجب الناس', 'أَيَعْجَبُ النَّاسُ'), ('إذا أثقل الأعناق', 'إِذَا أَثْقَلَ الْأَعْنَاقَ'), ('أخبر الفرزدق بشعر', 'أَخْبَرَ الْفَرَزْدَقَ بِشِعْرِ'), ('كلام يلفق', 'كَلَامٍ يُلَفَّقُ'), ('أنس بن مالك', 'أَنَسُ بْنُ مَالِكٍ'), ('المكتسب إذا تناهي', 'الْمُكْتَسَبِ إِذَا تَنَاهَى'), ('أو خيانة', 'أَوْ خِيَانَةٍ'), ("قديما: إفراط", "قَدِيْمًا: إِفْرَاطُ"), ('وأعقل من أن يخدع', 'وَأَعْقَلَ مِنْ أَنْ يُخْدَعَ'), ('ولا يخدعني', 'وَلَا يَخْدَعُنِي'), ('ومحاورته تعر', 'وَمُحَاوَرَتُهُ تَعُرُّ'), ('ومقارنته شقاء', 'وَمُقَارَنَتُهُ شَقَاءٌ'), ('له حمار', 'لَهُ حِمَارٌ'), ("قال عبد الله بن عباس", "قَالَ عَبْدُ اللهِ بْنُ عَبَّاسٍ"), ('بعض البلغاء أفضل', 'بَعْضُ الْبُلَغَاءِ أَفْضَلُ'), ('وفيهم عبد الله بن الزبير', 'وَفِيْهِمْ عَبْدُ اللهِ بْنُ الزُّبَيْرِ'), ("عظ نفسك", "عِظْ نَفْسَكَ"), ('كل يرى', 'كُلٌّ يَرَى')]
def ganti(a, lama, baru):
    N = lambda s: unicodedata.normalize("NFC", s)
    H = "[\u064B-\u0652\u0670]"
    a = N(a); peta = [i for i, c in enumerate(a) if not re.match(H, c)]
    p = "".join(a[i] for i in peta); l = re.sub(H, "", N(lama)); z = p.find(l)
    if z < 0: return None
    i = peta[z]; j = peta[z + len(l)] if z + len(l) < len(peta) else len(a)
    return a[:i] + N(baru) + a[j:]
for lama, baru in BETUL:
    for q in [q for x in h for q in x["isi"]]:
        t = ganti(q["ar"], lama, baru)
        if t is not None: q["ar"] = t; break
    else: print("TIDAK KENA", lama)
KEL = [("mukadimah", "Mukadimah", "الْمُقَدِّمَةُ", [0]),
    ("akal", "Bab 1: Keutamaan Akal dan Celaan Hawa Nafsu", "فَضْلُ الْعَقْلِ وَذَمُّ الْهَوَى", list(range(1, 10)))]
for no, id_, j_, ar_ in [(2, "ilmu", "Bab 2: Adab Ilmu", "أَدَبُ الْعِلْمِ"), (3, "agama", "Bab 3: Adab Agama", "أَدَبُ الدِّيْنِ"), (4, "dunia", "Bab 4: Adab Dunia", "أَدَبُ الدُّنْيَا"), (5, "jiwa", "Bab 5: Adab Jiwa", "أَدَبُ النَّفْسِ")]:      # bab2 dst.: babN/jadi.json (susun.py)
    t = json.load(open(D + "bab%d/jadi.json" % no, encoding="utf-8"))
    for x in t:
        for q in x["isi"]: q["ar"] = re.sub("\\([\u06D6-\u06ED]\\s*", "(", q["ar"])     # tanda waqaf di awal kutipan
    KEL.append((id_, j_, ar_, list(range(len(h), len(h) + len(t))))); h += t
fasal = [{"n": n, "j": x["j"], "ar": x["ar"], "isi": [{"ar": p["ar"], "tr": p["tr"]} for p in x["isi"]]} for n, x in enumerate(h)]
bagian = [{"id": i, "j": j, "ar": a, "fasal": f} for i, j, a, f in KEL]
K = {"id": "adabdunya", "judul": "Adabud Dunya wad Din", "ar": "أَدَبُ الدُّنْيَا وَالدِّيْنِ", "satuan": "Bagian", "satuanJamak": "bagian", "bagian": bagian, "fasal": fasal}
open("src/kitab_adabdunya.js", "w", encoding="utf-8").write(
    "// Adabud Dunya wad Din — Imam Abul Hasan Al-Mawardi. Teks OpenITI (Syamilah); harakat & terjemah dengan bantuan AI.\n"
    "export const ADAB = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bagian", len(fasal), "paragraf", sum(len(f["isi"]) for f in fasal))
