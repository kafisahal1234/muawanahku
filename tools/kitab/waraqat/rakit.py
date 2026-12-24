"""Rakit Al-Waraqat: teks.txt -> src/kitab_waraqat.js; huruf dicocokkan dengan sumber.txt (OpenITI Shamela 6297).
   Dari akar repo: python3 tools/kitab/waraqat/rakit.py  (beda yang tercetak = sengaja diluruskan, baca satu per satu)"""
import json, re, unicodedata, difflib
D = "tools/kitab/waraqat/"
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
src = []
for l in open(D + "sumber.txt", encoding="utf-8").read().splitlines():
    if l.startswith("###") or l.startswith("#META"): continue
    src += [w for w in (rangka(t) for t in re.sub(r"PageV\S+|ms\d+", " ", l).split()) if w]
for op, a, b, c, d in difflib.SequenceMatcher(None, kita, src, autojunk=False).get_opcodes():
    if op != "equal": print(op, "kita:", " ".join(kita[a:b]), "| sumber:", " ".join(src[c:d]))
K = {"id": "waraqat", "judul": "Al-Waraqat", "ar": "الْوَرَقَاتُ فِيْ أُصُوْلِ الْفِقْهِ", "satuan": "Bagian", "satuanJamak": "bagian",
     "bagian": [{"id": "f%d" % f["n"], "j": f["j"], "ar": f["ar"], "fasal": [f["n"]]} for f in fasal], "fasal": fasal}
open("src/kitab_waraqat.js", "w", encoding="utf-8").write(
    "// Al-Waraqat — Imam Al-Haramain Al-Juwaini. Teks: OpenITI (Shamela 6297); harakat & terjemah dengan bantuan AI.\n"
    "export const WARAQAT = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bagian", len(fasal), "paragraf", sum(len(f["isi"]) for f in fasal))
