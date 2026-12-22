# Urai Bulughul Maram (OpenITI 0852IbnHajarCasqalani.BulughMaram.Sham19Y0017757-ara3) → src.json, bentuknya sama dengan Riyadhus Shalihin
# (dipakai alat bersama tools/kitab/riyadh/alat.py dkk. dengan KITAB_DIR=tools/kitab/bulugh).
#   python3 tools/kitab/bulugh/urai.py <berkas>   bab 0 = muqaddimah, bab 1–10 = Kitab Thaharah (dulu n 0–9)
import sys, re, json, os
D = os.path.dirname(os.path.abspath(__file__))
L = open(sys.argv[1], encoding="utf-8").read().split("\n")
a = next(i for i, l in enumerate(L) if "[مقدمة المؤلف]" in l); z = next(i for i, l in enumerate(L) if i > a and "|EDITOR|" in l)
SALIN = json.load(open(os.path.join(D, "salin.json"))) if os.path.exists(os.path.join(D, "salin.json")) else {}
bab = [{"h": "مقدمة المؤلف", "k": "", "t": []}]; kitab = ""
def tambah(h): bab.append({"h": h, "k": kitab, "t": []})
for l in L[a + 1:z]:
    l = re.sub(r"PageV\d+P\d+|\bms\d+\b", " ", l)
    if not l.strip(): continue
    m = re.match(r"### (\|+) (?:AUTO |CHECK )?(.*)", l)
    if m:
        j = re.sub(r"\s+", " ", m.group(2)).strip()
        if len(m.group(1)) == 1: kitab = j; tambah(j)
        else:
            if bab[-1]["k"] == kitab and bab[-1]["h"] == kitab and not bab[-1]["t"]: bab.pop()     # kitab yang langsung dimulai dengan bab
            tambah(j)
        continue
    bab[-1]["t"].append(re.sub(r"^(#|~~)\s?", lambda m: "\n" if m.group(1) == "#" else " ", l))
out = []; semua = []
for i, b in enumerate(bab):
    t = "".join(x if x[0] in "\n " else " " + x for x in b["t"]); t = re.sub(r"\(¬\d+\)", "", t)
    t = t.replace("#", " ").replace(",", "،").replace("?", "؟").replace(";", "؛"); t = re.sub(r"\s*\(\d\)|\s*\(238\)(?=\})", "", t)
    t = re.sub(r"\s*بسم الله الرحمن الرحيم\s*$", "", t)     # pembuka jilid kedua yang ikut di akhir hadits 781
    par = [re.sub(r"\s+", " ", x).strip() for x in t.split("\n")]; par = [x for x in par if x and x != b["h"]]
    intro, hs = [], []
    for x in par:
        # beberapa hadits dalam satu paragraf / nomor di awal paragraf
        p = re.split(r"(?:^|(?<=\s))(\d+) - ", x)
        if p[0].strip(): (hs[-1]["p"] if hs else intro).append(p[0].strip())
        for q in range(1, len(p), 2): hs.append({"no": int(p[q]), "p": [p[q + 1].strip()]})
    for h in hs: h["p"] = [" ".join(x for x in h["p"] if x)]
    hs2 = []
    for h in hs:
        akhir = hs2[-1].get("asli", hs2[-1]["no"]) if hs2 else 0
        if h["no"] < akhir: hs2[-1]["p"].append(h["p"][0]); continue                 # tambahan riwayat bernomor mundur (420 sesudah 421) = lanjutan
        if h["no"] == akhir: h = {"no": h["no"] * 10, "asli": h["no"], "lbl": f"{h['no']} (2)", "p": h["p"]}   # nomor dobel di cetakan (783, 1302, 1396)
        if hs2 and (g := re.search(r"\s*(\d+) و$", hs2[-1]["p"][0])): hs2[-1]["p"][0] = hs2[-1]["p"][0][:g.start()]; h["lbl"] = g.group(1) + "–" + str(h["no"])   # "189 و 190 -"
        hs2.append(h)
    hs = hs2; intro = [x for x in intro if x.strip(" .") != b["h"].strip(" .")]   # judul bab yang tertulis dua kali (bab 106)
    out.append({"no": i, "h": b["h"], "k": b["k"], "intro": {"p": intro}, "hadits": hs}); semua += [h.get("asli", h["no"]) for h in hs]
for b in out:
    for u in [b["intro"]] + b["hadits"]:
        for j, p in enumerate(u["p"]):
            for x, y in SALIN.items(): p = p.replace(x, y)
            u["p"][j] = p
json.dump(out, open(os.path.join(D, "src.json"), "w"), ensure_ascii=False, indent=0)
print("bab", len(out), "hadits", len(semua), "nomor hilang", sorted(set(range(1, 1569)) - set(semua)), "dobel", [x for x in set(semua) if semua.count(x) > 1])
print("urut", [x for x, y in zip(semua, semua[1:]) if y != x + 1][:20], "kata", sum(len(re.findall(r"[\u0600-\u06FF]+", p)) for b in out for u in [b["intro"]] + b["hadits"] for p in u["p"]))
if len(sys.argv) > 2:
    for b in out: print(b["no"], b["k"], "|", b["h"], "|", len(b["intro"]["p"]), "|", b["hadits"][0]["no"] if b["hadits"] else "", b["hadits"][-1]["no"] if b["hadits"] else "")
