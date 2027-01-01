#!/usr/bin/env python3
"""Membuat aset_wilayah/wilayah.json: titik tengah 7.230 kecamatan untuk nama tempat, zona waktu, dan ketinggian jadwal sholat.
Sumber: paket npm "geografis" 1.3.2 (lisensi MIT, github.com/drizki/geografis), kode wilayah Permendagri.
Jalankan: npm pack geografis@1.3.2 && tar xzf geografis-1.3.2.tgz && python3 tools/wilayah/buat.py package/data/json/data.json
Salin hasilnya juga ke flutter_app/assets/wilayah.json (cabang aplikasi HP).
Bentuk: [[kabupaten/kota, zona, [[kecamatan, lintang×1000, bujur×1000, tinggi], …]], …]"""
import collections, json, statistics, sys
WITA = {"51", "52", "53", "63", "64", "65", "71", "72", "73", "74", "75", "76"}; WIT = {"81", "82", "91", "92", "93", "94", "95", "96", "97"}
d = json.load(open(sys.argv[1])); g = collections.defaultdict(list)
for x in d if isinstance(d, list) else d.values(): g[x["code"][:8]].append(x)
med = lambda v, k: statistics.median([x[k] for x in v if x[k] is not None] or [30])
kab = collections.OrderedDict()
for k in sorted(g):
    v = g[k]; nama = v[0]["city"].replace("Kota Administrasi ", "").replace("Kabupaten Administrasi ", "Kab. ").replace("Kabupaten ", "Kab. ")
    z = 8 if k[:2] in WITA else 9 if k[:2] in WIT else 7
    kab.setdefault(k[:5], [nama, z, []])[2].append([v[0]["district"], round(med(v, "latitude") * 1000), round(med(v, "longitude") * 1000), max(0, round(med(v, "elevation")))])
open("aset_wilayah/wilayah.json", "w").write(json.dumps(list(kab.values()), ensure_ascii=False, separators=(",", ":")))
print(len(kab), "kabupaten/kota,", sum(len(x[2]) for x in kab.values()), "kecamatan")
