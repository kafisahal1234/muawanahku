#!/usr/bin/env python3
"""Mengukur tulisan yang bertumpuk di halaman mushaf. Masukan: berkas dari test/letak_mushaf.dart.
Tiap kata digambar sendiri lalu dibandingkan titik demi titik dengan kata lain; yang dihitung hanya titik hitam yang benar-benar menimpa.
Pakai: python3 uji/tabrakan.py /tmp/letak-hp.json [lebar halaman]"""
import json, sys, collections
import numpy as np
from PIL import Image, ImageDraw, ImageFont
S = 2  # titik gambar per satuan layar
F = 'assets/huruf/lpmq.ttf'
data = json.load(open(sys.argv[1])); L = float(sys.argv[2])
huruf, bentuk = {}, {}

def topeng(t, fs, luas):
    k = (t, round(fs * 4), luas)
    if k not in bentuk:
        u = max(1, round(fs * S))
        f = huruf.setdefault(u, ImageFont.truetype(F, u, layout_engine=ImageFont.Layout.RAQM))
        w = int(f.getlength(t, direction='rtl', features=['ss01'] if luas == 1 else None)) + 4 * u
        im = Image.new('L', (w, 5 * u))
        ImageDraw.Draw(im).text((w - 2 * u, 3 * u), t, fill=255, font=f, direction='rtl', features=['ss01'] if luas == 1 else None, anchor='rs')
        im = im.resize((w, round(5 * u * 1.12)))
        a = np.asarray(im) > 150
        ys, xs = np.where(a)
        # letak terhadap tepi kanan kata dan garis dasar
        bentuk[k] = (a[ys.min():ys.max() + 1, xs.min():xs.max() + 1], xs.min() - (w - 2 * u), ys.min() - round(3 * u * 1.12)) if len(ys) else None
        if len(bentuk) > 6000: bentuk.clear(); return topeng(t, fs, luas)
    return bentuk[k]

sebaris, antar, contoh = collections.Counter(), collections.Counter(), []
for p, baris in data.items():
    H = int((max(b['n'] for b in baris) + 3) * baris[0]['tb'] * S); W = int((L + 60) * S)
    kanvas = np.zeros((H, W), np.int32); isi = [None]
    for b in baris:
        dasar = int(((b['n'] + 1.5) * b['tb']) * S)
        for x, w, t, luas in b['k']:
            if t: m = topeng(t, b['fs'] * (.74 if luas == 2 else 1), luas)  # 2 = tanda waqaf, ditulis lebih kecil
            else:  # nomor ayat: lingkaran di tengah tempatnya
                r = int(w * .43 * S); y, z = np.ogrid[-r:r + 1, -r:r + 1]; m = (y * y + z * z <= r * r, -int(w * S / 2) - r, -int(b['fs'] * .3 * S) - r)
            if m is None: continue
            a, dx, dy = m
            x0 = int((L + 30 - x) * S) + dx; y0 = dasar + dy
            bagian = kanvas[y0:y0 + a.shape[0], x0:x0 + a.shape[1]]
            if bagian.shape != a.shape: contoh.append((p, b['n'], 'keluar', t, 0)); continue
            isi.append((b['n'], t)); no = len(isi) - 1
            for q, j in zip(*np.unique(bagian[a], return_counts=True)):
                if q and j >= 4:
                    (sebaris if isi[q][0] == b['n'] else antar)[p] += 1
                    contoh.append((p, b['n'], isi[q][1], t, int(j)))
            bagian[a] = no
print('halaman', len(data), '| kata sebaris bertumpuk', sum(sebaris.values()), 'di', len(sebaris), 'halaman | antarbaris', sum(antar.values()), 'di', len(antar), 'halaman')
for c in sorted(contoh, key=lambda c: -c[4])[:int(sys.argv[3]) if len(sys.argv) > 3 else 12]: print(c)
