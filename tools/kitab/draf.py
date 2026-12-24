# Draf harakat untuk kitab syarah/prosa: kata dicocokkan dengan kitab yang sudah kita harakati (riyadh/harakat.py) DAN dengan tebakan model CATT
# (persiapan model: lihat banding_harakat.py). Kata yang disepakati keduanya ±99,5% tepat; sisanya ditandai ragu dan diperiksa saat menerjemahkan.
# python3 tools/kitab/draf.py <src.json> <draf.json> <bagian awal> <bagian akhir> [folder CATT]
#   src.json = [{h: judul, p: [paragraf]}] → draf.json {"bagian.paragraf": [[kata polos, kata berharakat, 2 sepakat | 1 | 0 ragu], ...]}
import sys, os, re, json, glob
AKAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); sys.path[:0] = [os.path.join(AKAR, "tools/kitab"), os.path.join(AKAR, "tools/kitab/riyadh")]
import harakat as H, banding_harakat as B
def donor():
    if os.environ.get("DONOR"): return H.muat_donor(os.environ["DONOR"])     # folder editions hadith-api (untuk kitab hadits) + kitab kita
    W = []
    for f in sorted(glob.glob(os.path.join(AKAR, "src/kitab_*.js"))):
        for m in re.finditer(r'"((?:[^"\\]|\\.)*)"', open(f).read()):
            x = m.group(1)
            if re.search("[\u064B-\u0652]", x) and not re.search("[a-z]{3}", x):
                x = re.sub(r"\([^()]*[\u06D6-\u06ED][^()]*\)", " ، ", x)
                W += [(H.kunci(w), w.replace("\u0640", ""), H.buang(w)) for w in H.token(x)] + [("|", "", "")]
    return W
def sama(a, b):
    ak, dl = B.beda(a, b); return ak is None and not dl
def buat(P, catt):
    W = donor(); nk = 0
    if isinstance(W, tuple): W, nk = W
    idx = H.bangun(W); T = B.tebak({k: " ".join(H.token(v)) for k, v in P.items()}, catt); out = {}
    for k, v in P.items():
        ws = H.token(v); h = H.cocok(W, idx, [H.kunci(w) for w in ws], ws, nk); r = []
        for i, w in enumerate(ws):
            d, L, s, _ = h[i]; m = H.gaya(T[k][i][1]) if T[k][i][1] else ""; ada = L >= 1 and re.search("[\u064B-\u0652]", d)
            if ada and m and sama(d, m): a, st = d, 2 if L >= 2 or s >= .8 else 1
            elif ada and L >= 4 and s >= .9: a, st = d, 1
            elif m and (not ada or L < 2): a, st = m, 0
            elif ada: a, st = (d if L >= 3 and s >= .8 else m or d), 0
            else: a, st = m or w, 0
            r.append([w, a, st])
        out[k] = r
    return out
if __name__ == "__main__":
    S = json.load(open(sys.argv[1])); a, b = int(sys.argv[3]), int(sys.argv[4])
    R = buat({f"{i}.{j}": p for i in range(a, b + 1) for j, p in enumerate(S[i]["p"])}, sys.argv[5] if len(sys.argv) > 5 else "/tmp/catt")
    json.dump(R, open(sys.argv[2], "w"), ensure_ascii=False); n = [w[2] for r in R.values() for w in r]
    print("kata", len(n), "sepakat", n.count(2), "satu", n.count(1), "ragu", n.count(0))
