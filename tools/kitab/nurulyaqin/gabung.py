# Masukkan terjemah tr_*.txt ("halaman.paragraf|arti") ke aset_kitab/nurulyaqin.json sebagai kolom ke-7 tiap halaman.
# Jalankan dari akar repo, lalu python3 tools/kitab/teks/daftar.py
import json, glob
f = "aset_kitab/nurulyaqin.json"; d = json.load(open(f, encoding="utf8")); T = {}
for p in sorted(glob.glob("tools/kitab/nurulyaqin/tr_*.txt")):
    for l in open(p, encoding="utf8").read().split("\n"):
        if l.strip(): k, v = l.split("|", 1); T[tuple(map(int, k.split(".")))] = v
n = 0
for i, h in enumerate(d["hal"]):
    del h[6:]
    if any((i, j) in T for j in range(len(h[5]))):
        kurang = [j for j in range(len(h[5])) if (i, j) not in T]
        assert not kurang, f"halaman {i} belum lengkap: {kurang}"
        h.append([T[i, j] for j in range(len(h[5]))]); n += 1
json.dump(d, open(f, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print("halaman berterjemah", n, "dari", len(d["hal"]))
