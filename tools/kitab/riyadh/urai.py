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
# kata yang terpotong & kurung ayat yang salah ketik di teks sumber
SALIN = {"«أبو» بباء مضمومة": "«أبوء» بباء مضمومة", "فأنى يستجاب لذلك؟ رواه مسلم": "فأنى يستجاب لذلك؟». رواه مسلم", "شاهن شاة": "شاهن شاه", "وائلة بن الأسقع": "واثلة بن الأسقع", "بنوإسرائيل": "بنو إسرائيل", "ياذا الجلال": "يا ذا الجلال", "وسوء ال كبر": "وسوء الكبر", "وبنبيك ال ذي أرسلت": "وبنبيك الذي أرسلت", "وما أس ررت": "وما أسررت", "ا للهم": "اللهم", "الذ ي أرسلت": "الذي أرسلت", "وله ا لثناء": "وله الثناء", "إله إ لا الله": "إله إلا الله", "علم لا ي نفع": "علم لا ينفع", "ولا قو ة": "ولا قوة", "أليم شديد? [": "أليم شديد} ["}
def salin(t):
    for a, c in SALIN.items(): t = t.replace(a, c)
    return t
for b in bab:
    for u in [b["intro"]] + b["hadits"]: u["p"] = [salin(p) for p in u["p"]]
# paragraf yang di teks sumber terputus di tengah kalimat: (nomor hadits atau "b<bab>", potongan ke-i disambung dengan sesudahnya)
SAMBUNG_P = [(962, 1), ("b169", 0), (1042, 0), (1209, 0), (1214, 1), ("b265", 1), (1285, 0), (1338, 0)]
for b in bab:
    for u in [b["intro"]] + b["hadits"]:
        for k, i in SAMBUNG_P:
            if k == (u.get("no") or "b%d" % b["no"]) and len(u["p"]) > i + 1: u["p"][i:i+2] = [u["p"][i] + " " + u["p"][i+1]]
# mulai hadits 1397 teks sumber sering memisah "رواه …" atau isi doa ke baris sendiri: disambung lagi
def sambung_doa(ps):
    out = []; peta = []
    for p in ps:
        q = out[-1] if out else ""
        if out and (re.match(r"\s*(رواه|متفق عليه)", p) or q.count("«") > q.count("»") or (q.rstrip().endswith(":") and p.lstrip().startswith("«"))): out[-1] = q.rstrip() + " " + p.lstrip()
        else: out.append(p)
        peta.append(len(out) - 1)
    return out, peta
for b in bab:
    for u in b["hadits"]:
        if u["no"] >= 1397: u["p"] = sambung_doa(u["p"])[0]
# judul yang di teks sumber terpotong ke paragraf pertama
for b in bab:
    p = b["intro"]["p"]
    if b["no"] == 70 and " اعلم أن" in p[0]: a, c = p[0].split(" اعلم أن", 1); b["h"] += " " + a; p[0] = "اعلم أن" + c
    elif b["no"] in (109, 165, 168, 207, 305, 328): b["h"] += " " + p.pop(0).rstrip(" .")
json.dump(bab, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "src.json"), "w"), ensure_ascii=False, indent=0)
for b in bab:
    print(b["no"], b["h"][:40], "intro", len(b["intro"]["p"]), "hadits", len(b["hadits"]), b["hadits"][0]["no"] if b["hadits"] else "-", b["hadits"][-1]["no"] if b["hadits"] else "-",
          sum(len(re.findall(r"[\u0600-\u06FF]+", p)) for u in [b["intro"]] + b["hadits"] for p in u["p"]))
