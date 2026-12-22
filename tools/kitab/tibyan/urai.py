# At-Tibyan fi Adabi Hamalatil Qur'an (Imam An-Nawawi): urai teks OpenITI → src.json
# python3 -I urai.py <folder 0676Nawawi.Tibyan>
# Dasar: ShamAY0034087-ara1. Pembanding: Shamela0001969-ara1 (sub-judul penyunting & catatan TIDAK diambil).
import re, json, sys, os
D = sys.argv[1]; SINI = os.path.dirname(os.path.abspath(__file__))
SAMPAI = {0: 99, 1: 99, 2: 99, 3: 99, 4: 99, 5: 99, 6: 11}   # bab → fasal terakhir yang sudah dikerjakan
def muat(f):
    t = open(os.path.join(D, "0676Nawawi.Tibyan." + f), encoding="utf8").read().split("#META#Header#End#")[1]
    return re.sub(r"\bms\d+\b|PageV\d+P\d+|Page\S+", "", re.sub(r"\n~~", " ", t))
A, B = muat("ShamAY0034087-ara1"), muat("Shamela0001969-ara1")
unit = []
for s in re.split(r"\n### \|+ ?", A)[1:]:
    isi = re.sub(r"\s+", " ", " ".join(x.lstrip("# ") for x in s.split("\n")[1:])).strip()
    if isi: unit.append(isi)
out = []
for i, t in enumerate(unit):
    for k, f in enumerate(re.split(r"(?:^| )فصل ", t)):
        if i in SAMPAI and k <= SAMPAI[i]: out.append({"b": i, "f": k, "t": f.strip()})
B = re.sub(r"\s+", " ", re.sub(r"\[فصل\]|\[ \.\.\. \]|</?span>|[#|*]", " ", B))
json.dump({"unit": out, "banding": B}, open(os.path.join(SINI, "src.json"), "w"), ensure_ascii=False)
print(len(out), "fasal sumber")
