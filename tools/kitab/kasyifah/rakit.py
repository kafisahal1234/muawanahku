# Rakit Kasyifatus Saja → src/kitab_kasyifah.js   — python3 tools/kitab/kasyifah/rakit.py [folder OCR]
# k*.json: ["#", bagian, nomor fasal Safinah, judul, judul Arab, halaman PDF cetakan] = halaman baru · [arab, terjemah] · ["~", s1, s2, terjemah] = syair.
# Teks dibaca langsung dari gambar cetakan Mesir 1298 H (berkas fq-kasyifah). Folder OCR (p-NNN.txt) hanya untuk memeriksa ada baris yang terlewat.
import json, re, sys, os, difflib, glob
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, "../riyadh"))
from ayat import Q, bersih, sk
baris = [r for f in sorted(glob.glob(os.path.join(D, "k*.json"))) for r in json.load(open(f))]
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
    if best[0] < 0.93: lemah += 1; print("AYAT LEMAH", m.group(1), round(best[0], 2), m.group(2), "→", " ".join(ws[best[1]:best[2]]))
    return "(" + " ".join(ws[best[1]:best[2]]) + ")"
isi = lambda t: re.sub(r"\{([\d:\-]+)\|([^}]*)\}", mushaf, t)
fasal, semua = [], []
for r in baris:
    if r[0] == "#": fasal.append({"n": len(fasal), "b": r[1], "f": r[2], "j": r[3], "ar": r[4], "ks": r[5], "isi": []}); continue
    if r[0] == "~": semua += polos(r[1]) + polos(r[2]); fasal[-1]["isi"].append({"s": [r[1], r[2]], "tr": r[3]})
    else: semua += polos(r[0]); fasal[-1]["isi"].append({"ar": isi(r[0]), "tr": r[1]})
if len(sys.argv) > 1:  # periksa baris terlewat: tiap baris OCR yang cukup panjang harus punya padanan di teks
    ja = "".join(semua); hal = sorted({f["ks"] for f in fasal}); lewat = 0
    for p in range(8, max(hal) + 1):
        if p in (11, 12): continue  # halaman ganda (= 13, 14)
        t = open(os.path.join(sys.argv[1], f"p-{p:03d}.txt")).read().split("\n")
        for l in t:
            w = "".join(polos(l))
            if len(w) < 34: continue
            sm = difflib.SequenceMatcher(None, w, ja, autojunk=False); best = max(sm.get_matching_blocks(), key=lambda b: b.size)
            a0 = max(0, best.b - best.a - 6); r = difflib.SequenceMatcher(None, w, ja[a0:a0 + len(w) + 12], autojunk=False).ratio()
            if r < 0.6: lewat += 1; print("PERIKSA", p, round(r, 2), l[:110])
    print("baris OCR perlu diperiksa:", lewat)
print("paragraf", len([r for r in baris if r[0] != "#"]), "halaman", len(fasal), "kata", len(semua), "ayat lemah", lemah)
BAG = [("buka", "Pembukaan", "الْمُقَدِّمَةُ"), ("dasar", "Dasar agama", "أُصُوْلُ الدِّيْنِ")]
d = {"id": "kasyifah", "judul": "Kasyifatus Saja", "ar": "كَاشِفَةُ السَّجَا", "satuan": "Halaman", "bagian": [{"id": i, "j": j, "ar": a, "fasal": [f["n"] for f in fasal if f["b"] == i]} for i, j, a in BAG],
     "fasal": [{k: v for k, v in f.items() if k != "b"} for f in fasal]}
OUT = os.path.join(D, "../../../src/kitab_kasyifah.js")
open(OUT, "w", encoding="utf-8").write("""// Kasyifatus Saja syarh Safinatun Naja — Syaikh Muhammad Nawawi Al-Bantani (w. 1314 H).
// Teks dibaca dari gambar cetakan Mesir 1298 H (berkas fq-kasyifah di menu Fiqih & Kitab); ayat dari Mushaf Standar Indonesia (Kemenag). Matan Safinah di dalam kurung.
// Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz. Dibangun: python3 tools/kitab/kasyifah/rakit.py
export const KASYIFAH = """ + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("ukuran", os.path.getsize(OUT) // 1024, "KB")
