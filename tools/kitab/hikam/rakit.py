# jadi.json + betul.txt + penutup.txt → src/kitab_hikam.js.  python3 tools/kitab/hikam/rakit.py
import json, re, unicodedata as U, os
D = os.path.dirname(os.path.abspath(__file__)); N = lambda s: U.normalize("NFC", s)
H = json.load(open(D + "/jadi.json"))
for l in open(D + "/betul.txt", encoding="utf8"):
    if not l.strip(): continue
    k, a, b = l.rstrip("\n").split("\t"); i = int(k.split(".")[0])          # dicari per halaman, semua kemunculan
    kena = [x for x in H[i]["isi"] if N(a) in N(x["ar"])]
    if not kena: print("TIDAK KETEMU", k, a)
    for x in kena: x["ar"] = N(x["ar"]).replace(N(a), N(b))
del H[19]["isi"][7]                                   # hikmah yang tercatat dua kali di teks sumber
ar_num = lambda n: str(n).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))
fasal, n = [], 0
for h in H:
    isi = []
    for x in h["isi"]:
        n += 1; isi.append({"ar": "(%s) %s" % (ar_num(n), N(x["ar"])), "tr": "%d. %s" % (n, x["tr"])})
    a, b = n - len(isi) + 1, n
    fasal.append({"j": "Hikmah %d–%d" % (a, b), "ar": "الْحِكَمُ مِنْ %s إِلَى %s" % (ar_num(a), ar_num(b)), "isi": isi})
tutup = []
for l in open(D + "/penutup.txt", encoding="utf8"):
    l = l.strip()
    if not l: continue
    if l.startswith("# "):
        j, a = [y.strip() for y in l[2:].split("|")]; tutup.append({"j": j, "ar": N(a), "isi": []}); menunggu = None
    elif menunggu is None: menunggu = N(l)
    else: tutup[-1]["isi"].append({"ar": menunggu, "tr": l}); menunggu = None
    if l.startswith("# "): menunggu = None
assert all(t["isi"] for t in tutup)
fasal += tutup
for i, f in enumerate(fasal): f["n"] = i
bagian = [{"id": "hikmah", "j": "Hikmah", "ar": "الْحِكَمُ", "fasal": [f["n"] for f in fasal[:len(H)]]}, {"id": "penutup", "j": "Surat dan Munajat", "ar": "الرِّسَالَةُ وَالْمُنَاجَاةُ", "fasal": [f["n"] for f in fasal[len(H):]]}]
K = {"id": "hikam", "judul": "Al-Hikam", "ar": "الْحِكَمُ الْعَطَائِيَّةُ", "satuan": "bagian", "satuanJamak": "bagian", "bagian": bagian, "fasal": [{k: f[k] for k in ("n", "j", "ar", "isi")} for f in fasal]}
open(D + "/../../../src/kitab_hikam.js", "w", encoding="utf8").write("// Al-Hikam Ibnu 'Atha'illah (dibuat tools/kitab/hikam/rakit.py; jangan disunting langsung)\nexport const HIKAM = " + json.dumps(K, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("halaman", len(fasal), "hikmah", n, "paragraf penutup", sum(len(t["isi"]) for t in tutup))
