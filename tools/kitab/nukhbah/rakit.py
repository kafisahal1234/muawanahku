"""Rakit Nukhbatul Fikar: teks.txt -> src/kitab_nukhbah.js; huruf dicocokkan dengan sumber.txt (OpenITI Shamela 5940).
   Keterangan dalam [ ] di sumber adalah cuplikan syarah pilihan penyunting, bukan matan, jadi dibuang.
   Dari akar repo: python3 tools/kitab/nukhbah/rakit.py  (beda yang tercetak = sengaja diluruskan, baca satu per satu)"""
import json, re, unicodedata, difflib
D = "tools/kitab/nukhbah/"
def rangka(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
    return re.sub("[^ء-ي]", "", s.replace("ٱ", "ا").replace("ى", "ي").replace("ة", "ه"))
fasal, tunggu = [], None
for b in open(D + "teks.txt", encoding="utf-8").read().splitlines():
    if not b.strip(): continue
    if b.startswith("# "):
        assert tunggu is None, b
        j, ar = [x.strip() for x in b[2:].split("|")]
        fasal.append({"n": len(fasal), "j": j, "ar": ar, "isi": []})
    elif tunggu is None: tunggu = b.strip()
    else: fasal[-1]["isi"].append({"ar": tunggu, "tr": b.strip()}); tunggu = None
assert tunggu is None
kita = [w for f in fasal for x in f["isi"] for w in (rangka(t) for t in x["ar"].split()) if w]
badan = open(D + "sumber.txt", encoding="utf-8").read().split("### | مقدمة", 1)[1]
badan = "\n".join(l for l in badan.splitlines() if not l.startswith("###"))
badan = re.sub(r"PageV\S+|ms\d+|\(\d+ / \d+\)", " ", badan)
badan = re.sub(r"\[[^\]]*\]", "", badan.replace("\n~~", " "))
src = [w for w in (rangka(t) for t in badan.split()) if w]
for op, a, b, c, d in difflib.SequenceMatcher(None, kita, src, autojunk=False).get_opcodes():
    if op != "equal": print(op, "kita:", " ".join(kita[a:b]), "| sumber:", " ".join(src[c:d]))
K = {"id": "nukhbah", "judul": "Nukhbatul Fikar", "ar": "نُخْبَةُ الْفِكَرِ فِيْ مُصْطَلَحِ أَهْلِ الْأَثَرِ", "satuan": "Bagian", "satuanJamak": "bagian",
     "bagian": [{"id": "f%d" % f["n"], "j": f["j"], "ar": f["ar"], "fasal": [f["n"]]} for f in fasal], "fasal": fasal}
open("src/kitab_nukhbah.js", "w", encoding="utf-8").write(
    "// Nukhbatul Fikar — Al-Hafizh Ibnu Hajar Al-'Asqalani. Teks: OpenITI (Shamela 5940), matan saja; harakat & terjemah dengan bantuan AI.\n"
    "export const NUKHBAH = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bagian", len(fasal), "paragraf", sum(len(f["isi"]) for f in fasal))
