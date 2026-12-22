# Rakit Ihya' 'Ulumiddin (bab pilihan) → src/kitab_ihya.js   — python3 tools/kitab/ihya/rakit.py
# i*.json: ["#", bagian, judul, judul Arab] = halaman baru · [arab, terjemah] = paragraf · ["~", shatr1, shatr2, terjemah] = syair.
# Kutipan ayat ditulis {s:a|teks polos} / {s:a-b|…} → diganti teks Mushaf Standar Indonesia dalam kurung (tebal di pembaca).
import json, re, sys, os, difflib, glob
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, "../riyadh"))
from ayat import Q, bersih, sk
src = json.load(open(os.path.join(D, "src.json")))
baris = [r for f in sorted(glob.glob(os.path.join(D, "i*.json"))) for r in json.load(open(f))]
KOR = {}  # perbaikan salah ketik sumber: kata sumber → kata yang ditulis
if os.path.exists(os.path.join(D, "koreksi.txt")):
    for l in open(os.path.join(D, "koreksi.txt")):
        if "→" in l: a, b = l.split("#")[0].split("→"); KOR[a.strip()] = b.strip()
def polos(t):
    t = re.sub(r"\{[\d:\-]+\|([^}]*)\}", r"\1", t)
    t = re.sub("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]", "", t)
    t = re.sub("[أإآٱ]", "ا", t).replace("ؤ", "و"); t = re.sub("[ئى]", "ي", t).replace("ء", "").replace("ة", "ه")
    return re.sub("[^\u0621-\u064A ]", " ", t).split()
lemah = 0
def mushaf(m):
    global lemah
    s, a = m.group(1).split(":"); a = [int(x) for x in a.split("-")]; f = "".join(sk(x) for x in m.group(2).split()); n = len(m.group(2).split())
    ws = [w for y in range(a[0], a[-1] + 1) for w in (bersih(x) for x in Q[int(s) - 1][y - 1].split()) if w and sk(w)]; best = (0, 0, 0)
    for i in range(len(ws)):
        for j in range(i + max(1, n - 3), min(len(ws), i + n + 3) + 1):
            r = difflib.SequenceMatcher(None, f, "".join(sk(x) for x in ws[i:j])).ratio()
            if r > best[0]: best = (r, i, j)
    if best[0] < 0.93: lemah += 1; print("AYAT LEMAH", m.group(1), round(best[0], 2), m.group(2))
    return "(" + " ".join(ws[best[1]:best[2]]) + ")"
isi = lambda t: re.sub(r"\{([\d:\-]+)\|([^}]*)\}", mushaf, t)
fasal, tulis, bg = [], {k: [] for k in src}, ""
for r in baris:
    if r[0] == "#": bg = r[1]; fasal.append({"n": len(fasal), "b": bg, "j": r[2], "ar": r[3], "isi": []}); continue
    if r[0] == "~": tulis[bg] += polos(r[1]) + polos(r[2]); fasal[-1]["isi"].append({"s": [r[1], r[2]], "tr": r[3]})
    else: tulis[bg] += polos(r[0]); fasal[-1]["isi"].append({"ar": isi(r[0]), "tr": r[1]})
beda = 0
for k in src:
    A = polos(src[k]); B = tulis[k]; ja, jb = "".join(A), "".join(B)
    if ja == jb: continue
    for t, i, j, x, y in difflib.SequenceMatcher(None, A, B, autojunk=False).get_opcodes():
        if t == "equal" or "".join(A[i:j]) == "".join(B[x:y]) or KOR.get(" ".join(A[i:j])) == " ".join(B[x:y]): continue
        beda += 1; print("BEDA", k, "| sumber:", " ".join(A[max(0, i - 2):j + 2]), "| tulis:", " ".join(B[max(0, x - 2):y + 2]))
print("paragraf", len([r for r in baris if r[0] != "#"]), "halaman", len(fasal), "beda", beda, "ayat lemah", lemah)
BAG = [("murid", "Adab penuntut ilmu", "آدَابُ الْمُتَعَلِّمِ"), ("guru", "Adab guru", "آدَابُ الْمُعَلِّمِ")]
d = {"id": "ihya", "judul": "Ihya' Ulumiddin", "ar": "إِحْيَاءُ عُلُوْمِ الدِّيْنِ", "satuan": "Halaman", "bagian": [{"id": i, "j": j, "ar": a, "fasal": [f["n"] for f in fasal if f["b"] == i]} for i, j, a in BAG],
     "fasal": [{k: v for k, v in f.items() if k != "b"} for f in fasal]}
OUT = os.path.join(D, "../../../src/kitab_ihya.js")
open(OUT, "w", encoding="utf-8").write("""// Ihya' 'Ulumiddin — Imam Al-Ghazali (w. 505 H). Kitab al-'Ilm, bab 5: adab penuntut ilmu dan adab guru.
// Teks: korpus OpenITI (0505Ghazali.IhyaCulumDin.Shamela0009472-ara1); derajat hadits dari takhrij Al-'Iraqi dalam cetakan yang sama; ayat dari Mushaf Standar Indonesia (Kemenag).
// Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz. Dibangun: python3 tools/kitab/ihya/rakit.py
export const IHYA = """ + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("ukuran", os.path.getsize(OUT) // 1024, "KB")
