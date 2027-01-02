#!/usr/bin/env python3
"""Membuat aset_wilayah/wilayah.json: 7.230 kecamatan beserta titik desanya, untuk nama tempat, zona waktu, dan ketinggian jadwal sholat.
Sumber: paket npm "geografis" 1.3.2 (lisensi MIT, github.com/drizki/geografis), kode wilayah Permendagri.
Jalankan: npm pack geografis@1.3.2 && tar xzf geografis-1.3.2.tgz && python3 tools/wilayah/buat.py package/data/json/data.json
Salin hasilnya juga ke flutter_app/assets/wilayah.json (cabang aplikasi HP).
Bentuk: [[kabupaten/kota, zona, [[kecamatan, lintang×1000, bujur×1000, tinggi, [desa…]], …]], …]
Desa = pasangan selisih lintang dan bujur (×500) dari titik kecamatannya: kecamatan dicari dari desa terdekat, bukan dari titik tengah kecamatan,
karena di tepi kecamatan titik tengah tetangganya sering lebih dekat (Kesuma Jaya, Bekri dulu terbaca Bumi Ratu Nuban)."""
import collections, json, math, statistics, sys
WITA = {"51", "52", "53", "63", "64", "65", "71", "72", "73", "74", "75", "76"}; WIT = {"81", "82", "91", "92", "93", "94", "95", "96", "97"}
d = json.load(open(sys.argv[1])); g = collections.defaultdict(list)
for x in d if isinstance(d, list) else d.values(): g[x["code"][:8]].append(x)
med = lambda v, k: statistics.median([x[k] for x in v if x[k] is not None] or [30])
kab = collections.OrderedDict(); buang = 0
for k in sorted(g):
    v = g[k]; nama = v[0]["city"].replace("Kota Administrasi ", "").replace("Kabupaten Administrasi ", "Kab. ").replace("Kabupaten ", "Kab. ")
    z = 8 if k[:2] in WITA else 9 if k[:2] in WIT else 7
    a, b = round(med(v, "latitude") * 1000), round(med(v, "longitude") * 1000)
    # titik desa yang jelas salah letak (jauh sekali dari desa lain sekecamatan) tidak dipakai
    jarak = [111 * math.hypot(x["latitude"] - a / 1000, x["longitude"] - b / 1000) for x in v]; batas = max(15, 6 * statistics.median(jarak))
    titik = sorted({(round(x["latitude"] * 500 - a / 2), round(x["longitude"] * 500 - b / 2)) for x, j in zip(v, jarak) if j <= batas}); buang += sum(j > batas for j in jarak)
    kab.setdefault(k[:5], [nama, z, []])[2].append([v[0]["district"], a, b, max(0, round(med(v, "elevation"))), [n for t in titik for n in t]])
open("aset_wilayah/wilayah.json", "w").write(json.dumps(list(kab.values()), ensure_ascii=False, separators=(",", ":")))
print(len(kab), "kabupaten/kota,", sum(len(x[2]) for x in kab.values()), "kecamatan,", buang, "titik desa dibuang")
