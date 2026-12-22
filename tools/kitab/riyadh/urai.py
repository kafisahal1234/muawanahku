# Urai Riyadhus Shalihin (OpenITI Shamela0002348-ara5) → bab: pengantar (ayat) + hadits (paragraf).
# python3 tools/kitab/riyadh/urai.py <berkas> <bab awal> <bab akhir>   → src.json (folder ini)
import sys, re, json, os
src, b0, b1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
L = open(src, encoding="utf-8").read().split("\n")
bab, cur, unit, par, kitab = [], None, None, None, ""
def tutup():
    global par
    if par is not None and unit is not None:
        t = par
        t = re.sub(r"PageV\d+P\d+", " ", t); t = re.sub(r"\bms\d+\b", " ", t)
        t = re.sub("[\u200b-\u200f\u2060\ufeff]", "", t); t = re.sub(r"</?span[^>]*>", " ", t); t = re.sub(r"\(\d+\)", " ", t)              # nomor catatan kaki penyunting
        t = re.sub("(فتح|ضم|كسر|إسكان|سكون) ألفا(?![\\u0600-\\u06ff])", r"\1 الفاء", t); t = re.sub("(فتح|ضم|كسر|إسكان|سكون) إلها(?![\u0600-\u06ff])", r"\1 الهاء", t)   # salah ketik korpus
        t = re.sub(r"\s+", " ", t).strip()
        if t: unit["p"].append(t)
    par = None
for l in L:
    l = re.sub(r"^### ([$|]) (\d+) ms\d+ - ", r"### \1 \2 - ", l)
    if "مقدمة المؤلف" in l and l.startswith("### ") and b0 == 0:
        tutup(); cur = {"no": 0, "kitab": "", "h": "مقدمة المؤلف", "intro": {"p": []}, "hadits": []}; bab.append(cur); unit = cur["intro"]; continue
    m = re.match(r"### (?:\| \(\d+\)|\$ \d+) - (كتاب .*)", l)
    if m: tutup(); kitab = re.sub(r"\(\d+\)|\bms\d+\b", "", m.group(1)).strip(); unit = None; continue
    m = re.match(r"### \$ (\d+) - (.*)", l)
    if m:
        tutup()
        n = int(m.group(1))
        if n == 227 and bab and bab[-1]["no"] == 276: n = 277      # salah nomor di korpus
        if n > b1: break
        if n >= b0:
            cur = {"no": n, "kitab": kitab, "h": re.sub(r"\(\d+\)|\bms\d+\b", "", m.group(2)).strip(), "intro": {"p": []}, "hadits": []}; bab.append(cur); unit = cur["intro"]
        else: cur = unit = None
        continue
    if cur is None: continue
    m = re.match(r"### \| (\d+) - ", l)
    if m:
        tutup(); unit = {"no": int(m.group(1)), "p": []}; cur["hadits"].append(unit); continue
    if re.match(r"### \| \[ص: \d+\]", l): continue       # halaman cetakan: kalimat bersambung
    m = re.match(r"### \| (.*)", l)                       # potongan kalimat yang tersimpan sebagai "judul" di korpus
    if m: par = (par or "") + " " + m.group(1); continue
    if l.startswith("### "): tutup(); continue
    if l.startswith("# "):
        if par is not None and l.startswith("# PageV"): continue
        if par is not None and not re.search(r"[.!؟:»)\]]\s*(\(\d+\))?\s*(PageV\d+P\d+)?\s*$", par): par += " " + l[2:]; continue
        tutup(); par = l[2:]; continue
    if l.startswith("~~"): par = (par or "") + " " + l[2:]
tutup()
# judul yang di teks sumber terpotong ke paragraf pertama
for b in bab:
    p = b["intro"]["p"]
    if b["no"] == 70 and " اعلم أن" in p[0]: a, c = p[0].split(" اعلم أن", 1); b["h"] += " " + a; p[0] = "اعلم أن" + c
    elif b["no"] in (109, 165, 168, 207, 305, 328): b["h"] += " " + p.pop(0).rstrip(" .")
json.dump(bab, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "src.json"), "w"), ensure_ascii=False, indent=0)
for b in bab:
    print(b["no"], b["h"][:40], "intro", len(b["intro"]["p"]), "hadits", len(b["hadits"]), b["hadits"][0]["no"] if b["hadits"] else "-", b["hadits"][-1]["no"] if b["hadits"] else "-",
          sum(len(re.findall(r"[\u0600-\u06FF]+", p)) for u in [b["intro"]] + b["hadits"] for p in u["p"]))
