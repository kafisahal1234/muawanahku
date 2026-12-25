"""Tokoh 3D bergaya film animasi untuk Games Islami (rancangan sendiri, Blender/bpy).
Tiap tokoh dibentuk dari rumus (SDF -> marching cubes) lalu digerakkan seperti boneka: kepala, lirikan, kedipan, alis, mulut, tangan, dan langkah.
Ukuran meter; tokoh menghadap -y, z ke atas, telapak kaki di z = 0."""
import math
import numpy as np
import bpy
from mathutils import Matrix, Vector
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, float)


def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c])


# ---------- rumus bentuk ----------
def telur(P, c, r):
    q = P - V(*c); r = V(*r); a = np.sqrt(((q / r) ** 2).sum(-1)); b = np.sqrt(((q / r ** 2) ** 2).sum(-1)); return a * (a - 1) / np.maximum(b, 1e-6)
def kapsul(P, a, b, ra, rb=None):
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; t = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return np.sqrt(((P - a - t[..., None] * (b - a)) ** 2).sum(-1)) - (ra + (rb - ra) * t)
def gabung(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def kurang(a, b, k): return -gabung(-a, b, k)
def halus(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def jala(nama, X, F, bahan, warna=None, rata=False):
    me = bpy.data.meshes.new(nama); me.from_pydata(X.tolist() if len(X) < 20 else [], [], []) if False else None
    me.vertices.add(len(X)); me.vertices.foreach_set("co", np.asarray(X, "f").ravel()); F = np.asarray(F); n = F.shape[1]
    me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.ravel().astype("i")); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, n, dtype="i")); me.update(calc_edges=True); me.validate()
    if not rata: me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(nama, me); bpy.context.scene.collection.objects.link(o); me.materials.append(bahan)
    if warna is not None: beri_warna(me, warna)
    return o


def beri_warna(me, C):
    a = me.color_attributes.get("wr") or me.color_attributes.new("wr", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.c_[C, np.ones(len(C))].astype("f").ravel())


def dari_rumus(f, lo, hi, h):
    ax = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; P = np.stack(np.meshgrid(*ax, indexing="ij"), -1); D = f(P)
    X, F, _, _ = marching_cubes(D, 0, spacing=(h, h, h)); return X + V(*lo), F[:, ::-1]


_B = {}
def bahan(nama, warna=None, kasar=.5, sss=0, serat=0, sheen=0, lapis=0, pijar=0):
    k = (nama, tuple(warna) if warna is not None else None, kasar, sss, serat, sheen, lapis, pijar)
    if k in _B: return _B[k]
    m = bpy.data.materials.new(nama); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; I = b.inputs; L = t.links.new; I["Roughness"].default_value = kasar; I["Specular IOR Level"].default_value = .4
    if warna is None: a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "wr"; L(a.outputs["Color"], I["Base Color"])
    else: I["Base Color"].default_value = (*warna, 1)
    if sss: I["Subsurface Weight"].default_value = sss; I["Subsurface Radius"].default_value = (1, .3, .15); I["Subsurface Scale"].default_value = .02
    if sheen: I["Sheen Weight"].default_value = sheen; I["Sheen Roughness"].default_value = .4
    if lapis: I["Coat Weight"].default_value = lapis; I["Coat Roughness"].default_value = .03
    if pijar: I["Emission Color"].default_value = (*warna, 1); I["Emission Strength"].default_value = pijar
    if serat:
        co = t.nodes.new("ShaderNodeTexCoord"); bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = serat; bp.inputs["Distance"].default_value = .0012; w = []
        for arah in ("X", "Z"):
            wv = t.nodes.new("ShaderNodeTexWave"); wv.bands_direction = arah; wv.inputs["Scale"].default_value = 130; wv.inputs["Distortion"].default_value = 1.5; L(co.outputs["Object"], wv.inputs[0]); w.append(wv)
        mx = t.nodes.new("ShaderNodeMath"); mx.operation = "MAXIMUM"; L(w[0].outputs["Fac"], mx.inputs[0]); L(w[1].outputs["Fac"], mx.inputs[1]); L(mx.outputs[0], bp.inputs["Height"]); L(bp.outputs[0], I["Normal"])
    _B[k] = m; return m


# ---------- tokoh ----------
# t tinggi, k setengah tinggi kepala, gemuk, umur 0 anak .. 1 dewasa .. 2 lansia
TOKOH = {
    "adik": dict(t=1.10, k=.185, umur=0, baju="#1FA08E", kain="#2D4157", bawah="celana", peci="#1B1E24", lis="#F6E3B4", kulit="#C98A5C"),
    "teman": dict(t=1.12, k=.185, umur=0, gemuk=.25, baju="#F0862B", kain="#46446E", bawah="celana", peci="#F6F0E2", lis="#FFF1CF", kulit="#B97B50"),
    "santri": dict(t=1.24, k=.180, umur=.25, gemuk=-.12, baju="#4C8FD6", kain="#8A3042", bawah="sarung", peci="#1B1E24", lis="#EAF3FF", kulit="#B87A4E"),
    "musyrif": dict(t=1.62, k=.172, umur=1, baju="#2C7A5E", kain="#343A60", bawah="sarung", peci="#1B1E24", lis="#EADCA8", jenggot=.35, kulit="#BC8053"),
    "guru": dict(t=1.64, k=.172, umur=1.2, gemuk=.1, baju="#F7F3EA", kain="#1F6B57", bawah="sarung", peci="#F7F3EA", lis="#CDB06A", jenggot=1, kulit="#C08557"),
    "ayah": dict(t=1.66, k=.172, umur=1, gemuk=.15, baju="#EBD6A6", kain="#96303F", bawah="sarung", peci="#1B1E24", lis="#A98242", kumis=1, kulit="#BB7D50"),
    "kakek": dict(t=1.50, k=.172, umur=2, gemuk=.12, baju="#E4D5B2", kain="#4F5488", bawah="sarung", peci="#F7F3EA", lis="#B89A5A", jenggot=1.15, uban=1, kulit="#B87E56"),
    "kakak": dict(t=1.26, k=.180, umur=.2, pr=1, baju="#7C5BD0", kerudung="#D9C6FA", kulit="#CB8F62"),
    "putri": dict(t=1.06, k=.185, umur=0, pr=1, baju="#F2B02E", kerudung="#FFF0C2", kulit="#CF9264"),
    "ibu": dict(t=1.56, k=.170, umur=1, pr=1, baju="#C24A72", kerudung="#F8C6D4", kulit="#C68A5E"),
    "ustadzah": dict(t=1.57, k=.170, umur=1, pr=1, baju="#2C6BAE", kerudung="#EEF4FB", kulit="#C4875B"),
    "nenek": dict(t=1.42, k=.172, umur=2, pr=1, gemuk=.25, baju="#5C8762", kerudung="#F5EBD5", kulit="#BE8560", uban=1),
}
# mulut: (lebar, buka, senyum, moncong)
MULUT = {"tutup": (.27, 0, .5, 0), "lurus": (.21, 0, .05, 0), "cemberut": (.20, 0, -.75, 0), "senyum": (.33, .05, .75, 0), "tawa": (.36, .24, .62, 0), "a": (.25, .22, .25, 0), "e": (.29, .10, .35, 0), "o": (.14, .16, 0, .05), "u": (.10, .07, 0, .07), "m": (.23, 0, .18, 0), "kaget": (.14, .21, -.1, .02), "sedih": (.20, .04, -.65, 0)}


class Boneka:
    def __init__(s, nama, halusnya=1.0, badan=True, k=None):
        """badan=False: hanya kepala (untuk dipasang di badan tools/adegan/orang.py); k = setengah tinggi kepala"""
        s.nama = nama; T = s.T = TOKOH[nama]; s.k = k or T["k"]; s.badan = badan; s.g = T.get("gemuk", 0); s.u = T["umur"]; s.pr = T.get("pr"); s.h = .030 / halusnya; s.sk = rgb(T["kulit"]); s.o = {}; s.muka = {}
        tua = min(1, max(0, s.u)); s.leher = T["t"] - 1.86 * s.k; s.bahu = s.leher - (.03 + .02 * tua); s.pinggul = s.leher * (.40 if s.pr or T.get("bawah") == "sarung" else .42); s.lb = (.105 + .075 * tua) * (1 + .5 * s.g); s.tebal = s.lb * .80
        s.mata = V(.345 - .015 * tua, -.585, .02 + .02 * tua); s.rm = .258 - .050 * tua
        s.induk = bpy.data.objects.new(nama, None); bpy.context.scene.collection.objects.link(s.induk); s.kepala = bpy.data.objects.new(nama + "_k", None); bpy.context.scene.collection.objects.link(s.kepala); s.kepala.parent = s.induk; s.kepala.scale = (s.k,) * 3
        s._mata(); s._alis(); s._tutup_kepala()
        if badan: s._badan(); s._tangan(); s.sikap()

    # ----- wajah: satu jala per bentuk mulut, dibuat saat dipakai -----
    def _rumus(s, P, m):
        tua = min(1, max(0, s.u)); lansia = max(0, s.u - 1); w, buka, sen, mon = m; g = s.g
        d = telur(P, (0, .06, .24), (.86 - .05 * tua, .90, .80)); d = gabung(d, telur(P, (0, -.14, -.36 - .06 * tua), (.68 + .10 * g - .03 * tua, .62, .60)), .30)
        for q in (-1, 1): d = gabung(d, telur(P, (q * (.36 + .05 * g), -.42 + .03 * tua, -.36), (.33 + .08 * g - .05 * tua, .30, .28 - .03 * tua)), .20)
        d = gabung(d, telur(P, (0, -.46 - .03 * tua, -.80 - .09 * tua), (.24, .20, .15)), .22)
        pr = s.pr; hz = -.17 - .03 * tua; d = gabung(d, kapsul(P, (0, -.72, .06), (0, -.80 - .04 * tua, hz + .03), .045, .075), .13); d = gabung(d, telur(P, (0, -.845 - .055 * tua, hz), (.105 + .02 * tua - .02 * bool(pr), .10, .085)), .07)
        for q in (-1, 1): d = gabung(d, telur(P, (q * (.085 + .02 * tua), -.80 - .035 * tua, hz - .015), (.055, .06, .05)), .05)
        for q in (-1, 1):   # rongga mata dan kelopak bawah
            c = s.mata * V(q, 1, 1); d = kurang(d, telur(P, c + V(0, -.02, 0), (s.rm * 1.0,) * 3), .07)
            if not s.pr:
                e = telur(P, (q * .87, .10, -.05), (.10, .20, .25)); e = kurang(e, telur(P, (q * .97, .02, -.03), (.07, .13, .17)), .05); d = gabung(d, e, .06)
        # mulut: celah atau rongga mengikuti lengkung senyum
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; zc = -.50 - .04 * tua; t = x / w; pusat = zc + sen * .34 * x * x / max(w, .2) * 1.6 - .04 * sen; atas = pusat + .010 + buka * .22 * (1 - np.clip(t * t, 0, 1)); bawah = pusat - .010 - buka * (1 - np.clip(t * t, 0, 1)) ** .7
        bib = np.exp(-((z - pusat) / (.055 + buka * .55)) ** 2 - (x / (w * 1.02)) ** 4) * (y < -.4); d = d - bib * (.022 + mon + .012 * tua)
        r = np.maximum(np.maximum(z - atas, bawah - z), (np.abs(x) - w) * .8); r = np.maximum(r, y + .54) if buka else np.maximum(r, -(d + .05)); d = kurang(d, r, .018)
        for q in (-1, 1): d = gabung(d, telur(P, (q * (w + .065), -.70 + .12 * abs(w), pusat.min() * 0 + zc + sen * .34 * w * 1.6 - .04 * sen + .01), (.05, .05, .06)), .10) if sen > .3 else d
        return d

    def _warna(s, X, m):
        tua = min(1, max(0, s.u)); w, buka, sen, _ = m; C = np.tile(s.sk, (len(X), 1)); x, y, z = X.T
        def c(a, b): C[:] = C * (1 - a[:, None]) + b * a[:, None]
        for q in (-1, 1): c(.42 * np.exp(-(((x - q * .47) / .20) ** 2 + ((z + .30) / .14) ** 2)) * (y < -.1), rgb("#E2604E"))
        c(.30 * np.exp(-((x / .13) ** 2 + ((z + .18) / .09) ** 2)) * (y < -.75), rgb("#D9654C")); c(.35 * (np.abs(x) > .84) * (np.abs(z) < .25), rgb("#D9654C"))
        zc = -.50 - .04 * tua; pusat = zc + sen * .34 * x * x / max(w, .2) * 1.6 - .04 * sen; t = np.clip((x / w) ** 2, 0, 1); bt = .040 + .012 * tua; at = pusat + .010 + buka * .22 * (1 - t); bw = pusat - .010 - buka * (1 - t) ** .7
        bib = halus(-np.maximum(z - at - bt * (1 - t) ** .5, bw - bt * 1.35 * (1 - t) ** .5 - z), -.012, .010) * (np.abs(x) < w * 1.02) * (y < -.4); c(bib * (.62 if not s.pr else .72), rgb("#C2504A" if not s.pr else "#CF4F5B"))
        return C, (pusat, at, bw)

    def wajah(s, nama):
        if nama in s.muka: return s.muka[nama]
        m = MULUT[nama]; X, F = dari_rumus(lambda P: s._rumus(P, m), (-1.12, -1.14, -1.16), (1.12, 1.12, 1.14), s.h); C, (pusat, at, bw) = s._warna(X, m); d = s._rumus(X, m)
        # bagian dalam mulut berwarna gelap kemerahan
        if m[1]:
            P2 = X.copy(); luar = telur(P2, (0, -.14, -.36 - .06 * min(1, s.u)), (.60, .56, .56)); dalam = halus(-np.maximum(np.maximum(X[:, 2] - at + .006, bw + .006 - X[:, 2]), np.abs(X[:, 0]) - m[0]), 0, .006) * (X[:, 1] < -.3) * halus(X[:, 1], -.76, -.70); C = C * (1 - dalam[:, None]) + rgb("#5A1418") * dalam[:, None]
        o = jala(s.nama + "_m_" + nama, X, F, bahan("kulit" + s.nama, None, .46, .22, 0, 0)); o.parent = s.kepala; isi = [o]
        if m[1] >= .07:   # gigi atas dan lidah
            w, buka = m[0], m[1]; n = 24; a = np.linspace(-1, 1, n); xs = a * w * .80; zg = -.50 - .04 * min(1, s.u) + m[2] * .34 * xs * xs / max(w, .2) * 1.6 - .04 * m[2] + .012 + buka * .20 * (1 - (xs / w) ** 2); tg = min(.085, buka * .42); yg = -.685 + .32 * xs * xs / .3
            Q = np.r_[np.c_[xs, yg, zg + .02], np.c_[xs, yg - .012, zg - tg * .5], np.c_[xs, yg, zg - tg * (1 - .3 * a ** 4)], np.c_[xs, yg + .05, zg - tg * .9]]; Fq = [[r * n + i, r * n + i + 1, (r + 1) * n + i + 1, (r + 1) * n + i] for r in range(3) for i in range(n - 1)]
            g = jala(s.nama + "_gigi", Q, Fq, bahan("gigi", V(.92, .90, .85), .2, .1)); g.parent = s.kepala; isi.append(g)
            if buka > .12:
                X2, F2 = dari_rumus(lambda P: telur(P, (0, -.56, -.50 - buka * 1.0), (w * .62, .17, .085)), (-.4, -.9, -1), (.4, -.2, -.3), .03); l = jala(s.nama + "_lidah", X2, F2, bahan("lidah", rgb("#D9616A"), .35, .2)); l.parent = s.kepala; isi.append(l)
        beri_warna(o.data, C); s.muka[nama] = isi; return isi

    def _mata(s):
        s.bola = []; s.kel = []; r = s.rm; n, k = 48, 32; th = np.linspace(0, math.pi, k); ph = np.linspace(0, 2 * math.pi, n, endpoint=False)
        X = np.array([[math.sin(t) * math.cos(p), -math.cos(t), math.sin(t) * math.sin(p)] for t in th for p in ph]) * r; F = np.array([[a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i] for a in range(k - 1) for i in range(n)])[:, ::-1]
        # bola mata halus dengan iris besar; warna menurut sudut dari arah pandang
        kk = 120; th = np.r_[np.linspace(0, .85, 90), np.linspace(.88, math.pi, 30)]; X2 = np.array([[math.sin(t) * math.cos(p), -math.cos(t), math.sin(t) * math.sin(p)] for t in th for p in ph]) * r; F2 = np.array([[a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i] for a in range(kk - 1) for i in range(n)])[:, ::-1]
        t = np.repeat(th, n); p = np.tile(ph, kk); iris = .60 - .05 * min(1, s.u); C = np.tile(V(.90, .89, .87), (len(t), 1)); ir = rgb("#7A4218") * (1 + .55 * np.maximum(0, -np.sin(p)))[:, None] * (.75 + .25 * np.sin(p * 23) * np.sin(p * 9))[:, None]
        for bt, w in ((iris, rgb("#241008")), (iris - .07, ir), (iris * .52, V(.004, .003, .003))): q = halus(-t, -bt - .012, -bt + .012)[:, None]; C = C * (1 - q) + w * q
        for q in (-1, 1):
            c = s.mata * V(q, 1, 1); o = jala(s.nama + "_mata", X2, F2, bahan("mata", None, .22, 0, 0, 0, 1), C); o.parent = s.kepala; o.location = c; s.bola.append(o)
            pas = []
            for atas in (1, 0):   # kelopak: cangkang setengah bola yang diputar
                R = r * 1.055; na, nb = 40, 16; a = np.linspace(-.02, math.pi + .02, na); b = np.linspace(0, math.pi * .56, nb); Y = np.array([[math.cos(i) * R, -math.sin(i) * math.cos(j) * R, math.sin(i) * math.sin(j) * R] for j in b for i in a]); G = np.array([[j * na + i, j * na + i + 1, (j + 1) * na + i + 1, (j + 1) * na + i] for j in range(nb - 1) for i in range(na - 1)])
                if not atas: Y[:, 2] *= -1; G = G[:, ::-1]
                kl = np.tile(s.sk * (.93 if atas else .98), (len(Y), 1)); kl[:na * 1] = rgb("#3A1D12") if atas else s.sk * .8
                l = jala(s.nama + "_kel", Y, G, bahan("kulit" + s.nama, None, .46, .22), kl); so = l.modifiers.new("t", "SOLIDIFY"); so.thickness = .022; so.offset = 1; l.parent = s.kepala; l.location = c; pas.append(l)
                if atas:   # garis bulu mata
                    cu = bpy.data.curves.new("bulu", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .016 + .006 * bool(s.pr); cu.bevel_resolution = 3; sp = cu.splines.new("POLY"); a2 = np.linspace(.10, math.pi - .10, 24); sp.points.add(23)
                    for i, aa in enumerate(a2): sp.points[i].co = (math.cos(aa) * R * 1.02, -math.sin(aa) * R * 1.03, .004, 1); sp.points[i].radius = .35 + .75 * math.sin(aa)
                    if s.pr:   # bulu mata lentik di ujung luar
                        for j in range(3):
                            aa = .16 + j * .17 if q > 0 else math.pi - .16 - j * .17; e = cu.splines.new("POLY"); e.points.add(2)
                            for i in range(3): L_ = 1.02 + i * .10; e.points[i].co = (math.cos(aa) * R * L_, -math.sin(aa) * R * L_, .004 + i * i * .014, 1); e.points[i].radius = .75 - .3 * i
                    cu.materials.append(bahan("bulu", rgb("#1C100B"), .5)); bl = bpy.data.objects.new("bulu", cu); bpy.context.scene.collection.objects.link(bl); bl.parent = l
            s.kel.append(pas)

    def _alis(s):
        s.alis = []; w = "#B9B4AB" if s.T.get("uban") else "#23140D"
        for q in (-1, 1):
            cu = bpy.data.curves.new("alis", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .046 if not s.pr else .031; cu.bevel_resolution = 4; sp = cu.splines.new("NURBS"); sp.points.add(5); sp.use_endpoint_u = True; cu.materials.append(bahan("alis" + w, rgb(w), .8, 0, 0, .4)); o = bpy.data.objects.new("alis", cu); bpy.context.scene.collection.objects.link(o); o.parent = s.kepala; s.alis.append((q, sp))

    def _atur_alis(s, naik, miring):
        """naik: -1..1; miring: + marah, - sedih"""
        for q, sp in s.alis:
            for i in range(6):
                t = i / 5; x = .13 + t * .44; z = s.mata[2] + s.rm + .085 + naik * .09 + .075 * math.sin(t * math.pi * .85) + miring * (t - .45) * .26; P = V(q * x, 0, z)
                y = -(max(0, 1 - (x / .83) ** 2 - ((z - .24) / .80) ** 2)) ** .5 * .90 + .045 + .08 * (z < .1); y = min(y, -.50 + .1 * t) - .035; sp.points[i].co = (P[0], y, P[2], 1); sp.points[i].radius = (.75, 1.1, 1.12, .95, .65, .3)[i]

    # ----- rambut, peci, kerudung -----
    def _tutup_kepala(s):
        T = s.T; tua = min(1, max(0, s.u)); bh = lambda w: bahan("kain" + w, rgb(w), .85, 0, .35, .35); kep = lambda P, e: gabung(telur(P, (0, .06, .24), (.86 - .05 * tua + e, .90 + e, .80 + e)), telur(P, (0, .10, -.20), (.70 + e, .66 + e, .60 + e)), .25)
        if not s.pr:
            w = "#C9C5BD" if T.get("uban") else "#17100D"
            def rmb(P):
                x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = kep(P, .055); d = d - .012 * np.sin(np.arctan2(x, y + .001) * 34) * np.clip(1 - np.abs(z), 0, 1); bt = np.where(y < -.05, .68 - .34 * np.abs(x), np.where(y < .14, .42 - (y + .05) * 1.9, -.62)); cam = (np.abs(x) > .60) & (y < .02) & (y > -.30); bt = np.where(cam, -.02 + .9 * np.abs(y + .12), bt); d = np.maximum(d, (bt - z) * .7)
                for q in (-1, 1): d = kurang(d, telur(P, (q * .90, .10, -.05), (.20, .23, .27)), .03)
                return d
            X, F = dari_rumus(rmb, (-1, -1, -.8), (1, 1.1, 1.2), .028); o = jala("rambut", X, F, bahan("rambut" + w, rgb(w), .45, 0, 0, .3)); o.parent = s.kepala
        if T.get("peci"):
            def pc(P):
                q = P - V(0, .07, .66); c, si = math.cos(-.10), math.sin(-.10); y = q[..., 1] * c - q[..., 2] * si; z = q[..., 1] * si + q[..., 2] * c; r = np.hypot(q[..., 0] / (.865 - .05 * tua), y / .925); return np.maximum((r - 1 + .045 * np.clip(z, 0, 1)) * .87, np.abs(z - .27) - .27) - .02
            X, F = dari_rumus(pc, (-1.1, -1.1, .2), (1.1, 1.25, 1.6), .026); o = jala("peci", X, F, bh(T["peci"])); o.parent = s.kepala
        j, km = T.get("jenggot", 0), T.get("kumis", 0)
        if j or km:
            w = "#E3E0D9" if T.get("uban") else "#1D130E"
            def jg(P):
                x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = np.full(x.shape, 9.); al = .012 * np.sin(x * 60 + z * 12) + .008 * np.sin(x * 95)
                if j: d = telur(P, (0, -.42, -.80 - .16 * j), (.40, .36, .20 + .24 * j)); d = gabung(d, telur(P, (0, -.20, -.66), (.66, .54, .28)), .15); d = np.maximum(d, z + .60 + .12 * np.cos(np.clip(x * 5, -3.1, 3.1)) - .5 * np.clip(np.abs(x) - .3, 0, 1) * .9); d = np.maximum(d, y + .10); d = d + al
                if j > .5 or km:
                    m = np.minimum(kapsul(P, (.04, -.845, -.375), (.27, -.72, -.46), .052, .022), kapsul(P, (-.04, -.845, -.375), (-.27, -.72, -.46), .052, .022)); d = gabung(d, m + al * .6, .03)
                return d
            X, F = dari_rumus(jg, (-.8, -1.05, -1.5), (.8, .1, -.2), .022); o = jala("jgt", X, F, bahan("jgt" + w, rgb(w), .7, 0, 0, .5)); o.parent = s.kepala
        s.krd = None
        if s.pr and s.badan:   # kerudung: menutup kepala lalu jatuh di bahu dan dada; bagian atas ikut kepala, bagian bawah ikut badan
            k = s.k; zb = (s.bahu - s.leher) / k - .92; lb = s.lb / k
            def kr(P):
                x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = kep(P, .10); d = gabung(d, telur(P, (0, .02, -.62), (.68, .66, .55)), .30); a = np.arctan2(x, -y); lp = .035 * np.sin(a * 9 + 1.3 * np.sin(z * 2)) * halus(-z, .9, 1.9)
                r = np.hypot(x / (lb * 1.32), y / (lb * 1.12)); bs = (r - .52 - .52 * halus(-z, .95, 2.0) - lp) * lb * .9; bs = np.maximum(bs, z + .95); d = gabung(d, bs, .34); d = np.maximum(d, zb - .62 + .10 * np.cos(a) - z)
                m = np.sqrt((x / (.665 - .03 * tua)) ** 2 + ((z + .10) / (.76 + .03 * tua)) ** 2 + (np.clip(z - .1, 0, 9) * x * .35) ** 2) - 1; d = kurang(d, np.maximum(m * .6, y + .05), .055); dalam = np.minimum(kep(P, .035), telur(P, (0, .02, -.6), (.6, .58, .5))); d = kurang(d, np.maximum(dalam, np.where(y < .1, -9., -9.)), .01); bd = np.maximum((r - .46 - .52 * halus(-z, .95, 2.0) - lp) * lb * .9, z + 1.02); return kurang(d, bd, .02)
            X, F = dari_rumus(kr, (-lb * 1.75 - .1, -lb * 1.6 - .3, zb - .8), (lb * 1.75 + .1, lb * 1.6 + .4, 1.25), .034); s.krd = jala("kerudung", X, F, bh(T["kerudung"])); s.krd0 = X; s.krd.parent = s.induk
        if s.pr:   # kain dalam menempel di dahi
            def dl(P): m = np.sqrt((P[..., 0] / .645) ** 2 + ((P[..., 2] + .10) / .70) ** 2) - 1; return np.maximum(np.maximum(np.abs(kep(P, .045)) - .012, -m * .5), P[..., 1] + .02)
            X, F = dari_rumus(dl, (-1, -1.05, -.9), (1, .1, 1.2), .026); o = jala("ciput", X, F, bh("#" + "".join(f"{int(int(T['baju'][i:i+2],16)*.72):02x}" for i in (1, 3, 5)))); o.parent = s.kepala

    # ----- badan -----
    def _tabung(s, nama, rr, bahan_, ns=64):
        """rr: [(z, rx, ry, cy)] dari bawah ke atas"""
        F = np.array([[a * ns + i, a * ns + (i + 1) % ns, (a + 1) * ns + (i + 1) % ns, (a + 1) * ns + i] for a in range(len(rr) - 1) for i in range(ns)]); o = jala(s.nama + nama, np.zeros((len(rr) * ns, 3)) + np.random.rand(len(rr) * ns, 3) * .001, F, bahan_); o.parent = s.induk; so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = .008; so.offset = -1; return o

    def _badan(s):
        T = s.T; bh = lambda w: bahan("kain" + w, rgb(w), .85, 0, .35, .35); s.ns = 72; s.zs = np.linspace(0, 1, 26)
        s.baju = s._tabung("_baju", [0] * 26, bh(T["baju"]), s.ns)
        if not s.pr and T["bawah"] == "sarung": s.bawah = s._tabung("_sarung", [0] * 26, s._sarung(T["kain"]), s.ns)
        def tb(w, r): cu = bpy.data.curves.new("t", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 1; cu.bevel_resolution = 8; cu.use_fill_caps = True; sp = cu.splines.new("NURBS"); sp.points.add(6); sp.order_u = 4; sp.use_endpoint_u = True; cu.resolution_u = 6; cu.materials.append(w); o = bpy.data.objects.new("t", cu); bpy.context.scene.collection.objects.link(o); o.parent = s.induk; return sp
        s.lengan = [tb(bh(T["baju"]), 0) for _ in (0, 1)]; kl = bahan("kulitp" + s.nama, s.sk, .46, .22); s.pgl = [tb(kl, 0) for _ in (0, 1)]; s.lh = tb(kl, 0)
        s.kaki = [tb(bh(T["kain"]) if T.get("bawah") == "celana" else kl, 0) for _ in (0, 1)]
        def kk(P): d = telur(P, (0, .01, .036), (.040, .055, .040)); d = gabung(d, telur(P, (0, -.075, .024), (.044, .070, .026)), .03); d = np.maximum(d, -P[..., 2]); 
        def kaki(P):
            d = gabung(telur(P, (0, .01, .040), (.040, .055, .044)), telur(P, (0, -.075, .026), (.046, .075, .028)), .03)
            for i, x in enumerate((-.030, -.012, .004, .018, .031)): d = gabung(d, telur(P, (x, -.142 + abs(i) * .007, .016), (.0125 - i * .001, .020, .014)), .008)
            return np.maximum(d, -P[..., 2])
        X, F = dari_rumus(kaki, (-.07, -.19, -.01), (.07, .09, .10), .005); s.tpk = []
        def sandal(P): d = np.maximum(np.minimum(telur(P * V(1, 1, 0), (0, -.075, 0), (.057, .092, 1)), telur(P * V(1, 1, 0), (0, .01, 0), (.046, .062, 1))), np.abs(P[..., 2] + .006) - .009); return np.minimum(d, np.maximum(np.abs(gabung(telur(P, (0, .01, .040), (.044, .06, .048)), telur(P, (0, -.075, .026), (.050, .079, .032)), .03)) - .003, np.abs(P[..., 1] + .075) - .022))
        X2, F2 = dari_rumus(sandal, (-.08, -.19, -.02), (.08, .10, .10), .005)
        for q in (-1, 1): sc = (.80 + .28 * min(1, s.u)); o = jala("kaki", X * V(-q, 1, 1) * sc, F if q < 0 else F[:, ::-1], kl); a = jala("sandal", X2 * sc, F2, bahan("sandal", rgb("#5B3A25"), .7)); a.parent = o; o.parent = s.induk; s.tpk.append(o)

    def _sarung(s, w):
        m = bpy.data.materials.new("sarung"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; L = t.links.new; b.inputs["Roughness"].default_value = .8; b.inputs["Sheen Weight"].default_value = .3; co = t.nodes.new("ShaderNodeAttribute"); co.attribute_name = "wr"; L(co.outputs["Color"], b.inputs["Base Color"]); return m

    def _tangan(s):
        def tgn(jari, jempol):
            def f(P):
                d = telur(P, (0, 0, -.050), (.040, .019, .046)); d = gabung(d, kapsul(P, (0, 0, .015), (0, 0, -.03), .024, .026), .02)
                for i, x in enumerate((-.029, -.010, .010, .028)):
                    tk = jari[i]; r = .0118 - .0012 * (i == 3); a = V(x, 0, -.083); L_ = (.040, .046, .043, .034)[i]; b1 = a + V(x * .25, -math.sin(tk) * L_ * .55, -math.cos(tk) * L_ * .55); b2 = b1 + V(x * .10, -math.sin(tk * 2.1) * L_ * .55, -math.cos(tk * 2.1) * L_ * .55); d = gabung(d, np.minimum(kapsul(P, a, b1, r * 1.08, r), kapsul(P, b1, b2, r, r * .9)), .010)
                a = V(-.030, -.004, -.030); b1 = a + V(-.026, -.010, -.020) * 1 + V(0, -.012, 0) * jempol; b2 = b1 + V(-.010 + .020 * jempol, -.006 - .010 * jempol, -.022); return gabung(d, np.minimum(kapsul(P, a, b1, .0150, .0130), kapsul(P, b1, b2, .0130, .0112)), .012)
            return dari_rumus(f, (-.085, -.085, -.165), (.06, .04, .05), .0045)
        bentuk = {"santai": ((.35, .42, .48, .55), .3), "buka": ((.05, .03, .03, .06), 0), "tunjuk": ((.03, 1.25, 1.3, 1.35), .9), "kepal": ((1.3, 1.3, 1.3, 1.3), 1), "pegang": ((.75, .8, .85, .9), .6)}; s.tgn = [{}, {}]; kl = bahan("kulitp" + s.nama, s.sk, .46, .22); sc = .86 + .22 * min(1, s.u)
        for n, (j, jp) in bentuk.items():
            X, F = tgn(j, jp)
            for i, q in enumerate((-1, 1)): o = jala("tgn", X * V(-q, 1, 1) * sc, F if q < 0 else F[:, ::-1], kl); o.parent = s.induk; o.hide_render = True; s.tgn[i][n] = o

    def _spl(s, sp, titik_, jari):
        """tujuh titik lengkung + jari-jari"""
        T_ = np.asarray(titik_); u = np.linspace(0, len(T_) - 1, 7); i = np.minimum(u.astype(int), len(T_) - 2); P = T_[i] + (T_[i + 1] - T_[i]) * (u - i)[:, None]; r = np.interp(u, np.arange(len(jari)), jari)
        for a in range(7): sp.points[a].co = (*P[a], 1); sp.points[a].radius = r[a]

    def raut(s, mulut="tutup", lirik=(0, 0), kedip=0, sipit=0, alis=(0, 0)):
        for n, l in s.muka.items():
            for o in l: o.hide_render = n != mulut
        for o in s.wajah(mulut): o.hide_render = False
        for o in s.bola: o.rotation_euler = (math.radians(-lirik[1]), 0, math.radians(lirik[0]))
        for q, (at, bw) in zip((-1, 1), s.kel):
            bk = 43 - 7 * max(0, s.u - 1); d = (1 - kedip) * (bk - 26 * sipit); at.rotation_euler = (math.radians(-d - 4 + min(0, lirik[1]) * -.4), math.radians(q * -4), 0); bw.rotation_euler = (math.radians((1 - kedip) * (40 - 22 * sipit) + 4 * (1 - kedip)), 0, 0)
        s._atur_alis(*alis)

    # ----- sikap: dipanggil tiap gambar -----
    def sikap(s, pos=(0, 0), arah=0, kep=(0, 0, 0), lirik=(0, 0), kedip=0, sipit=0, mulut="tutup", alis=(0, 0), kiri=None, kanan=None, tk="santai", tn="santai", rk=None, rn=None, langkah=None, condong=0, lompat=0, sila=False, napas=0, goyang=0):
        """kep = (toleh, angguk, miring) derajat; kiri/kanan = letak pergelangan tangan dari tengah bahu, satuan panjang lengan; langkah = fase 0..1"""
        T = s.T; tua = min(1, max(0, s.u)); ns, zs = s.ns, s.zs; a = np.linspace(0, 2 * math.pi, ns, endpoint=False); turun = s.pinggul - .10 - .03 * tua if sila else 0; gl = math.radians(goyang)
        naik = lompat + (abs(math.sin(langkah * 2 * math.pi)) * .018 if langkah is not None else 0); s.induk.location = (pos[0], pos[1], naik); s.induk.rotation_euler = (0, 0, math.radians(arah)); cd = math.tan(math.radians(condong)); gx = lambda z: math.tan(gl) * max(0, z - .1)
        miring = lambda z: -cd * max(0, z - (s.pinggul - turun)); np_ = 1 + .012 * math.sin(napas * 2 * math.pi)
        # kepala
        hz = s.leher + .80 * s.k - turun; s.kepala.location = (gx(hz), miring(hz) - .010, hz + .004 * math.sin(napas * 2 * math.pi)); R = Matrix.Rotation(math.radians(kep[0]), 3, "Z") @ Matrix.Rotation(math.radians(kep[1] + condong * .5), 3, "X") @ Matrix.Rotation(math.radians(kep[2] + goyang), 3, "Y"); s.kepala.rotation_euler = R.to_euler()
        s.raut(mulut, lirik, kedip, sipit, alis)
        # pakaian
        fold = lambda k_, z, n1=8, f=0: 1 + k_ * np.sin(a * n1 + f + 1.2 * math.sin(z * 9)); L1 = 0 if langkah is None else math.sin(langkah * 2 * math.pi); hem = s.leher * .20 if False else None
        X = []; bz = .035 if s.pr else s.pinggul - (.145 if not sila else .02) * (.75 + .4 * tua); top = s.bahu + .035
        for t in zs:
            z = bz + (top - bz) * t; tt = (z - bz) / (top - bz); bh_ = s.lb * (1.02 + .10 * s.g); 
            if s.pr: lebar = np.interp(tt, [0, .35, .62, .86, .96, 1], [s.lb * 1.75, s.lb * 1.38, s.lb * 1.08, s.lb * 1.02, s.lb * .70, s.lb * .34]); dalam = lebar * np.interp(tt, [0, .6, 1], [.86, .84, .95])
            else: pr = s.lb * (1.14 + .5 * max(0, s.g)); lebar = np.interp(tt, [0, .22, .55, .82, .945, 1], [pr * 1.10, pr * 1.02, pr * .97, s.lb * 1.02, s.lb * .72, s.lb * .36]); dalam = lebar * np.interp(tt, [0, .35, .9, 1], [.88, .86 + .2 * max(0, s.g), .78, .96])
            f = fold(.055 * (1 - tt) ** 1.5 if s.pr else .028 * (1 - tt) ** 2, z, 9 if s.pr else 7); zz = z - turun * (1 if not s.pr else tt ** .5 if sila else 0)
            if sila: k_ = max(0, 1 - tt * 2.6); lebar = lebar * (1 + k_ * (.75 if s.pr else .25)); dalam = dalam * (1 + k_ * (.7 if s.pr else .2)); zz = max(zz, .03 + tt * .1) if s.pr else zz
            dy = np.zeros(ns); 
            if langkah is not None and s.pr: dy = L1 * np.sin(a) * 0 + (np.where(np.cos(a) > 0, 1, -1) * L1 * .05) * (1 - tt) ** 2
            X.append(np.c_[np.cos(a) * lebar * f * np_ + gx(zz), np.sin(a) * dalam * f * np_ + miring(zz) + dy + .008, np.full(ns, zz) + .010 * (1 - tt) ** 4 * np.sin(a * 5)])
        X = np.vstack(X); s.baju.data.vertices.foreach_set("co", X.astype("f").ravel()); s.baju.data.update()
        if not s.pr:   # lis di dada, warna sarung
            if not s.baju.data.color_attributes.get("wr"):
                x, z = X[:, 0], X[:, 2]; m = halus(-np.abs(x), -.021 - .006 * tua, -.017 - .006 * tua) * (X[:, 1] < 0) * (z > s.bahu - .19 - .05 * tua); m = np.maximum(m, (np.repeat(zs, ns) > .955)); C = rgb(T["baju"]) * (1 - m[:, None]) + rgb(T["lis"]) * m[:, None]; beri_warna(s.baju.data, C); s.baju.data.materials[0] = bahan("bajuw", None, .85, 0, .35, .35)
        if hasattr(s, "bawah"):
            X = []; zt = s.pinggul + .02
            for t in zs:
                z = .045 + (zt - .045) * t; lebar = s.lb * np.interp(t, [0, .5, 1], [1.13, 1.17, 1.05]) * (1 + .5 * max(0, s.g)); dalam = lebar * .82; f = 1 + .020 * (1 - t) * np.sin(a * 6 + 1) ; zz = z - turun; y0 = 0
                if sila: k_ = 1 - t; zz = .02 + t * .20; lebar = lebar * (1.95 - .8 * t); dalam = dalam * (1.75 - .7 * t); y0 = -.05 * k_
                dy = np.where(np.cos(a) > 0, 1, -1) * np.minimum(1, np.abs(np.cos(a)) * 1.6) * L1 * .075 * (1 - t) ** 1.2; X.append(np.c_[np.cos(a) * lebar * f + gx(zz), np.sin(a) * dalam * f + dy + y0 + miring(zz), np.full(ns, zz)])
            X = np.vstack(X); s.bawah.data.vertices.foreach_set("co", X.astype("f").ravel()); s.bawah.data.update()
            if not s.bawah.data.color_attributes.get("wr"):   # kotak-kotak sarung
                w = rgb(T["kain"]); u = np.tile(a, len(zs)) * 7 / math.pi % 1; vv = np.repeat(zs, ns) * 5.2 % 1; g = lambda p, c, l: halus(-np.abs(p - c), -l - .02, -l + .02); m = np.maximum(g(u, .5, .10), g(vv, .5, .07)) * .55; m2 = np.maximum(g(u, .75, .03), g(vv, .72, .02)) * .8; C = w * (1 - m[:, None]) + w * .45 * m[:, None]; C = C * (1 - m2[:, None]) + rgb("#F2E3C2") * m2[:, None]; beri_warna(s.bawah.data, C)
        s._spl(s.lh, [(0, .012, s.bahu - turun - .01), (gx(hz), miring(hz) + .012, hz - .45 * s.k)], [.050 + .014 * tua, .046 + .012 * tua])
        # tangan: dua ruas dengan siku
        pj = (.285 + .175 * tua) * (1 if s.u <= 1 else .95); s.pj = pj; zbh = s.bahu - turun - .025
        for i, (q, tj, rt, bn) in enumerate(((-1, kanan, rn, tn), (1, kiri, rk, tk))):
            tj = V(q * .42, -.10, -.92) if tj is None else V(*tj); b_ = V(q * s.lb * .86 + gx(zbh), miring(zbh) + .004, zbh); w = b_ + tj * pj - (V(q * s.lb * .5, 0, 0) if False else 0); d = w - b_; L_ = np.linalg.norm(d); mx = pj * .985
            if L_ > mx: d *= mx / L_; w = b_ + d; L_ = mx
            h2 = math.sqrt(max(0, (pj / 2) ** 2 - (L_ / 2) ** 2)); tk_ = V(q * .55, .55, -.62); tk_ -= d * (tk_ @ d) / (d @ d + 1e-9); tk_ /= np.linalg.norm(tk_) + 1e-9; e = b_ + d / 2 + tk_ * h2; r0 = .046 + .016 * tua + .012 * max(0, s.g); ar = (w - e) / (np.linalg.norm(w - e) + 1e-9)
            dlm = V(-q * s.lb * .30, 0, .012); s._spl(s.lengan[i], [b_ + dlm, b_ + (e - b_) * .35, e + tk_ * .004, w - ar * .012], [r0 * .95, r0 * 1.04, r0 * .98, r0 * 1.06]); s._spl(s.pgl[i], [e, e + (w - e) * .8, w + ar * .012, w + ar * .02], [.02, .024, .023, .023])
            for n, o in s.tgn[i].items(): o.hide_render = n != bn
            o = s.tgn[i][bn]; Z = Vector(-ar); dp = Vector(rt if rt is not None else (0 + -q * .75, -.55, 0)); dp = (dp - Z * dp.dot(Z)); dp = dp.normalized() if dp.length > 1e-4 else Vector((0, -1, 0)); Yv = -dp; Xv = Yv.cross(Z).normalized(); M = Matrix((Xv, Yv, Z)).transposed().to_4x4(); M.translation = Vector(w); o.matrix_local = M
        # kaki
        for i, q in enumerate((-1, 1)):
            xk = q * s.lb * .52; fase = 0 if langkah is None else (langkah + (0 if q > 0 else .5)) % 1; maju = 0; angkat = 0; pt = 0
            if langkah is not None: maju = -math.cos(fase * 2 * math.pi) * (.10 + .05 * tua); angkat = max(0, math.sin(fase * 2 * math.pi)) * .055; pt = -math.sin(fase * 2 * math.pi) * 18
            if sila: a_ = V(q * .02 - q * .10, -.20 - .02 * i, .05); lt = V(q * s.lb * 2.0, -.10, .10); pg = V(q * s.lb * .5, .01, .11); jj = [.075, .072, .056, .046]
            else: a_ = V(xk, maju + .012, .065 + angkat); pg = V(xk * .92, 0, s.pinggul); lt = (a_ + pg) / 2 + V(0, -.012 - angkat * .8, 0); jj = [.070, .062, .055, .056]
            jj = [v * (.82 + .30 * tua + .3 * max(0, s.g)) * (1 if T.get("bawah") == "celana" else .68) for v in jj]
            s._spl(s.kaki[i], [pg, lt, a_ + (lt - a_) * .3, a_], jj); o = s.tpk[i]; o.location = Vector(a_ - V(0, .012, .055)); o.rotation_euler = (math.radians(-pt if not sila else 70), 0, math.radians(q * (8 if not sila else 100))); o.hide_render = bool(sila and s.pr)
        if s.krd:   # kerudung: gabungan gerak kepala dan badan
            X = s.krd0 * s.k; Rn = np.array(R); pk = np.array(s.kepala.location); A = X @ Rn.T + pk; zz = X[:, 2] + hz; B_ = np.c_[X[:, 0] * 1 + np.array([gx(q) for q in (hz - .3 * s.k,)])[0], X[:, 1] + miring(s.bahu - turun), zz]; w = halus(X[:, 2] / s.k, -1.35, -.78)[:, None]; Y = A * w + B_ * (1 - w); s.krd.data.vertices.foreach_set("co", Y.astype("f").ravel()); s.krd.data.update()
