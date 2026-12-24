"""Rakit Bidayatul Hidayah: jadi.json (hasil tools/kitab/tulis.py susun dari t_*.txt) -> src/kitab_hidayah.js.
   urai.py: teks OpenITI (Shamela 12718) -> src.json. Dari akar repo: python3 tools/kitab/bidayah_hidayah/rakit.py"""
import json, re
D = "tools/kitab/bidayah_hidayah/"
def kurung(s):
    """kurung yang tidak berpasangan di teks sumber dibuang agar tulisan sesudahnya tidak ikut ditebalkan"""
    buka, buang = [], set()
    for i, c in enumerate(s):
        if c == "(": buka.append(i)
        elif c == ")": buka.pop() if buka else buang.add(i)
    buang |= set(buka)
    return "".join(c for i, c in enumerate(s) if i not in buang)
def rapi(s):
    s = re.sub(r"\s*…", "", s).replace("؟؟؟", "؟").replace("مَالنَّعْلُ", "مَا النَّعْلُ")
    return kurung(re.sub(r"\s+", " ", s).strip())
fasal = []
for h in json.load(open(D + "jadi.json", encoding="utf-8")):
    isi = []
    for x in h["isi"]:
        ar, tr = rapi(x["ar"]), x["tr"]
        if isi and isi[-1]["tr"] == tr: continue          # paragraf tertulis dua kali di sumber
        if any(p["ar"] == ar and p["tr"] == tr for p in isi): continue   # sekelompok paragraf tersusun dua kali
        isi.append({"ar": ar, "tr": tr})
    fasal.append({"n": len(fasal), "j": h["j"], "ar": h["ar"], "isi": isi, "b": h["b"]})
a, c = [next(f["n"] for f in fasal if f["b"] == b) for b in (17, 38)]
for f in fasal: del f["b"]
bagian = [("mukadimah", "Mukadimah", "الْمُقَدِّمَةُ", range(0, 1)), ("taat", "Bagian Pertama: Ketaatan", "الْقِسْمُ الْأَوَّلُ: فِي الطَّاعَاتِ", range(1, a)),
          ("maksiat", "Bagian Kedua: Menjauhi Maksiat", "الْقِسْمُ الثَّانِيْ: فِي اجْتِنَابِ الْمَعَاصِيْ", range(a, c)), ("gaul", "Bagian Ketiga: Adab Pergaulan", "الْقِسْمُ الثَّالِثُ: فِيْ آدَابِ الصُّحْبَةِ", range(c, len(fasal)))]
K = {"id": "hidayah", "judul": "Bidayatul Hidayah", "ar": "بِدَايَةُ الْهِدَايَةِ", "satuan": "Bagian", "satuanJamak": "bagian",
     "bagian": [{"id": i, "j": j, "ar": r, "fasal": list(n)} for i, j, r, n in bagian], "fasal": fasal}
open("src/kitab_hidayah.js", "w", encoding="utf-8").write(
    "// Bidayatul Hidayah — Imam Al-Ghazali. Teks: OpenITI (Shamela 12718); harakat & terjemah dengan bantuan AI.\n"
    "export const HIDAYAH = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bagian", len(fasal), "paragraf", sum(len(f["isi"]) for f in fasal), [len(x[3]) for x in bagian])
