# Menyusun daftar wilayah untuk formulir pendaftaran: src/daftar/wilayah/<kode provinsi>.json dan _.json (daftar provinsi).
# Sumber: paket npm @nusawilayah/data (MIT, data (c) cahya dsn), menurut Kepmendagri No. 300.2.2-2430 Tahun 2025.
# Memperbarui: npm pack @nusawilayah/data, ekstrak, lalu python3 tools/wilayah/susun.py <folder>/package/dist
import json, os, sys
D = sys.argv[1]; K = "src/daftar/wilayah"; os.makedirs(K, exist_ok=True)
baca = lambda p: [[x[0], " ".join(x[1].split())] for x in json.load(open(f"{D}/{p}.json"))]
def tulis(n, o): open(f"{K}/{n}.json", "w").write(json.dumps(o, ensure_ascii=False, separators=(",", ":")))
urut = lambda l: sorted(l, key=lambda x: x[1]); n = [0, 0, 0, 0]
prov = baca("provinsi"); tulis("_", [[k, v] for k, v in urut(prov)])
for k, _ in prov:
    n[0] += 1; o = []
    for kb, nb in urut(baca("kabupaten/" + k)):
        n[1] += 1; lk = []
        for kc, nc in urut(baca("kecamatan/" + kb)):
            ds = baca("desa/" + kc); n[2] += 1; n[3] += len(ds); lk.append([nc, sorted({x[1] for x in ds})])
        assert len({x[0] for x in lk}) == len(lk), kb; o.append([nb, lk])
    tulis(k, o)
j = json.load(open(f"{D}/meta.json"))["jumlah"]; assert n == [j["provinsi"], j["kabupaten"], j["kecamatan"], j["desa"]], n
print("provinsi, kabupaten/kota, kecamatan, desa/kelurahan:", n)
