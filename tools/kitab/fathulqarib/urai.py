# Urai teks Fathul Qarib (OpenITI Shamela 35120) jadi bagian per fasal → paragraf.
# python3 tools/kitab/fathulqarib/urai.py <berkas OpenITI> <baris awal> <baris akhir> > /tmp/fq_urai.json
import sys, re, json
src, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
L = open(src, encoding="utf-8").read().split("\n")[a - 1:b]
secs, cur, par, hal = [], None, None, False
def tutup():
    global par
    if par is not None and cur is not None:
        t = re.sub(r"\s+", " ", par).strip()
        if t: cur["p"].append(t)
    par = None
for l in L:
    if "PageV" in l:
        hal = True; continue
    l = re.sub(r"\bms\d+\b", " ", l)
    if l.startswith("### |"):
        hal = False; tutup(); cur = {"h": l[5:].replace("•", "").strip(), "p": []}; secs.append(cur); continue
    if l.startswith("# "):
        # pindah halaman cetakan di tengah kalimat → sambung ke paragraf sebelumnya
        if hal and par is not None and not re.search(r"[.!؟]\s*$", par):
            par += " " + l[2:]; hal = False; continue
        hal = False; tutup(); par = l[2:]; continue
    if l.startswith("~~"):
        par = (par or "") + " " + l[2:]; continue
tutup()
for i, s in enumerate(secs):
    for j, p in enumerate(s["p"]):
        p = re.sub(r"^\{فصل\}\s*", "", p)
        s["p"][j] = p
json.dump(secs, open("/tmp/fq_urai.json", "w"), ensure_ascii=False, indent=0)
for i, s in enumerate(secs):
    print(i, s["h"], len(s["p"]), sum(len(re.findall(r"[\u0600-\u06FF]+", p)) for p in s["p"]), file=sys.stderr)
