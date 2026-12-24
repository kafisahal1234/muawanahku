"""Rakit 'Umdatul Ahkam: jadi.json (hasil tools/kitab/tulis.py susun dari t_*.txt) -> src/kitab_umdah.js.
   urai.py: teks OpenITI (tahqiq Samir Az-Zuhairi, hanya matan penulis) -> src.json. Dari akar repo: python3 tools/kitab/umdah/rakit.py"""
import json, re
D = "tools/kitab/umdah/"
S = [("%s", "shallallahu 'alaihi wa sallam"), ("%a", "radhiyallahu 'anhu"), ("%i", "radhiyallahu 'anha"), ("%m", "radhiyallahu 'anhuma"), ("%k", "radhiyallahu 'anhum")]
Q = json.load(open("aset_quran/arab.json", encoding="utf-8"))["a"]
# kutipan yang kurung kurawalnya tidak ditutup di sumber -> teks mushaf (surah, ayat, kata awal, kata akhir)
KUTIPAN = {"والشمس": (91, 1, 0, 9), "والليل": (92, 1, 0, 9), "واقم": (20, 14, -3, None), "ان": (3, 77, 0, 8)}
def ayat(m):
    polos = re.sub(r"[^\u0621-\u064A ]", "", m.group(1)).replace("أ", "ا").replace("إ", "ا").split()[0]
    s, a, i, j = KUTIPAN[polos]
    return "(" + " ".join(Q[s - 1][a - 1].split()[i:j]) + ")"
def rapi(s):
    s = s.replace("(*)", "")
    s = re.sub(r"\{([^{}،؛.]+)", ayat, s)
    assert "{" not in s and "}" not in s, s
    return re.sub(r"\s+", " ", s).strip()
def arti(t):
    for a, b in S: t = t.replace(a, b)
    assert "%" not in t, t
    return t
KITAB = [(0, "mukadimah", "Mukadimah", "مُقَدِّمَةٌ"), (1, "thaharah", "Bersuci", "كِتَابُ الطَّهَارَةِ")]
fasal = []
for h in json.load(open(D + "jadi.json", encoding="utf-8")):
    fasal.append({"n": len(fasal), "j": h["j"], "ar": h["ar"], "isi": [{"ar": rapi(x["ar"]), "tr": arti(x["tr"])} for x in h["isi"]], "b": h["b"]})
K3 = {"mukadimah": 0, "thaharah": 1}
src = json.load(open(D + "src.json", encoding="utf-8"))
nama = {"كتاب الطهارة": ("thaharah", "Bersuci", "كِتَابُ الطَّهَارَةِ"), "كتاب الصلاة": ("shalat", "Shalat", "كِتَابُ الصَّلَاةِ"),
        "كتاب الجنائز": ("jenazah", "Jenazah", "كِتَابُ الْجَنَائِزِ"), "كتاب الزكاة": ("zakat", "Zakat", "كِتَابُ الزَّكَاةِ"),
        "كتاب الصيام": ("puasa", "Puasa", "كِتَابُ الصِّيَامِ"), "كتاب الحج": ("haji", "Haji", "كِتَابُ الْحَجِّ"),
        "كتاب البيوع": ("jual", "Jual Beli", "كِتَابُ الْبُيُوْعِ"), "كتاب النكاح": ("nikah", "Nikah", "كِتَابُ النِّكَاحِ"),
        "كتاب الطلاق": ("talak", "Talak", "كِتَابُ الطَّلَاقِ"), "كتاب اللعان": ("lian", "Li'an", "كِتَابُ اللِّعَانِ"),
        "كتاب الرضاع": ("radha", "Persusuan", "كِتَابُ الرَّضَاعِ"), "كتاب القصاص": ("qishash", "Qishash", "كِتَابُ الْقِصَاصِ"),
        "كتاب الحدود": ("hudud", "Hudud", "كِتَابُ الْحُدُوْدِ"), "كتاب الأيمان والنذور": ("sumpah", "Sumpah dan Nadzar", "كِتَابُ الْأَيْمَانِ وَالنُّذُوْرِ"),
        "كتاب الأطعمة": ("makanan", "Makanan", "كِتَابُ الْأَطْعِمَةِ"), "كتاب الأشربة": ("minuman", "Minuman", "كِتَابُ الْأَشْرِبَةِ"),
        "كتاب اللباس": ("pakaian", "Pakaian", "كِتَابُ اللِّبَاسِ"), "كتاب الجهاد": ("jihad", "Jihad", "كِتَابُ الْجِهَادِ"),
        "كتاب العتق": ("itq", "Memerdekakan Budak", "كِتَابُ الْعِتْقِ")}
bagian = []
for f in fasal:
    k = src[f.pop("b")]["k"]
    i = nama.get(k, ("mukadimah", "Mukadimah", "مُقَدِّمَةٌ") if f["n"] == 0 else None)
    assert i, (f["n"], k)
    if not bagian or bagian[-1]["id"] != i[0]: bagian.append({"id": i[0], "j": i[1], "ar": i[2], "fasal": []})
    bagian[-1]["fasal"].append(f["n"])
assert len({b["id"] for b in bagian}) == len(bagian), [b["id"] for b in bagian]
K = {"id": "umdah", "judul": "'Umdatul Ahkam", "ar": "عُمْدَةُ الْأَحْكَامِ", "satuan": "Bab", "satuanJamak": "bab", "bagian": bagian, "fasal": fasal}
open("src/kitab_umdah.js", "w", encoding="utf-8").write(
    "// 'Umdatul Ahkam — Al-Hafizh Abdul Ghani Al-Maqdisi. Teks: OpenITI (matan penulis); harakat & terjemah dengan bantuan AI.\n"
    "export const UMDAH = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bab", len(fasal), "paragraf", sum(len(f["isi"]) for f in fasal), [(b["id"], len(b["fasal"])) for b in bagian])
