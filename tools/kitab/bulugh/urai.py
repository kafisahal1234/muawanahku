# Urai Bulughul Maram (OpenITI Sham19Y0017757-ara3) → hadits per bab.
# python3 tools/kitab/bulugh/urai.py <berkas> <baris awal> <baris akhir>  → src.json (di folder ini)
import sys, re, json, os
src, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
L = open(src, encoding="utf-8").read().split("\n")[a - 1:b]
bab, cur = [], None
teks = []
for l in L:
    l = re.sub(r"PageV\d+P\d+", " ", l)
    if not l.strip(): continue
    m = re.match(r"### \|+ (?:AUTO |CHECK )?(.*)", l)
    if m:
        if teks and cur is not None: cur["t"].append(" ".join(teks)); teks = []
        j = m.group(1).strip()
        if j.startswith("باب"):
            cur = {"h": j, "t": []}; bab.append(cur)
        continue
    teks.append(re.sub(r"^(#|~~)\s?", "", l))
if teks and cur is not None: cur["t"].append(" ".join(teks))
out = []
for bb in bab:
    t = " ".join(bb["t"])
    t = re.sub(r"\(¬\d+\)", "", t); t = re.sub(r"\bms\d+\b", " ", t)
    t = t.replace("#", " ")
    t = re.sub(r"\s+", " ", t)
    parts = re.split(r"(?:^|\s)(\d+) - ", " " + t)
    hs = []
    for i in range(1, len(parts), 2):
        hs.append({"no": int(parts[i]), "ar": parts[i + 1].strip()})
    out.append({"h": bb["h"], "hadits": hs})
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "src.json"), "w"), ensure_ascii=False, indent=0)
for bb in out:
    print(bb["h"], len(bb["hadits"]), bb["hadits"][0]["no"] if bb["hadits"] else "", bb["hadits"][-1]["no"] if bb["hadits"] else "", sum(len(re.findall(r"[\u0600-\u06FF]+", h["ar"])) for h in bb["hadits"]))
