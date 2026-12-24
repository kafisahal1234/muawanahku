"""Rakit Al-Baiquniyah: bait.txt -> src/kitab_baiquniyah.js; huruf dicocokkan dengan sumber.txt (OpenITI Shamela 8567).
   Dari akar repo: python3 tools/kitab/baiquniyah/rakit.py"""
import json, re, unicodedata, difflib
D = "tools/kitab/baiquniyah/"
def rangka(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
    return re.sub("[^ء-ي]", "", s.replace("ى", "ي").replace("ة", "ه"))
fasal = []
for b in open(D + "bait.txt", encoding="utf-8").read().splitlines():
    if b.startswith("# "):
        j, ar = [x.strip() for x in b[2:].split("|")]
        fasal.append({"n": len(fasal), "j": j, "ar": ar, "isi": []})
    elif b.strip():
        a, c, tr = [x.strip() for x in b.split("|")]
        fasal[-1]["isi"].append({"s": [a, c], "tr": tr})
bait = [x for f in fasal for x in f["isi"]]
src = [re.sub(r"PageV\S+|ms\d+", "", l) for l in open(D + "sumber.txt", encoding="utf-8").read().splitlines() if l.strip()]
print(len(bait), "bait; sumber", len(src))
for i, x in enumerate(bait):
    a = rangka("".join(x["s"])); b = rangka(src[i]) if i < len(src) else ""
    if a != b and i + 1 not in (21, 29): print("BEDA", i + 1, "\n  kita  ", " ".join(x["s"]), "\n  sumber", src[i] if i < len(src) else "-")
d = {"id": "baiquniyah", "judul": "Al-Baiquniyah", "ar": "الْمَنْظُومَةُ الْبَيْقُونِيَّة", "satuan": "Bagian", "satuanJamak": "bagian",
     "bagian": [{"id": "f%d" % f["n"], "j": f["j"], "ar": f["ar"], "fasal": [f["n"]]} for f in fasal], "fasal": fasal}
open("src/kitab_baiquniyah.js", "w", encoding="utf-8").write(
    "// Al-Baiquniyah — Syaikh 'Umar (Thaha) bin Muhammad Al-Baiquni. Teks: OpenITI (Shamela 8567); harakat & terjemah dengan bantuan AI.\n"
    "export const BAIQUNIYAH = " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
