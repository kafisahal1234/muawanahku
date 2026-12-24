"""Rakit Al-Futuhat Al-Madaniyyah: h*.txt (@halaman, A = Arab, T = terjemah) -> src/kitab_futuhat.js."""
import json, glob, os, re
D = os.path.dirname(os.path.abspath(__file__)) + "/"
hal = []
for f in sorted(glob.glob(D + "h*.txt")):
    for l in open(f, encoding="utf-8").read().split("\n"):
        if l.startswith("@"): hal.append({"hlm": int(l[1:]), "blok": []})
        elif l.startswith("A "): hal[-1]["blok"].append({"ar": l[2:].strip()})
        elif l.startswith("T "):
            b = hal[-1]["blok"][-1]; assert "tr" not in b; b["tr"] = l[2:].strip()
        else: assert not l.strip(), l[:60]
assert [h["hlm"] for h in hal] == [179] + list(range(181, 203))
assert all("tr" in b for h in hal for b in h["blok"])
open(D + "../../../src/kitab_futuhat.js", "w", encoding="utf-8").write(
    "// Al-Futuhat Al-Madaniyyah, Syekh Nawawi Al-Bantani. Dirakit tools/kitab/futuhat/rakit.py.\nexport const FUTUHAT = "
    + json.dumps({"hal": hal}, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(hal), "halaman", sum(len(h["blok"]) for h in hal), "paragraf")
