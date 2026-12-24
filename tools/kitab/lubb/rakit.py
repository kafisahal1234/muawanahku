"""Rakit Lubbul Ushul: jadi.json (hasil tools/kitab/tulis.py susun dari t_*.txt) -> src/kitab_lubb.js.
   urai.py, bagi.py: teks OpenITI -> src.json. Dari akar repo: python3 tools/kitab/lubb/rakit.py"""
import json, re, unicodedata
N = lambda s: unicodedata.normalize("NFC", s)
H = "[\u064B-\u0652\u0670]"
# perbaikan harakat & salah ketik sumber sesudah disusun: (nomor paragraf, huruf tanpa harakat yang dicari, pengganti berharakat)
BETUL = [
    ("0.0", "ويسر لنا", "وَيَسَّرَ لَنَا"), ("0.0", "أودعها", "أَوْدَعَهَا"),
    ("1.0", "أو خير", "أَوْ خَيَّرَ"),
    ("6.14", "ترد لعكسه", "تَرِدُ لِعَكْسِهِ"), ("7.6", "يفرق", "يُفَرَّقُ"), ("8.1", "يتحقق", "يَتَحَقَّقْ"),
    ("8.7", "ونسخ الفحوى", "وَنَسْخُ الْفَحْوَى"), ("9.0", "ويخص", "وَيَخُصُّ"), ("9.1", "بن عمرو", "بْنِ عَمْرٍو"), ("9.1", "وأنشأ", "وَإِنْشَاءٌ"),
    ("10.1", "أشهد أنشأ", "أَشْهَدُ إِنْشَاءٌ"), ("10.1", "وأعتقت أنشأ", "وَأَعْتَقْتُ إِنْشَاءٌ"), ("10.3", "لا يقبل", "لَا يُقْبَلُ"),
    ("12.4", "وصفاء", "وَصْفًا"), ("12.4", "وصفاء", "وَصْفًا"), ("12.4", "يطلع", "يُطَّلَعُ"), ("12.4", "معارضة", "مُعَارَضَةً"),
    ("13.1", "وصفاء", "وَصْفًا"), ("13.2", "وصفاء", "وَصْفًا"), ("13.5", "وصفاء", "وَصْفًا"),
    ("14.0", "غير كف", "غَيْرَ كُفْءٍ"), ("14.1", "وكان المعترض", "وَكَأَنَّ الْمُعْتَرِضَ"),
    ("15.0", "وجدان", "وِجْدَانِ"), ("15.5", "أوعن", "أَوْ عَنِ"), ("15.5", "ونحوهما", "وَنَحْوِهِمَا"),
    ("16.2", "إن قبل", "إِنْ قُبِلَ"),
    ("17.8", "السعيد من كتب", "السَّعِيْدُ مَنْ كَتَبَ"), ("17.8", "خيره وشره", "خَيْرُهُ وَشَرُّهُ"), ("17.8", "الرزاق ما ينتفع", "الرَّزَّاقُ وَالرِّزْقُ مَا يُنْتَفَعُ"),
    ("18.1", "ولاء ثابت", "وَلَا ثَابِتٍ"), ("18.1", "بإناء", "بِأَنَا"), ("18.1", "المكان بعد مفروض", "الْمَكَانَ بُعْدٌ مَفْرُوْضٌ"),
]
def ganti(a, lama, baru):
    a = N(a); peta = [i for i, c in enumerate(a) if not re.match(H, c)]
    p = "".join(a[i] for i in peta); z = p.find(re.sub(H, "", N(lama)))
    if z < 0: return None
    k = len(re.sub(H, "", N(lama))); i = peta[z]; j = peta[z + k] if z + k < len(peta) else len(a)
    return a[:i] + N(baru) + a[j:]
D = "tools/kitab/lubb/"
h = json.load(open(D + "jadi.json", encoding="utf-8"))
assert len(h) == 19
# nomor paragraf = bagian.urutan di jadi.json (setelah paragraf sumber yang terpotong digabung), dicari di bagian itu
for kunci, lama, baru in BETUL:
    n = int(kunci.split(".")[0]); i = int(kunci.split(".")[1])
    urut = sorted(range(len(h[n]["isi"])), key=lambda q: abs(q - i))
    for q in urut:
        t = ganti(h[n]["isi"][q]["ar"], lama, baru)
        if t is not None and t != N(h[n]["isi"][q]["ar"]): h[n]["isi"][q]["ar"] = t; break
    else: print("TIDAK KENA", kunci, lama)
KEL = [("mukadimah", "Mukadimah", "الْمُقَدِّمَاتُ", [0, 1, 2, 3]),
    ("quran", "Kitab 1: Al-Qur'an", "الْكِتَابُ", [4, 5, 6, 7, 8]),
    ("sunnah", "Kitab 2: Sunnah", "السُّنَّةُ", [9, 10]),
    ("ijma", "Kitab 3: Ijma'", "الْإِجْمَاعُ", [11]),
    ("qiyas", "Kitab 4: Qiyas", "الْقِيَاسُ", [12, 13, 14]),
    ("istidlal", "Kitab 5: Istidlal", "الِاسْتِدْلَالُ", [15]),
    ("tarjih", "Kitab 6: Tarjih", "التَّعَادُلُ وَالتَّرَاجِيحُ", [16]),
    ("ijtihad", "Kitab 7: Ijtihad dan Penutup", "الِاجْتِهَادُ", [17, 18])]
fasal = [{"n": n, "j": x["j"], "ar": x["ar"], "isi": [{"ar": p["ar"], "tr": p["tr"]} for p in x["isi"]]} for n, x in enumerate(h)]
bagian = [{"id": i, "j": j, "ar": a, "fasal": f} for i, j, a, f in KEL]
K = {"id": "lubb", "judul": "Lubbul Ushul", "ar": "لُبُّ الْأُصُوْلِ", "satuan": "Bagian", "satuanJamak": "bagian", "bagian": bagian, "fasal": fasal}
open("src/kitab_lubb.js", "w", encoding="utf-8").write(
    "// Lubbul Ushul — Syekhul Islam Zakariya Al-Anshari. Teks OpenITI (Syamilah); harakat & terjemah dengan bantuan AI.\n"
    "export const LUBB = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bagian", len(fasal), "paragraf", sum(len(f["isi"]) for f in fasal))
