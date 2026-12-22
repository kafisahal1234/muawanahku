# Cari kata yang hurufnya belum berharakat di jadi.json: python3 cek_harakat.py
import json, re, os
from collections import Counter
J = json.load(open(os.path.join(os.environ.get("KITAB_DIR") or ".", "jadi.json")))["jadi"]; c = Counter(); di = {}
M = "\u064B-\u0652\u0670"
for k, (a, t) in J.items():
    a = re.sub(r"\([^()]*[\u06D6-\u06ED\u0671\u0653\u06E4][^()]*\)", "", a)
    for w in re.findall(f"[\u0621-\u063A\u0641-\u064A{M}]+", a):
        x = re.sub(f"^((?:[وفبكل][{M}])*)ا?ل(?=[ء-ي]\u0651)", "\\1", w)          # lam syamsiyah
        x = re.sub(f"ال(?=[ء-ي]\u0651)", "", x)
        x = x.replace("الله", "").replace("لله", "")
        if re.search(f"[بتثجحخدذرزسشصضطظعغفقكلمنهءأإؤئة](?![{M}])", x) or re.search(f"[وي](?![{M}ا])", x[1:]) and not re.search(f"(?<=\u0650)ي|(?<=\u064F)و", x): c[w] += 1; di.setdefault(w, k)
print(len(c)); print(" | ".join(f"{w} {di[w]}" for w, n in c.most_common(150)))
print("tanda hubung puji:", sum("- صَ" in a for a, _ in J.values()))
