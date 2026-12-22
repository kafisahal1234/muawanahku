# Ringkasan kitab "Teks Arab" → src/kitab_teks.js (jalankan setiap kali aset_kitab/<k>.json berubah).
# Dipakai layar info & topik fiqih, jadi daftar isi tampil tanpa mengunduh kitabnya.
# v = sidik isi berkas: alamat unduhan berubah hanya bila kitabnya berubah.
import glob, gzip, hashlib, json, os
out = {}
for f in sorted(glob.glob("aset_kitab/*.json")):
    b = open(f, "rb").read(); d = json.loads(b); hal = d["hal"]
    bagian = []
    for i, (j, ar) in enumerate(d["bagian"]):
        n = [x for x, h in enumerate(hal) if h[0] == i]
        bagian.append([j, ar, n[0], len(n)])
    out[os.path.basename(f)[:-5]] = {"v": hashlib.sha1(b).hexdigest()[:10], "mb": round(len(gzip.compress(b, 6)) / 1e6, 1), "hal": len(hal), "bagian": bagian,
        "fasal": [[h[1], x] for x, h in enumerate(hal) if h[3] == 0]}
teks = "// Dibuat tools/kitab/teks/daftar.py dari aset_kitab/*.json. Jangan diubah dengan tangan.\nexport const KITAB_TEKS = {\n"
teks += ",\n".join(f'  {k}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for k, v in out.items()) + "\n};\n"
open("src/kitab_teks.js", "w", encoding="utf8").write(teks)
print({k: (v["hal"], len(v["bagian"]), len(v["fasal"]), v["mb"]) for k, v in out.items()}, len(teks))
