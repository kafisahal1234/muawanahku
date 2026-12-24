"""Merapikan gambar tempat gurun sesudah dibuat alur "Gambar adegan":
celah hitam di garis cakrawala ditutup warna tanah, bayangan kebiruan dijadikan cokelat.
Aman dijalankan berulang.  python3 tools/rapikan_adegan.py"""
import numpy as np
from PIL import Image

for nama in ("padang", "makkah", "madinah", "gua"):
    f = f"aset_adegan/{nama}.webp"
    a = np.asarray(Image.open(f).convert("RGB")).astype(np.int16).copy()
    H, W, _ = a.shape
    n = 0
    if nama in ("padang", "gua"):
        x0, y0, y1, gelap = (0, 376, 398, 60) if nama == "padang" else (486, 384, 408, 27)
        tanah = a[y1 + 6:y1 + 16, x0:].mean(axis=(0, 1)).astype(np.int16)
        p = a[y0:y1, x0:]
        m = p.max(axis=2) < gelap
        if m.mean() > 0.05:
            p[m] = tanah
            n += int(m.sum())
    if nama != "gua":
        p = a[int(H * 0.56):]
        m = p[..., 2] > p[..., 0] + 4
        t = p.mean(axis=2)
        p[m] = np.stack([t * 1.18, t * 1.0, t * 0.78], axis=2)[m].astype(np.int16)
        n += int(m.sum())
    if n:
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f, quality=84, method=6)
    print(nama, n)
