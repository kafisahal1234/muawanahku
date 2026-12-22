# Ambil bagian Ihya' yang sudah dikerjakan dari teks OpenITI 'Ulumiddin → src.json (larik kata polos per bagian).
# python3 urai.py <0505Ghazali.IhyaCulumDin.Shamela0009472-ara1.completed> — batas baris tiap bagian di BATAS.
import sys, re, json, os
BATAS = {"muqad": (39, 151), "ilmu1": (153, 511), "ilmu2": (512, 1202), "ilmu3": (1203, 1740), "ilmu4": (1741, 2053), "murid": (2055, 2367), "guru": (2369, 2522)}
L = open(sys.argv[1], encoding="utf-8").read().split("\n")
def ambil(a, b):
    t = "\n".join(L[a - 1:b])
    t = re.sub(r"حديث قال لمعاذ حين بعثه.*?قال ذلك لعلي", " ", t, flags=re.S)  # takhrij yang terselip di matan
    t = re.sub(r"PageV\d+P\d+|ms\d+|\(\d+\)|^~~|^#+", " ", t, flags=re.M)
    return re.sub(r"\s+", " ", t.replace("...", " ").replace("{", " ").replace("}", " ")).strip()
D = os.path.dirname(os.path.abspath(__file__))
json.dump({k: ambil(a, b) for k, (a, b) in BATAS.items()}, open(os.path.join(D, "src.json"), "w"), ensure_ascii=False, indent=0)
