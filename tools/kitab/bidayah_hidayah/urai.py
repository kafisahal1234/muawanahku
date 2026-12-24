# Teks OpenITI Bidayatul Hidayah (Shamela 12718) → src.json [{h, p}]: python3 tools/kitab/bidayah_hidayah/urai.py <berkas>
import sys, re, json, os
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(D, ".."), os.path.join(D, "../riyadh")]
from tulis import mushaf
t = open(sys.argv[1], encoding="utf8").read().split("#META#Header#End#")[1]
t = re.sub(r"PageV\w+|ms\d+", " ", t).replace("\n~~", " ")
S = []; nunggu = []
for l in t.split("\n"):
    l = re.sub(r"\s+", " ", l).strip()
    if l.startswith("###"): nunggu.append(l.split("|", 1)[-1].strip("$ |")); continue
    l = l.lstrip("# ").strip()
    if not l: continue
    if nunggu or not S: S.append({"h": " — ".join(x for x in nunggu if x), "p": []}); nunggu = []
    def ayat(m):
        x = m.group(1); q = len(x.split()) >= 3 and mushaf(x)
        return "{" + x.strip() + "}" if q else m.group(0)
    S[-1]["p"].append(re.sub(r"\(([^()]*)\)", ayat, l))
json.dump(S, open(D + "/src.json", "w"), ensure_ascii=False)
for i, s in enumerate(S): print(i, s["h"][:60], "|", len(s["p"]), sum(len(p.split()) for p in s["p"]))
