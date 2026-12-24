"""sumber.txt (OpenITI 0926ZakariyyaAnsari.LubbUsul.ShamAY0037544) -> src.json [{h, p}]. Dari akar repo: python3 tools/kitab/lubb/urai.py"""
import json, re
D = "tools/kitab/lubb/"
t = open(D + "sumber.txt", encoding="utf-8").read().split("#META#Header#End#")[1]
P = []
for l in t.split("\n"):
    l = l.strip()
    if not l or l.startswith("######"): continue
    if l.startswith("~~"): P[-1] += " " + l[2:]
    elif l.startswith("# "): P.append(l[2:])
    else: P.append(l.lstrip("# "))
P = [re.sub(r"\s+", " ", re.sub(r"PageV\d+P\d+|ms\d+", "", x)).strip() for x in P]
P = [x for x in P if x]
json.dump(P, open(D + "semua.json", "w"), ensure_ascii=False, indent=0)
