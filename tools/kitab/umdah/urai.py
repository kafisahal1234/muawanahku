"""Urai 'Umdatul Ahkam (OpenITI 0600CabdGhaniMaqdisi.CumdatAhkam.Sham19Y0017103-ara1) -> src.json.
   Catatan kaki & pengantar penyunting dibuang; yang diambil hanya matan penulis.
   python3 tools/kitab/umdah/urai.py <berkas OpenITI>"""
import sys, re, json, os
L = open(sys.argv[1], encoding="utf-8").read().split("\n")
a = next(i for i, l in enumerate(L) if l.startswith("# قال الإمام السعيد"))
bab, kaki, kitab = [{"h": "مقدمة المؤلف", "k": "", "p": []}], False, ""
for l in L[a:]:
    if l.startswith("(¬"): kaki = True
    if l.startswith("PageV"): kaki = False; continue
    if kaki or not l.strip(): continue
    l = re.sub(r"PageV\d+P\d+(\s+#)?|\bms\d+\b", " ", l)
    m = re.match(r"### (\|+) (?:AUTO |CHECK )?(.*)", l)
    if m:
        j = re.sub(r"^\d+ - ", "", " ".join(m.group(2).split()))
        if len(m.group(1)) == 1: kitab = j
        if bab[-1]["p"] == [] and bab[-1]["k"] == kitab: bab.pop()
        bab.append({"h": j, "k": kitab, "p": []}); continue
    if l.startswith("~~"): bab[-1]["p"][-1] += " " + l[2:]
    elif l.startswith("#"): bab[-1]["p"].append(l[1:])
    else: bab[-1]["p"][-1] += " " + l
def bersih(t):
    t = re.sub(r"\{[^{}]*\}", lambda m: re.sub(r"\s*\(\d+\)", "", m.group(0)), t)     # nomor ayat di dalam kutipan
    t = re.sub(r"\(¬\d+\)", "", t).replace(",", "،").replace(";", "؛").replace("?", "؟").replace("رسول الله - صلى", "رسول الله - صلى")
    return re.sub(r"\s+([،.؛:؟!\"])(?=\s|$)", r"\1", " ".join(t.split()))
for b in bab: b["p"] = [x for x in (bersih(p) for p in b["p"]) if x]
bab = [b for b in bab if b["p"]]
json.dump(bab, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "src.json"), "w"), ensure_ascii=False, indent=0)
no = [int(m.group(1)) for b in bab for p in b["p"] if (m := re.match(r"(\d+) - ", p))]
print("bab", len(bab), "paragraf", sum(len(b["p"]) for b in bab), "hadits", len(no), "hilang", sorted(set(range(1, max(no) + 1)) - set(no)), "kata", sum(len(p.split()) for b in bab for p in b["p"]))
for i, b in enumerate(bab): print(i, b["k"], "|", b["h"], len(b["p"]), end="; ")
