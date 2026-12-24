"""sumber.txt (OpenITI 0450AbuHasanMawardi.AdabDunyaWaDin.Shamela0000765) -> semua.json: paragraf per bab (tahap demi tahap).
   Dari akar repo: python3 tools/kitab/adab/urai.py"""
import json, re
D = "tools/kitab/adab/"
L = open(D + "sumber.txt", encoding="utf-8").read().split("\n")
P = []
for l in L[39:516]:  # mukadimah + bab 1
    l = l.strip()
    if not l or l.startswith("### ") or re.match(r"# PageV\d+P\d+$", l): continue
    if l.startswith("~~"): P[-1] += " " + l[2:]
    else: P.append(l.lstrip("# "))
P = [re.sub(r"</?span[^>]*>", " ", re.sub(r"PageV\d+P\d+|ms\d+", "", x)) for x in P]
P = [re.sub(r"\s*\.\.\.\s*", " * ", re.sub(r"\s+", " ", x)).strip() for x in P]
json.dump([x for x in P if x], open(D + "semua.json", "w"), ensure_ascii=False, indent=0)
print(len(P))
