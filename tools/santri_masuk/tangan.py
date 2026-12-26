"""Tangan santri untuk halaman masuk (Blender/bpy): pegang = jari menggenggam tepi kotak, tutup = telapak menutup mata.
MPFB=<mpfb2> python3 tools/santri_masuk/tangan.py <folder hasil> [pegang|tutup|sapa] [--cepat]
Bentuk tangan: MakeHuman/MPFB2 (CC0), sama dengan tokoh Games Islami."""
import math, os, sys
import numpy as np
import bpy
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "adegan"))
import badan as B
n = lambda *a: np.array(a, float); S = B.sumbu; satu = lambda a: a / np.linalg.norm(a)
JARI = ("index", "middle", "ring", "pinky")
PX = 1600   # piksel per meter dunia tangan (tangan ± 0,17 m)


def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1,)


def tangan(tekuk, renggang, jempol, kf):
    """kulit tangan kanan pada bingkai sendiri: pergelangan = 0, jari ke +z, punggung tangan ke -y. kf = bingkai akhir (3x3)"""
    v = B.ke_blender(B.bentuk("male", {"child": .45, "young": .55}, 0, .1)); J = B.sendi(v); w0 = J["hand_r"][0]
    d = satu(J["middle_01_r"][0] - w0); s = J["index_01_r"][0] - J["pinky_01_r"][0]; s = satu(s - d * (s @ d)); p = np.cross(d, s)   # sisi ke jempol; p = arah telapak atau punggung
    lengkung = J["middle_03_r"][1] - J["middle_01_r"][0]
    if lengkung @ p < 0: p = -p   # jari sedikit melengkung ke telapak -> p = arah telapak
    A = np.stack([s, p, d]); G = {}; nama = [k for k in B.URUT if k.endswith("_r") and k.startswith(("lowerarm", "hand", "thumb") + JARI)]
    for k in nama:
        h = J[k][0]; q = RIG_INDUK(k); Rp, Tp = G.get(q, (np.eye(3), np.zeros(3))); R0 = np.eye(3); f = k.split("_")[0]
        if f in JARI:
            i, r = JARI.index(f), int(k.split("_")[1]) - 1; ax = np.cross(d, p); R0 = S(ax, tekuk[i][r])
            if r == 0: b_ = J[k][1] - h; sd = math.degrees(math.atan2(b_ @ s, b_ @ d)); R0 = R0 @ S(np.cross(s, d), sd - renggang[i])   # arah jari disetel ke sudut renggang (derajat ke sisi jempol)
        elif f == "thumb":
            r = int(k.split("_")[1]) - 1; R0 = S(np.cross(d, p), jempol[r][0]) @ S(p, jempol[r][1])
        R = Rp @ R0; G[k] = (R, Rp @ h + Tp - R @ h)
    W = B.BOBOT; v = v.copy(); v0 = v.copy()
    for f in JARI:   # jari sedikit lebih gemuk, seperti tokoh film animasi
        for r_ in "123":
            k = f"{f}_0{r_}_r"; h, u = J[k]; a = satu(u - h); q = v0 - h; tegak = q - (q @ a)[:, None] * a; v = v + W[:, B.URUT.index(k)][:, None] * tegak * .20
    out = np.zeros_like(v)
    for k in nama: R, T = G[k]; out += W[:, B.URUT.index(k)][:, None] * (v @ R.T + T)
    jl = W[:, [B.URUT.index(k) for k in nama]].sum(1); fb = [f for f, g in zip(B.F, B.FG) if g == "body" and min(jl[i] for i in f) > .98]
    X = (out - w0) @ A.T   # s, p, d
    sendi2 = {k: (G[k][0] @ J[k][0] + G[k][1] - w0) @ A.T for k in nama}; return X, fb, sendi2


def RIG_INDUK(k): return B.RIG[k].get("parent") or ""


def jala(nama, X, F, m, halus=2):
    pk = sorted({i for f in F for i in f}); q = {i: k for k, i in enumerate(pk)}; me = bpy.data.meshes.new(nama); me.from_pydata([tuple(map(float, X[i])) for i in pk], [], [[q[i] for i in f] for f in F]); me.update()
    o = bpy.data.objects.new(nama, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for f in me.polygons: f.use_smooth = True
    if halus: a = o.modifiers.new("s", "SUBSURF"); a.levels = a.render_levels = halus
    return o


def bahan(nama, w, kasar, sss=0, kerut=0, kilau=.3):
    m = bpy.data.materials.new(nama); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; L = t.links.new; b.inputs["Base Color"].default_value = rgb(w); b.inputs["Roughness"].default_value = kasar; b.inputs["Specular IOR Level"].default_value = kilau
    if sss: b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (1, .35, .2); b.inputs["Subsurface Scale"].default_value = .008
    if kerut:
        ns = t.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 700; bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = kerut; bp.inputs["Distance"].default_value = .0004; L(ns.outputs[0], bp.inputs["Height"]); L(bp.outputs[0], b.inputs["Normal"])
    return m


def lengan(kf, asal, arah, panjang):
    """lengan baju longgar bertepi sulam emas; asal = pergelangan, arah = ke siku"""
    a = satu(arah); u = satu(np.cross(a, n(0, 1, 0))); w = np.cross(a, u); nt, nz = 96, 60; Q = []; C = []
    for iz in range(nz):
        t = iz / (nz - 1); L = panjang * t
        for i in range(nt):
            f = i / nt * 2 * math.pi; r = .046 + .034 * t + min(1, t * 5) * (.0030 * math.sin(3 * f + 7 * t + 1) + .0022 * math.sin(19 * t + 3 * math.sin(f + 1) + 2 * f) + .0016 * math.sin(33 * t - 2 * f + 4 * math.sin(2 * f)))
            Q.append(asal + a * (L - .018 + .006 * math.cos(f)) + (u * math.cos(f) * r * 1.05 + w * math.sin(f) * r * .82))
    Fk = [[z * nt + i, z * nt + (i + 1) % nt, (z + 1) * nt + (i + 1) % nt, (z + 1) * nt + i] for z in range(nz - 1) for i in range(nt)]
    o = jala("lengan", np.array(Q), Fk, bahan("kain", "#EDE8E4", .85, 0, .5, .2), 1); o.modifiers.new("t", "SOLIDIFY").thickness = .003
    em, pt = bahan("emas", "#D0A24A", .45, 0, 0, .5), bahan("alas", "#F6EBD2", .8, 0, .4, .2); o.data.materials.append(pt)
    for f in o.data.polygons:
        z = f.index // nt; f.material_index = 1 if 1 <= z <= 6 else 0
    def titik(z, f): i = f / (2 * math.pi) * nt; i0 = int(i) % nt; k = i - int(i); z0 = int(z); kz = z - z0; g = lambda a_, b_: np.array(Q[a_ * nt + b_ % nt]); P = (g(z0, i0) * (1 - k) + g(z0, i0 + 1) * k) * (1 - kz) + (g(z0 + 1, i0) * (1 - k) + g(z0 + 1, i0 + 1) * k) * kz; c = asal + a * ((P - asal) @ a); return P + satu(P - c) * .0022
    def benang(fz, tebal, N=720):
        cu = bpy.data.curves.new("b", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = tebal; sp = cu.splines.new("POLY"); sp.points.add(N - 1); sp.use_cyclic_u = True
        for i in range(N): f = i / N * 2 * math.pi; sp.points[i].co = (*map(float, titik(fz(f), f)), 1)
        ob = bpy.data.objects.new("b", cu); bpy.context.collection.objects.link(ob); cu.materials.append(em)
    benang(lambda f: .9, .0011); benang(lambda f: 7.1, .0011)
    for fs in (0, math.pi): benang(lambda f: 4 + 2.0 * math.sin(16 * f + fs), .0009)
    return o


def panggung(cepat):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; R = sc.render; R.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 24 if cepat else 128; sc.cycles.use_denoising = True; R.film_transparent = True; sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (1, .96, .92, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .55
    from mathutils import Vector
    for loc, e, sz, c in (((-.5, -1.0, .9), 9, .6, (1, .95, .88)), ((.9, -.7, .3), 2.5, .8, (1, .93, .88)), ((.3, .7, .7), 5, .5, (1, .9, .8))):
        l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = sz; l.color = c; o = bpy.data.objects.new("l", l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o)
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; co = bpy.data.objects.new("c", cam); bpy.context.collection.objects.link(co); sc.camera = co; return sc, co


def potret(sc, co, x0, x1, z0, z1, nama, px=PX):
    k = max(x1 - x0, z1 - z0); co.data.ortho_scale = k; co.location = ((x0 + x1) / 2, -2, (z0 + z1) / 2); co.rotation_euler = (math.pi / 2, 0, 0); sc.render.resolution_x, sc.render.resolution_y = round((x1 - x0) * px), round((z1 - z0) * px); sc.render.filepath = os.path.abspath(nama); sc.render.image_settings.color_mode = "RGBA"; bpy.ops.render.render(write_still=True)


KULIT = ("kulit", "#E2A27C", .5, .25, 0, .3)
def pegang(keluar, cepat):
    sc, co = panggung(cepat); X, F, J = tangan([(22, 82, 30), (20, 86, 30), (22, 84, 30), (26, 76, 30)], (-1, 0, 0, 1), [(20, 0), (10, 0), (10, 0)], None)
    # telapak menghadap kamera (-y), jari ke atas lalu melipat ke depan tepi kotak (z = 0, muka kotak y = 0)
    K = np.stack([n(1, 0, 0), n(0, -1, 0), n(0, 0, 1)], 1); K = K if np.linalg.det(K) * TANDA > 0 else K @ np.diag([-1, 1, 1])
    M = (S([1, 0, 0], 38) @ K).T; W = B.BOBOT; kl = bahan(*KULIT); arah = 1 if (J["index_01_r"] @ M)[0] > (J["pinky_01_r"] @ M)[0] else -1
    for i, q in enumerate(JARI):   # tiap jari didudukkan rapi berjajar di atas tepi kotak (telapaknya tersembunyi di balik kotak)
        wj = W[:, [B.URUT.index(f"{q}_0{r}_r") for r in "123"]].sum(1); Fj = [f for f in F if min(wj[k] for k in f) > .5]; pip, uj = J[q + "_02_r"] @ M, J[q + "_03_r"] @ M; Y = X @ M - pip
        d = uj - pip; mau = arah * (-3, 0, 3, 7)[i]; kini = math.degrees(math.atan2(d[0], -d[2])); R = S([0, 1, 0], kini + mau); Y = Y @ R.T   # condong jari di layar
        jala("t", Y + n(arah * (.0312, .0104, -.0104, -.0300)[i], -.004, (.0050, .0068, .0056, .0022)[i]), Fj, kl)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .003, -.25)); q = bpy.context.object; q.scale = (.6, .006, .5); q.is_holdout = True
    potret(sc, co, -.055, .055, -.045, .030, f"{keluar}/pegang.png", 3200)


def tutup(keluar, cepat, nama="tutup", renggang=(-3, 0, 2, 4), balik=0, condong=22):
    sc, co = panggung(cepat); X, F, J = tangan([(8, 14, 8), (6, 14, 8), (8, 16, 8), (12, 20, 10)], renggang, [(6, 14), (4, 0), (6, 0)], None)
    K = np.stack([n(1, 0, 0), n(0, 1, 0), n(0, 0, 1)], 1); K = K if np.linalg.det(K) * TANDA > 0 else K @ np.diag([-1, 1, 1])
    Y = X @ (S([0, 1, 0], condong) @ S([0, 0, 1], balik) @ K).T; jala("t", Y, F, bahan(*KULIT)); lengan(None, n(0, 0, 0), n(-math.tan(math.radians(condong)), 0, -1), .34)
    potret(sc, co, -.26, .16, -.36, .20, f"{keluar}/{nama}.png")


def sapa(keluar, cepat): tutup(keluar, cepat, "sapa", (7, 2, -4, -12), 180, 8)   # telapak menghadap kamera, melambai


_v = B.ke_blender(B.bentuk("male", {"child": .45, "young": .55}, 0, .1)); _J = B.sendi(_v); _d = _J["middle_01_r"][0] - _J["hand_r"][0]; _s = _J["index_01_r"][0] - _J["pinky_01_r"][0]; _p = np.cross(_d, _s); TANDA = -1 if (_J["middle_03_r"][1] - _J["middle_01_r"][0]) @ _p < 0 else 1
TANDA = TANDA * (1 if np.linalg.det(np.stack([satu(_s), satu(_p), satu(_d)])) > 0 else -1)
if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; os.makedirs(a[0], exist_ok=True)
    for x in a[1:] or ("pegang", "tutup", "sapa"): globals()[x](a[0], "--cepat" in sys.argv)
