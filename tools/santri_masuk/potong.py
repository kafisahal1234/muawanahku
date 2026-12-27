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


# ---- dibuat lebih lucu: mata lebih besar, alis naik sedikit, pipi merona
BESAR, PUSAT = 1.36, ((525, 301), (646, 302.5))
dx = np.zeros((H, W)); dy = dx.copy()
for cx, cy in PUSAT:
    r = np.hypot((Xg - cx) / 62, (Yg - cy) / 34); w = np.clip((1.25 - r) / .62, 0, 1); w = w * w * (3 - 2 * w); dx += w * (Xg - cx) * (1 - 1 / BESAR); dy += w * (Yg - cy) * (1 - 1 / BESAR)
for x in (522, 647): dy += -9 * np.exp(-(((Xg - x) / 52) ** 2 + ((Yg - 256) / 17) ** 2))
A = np.dstack([nd.map_coordinates(A[..., i], [Yg - dy, Xg - dx], order=1, mode="nearest") for i in range(4)])
for x in (500, 668):
    q = (.34 * np.exp(-(((Xg - x) / 25) ** 2 + ((Yg - 366) / 17) ** 2)))[..., None]; A[..., :3] = A[..., :3] * (1 - q) + np.array([240, 112, 104]) * q


def simpan(a, kotak, nama, mutu=84, skala=SKALA):
    x0, y0, x1, y1 = kotak; g = np.clip(a[y0:y1, x0:x1], 0, 255); al = g[..., 3:] / 255; p = np.dstack([g[..., :3] * al, g[..., 3]]); s = (round((x1 - x0) * skala), round((y1 - y0) * skala))
    p = np.dstack([np.array(Image.fromarray(p[..., i].astype("float32"), "F").resize(s, Image.LANCZOS)) for i in range(4)]); p[..., 3] = np.clip(p[..., 3], 0, 255); p[..., :3] = p[..., :3] / np.maximum(p[..., 3:] / 255, 1e-3) * (p[..., 3:] > 0)
    Image.fromarray(np.clip(p, 0, 255).round().astype("uint8")).save(f"{ke}/{nama}.webp", quality=mutu, method=6, alpha_quality=90); print(nama, s, os.path.getsize(f"{ke}/{nama}.webp") // 1024, "KB", "kotak", kotak)


def poli(p, kabur=.7):
    m = Image.new("L", (W * 4, H * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in p], fill=255); return nd.gaussian_filter(np.array(m.resize((W, H), Image.BOX)).astype(float) / 255, kabur)


# ---- kepala + leher terpisah dari badan, supaya kepala bisa menoleh
LUBANG = [(400, 0), (400, 480), (496, 512), (494, 522), (491, 538), (500, 548), (520, 558), (545, 565), (560, 568), (569, 573), (575, 582), (578, 600), (579, 619), (591, 620), (594, 600), (597, 582), (603, 574), (612, 569), (630, 564), (650, 558), (668, 549), (667, 540), (664, 512), (760, 480), (760, 0)]
lub = poli(LUBANG); tubuh = A.copy(); tubuh[..., 3] *= 1 - lub; simpan(tubuh, (0, 470, W, 1130), "badan", 82)
dl = lub > .9; dekat = nd.binary_dilation(dl, iterations=9); ix = nd.distance_transform_edt(~dl, return_distances=False, return_indices=True); kep = A.copy(); isi = dekat & ~dl & (Yg > 510); kep[isi] = A[ix[0][isi], ix[1][isi]]; kep[..., 3] *= dekat
# kepala dipotong di garis rahang; lehernya lapisan sendiri dan diteruskan ke atas di balik dagu
RAHANG = poli([(380, 0), (380, 440), (484, 440), (489, 443), (500, 457), (515, 471), (531, 482), (547, 489.5), (566, 494.5), (585, 496), (606, 494.5), (627, 489), (642, 480), (655, 470), (667, 458), (680, 442), (686, 440), (780, 440), (780, 0)])
leher = kep.copy(); bw = RAHANG < .1; ix = nd.distance_transform_edt(~(bw & (Yg > 500) & (kep[..., 3] > 200)), return_distances=False, return_indices=True); isi = (Yg < 503) & (Yg > 440) & (Xg > 494) & (Xg < 663); leher[isi] = kep[ix[0][isi], ix[1][isi]]; leher[..., 3] *= Yg > 440
simpan(leher, (470, 440, 690, 635), "leher", 84); atas_ = kep.copy(); atas_[..., 3] *= RAHANG; simpan(atas_, (400, 25, 760, 505), "kepala", 88, 1.0)

# ---- raut muka
lin = lambda p: (lambda x: np.interp(x, [q[0] for q in p], [q[1] for q in p]))
def halus(p): f = lin(p); xs = np.arange(p[0][0], p[-1][0] + .1, .5); y = nd.gaussian_filter1d(f(xs), 3, mode="nearest"); return lambda x: np.interp(x, xs, y)
MATA = [dict(x=(490, 558), atas=halus([(490, 303), (497, 299), (505, 294), (513, 290.5), (525, 289), (537, 291), (546, 297), (553, 305), (558, 311)]), bawah=halus([(490, 304), (502, 306), (512, 310), (525, 312), (540, 311.5), (558, 311)]),
             buka=[(500, 303), (507, 297.5), (515, 294), (525, 292.5), (537, 293.5), (545, 299), (551, 307), (553, 310), (540, 310.5), (525, 311), (512, 309), (503, 305.5)], iris=(527.5, 301)),
        dict(x=(614, 680), atas=halus([(614, 310), (620, 303), (628, 296), (636, 292), (646, 290.5), (656, 293.5), (666, 298.5), (674, 304), (680, 308)]), bawah=halus([(614, 311), (625, 312), (640, 313), (652, 312.5), (662, 310), (670, 308), (680, 308)]),
             buka=[(618, 309), (624, 303), (630, 298), (637, 294.5), (646, 293.5), (655, 296.5), (663, 301), (669, 306), (662, 309), (652, 311.5), (640, 312), (625, 311)], iris=(642.5, 302.5))]
for m, (cx, cy) in zip(MATA, PUSAT):   # letak mata sesudah diperbesar
    bs = lambda x, cx=cx: cx + (np.asarray(x, float) - cx) / BESAR; m["x"] = tuple(cx + (x - cx) * BESAR for x in m["x"])
    for k in ("atas", "bawah"): f = m[k]; m[k] = lambda x, f=f, cy=cy, bs=bs: cy + (f(bs(x)) - cy) * BESAR
    m["buka"] = [(cx + (x - cx) * BESAR, cy + (y - cy) * BESAR) for x, y in m["buka"]]; m["iris"] = (cx + (m["iris"][0] - cx) * BESAR, cy + (m["iris"][1] - cy) * BESAR)
ambil = lambda a, y, x: np.dstack([nd.map_coordinates(a[..., i], [y, x], order=1, mode="nearest") for i in range(4)])


def kelopak(a, garis, tebal=2.6):
    """mata tertutup: kulit kelopak ditarik sampai garis(x, mata), bulu mata ikut ke sana"""
    sy = Yg.copy(); gelap = np.zeros((H, W)); w = np.zeros((H, W))
    for m in MATA:
        x0, x1 = m["x"]; X = np.clip(Xg, x0, x1); t, b = m["atas"](X), m["bawah"](X); g = garis(X, m); c = t - 3.5; d = (Xg >= x0 - 1) & (Xg <= x1 + 1); p = b + 9
        s = np.where(Yg < c, Yg, np.where(Yg < g, c + (Yg - c) * 2.0 / np.maximum(g - c, 2.0), np.where(Yg < p, b + 3.5 + (Yg - g) * (p - b - 3.5) / np.maximum(p - g, 1), Yg))); sy = np.where(d, s, sy)
        ut = np.clip(np.minimum(Xg - x0 + 2, x1 + 2 - Xg) / 12, 0, 1); gelap += d * np.exp(-((Yg - g) / (tebal * (.55 + .45 * ut))) ** 2 * 1.4) * np.clip(ut * 1.6, 0, 1); naik = np.clip((Yg - c) / np.maximum(g - c, 1), 0, 1) * (Yg < g); w += d * np.clip(naik * 3, 0, 1)
    r = ambil(a, sy, Xg); hl = nd.gaussian_filter(r[..., :3], (.8, 2.2, 0)); kena = (np.abs(sy - Yg) > .3)[..., None]; r[..., :3] = np.where(kena, hl, r[..., :3]); terang = np.array([222, 156, 119]) * (1.03 - .10 * np.clip(Yg - 296, 0, 14) / 14)[..., None]; w = (.96 * nd.gaussian_filter(w, .8))[..., None]; r[..., :3] = r[..., :3] * (1 - w) + terang * w; r[..., :3] = r[..., :3] * (1 - .93 * np.clip(gelap, 0, 1)[..., None]) + np.array([38, 22, 18]) * .93 * np.clip(gelap, 0, 1)[..., None]; return r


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
def lengkung(X, m): x0, x1 = m["x"]; q = (X - x0) / (x1 - x0); y0, y1 = m["bawah"](x0), m["bawah"](x1); return y0 + (y1 - y0) * q - 4 * q * (1 - q) * 13
MT = [(524, 300, 54, 31), (647, 301, 54, 31)]; MK = (462, 262, 710, 338)
tambal(kelopak(A, rapat), "kedip", MT, MK)
MUKA = (456, 216, 712, 482); EM = [(585, 352, 118, 124)]
senang = geser(kelopak(A, lengkung), [(530, 405, -6, -7, 22, 18), (641, 405, 6, -7, 22, 18), (585, 424, 0, 4, 34, 14), (520, 262, 0, -7, 50, 20), (648, 263, 0, -7, 50, 20), (508, 372, 0, -4, 28, 26), (662, 372, 0, -4, 28, 26)])


def tertawa(a, lebar=53, tinggi=27, bergigi=1, y0=401, lekuk=12):
    """mulut terbuka: bibir bawah turun, di celahnya gigi atas dan lidah"""
    q = np.clip(1 - ((Xg - 585) / lebar) ** 2, 0, 1); garis = y0 + lekuk * q; g = tinggi * q ** .62; d = Yg - garis; turun = np.where(d > g, g * np.clip(1 - (d - g) / 62, 0, 1) ** 1.3, 0); r = ambil(a, np.where((d > 0) & (d <= g), garis, Yg - turun), Xg)
    dalam = np.clip(np.minimum(d, g - d) + .6, 0, 1) * (g > 1); v = np.clip(d / np.maximum(g, 1), 0, 1); w = np.array([96, 26, 30]) * (1 - .35 * v[..., None]); lidah = np.clip((1 - np.hypot((Xg - 585) / 25, (Yg - garis - g * 1.02) / 12)) * 6, 0, 1)[..., None]; w = w * (1 - lidah) + np.array([222, 104, 104]) * lidah
    gigi = bergigi * np.clip((9.5 * q ** .5 - d) + .5, 0, 1)[..., None] * (np.abs(Xg - 585) < 42)[..., None]; w = w * (1 - gigi) + np.array([250, 246, 240]) * (1 - .22 * (np.abs(Xg - 585) / 42)[..., None] ** 2) * gigi; k = nd.gaussian_filter(dalam, .7)[..., None]; w = nd.gaussian_filter(w, (.6, .6, 0)); r[..., :3] = r[..., :3] * (1 - k) + w * k; return r


senang = tertawa(senang); tambal(senang, "senang", EM, MUKA)
setengah = lambda X, m: m["atas"](X) + 7
sayu = geser(A, [(532, 407, 13, 17, 22, 17), (639, 407, -13, 17, 22, 17), (585, 402, 0, -9, 26, 13), (585, 426, 0, -3, 24, 12), (562, 256, 2, -17, 28, 24), (610, 256, -2, -17, 28, 24), (480, 258, 0, 12, 28, 22), (688, 258, 0, 12, 28, 22), (500, 286, 0, 5, 24, 9), (670, 287, 0, 5, 24, 9)])
for m in MATA:   # mata berkaca-kaca: genangan bening di kelopak bawah dan kilau besar
    cx, cy = m["iris"]; X = np.clip(Xg, *m["x"]); p = poli(m["buka"], .6); b = m["bawah"](X) - 1; g = (np.clip(1 - np.abs(Yg - b + 2.5) / 5, 0, 1) * p * .75)[..., None]; sayu[..., :3] = sayu[..., :3] * (1 - g) + np.array([214, 238, 252]) * g
    for ox, oy, r in ((6, -2, 5.2), (-6.5, 6.5, 3.4), (2, 9, 1.8)): g = (np.clip(r + .5 - np.hypot(Xg - cx - ox, Yg - cy - oy), 0, 1) * p * .95)[..., None]; sayu[..., :3] = sayu[..., :3] * (1 - g) + np.array([252, 253, 255]) * g
tambal(sayu, "sedih", EM, MUKA)
# ---- raut tambahan; "kaget" dan "mikir" tidak menutup mata, jadi bola matanya tetap bisa bergerak
def rona(a, kuat, rx=30, ry=19):
    a = a.copy()
    for x in (500, 668): q = (kuat * np.exp(-(((Xg - x) / rx) ** 2 + ((Yg - 366) / ry) ** 2)))[..., None]; a[..., :3] = a[..., :3] * (1 - q) + np.array([238, 92, 92]) * q
    return a
ALIS, MULUT = [(522, 248, 62, 24), (648, 249, 62, 24)], (585, 420, 84, 58)
def mulut_o(a, x0=585, y0=415, rx=12.5, ry=16):
    """mulut lama ditutup kulit sekitarnya, lalu digambar mulut bulat "o\""""
    a = a.copy(); p = np.s_[350:480, 484:686]; c = a[p][..., :3].copy(); X, Y = Xg[p], Yg[p]; m = np.hypot((X - 585) / 88, (Y - 407) / 34) < 1; c[m] = c[~m].mean(0)
    for s in (16, 8, 4, 2, 1):
        for _ in range(60): h = nd.gaussian_filter(c, (s, s, 0)); c[m] = h[m]
    c += (np.random.default_rng(1).normal(0, 1.6, m.shape) * m)[..., None]; R = np.hypot((X - x0) / rx, (Y - y0) / ry); L = np.hypot((X - x0) / (rx + 7), (Y - y0) / (ry + 7.5)); v = (Y - y0) / ry
    bay = .22 * np.exp(-(((X - x0) / 17) ** 2 + ((Y - y0 - ry - 12) / 5) ** 2)); c *= (1 - bay)[..., None]
    b = np.clip((1 - L) * 9, 0, 1)[..., None]; bibir = np.array([204, 104, 98]) * (1 + .17 * np.exp(-((v - 1.18) / .16) ** 2) - .16 * np.exp(-((v + 1.1) / .3) ** 2) - .12 * np.clip(1.35 - R, 0, 1) * 2)[..., None]; c = c * (1 - b) + bibir * b
    d = np.clip((1 - R) * 9, 0, 1)[..., None]; dl = np.array([88, 24, 28]) * (.75 + .3 * np.clip(v, -1, 1))[..., None]; li = np.clip((1 - np.hypot((X - x0) / 9, (Y - y0 - 13) / 7)) * 4, 0, 1)[..., None]; dl = dl * (1 - li) + np.array([206, 92, 94]) * li
    a[p] = np.dstack([c * (1 - d) + dl * d, a[p][..., 3]]); return a
kaget = mulut_o(geser(A, [(520, 246, 0, -12, 58, 15), (648, 247, 0, -12, 58, 15)]))
tambal(kaget, "kaget", ALIS + [MULUT], MUKA)
mikir = geser(A, [(520, 247, 0, 4, 50, 14), (648, 247, 0, -12, 56, 15), (530, 405, 22, 9, 26, 20), (641, 405, -8, 1, 24, 20), (585, 410, 8, -1, 44, 22)])
tambal(mikir, "mikir", ALIS + [MULUT], MUKA)
satu_ = lambda a, b: a * (Xg < 585)[..., None] + b * (Xg >= 585)[..., None]
kerling = geser(satu_(A, kelopak(A, lengkung)), [(530, 405, -5, -5, 22, 18), (641, 405, 9, -12, 26, 20), (520, 262, 0, -8, 50, 20), (648, 263, 0, 5, 50, 18), (662, 372, 0, -5, 28, 26)])
tambal(kerling, "kerling", [(648, 296, 60, 62), MULUT, (522, 246, 60, 22)], MUKA)
malu = rona(geser(kelopak(A, lengkung), [(530, 405, -4, -7, 22, 18), (641, 405, 4, -7, 22, 18), (522, 260, 0, -5, 50, 20), (648, 261, 0, -5, 50, 20)]), .5)
tambal(malu, "malu", EM, MUKA)

# ---- bola mata: putih mata, iris, dan bentuk bukaan mata terpisah, supaya bisa melirik
PM = (472, 278, 700, 326); put = np.zeros((H, W, 4)); buka = np.zeros((H, W))
for m in MATA:
    p = poli(m["buka"], .6); buka = np.maximum(buka, p); cx, cy = m["iris"]; x0, x1 = min(q[0] for q in m["buka"]), max(q[0] for q in m["buka"]); q = np.clip((Xg - x0) / (x1 - x0), 0, 1); terang = .74 + .26 * np.sin(np.pi * np.clip(q, .03, .97)) ** .6; atas = np.clip((Yg - m["atas"](np.clip(Xg, *m["x"])) - 1) / 9, .45, 1); w = p[..., None] > 0
    put[..., :3] = np.where((Xg > x0 - 4)[..., None] & (Xg < x1 + 4)[..., None], np.array([236, 226, 224]) * (terang * atas)[..., None], put[..., :3])
put[..., 3] = 255 * buka; simpan(put, PM, "mata", 90, 1.5)
hit = np.zeros((29 * 4, 29 * 4, 4)); m = MATA[0]; r = 14.0; yy, xx = np.mgrid[0:116, 0:116]; X = (xx + .5) / 4 - 14.5; Y = (yy + .5) / 4 - 14.5; R = np.hypot(X, Y) / r
dasar = np.array([74, 48, 32]) * (.62 + .55 * np.clip((Y / r + .35), 0, 1))[..., None]; serat = 1 + .07 * np.sin(np.arctan2(Y, X) * 26 + 3 * np.sin(np.arctan2(Y, X) * 7)); dasar = dasar * serat[..., None]; tepi = np.clip((R - .78) / .2, 0, 1)[..., None]; dasar = dasar * (1 - .85 * tepi); pupil = np.clip((.47 - R) / .08, 0, 1)[..., None]; dasar = dasar * (1 - pupil) + np.array([8, 5, 5]) * pupil
kil = np.clip(1.5 - np.hypot((X - 5) / 2.9, (Y + 5.2) / 2.1), 0, 1)[..., None]; dasar = dasar * (1 - kil) + np.array([245, 246, 252]) * kil; hit[..., :3] = dasar; hit[..., 3] = 255 * np.clip((1.0 - R) * r / .8 + .5, 0, 1); Image.fromarray(np.clip(hit, 0, 255).astype("uint8")).resize((58, 58), Image.LANCZOS).save(f"{ke}/iris.webp", quality=92, method=6)

# ---- tangan (dari tangan.py), warnanya disamakan dengan kulit gambar
for nm in ("tutup", "sapa"):
    if not os.path.exists(f"{tgn}/{nm}.png"): continue   # tangan tidak dirender ulang: berkas lama dipakai
    g = np.array(Image.open(f"{tgn}/{nm}.png").convert("RGBA")).astype(float); c = g[..., :3]; kulit = np.clip((c[..., 0] - c[..., 2] - 45) / 25, 0, 1)[..., None] * (c[..., :1] > 60)
    g[..., :3] = np.clip(c * (1 + .05 * kulit), 0, 255); Image.fromarray(g.astype("uint8")).save(f"{ke}/{nm}.webp", quality=86, method=6)
print({f: os.path.getsize(f"{ke}/{f}") // 1024 for f in os.listdir(ke)})
