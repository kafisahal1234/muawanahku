# Rakit At-Tibyan → src/kitab_tibyan.js (harakat & terjemah di t*.js dan t*.txt).   python3 rakit.py
# Format t*.txt:  "= id | judul bab | judul Arab" = mulai bagian · "# b.f [b.f …] | judul | judul Arab" = mulai fasal (beberapa unit
# sumber boleh digabung) · "#+ judul | judul Arab" = halaman baru, unit sumber sama · lalu blok dipisah baris kosong:
# baris Arab, baris terjemah ("~ s1 ~ s2" = syair). "…" = bagian yang sengaja tidak dimuat (dicatat di koreksi.txt).
# Kutipan ayat {s:a|potongan} diganti teks Mushaf Standar Indonesia (cara cocok() Riyadhus Shalihin), dalam kurung.
# Tiap kata dibandingkan dengan src.json; kata yang beda harus ada di teks pembanding atau tercatat di koreksi.txt.
import re, json, os, subprocess, difflib, sys, glob
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, "../riyadh"))
from ayat import cocok, bersih, sk, Q
SRC = json.load(open(os.path.join(D, "src.json")))
rows = json.loads(subprocess.check_output(["node", "-e", 'const fs=require("fs");let o=[];for(const f of process.argv.slice(1))o.push(...eval(fs.readFileSync(f,"utf8")));console.log(JSON.stringify(o))'] + sorted(glob.glob(D + "/t*.js"), key=lambda p: int(re.search(r"t(\d+)\.js", p)[1])), text=True))
H = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
def n(w):
    w = H.sub("", w); w = re.sub("[أإآٱ]", "ا", w).replace("ؤ", "و").replace("ئ", "ي").replace("ى", "ي").replace("ة", "ه").replace("ء", "")
    return w.replace("رحمان", "رحمن")
tok = lambda t: [x for x in (n(w) for w in re.findall("[\u0621-\u0652\u0670\u0671]+", t)) if x]
kb = tok(SRC["banding"]); B3 = {tuple(kb[i:i + 3]) for i in range(len(kb) - 2)}; B2 = {tuple(kb[i:i + 2]) for i in range(len(kb) - 1)}
KOR = [x.strip() for x in open(os.path.join(D, "koreksi.txt")).read().split("\n") if x.strip() and x[0] != "#"] if os.path.exists(os.path.join(D, "koreksi.txt")) else []
salah = 0
def ayat(m):
    global salah
    s, a1, a2 = int(m[1]), int(m[2]), int(m[3] or m[2]); f = m[4].strip()
    if not f: return "(" + " ".join(x for a in range(a1, a2 + 1) for x in (bersih(w) for w in Q[s - 1][a - 1].split()) if x) + ")"
    t, r = cocok(f, s, a1, a2)
    if r < 0.93: salah += 1; print("AYAT LEMAH", r, s, a1, f, "→", t)
    return "(" + t + ")"
AY = re.compile(r"\{(\d+):(\d+)(?:-(\d+))?\|([^{}]*)\}")
kel = {}
for id, ar, tr in rows:
    p = id.split("."); k = (int(p[0]), int(p[1]) if len(p) == 3 else 0)
    teks = " ".join(ar) if isinstance(ar, list) else ar
    kel.setdefault(k, []).append((id, ar, tr, teks))
sumber = {(u["b"], u["f"]): u["t"] for u in SRC["unit"]}
FASAL = json.load(open(os.path.join(D, "judul.json")))
for b in FASAL:
    for f in b["fasal"]: f["isi"] = [x for kk in f["dari"] for x in kel.get(tuple(kk), [])]
bab = k = None; JUDUL = {}
for p in sorted(glob.glob(D + "/t*.txt"), key=lambda p: int(re.search(r"t(\d+)\.txt", p)[1])):
    for blok in re.split(r"\n\s*\n", open(p).read().strip()):
        br = [x.strip() for x in blok.strip().split("\n")]; kp = [x.strip() for x in br[0].lstrip("=#+ ").split("|")]
        if br[0][0] == "=":
            bab = next((b for b in FASAL if b["id"] == kp[0]), None)
            if not bab: bab = {"id": kp[0], "j": kp[1], "ar": kp[2], "fasal": []}; FASAL.append(bab)
        elif br[0][:2] == "#+": bab["fasal"].append({"j": kp[0], "ar": kp[1], "isi": []})
        elif br[0][0] == "#":
            ks = [tuple(int(y) for y in x.split(".")) for x in kp[0].split()]; k = ks[0]
            for q in ks[1:]: sumber[k] += " فصل " + sumber.pop(q)
            bab["fasal"].append({"j": kp[1], "ar": kp[2], "isi": []}); kel[k] = []; JUDUL[k] = [x for x in tok(kp[2]) if x != "فصل"]
        else:
            if len(br) != 2: salah += 1; print("BLOK RUSAK", p, k, br[0][:60]); continue
            ar = [x.strip() for x in br[0].split("~")[1:]] if br[0][0] == "~" else br[0]
            x = (f"{k[0]}.{k[1]}.{len(kel[k])}", ar, br[1], " ".join(ar) if isinstance(ar, list) else ar)
            kel[k].append(x); bab["fasal"][-1]["isi"].append(x); rows.append(x)
for k in sumber:
    if k not in kel: print("BELUM", k)
baru = 0
for k, isi in kel.items():
    if k not in sumber: print("TANPA SUMBER", k); continue
    a = tok(re.sub(r"\{[^{}]*\}", " ", sumber[k])); c = tok(" ".join(re.sub(r"\{[^{}]*\}", " ", x[3]) for x in isi))
    j = JUDUL.get(k)
    if j and a[:len(j)] == j and c[:len(j)] != j: a = a[len(j):]   # judul fasal sudah tampil sebagai kepala halaman
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, c, autojunk=False).get_opcodes():
        if op == "equal": continue
        if "".join(a[i1:i2]) == "".join(c[j1:j2]): continue
        w = c[max(0, j1 - 1):j2 + 1]
        ok = len(w) < 2 or all(tuple(w[q:q + 3]) in B3 for q in range(len(w) - 2)) if len(w) >= 3 else tuple(w) in B2
        ket = f"{k[0]}.{k[1]} {' '.join(a[max(0, i1 - 1):i2 + 1])} → {' '.join(w)}"
        if ok or ket in KOR: continue
        baru += 1; print("BEDA", ket)
out, bag, no = [], [], 0
for b in FASAL:
    ids = []
    for f in b["fasal"]:
        isi = []
        for id, ar, tr, _ in f["isi"]:
            g = lambda t: AY.sub(ayat, t)
            isi.append({"s": [g(x) for x in ar], "tr": tr} if isinstance(ar, list) else {"ar": g(ar), "tr": tr})
        if not isi: continue
        o = {"n": no, "j": f["j"], "ar": f["ar"], "isi": isi}
        if not ids: o["kp"] = 1
        out.append(o); ids.append(no); no += 1
    if ids: bag.append({"id": b["id"], "j": b["j"], "ar": b["ar"], "fasal": ids})
d = {"id": "tibyan", "judul": "At-Tibyan fi Adabi Hamalatil Qur'an", "ar": "التِّبْيَانُ فِيْ آدَابِ حَمَلَةِ الْقُرْآنِ", "satuan": "Fasal", "satuanJamak": "fasal", "bagian": bag, "fasal": out}
head = """// At-Tibyan fi Adabi Hamalatil Qur'an — Imam An-Nawawi (w. 676 H). Lengkap: Muqaddimah dan Bab 1–10.
// Teks: korpus OpenITI (0676Nawawi.Tibyan.ShamAY0034087-ara1, dibandingkan Shamela0001969-ara1); ayat dari Mushaf Standar Indonesia (Kemenag).
// Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz. Dibangun: python3 tools/kitab/tibyan/rakit.py
export const TIBYAN = """
if "{" in "".join(x.get("ar", "") for f in out for x in f["isi"]): salah += 1; print("KURAWAL TERSISA")
p = os.path.join(D, "../../../src/kitab_tibyan.js")
open(p, "w").write(head + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(rows), "paragraf", len(out), "fasal | beda belum diperiksa", baru, "| ayat bermasalah", salah, "|", os.path.getsize(p) // 1024, "KB")
