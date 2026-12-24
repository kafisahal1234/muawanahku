# Al-Hikam: 264 hikmah dari OpenITI IAC00126BK1 (10 per halaman). python3 tools/kitab/hikam/urai.py <berkas> > src.json
import re, json, sys
s = open(sys.argv[1], encoding="utf8").read().split("#META#Header#End#")[1]
s = re.sub(r"\n~~", " ", s)
P = [re.sub(r"\s+", " ", re.sub(r"ms\d+|PageV\d+P\d+", " ", l[2:])).strip() for l in s.split("\n") if l.startswith("# ")]
assert len(P) == 264
# tanda kurung ayat yang terbalik/hilang di sumber, dan titik akhir agar tiap hikmah tetap satu paragraf
for a, b in (("في الصدور.", "في الصدور)."), ("من الله إليك ) قل", "من الله إليك (قل"), ("استدراجا لك )", "استدراجا لك ("), ("يعلمون(.", "يعلمون)."), ("بمحبته، )", "بمحبته، ("), ("محظورا(.", "محظورا).")):
    P = [p.replace(a, b) for p in P]
P = [p if re.search(r"[.؟!}»)]$", p.strip()) else p.strip() + "." for p in P]
json.dump([{"h": "%d-%d" % (i + 1, min(i + 10, 264)), "p": P[i:i + 10]} for i in range(0, 264, 10)], sys.stdout, ensure_ascii=False, indent=0)
