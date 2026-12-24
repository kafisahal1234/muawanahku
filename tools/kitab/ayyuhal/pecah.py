"""Pecah Ayyuhal Walad menjadi halaman pendek berjudul. Isi paragraf tidak diubah; hanya pembagian halamannya.
   Sekali jalan, dari akar repo: python3 tools/kitab/ayyuhal/pecah.py"""
import json
P = "src/kitab_ayyuhal.js"
# (paragraf pertama, judul, judul Arab)
HAL = [
 (0, "Khutbah dan kisah sang murid", "خُطْبَةُ الرِّسَالَة"), (3, "Pertanyaan sang murid", "سُؤَالُ التِّلْمِيْذ"),
 (4, "Nasihat Rasulullah", "نَصِيْحَةُ رَسُوْلِ الله"), (8, "Mimpi tentang Al-Junaid", "رُؤْيَا الْجُنَيْد"),
 (10, "Ilmu tanpa amal", "عِلْمٌ بِلَا عَمَل"), (14, "Dalil wajibnya beramal", "أَدِلَّةُ الْعَمَل"),
 (18, "Amal dan rahmat Allah", "الْعَمَلُ وَالرَّحْمَة"), (22, "Niat menuntut ilmu", "النِّيَّةُ فِي طَلَبِ الْعِلْم"),
 (24, "Hiduplah sesukamu", "عِشْ مَا شِئْتَ"), (28, "Bekal menghadapi kematian", "الِاسْتِعْدَادُ لِلْمَوْت"),
 (31, "Shalat malam", "قِيَامُ اللَّيْل"), (34, "Waktu sahur", "وَقْتُ السَّحَر"),
 (39, "Makna taat dan ibadah", "الطَّاعَةُ وَالْعِبَادَة"), (43, "Yang hanya bisa dirasakan", "الْأُمُوْرُ الذَّوْقِيَّة"),
 (46, "Empat kewajiban penempuh jalan", "الْوَاجِبُ عَلَى السَّالِك"), (50, "Asy-Syibli dan satu hadits", "حِكَايَةُ الشِّبْلِي"),
 (52, "Faedah Hatim: pertama dan kedua", "الْفَائِدَةُ الْأُوْلَى وَالثَّانِيَة"), (55, "Faedah Hatim: ketiga dan keempat", "الْفَائِدَةُ الثَّالِثَةُ وَالرَّابِعَة"),
 (58, "Faedah Hatim: kelima dan keenam", "الْفَائِدَةُ الْخَامِسَةُ وَالسَّادِسَة"), (61, "Faedah Hatim: ketujuh dan kedelapan", "الْفَائِدَةُ السَّابِعَةُ وَالثَّامِنَة"),
 (64, "Guru pembimbing", "الشَّيْخُ الْمُرْشِد"), (68, "Adab kepada guru", "احْتِرَامُ الشَّيْخ"),
 (70, "Tasawuf dan ikhlas", "التَّصَوُّفُ وَالْإِخْلَاص"), (73, "Jangan tergesa bertanya", "تَرْكُ الِاسْتِعْجَال"),
 (77, "Meninggalkan perdebatan", "تَرْكُ الْمُنَاظَرَة"), (80, "Penyakit kebodohan", "مَرَضُ الْجَهْل"),
 (86, "Adab memberi nasihat", "الْوَعْظُ وَالتَّذْكِيْر"), (90, "Menjauhi penguasa dan hadiahnya", "مُجَانَبَةُ السَّلَاطِيْن"),
 (93, "Kepada Allah dan sesama", "مُعَامَلَةُ الْخَالِقِ وَالْخَلْق"), (96, "Ilmu yang memperbaiki hati", "الْعِلْمُ الْمُصْلِحُ لِلْقَلْب"),
 (100, "Mencukupkan dunia", "تَرْكُ جَمْعِ الدُّنْيَا"), (101, "Penutup dan doa", "الدُّعَاء"),
]
t = open(P, encoding="utf-8").read(); a = t.index("{"); b = t.rindex("}") + 1
d = json.loads(t[a:b]); assert len(d["fasal"]) == 10, "sudah dipecah"
isi = [x for f in d["fasal"] for x in f["isi"]]; assert len(isi) == 102
lama = []; i = 0
for f in d["fasal"]: lama.append((i, f)); i += len(f["isi"])
mulai = [h[0] for h in HAL] + [len(isi)]
d["fasal"] = [{"n": n, "j": j, "ar": ar, "isi": isi[s:mulai[n + 1]]} for n, (s, j, ar) in enumerate(HAL)]
for k, bg in enumerate(d["bagian"]):
    s = lama[k][0]; e = s + len(lama[k][1]["isi"])
    bg["fasal"] = [n for n, h in enumerate(HAL) if s <= h[0] < e]
assert [x for f in d["fasal"] for x in f["isi"]] == isi
open(P, "w", encoding="utf-8").write(t[:a] + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + t[b:])
print(len(HAL), "halaman; lama:", [len(f["isi"]) for _, f in lama], "mulai:", mulai[:-1])
