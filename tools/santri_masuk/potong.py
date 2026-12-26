"""Memotong gambar santri (dari pemilik) menjadi lapisan yang bisa bergerak di halaman masuk → aset_tamu/santri/*.webp
python3 tools/santri_masuk/potong.py <gambar santri.png> <folder hasil tangan.py> <folder tujuan>
Semua letak memakai koordinat gambar asli (1162 x 1353)."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
A = np.array(Image.open(sys.argv[1]).convert("RGBA")).astype(float); tgn, ke = sys.argv[2:4]; os.makedirs(ke, exist_ok=True); H, W = A.shape[:2]; Yg, Xg = np.mgrid[0:H, 0:W].astype(float)
SKALA = .75   # piksel berkas per piksel gambar asli
# ---- bersihkan bintik di luar tubuh
lb, k = nd.label(A[..., 3] > 128); u = nd.sum(np.ones_like(lb), lb, range(1, k + 1)); badan = nd.binary_dilation(lb == 1 + int(np.argmax(u)), iterations=1); badan = nd.binary_opening(badan, iterations=2); A[..., 3] *= np.clip(nd.gaussian_filter(badan.astype(float), .8) * 1.6 - .3, 0, 1)
# warna di balik tepi transparan diisi warna tubuh terdekat supaya tepinya tidak bernoda
ix = nd.distance_transform_edt(A[..., 3] < 200, return_distances=False, return_indices=True); A[..., :3] = A[ix[0], ix[1], :3]


def simpan(a, kotak, nama, mutu=84, skala=SKALA):
    x0, y0, x1, y1 = kotak; g = np.clip(a[y0:y1, x0:x1], 0, 255); al = g[..., 3:] / 255; p = np.dstack([g[..., :3] * al, g[..., 3]]); s = (round((x1 - x0) * skala), round((y1 - y0) * skala))
    p = np.dstack([np.array(Image.fromarray(p[..., i].astype("float32"), "F").resize(s, Image.LANCZOS)) for i in range(4)]); p[..., 3] = np.clip(p[..., 3], 0, 255); p[..., :3] = p[..., :3] / np.maximum(p[..., 3:] / 255, 1e-3) * (p[..., 3:] > 0)
    Image.fromarray(np.clip(p, 0, 255).round().astype("uint8")).save(f"{ke}/{nama}.webp", quality=mutu, method=6, alpha_quality=90); print(nama, s, os.path.getsize(f"{ke}/{nama}.webp") // 1024, "KB", "kotak", kotak)


def poli(p, kabur=.7):
    m = Image.new("L", (W * 4, H * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in p], fill=255); return nd.gaussian_filter(np.array(m.resize((W, H), Image.BOX)).astype(float) / 255, kabur)


# ---- kepala + leher terpisah dari badan, supaya kepala bisa menoleh
LUBANG = [(400, 0), (400, 480), (496, 512), (494, 522), (491, 538), (500, 548), (520, 558), (545, 565), (560, 568), (569, 573), (575, 582), (578, 600), (579, 619), (591, 620), (594, 600), (597, 582), (603, 574), (612, 569), (630, 564), (650, 558), (668, 549), (667, 540), (664, 512), (760, 480), (760, 0)]
lub = poli(LUBANG); tubuh = A.copy(); tubuh[..., 3] *= 1 - lub; simpan(tubuh, (0, 470, W, 1130), "badan", 82)
dl = lub > .9; dekat = nd.binary_dilation(dl, iterations=9); ix = nd.distance_transform_edt(~dl, return_distances=False, return_indices=True); kep = A.copy(); isi = dekat & ~dl & (Yg > 510); kep[isi] = A[ix[0][isi], ix[1][isi]]; kep[..., 3] *= dekat; KEP = (400, 25, 760, 635)
simpan(kep, KEP, "kepala", 88)

# ---- raut muka
lin = lambda p: (lambda x: np.interp(x, [q[0] for q in p], [q[1] for q in p]))
def halus(p): f = lin(p); xs = np.arange(p[0][0], p[-1][0] + .1, .5); y = nd.gaussian_filter1d(f(xs), 3, mode="nearest"); return lambda x: np.interp(x, xs, y)
MATA = [dict(x=(490, 558), atas=halus([(490, 303), (497, 299), (505, 294), (513, 290.5), (525, 289), (537, 291), (546, 297), (553, 305), (558, 311)]), bawah=halus([(490, 304), (502, 306), (512, 310), (525, 312), (540, 311.5), (558, 311)]),
             buka=[(500, 303), (507, 297.5), (515, 294), (525, 292.5), (537, 293.5), (545, 299), (551, 307), (553, 310), (540, 310.5), (525, 311), (512, 309), (503, 305.5)], iris=(527.5, 301)),
        dict(x=(614, 680), atas=halus([(614, 310), (620, 303), (628, 296), (636, 292), (646, 290.5), (656, 293.5), (666, 298.5), (674, 304), (680, 308)]), bawah=halus([(614, 311), (625, 312), (640, 313), (652, 312.5), (662, 310), (670, 308), (680, 308)]),
             buka=[(618, 309), (624, 303), (630, 298), (637, 294.5), (646, 293.5), (655, 296.5), (663, 301), (669, 306), (662, 309), (652, 311.5), (640, 312), (625, 311)], iris=(642.5, 302.5))]
ambil = lambda a, y, x: np.dstack([nd.map_coordinates(a[..., i], [y, x], order=1, mode="nearest") for i in range(4)])


def kelopak(a, garis, tebal=2.6):
    """mata tertutup: kulit kelopak ditarik sampai garis(x, mata), bulu mata ikut ke sana"""
    sy = Yg.copy(); gelap = np.zeros((H, W)); w = np.zeros((H, W))
    for m in MATA:
        x0, x1 = m["x"]; X = np.clip(Xg, x0, x1); t, b = m["atas"](X), m["bawah"](X); g = garis(X, m); c = t - 3.5; d = (Xg >= x0 - 1) & (Xg <= x1 + 1); p = b + 9
        s = np.where(Yg < c, Yg, np.where(Yg < g, c + (Yg - c) * 2.0 / np.maximum(g - c, 2.0), np.where(Yg < p, b + 3.5 + (Yg - g) * (p - b - 3.5) / np.maximum(p - g, 1), Yg))); sy = np.where(d, s, sy)
        ut = np.clip(np.minimum(Xg - x0 + 2, x1 + 2 - Xg) / 12, 0, 1); gelap += d * np.exp(-((Yg - g) / (tebal * (.55 + .45 * ut))) ** 2 * 1.4) * np.clip(ut * 1.6, 0, 1); naik = np.clip((Yg - c) / np.maximum(g - c, 1), 0, 1) * (Yg < g); w += d * np.clip(naik * 3, 0, 1)
    r = ambil(a, sy, Xg); hl = nd.gaussian_filter(r[..., :3], (.8, 2.2, 0)); kena = (np.abs(sy - Yg) > .3)[..., None]; r[..., :3] = np.where(kena, hl, r[..., :3]); terang = np.array([222, 156, 119]) * (1.03 - .10 * np.clip(Yg - 296, 0, 14) / 14)[..., None]; w = (.8 * nd.gaussian_filter(w, .8))[..., None]; r[..., :3] = r[..., :3] * (1 - w) + terang * w; r[..., :3] = r[..., :3] * (1 - .93 * np.clip(gelap, 0, 1)[..., None]) + np.array([38, 22, 18]) * .93 * np.clip(gelap, 0, 1)[..., None]; return r


def geser(a, daftar):
    """daftar: (x, y, dx, dy, jari-x, jari-y) = bagian di (x,y) pindah sejauh (dx,dy), memudar halus"""
    dx = np.zeros((H, W)); dy = dx.copy()
    for x, y, gx, gy, rx, ry in daftar: q = np.exp(-(((Xg - x) / rx) ** 2 + ((Yg - y) / ry) ** 2)); dx += gx * q; dy += gy * q
    return ambil(a, Yg - dy, Xg - dx)


def tambal(a, nama, elips, kotak):
    m = np.zeros((H, W))
    for x, y, rx, ry in elips: m = np.maximum(m, np.clip((1.15 - np.hypot((Xg - x) / rx, (Yg - y) / ry)) / .22, 0, 1))
    b = a.copy(); b[..., 3] = 255 * m * m * (3 - 2 * m) * (A[..., 3] / 255); simpan(b, kotak, nama, 88, 1.0)


rapat = lambda X, m: m["bawah"](X) - 1
def lengkung(X, m): x0, x1 = m["x"]; q = (X - x0) / (x1 - x0); y0, y1 = m["bawah"](x0), m["bawah"](x1); return y0 + (y1 - y0) * q - 4 * q * (1 - q) * 9
MT = [(524, 300, 46, 25), (647, 301, 46, 25)]; MK = (464, 268, 706, 330)
tambal(kelopak(A, rapat), "kedip", MT, MK)
MUKA = (456, 226, 712, 452); EM = [(585, 350, 118, 116)]
senang = geser(kelopak(A, lengkung), [(530, 405, -6, -7, 22, 18), (641, 405, 6, -7, 22, 18), (585, 424, 0, 4, 34, 14), (520, 262, 0, -7, 50, 20), (648, 263, 0, -7, 50, 20), (508, 372, 0, -4, 28, 26), (662, 372, 0, -4, 28, 26)])
tambal(senang, "senang", EM, MUKA)
setengah = lambda X, m: m["atas"](X) + 7
sayu = geser(A, [(533, 407, 5, 12, 20, 15), (638, 407, -5, 12, 20, 15), (585, 404, 0, -5, 30, 14), (565, 262, 0, -13, 26, 22), (607, 262, 0, -13, 26, 22), (482, 264, 0, 7, 26, 22), (686, 264, 0, 7, 26, 22), (510, 290, 0, 4, 20, 8), (662, 291, 0, 4, 20, 8)])
tambal(sayu, "sedih", EM, MUKA)

# ---- bola mata: putih mata, iris, dan bentuk bukaan mata terpisah, supaya bisa melirik
PM = (486, 284, 686, 320); put = np.zeros((H, W, 4)); buka = np.zeros((H, W))
for m in MATA:
    p = poli(m["buka"], .6); buka = np.maximum(buka, p); cx, cy = m["iris"]; x0, x1 = min(q[0] for q in m["buka"]), max(q[0] for q in m["buka"]); q = np.clip((Xg - x0) / (x1 - x0), 0, 1); terang = .74 + .26 * np.sin(np.pi * np.clip(q, .03, .97)) ** .6; atas = np.clip((Yg - m["atas"](np.clip(Xg, *m["x"])) - 1) / 9, .45, 1); w = p[..., None] > 0
    put[..., :3] = np.where((Xg > x0 - 4)[..., None] & (Xg < x1 + 4)[..., None], np.array([236, 226, 224]) * (terang * atas)[..., None], put[..., :3])
put[..., 3] = 255 * buka; simpan(put, PM, "mata", 90, 1.5)
hit = np.zeros((29 * 4, 29 * 4, 4)); m = MATA[0]; r = 14.0; yy, xx = np.mgrid[0:116, 0:116]; X = (xx + .5) / 4 - 14.5; Y = (yy + .5) / 4 - 14.5; R = np.hypot(X, Y) / r
dasar = np.array([74, 48, 32]) * (.62 + .55 * np.clip((Y / r + .35), 0, 1))[..., None]; serat = 1 + .07 * np.sin(np.arctan2(Y, X) * 26 + 3 * np.sin(np.arctan2(Y, X) * 7)); dasar = dasar * serat[..., None]; tepi = np.clip((R - .78) / .2, 0, 1)[..., None]; dasar = dasar * (1 - .85 * tepi); pupil = np.clip((.47 - R) / .08, 0, 1)[..., None]; dasar = dasar * (1 - pupil) + np.array([8, 5, 5]) * pupil
kil = np.clip(1.5 - np.hypot((X - 5) / 2.9, (Y + 5.2) / 2.1), 0, 1)[..., None]; dasar = dasar * (1 - kil) + np.array([245, 246, 252]) * kil; hit[..., :3] = dasar; hit[..., 3] = 255 * np.clip((1.0 - R) * r / .8 + .5, 0, 1); Image.fromarray(np.clip(hit, 0, 255).astype("uint8")).resize((58, 58), Image.LANCZOS).save(f"{ke}/iris.webp", quality=92, method=6)

# ---- tangan (dari tangan.py), warnanya disamakan dengan kulit gambar
for nm, sk in (("pegang", 1), ("tutup", 1)):
    g = np.array(Image.open(f"{tgn}/{nm}.png").convert("RGBA")).astype(float); c = g[..., :3]; kulit = np.clip((c[..., 0] - c[..., 2] - 45) / 25, 0, 1)[..., None] * (c[..., :1] > 60); y = np.mgrid[0:g.shape[0], 0:g.shape[1]][0] / g.shape[0]
    naik = 1.05 + (.10 * np.clip((y - .5) * 2, 0, 1) if nm == "pegang" else 0 * y); g[..., :3] = c * (1 - kulit) * 1.0 + kulit * np.clip(c * naik[..., None] * np.array([1.02, 1.03, 1.04]), 0, 255) if nm == "pegang" else np.clip(c * (1 - kulit) + kulit * c * 1.05, 0, 255)
    Image.fromarray(np.clip(g, 0, 255).astype("uint8")).save(f"{ke}/{nm}.webp", quality=86, method=6)
print({f: os.path.getsize(f"{ke}/{f}") // 1024 for f in os.listdir(ke)})
