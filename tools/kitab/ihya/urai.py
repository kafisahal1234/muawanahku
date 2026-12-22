# Ambil Kitab al-'Ilm bab 5 (Adab penuntut ilmu & guru) dari teks OpenITI Ihya' 'Ulumiddin → src.json (larik kata polos per bagian).
# python3 urai.py <0505Ghazali.IhyaCulumDin.Shamela0009472-ara1.completed> 2055 2367 2369 2522
import sys, re, json, os
L = open(sys.argv[1], encoding="utf-8").read().split("\n"); n = list(map(int, sys.argv[2:6]))
def ambil(a, b):
    t = "\n".join(L[a - 1:b])
    t = re.sub(r"PageV\d+P\d+|ms\d+|\(\d+\)|^~~|^#+", " ", t, flags=re.M)
    return re.sub(r"\s+", " ", t.replace("...", " ").replace("{", " ").replace("}", " ")).strip()
json.dump({"murid": ambil(n[0], n[1]), "guru": ambil(n[2], n[3])}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "src.json"), "w"), ensure_ascii=False, indent=0)
