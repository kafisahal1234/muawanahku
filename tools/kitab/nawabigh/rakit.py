"""Rakit Nawabighul Kalim: t*.txt -> src/kitab_nawabigh.js; huruf dicocokkan dengan sumber.txt (OpenITI Shamela 21500, ekor ganda dibuang).
   Dari akar repo: python3 tools/kitab/nawabigh/rakit.py  (beda yang tercetak = salah ketik sumber yang sengaja diluruskan)
   Bentuk t*.txt: "# Judul | Arab", lalu pasangan baris Arab + terjemah. Terjemah "?" = belum diterjemahkan (maknanya perlu syarah),
   teks Arabnya dibiarkan tanpa harakat. "[?]" di akhir terjemah = sebagian maknanya belum pasti."""
import json, re, glob, unicodedata, difflib
D = "tools/kitab/nawabigh/"
BELUM = "Belum diterjemahkan: maknanya belum pasti tanpa kitab syarah."
RAGU = " (Sebagian makna ungkapan ini belum pasti tanpa kitab syarah.)"
def rangka(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
    return re.sub("[^ء-ي]", "", s.replace("ٱ", "ا").replace("ى", "ي").replace("ة", "ه"))
fasal, tunggu = [], None
for f in sorted(glob.glob(D + "t*.txt")):
    for b in open(f, encoding="utf-8").read().splitlines():
        if not b.strip(): continue
        if b.startswith("# "):
            assert tunggu is None, b
            j, ar = [x.strip() for x in b[2:].split("|")]
            fasal.append({"j": j, "ar": ar, "isi": []})
        elif tunggu is None: tunggu = b.strip()
        else: fasal[-1]["isi"].append({"ar": tunggu, "tr": b.strip()}); tunggu = None
assert tunggu is None
kita = [w for f in fasal for x in f["isi"] for w in (rangka(t) for t in x["ar"].split()) if w]
src = [w for w in (rangka(t) for t in open(D + "sumber.txt", encoding="utf-8").read().split()) if w]
for op, a, b, c, d in difflib.SequenceMatcher(None, kita, src, autojunk=False).get_opcodes():
    if op != "equal": print(op, "kita:", " ".join(kita[a:b]), "| sumber:", " ".join(src[c:d]))
# mukadimah tetap satu halaman; mutiaranya dinomori dan dibagi 25 per halaman
muka, mutiara = fasal[0], [x for f in fasal[1:] for x in f["isi"]]
belum = ragu = 0
for n, x in enumerate(mutiara, 1):
    if x["tr"] == "?": x["tr"] = BELUM; belum += 1
    elif x["tr"].endswith("[?]"): x["tr"] = x["tr"][:-3].rstrip() + RAGU; ragu += 1
    else: assert re.search("[\u064B-\u0652]", x["ar"]), ("tanpa harakat", x["ar"])
    x["tr"] = "%d. %s" % (n, x["tr"])
hasil = [muka]
for a in range(0, len(mutiara), 25):
    b = min(a + 25, len(mutiara))
    hasil.append({"j": "Mutiara %d sampai %d" % (a + 1, b), "ar": "الْكَلِمُ النَّوَابِغُ", "isi": mutiara[a:b]})
for n, f in enumerate(hasil): f["n"] = n
K = {"id": "nawabigh", "judul": "Nawabighul Kalim", "ar": "نَوَابِغُ الْكَلِمِ", "satuan": "Bagian", "satuanJamak": "bagian",
     "bagian": [{"id": "f%d" % f["n"], "j": f["j"], "ar": f["ar"], "fasal": [f["n"]]} for f in hasil],
     "fasal": [{"n": f["n"], "j": f["j"], "ar": f["ar"], "isi": f["isi"]} for f in hasil]}
open("src/kitab_nawabigh.js", "w", encoding="utf-8").write(
    "// Nawabighul Kalim — Az-Zamakhsyari. Teks: OpenITI (Shamela 21500), matan saja; harakat & terjemah dengan bantuan AI, tanpa syarah.\n"
    "export const NAWABIGH = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("bagian", len(hasil), "mutiara", len(mutiara), "belum diterjemahkan", belum, "sebagian ragu", ragu)
