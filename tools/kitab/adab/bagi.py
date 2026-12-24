"""semua.json (urai.py) -> src.json [{h, p}] dibagi per pokok bahasan."""
import json
D = "tools/kitab/adab/"
P = json.load(open(D + "semua.json"))
H = [(0, "Mukadimah Penulis"), (10, "Keutamaan Akal"), (20, "Akal Bawaan dan Hakikatnya"), (36, "Akal yang Diusahakan"),
     (52, "Kisah Kecerdasan dan Ketangkasan"), (78, "Jawaban Cerdas dan Batas Kecerdasan"), (108, "Orang Berakal dan Orang Dungu"),
     (128, "Mencela Hawa Nafsu"), (149, "Cara Menundukkan Hawa Nafsu"), (179, "Mengamalkan Nasihat")]
BUANG = {"وذم الهوى] [فضل العقل]"}
BETUL = {"الهوى بكره": "الهوى مكره", "مالك قد": "ما لك قد", "أو الماء أو": "أو آلما أو", "ويتأوله من الاحتمال": "ويتناوله من الاحتمال"}
out = []
for i, (a, j) in enumerate(H):
    b = H[i+1][0] if i+1 < len(H) else len(P)
    p = []
    for x in P[a:b]:
        if x in BUANG: continue
        for k, v in BETUL.items(): x = x.replace(k, v)
        p.append(x)
    out.append({"h": j, "p": p})
json.dump(out, open(D + "src.json", "w"), ensure_ascii=False, indent=0)
print(len(out), [len(x["p"]) for x in out], sum(len(y.split()) for x in out for y in x["p"]))
