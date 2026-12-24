# Masukkan terjemah tools/kitab/teks/<k>/tr_*.txt ("halaman.paragraf|arti") ke aset_kitab/<k>.json sebagai kolom ke-7 tiap halaman (cara Nurul Yaqin).
# Halaman hanya diberi terjemah bila semua paragrafnya sudah diterjemahkan. Jalankan dari akar repo, lalu python3 tools/kitab/teks/daftar.py
# python3 tools/kitab/teks/terjemah.py <k>
import json, glob, sys
k = sys.argv[1]; f = f"aset_kitab/{k}.json"; d = json.load(open(f, encoding="utf8")); T = {}
for p in sorted(glob.glob(f"tools/kitab/teks/{k}/tr_*.txt")):
    for l in open(p, encoding="utf8").read().split("\n"):
        if l.strip(): a, v = l.split("|", 1); T[tuple(map(int, a.split(".")))] = v.strip()
n = []
for i, h in enumerate(d["hal"]):
    del h[6:]
    if any((i, j) in T for j in range(len(h[5]))):
        kurang = [j for j in range(len(h[5])) if (i, j) not in T]
        assert not kurang, f"halaman {i} belum lengkap: {kurang}"
        h.append([T[i, j] for j in range(len(h[5]))]); n.append(i)
lebih = [x for x in T if x[0] >= len(d["hal"]) or x[1] >= len(d["hal"][x[0]][5])]
assert not lebih, f"nomor paragraf tidak ada: {lebih[:5]}"
json.dump(d, open(f, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(k, "halaman berterjemah", len(n), "dari", len(d["hal"]), (n[0], n[-1]) if n else "")
