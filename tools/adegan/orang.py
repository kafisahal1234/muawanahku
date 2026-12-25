"""Menggambar tokoh Games Islami dalam bentuk 3D (Blender/bpy, Cycles).
python3 tools/adegan/orang.py <folder hasil> [tokoh[.pose] ...] [--cepat]"""
import json, math, os, sys, time
import numpy as np
import bpy, bmesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import badan as B
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "film"))
import boneka as K

PX = int(os.environ.get("PX", 400))          # piksel per meter
RAS = (("asian", 0.75), ("african", 0.12), ("caucasian", 0.13))
MATA = [(f"eyes/{s}-eye-{a}", b) for s in "lr" for a, b in (("scale-incr", 2.1), ("height2-incr", .8), ("trans-out", .25), ("bag-decr", .6))] + [("head/head-round", .7), ("mouth/mouth-angles-up", 1.6), ("mouth/mouth-scale-horiz-incr", .7), ("mouth/mouth-dimples-in", .5), ("nose/nose-scale-horiz-decr", .35), ("nose/nose-scale-vert-decr", .45), ("nose/nose-scale-depth-decr", .4)]
ANAK = MATA + [("head/head-fat-incr", .35), ("head/head-age-decr", .6)]
BIBIR = sum(np.abs(B.target(f"mouth/mouth-{x}lip-volume-incr")).sum(1) for x in ("lower", "upper"))
# jk, umur, tinggi, berat, lain; baju, bawahan (warna, jenis), tutup kepala
TOKOH = {
    "adik": dict(umur={"child": 1}, lain=ANAK, baju="#2C9486", kain="#26333F", jenis="celana", peci="#15181C"),
    "teman": dict(umur={"child": .9, "young": .1}, berat=.35, lain=ANAK, baju="#D9762B", kain="#3E3D5C", jenis="celana", peci="#F1ECE0"),
    "santri": dict(umur={"child": .75, "young": .25}, berat=-.3, lain=ANAK, baju="#5486BF", kain="#6B2F3A", jenis="sarung", peci="#15181C"),
    "musyrif": dict(umur={"young": 1}, tinggi=-.25, lain=MATA, baju="#2F6E58", kain="#30344F", jenis="sarung", peci="#15181C", jenggot=.35),
    "guru": dict(umur={"young": .75, "old": .25}, tinggi=-.2, berat=.2, lain=MATA, baju="#F2EFE8", kain="#22594A", jenis="sarung", peci="#F4F1E9", jenggot=.8, lis="#BFA668"),
    "ayah": dict(umur={"young": .7, "old": .3}, tinggi=-.2, berat=.3, lain=MATA, baju="#E3D3B0", kain="#7E2B37", jenis="sarung", peci="#15181C"),
    "kakek": dict(umur={"old": .8, "young": .2}, tinggi=-.5, lain=MATA, baju="#D8CBAE", kain="#4A4E74", jenis="sarung", peci="#F4F1E9", jenggot=1, uban=1),
    "kakak": dict(jk="female", umur={"child": .6, "young": .4}, lain=ANAK, baju="#6C50AE", kain="#5A4296", jenis="gamis", kerudung="#C3AEE8"),
    "ibu": dict(jk="female", umur={"young": .85, "old": .15}, tinggi=-.2, lain=MATA, baju="#A43F60", kain="#8C3450", jenis="gamis", kerudung="#EDBBC8"),
    "putri": dict(jk="female", umur={"child": 1}, lain=ANAK, baju="#E0A52E", kain="#E0A52E", jenis="gamis", kerudung="#FBE7B2"),
    "ustadzah": dict(jk="female", umur={"young": 1}, tinggi=-.2, lain=MATA, baju="#2F5F8F", kain="#2F5F8F", jenis="gamis", kerudung="#E8EEF5"),
    "nenek": dict(jk="female", umur={"old": .75, "young": .25}, tinggi=-.5, berat=.3, lain=MATA, baju="#55735A", kain="#446049", jenis="gamis", kerudung="#EFE6D3"),
}
n = lambda *a: np.array(a, float)
S = B.sumbu
# arah tulang (x kanan layar bila menghadap kamera, -y ke kamera, z atas); l = lengan di sisi +x
JATUH = {"upperarm_l": n(.24, .02, -1), "lowerarm_l": n(.12, -.22, -1), "upperarm_r": n(-.24, .02, -1), "lowerarm_r": n(-.12, -.22, -1)}
KAKI = {"thigh_l": n(.05, 0, -1), "calf_l": n(.02, .04, -1), "thigh_r": n(-.05, 0, -1), "calf_r": n(-.02, .04, -1)}
SILA = {"thigh_l": n(.82, -.62, .02), "calf_l": n(-1, -.12, -.12), "thigh_r": n(-.82, -.62, .02), "calf_r": n(1, -.32, -.10), "foot_l": n(-.9, -.3, -.25), "foot_r": n(.9, -.4, -.2),
        "upperarm_l": n(.3, -.25, -1), "lowerarm_l": n(-.05, -.95, -.38), "upperarm_r": n(-.3, -.25, -1), "lowerarm_r": n(.05, -.95, -.38)}
POSE = {
    "diam": {**KAKI, **JATUH},
    "sapa": {**KAKI, **JATUH, "upperarm_r": n(-.85, -.25, -.35), "lowerarm_r": n(-.28, -.3, 1), "hand_r": S([0, 1, 0], 0)},
    "tunjuk": {**KAKI, **JATUH, "upperarm_r": n(-.5, -.75, -.25), "lowerarm_r": n(-.55, -.8, .22)},
    "ulur": {**KAKI, **JATUH, "upperarm_r": n(-.2, -.5, -.85), "lowerarm_r": n(-.2, -1, .12), "upperarm_l": n(.2, -.45, -.85), "lowerarm_l": n(.12, -1, .1)},
    "marah": {**KAKI, "upperarm_l": n(.75, .3, -.75), "lowerarm_l": n(-.65, -.55, -.45), "upperarm_r": n(-.75, .3, -.75), "lowerarm_r": n(.65, -.55, -.45), "head": S([1, 0, 0], 8)},
    "duduk": {**SILA},
    "senang": {**KAKI, "upperarm_l": n(.72, -.35, -.42), "lowerarm_l": n(.34, -.3, 1), "upperarm_r": n(-.72, -.35, -.42), "lowerarm_r": n(-.34, -.3, 1), "head": S([1, 0, 0], -6)},
    "doa": {**KAKI, "upperarm_l": n(.18, -.42, -.9), "lowerarm_l": n(-.12, -.75, .62), "upperarm_r": n(-.18, -.42, -.9), "lowerarm_r": n(.12, -.75, .62), "head": S([1, 0, 0], 7)},
    "sedih": {**KAKI, "upperarm_l": n(.17, -.06, -1), "lowerarm_l": n(-.10, -.30, -1), "upperarm_r": n(-.17, -.06, -1), "lowerarm_r": n(.10, -.30, -1), "head": S([1, 0, 0], 13)},
    "kaget": {**KAKI, "upperarm_l": n(.50, -.30, -.75), "lowerarm_l": n(-.22, -.38, 1), "upperarm_r": n(-.50, -.30, -.75), "lowerarm_r": n(.22, -.38, 1), "head": S([1, 0, 0], -5)},
    "jalan": {"thigh_l": n(.03, -.38, -1), "calf_l": n(.02, .05, -1), "thigh_r": n(-.03, .30, -1), "calf_r": n(-.02, .62, -1), "foot_r": n(-.05, -.5, -.9), "upperarm_l": n(.2, .38, -1), "lowerarm_l": n(.05, .05, -1), "upperarm_r": n(-.2, -.38, -1), "lowerarm_r": n(-.05, -.75, -.8)},
}

# v18.6 peraga praktik ibadah (adik, tampak samping untuk sholat, tampak depan untuk bersuci): peraga_<nama>
SEDEKAP = {"upperarm_l": n(.22, -.05, -1), "lowerarm_l": n(-.95, -.62, .12), "upperarm_r": n(-.22, -.05, -1), "lowerarm_r": n(.95, -.70, .16)}
PERAGA = {
    "berdiri": {**KAKI, **SEDEKAP, "head": S([1, 0, 0], 12)},
    "takbir": {**KAKI, "upperarm_l": n(.62, -.18, -.62), "lowerarm_l": n(.02, -.22, 1), "upperarm_r": n(-.62, -.18, -.62), "lowerarm_r": n(-.02, -.22, 1), "head": S([1, 0, 0], 6)},
    "ruku": {**KAKI, "spine_01": n(0, -1, .02), "upperarm_l": n(.14, .50, -1), "lowerarm_l": n(-.12, .60, -1), "upperarm_r": n(-.14, .50, -1), "lowerarm_r": n(.12, .60, -1)},
    "itidal": {**KAKI, "upperarm_l": n(.12, .02, -1), "lowerarm_l": n(.04, -.08, -1), "upperarm_r": n(-.12, .02, -1), "lowerarm_r": n(-.04, -.08, -1), "head": S([1, 0, 0], 8)},
    "sujud": {"thigh_l": n(.10, -.05, -1), "calf_l": n(0, 1, .30), "thigh_r": n(-.10, -.05, -1), "calf_r": n(0, 1, .30), "foot_l": n(0, -.42, -.90), "foot_r": n(0, -.42, -.90), "spine_01": n(0, -1, -.70), "neck_01": n(0, -1, -.52), "head": S([1, 0, 0], -14),
              "upperarm_l": n(.62, .10, -.42), "lowerarm_l": n(.02, -.80, -.44), "hand_l": n(0, -1, -.02), "upperarm_r": n(-.62, .10, -.42), "lowerarm_r": n(-.02, -.80, -.44), "hand_r": n(0, -1, -.02)},
    "duduk": {"thigh_l": n(.16, -1, -.16), "calf_l": n(-.12, 1, .04), "thigh_r": n(-.16, -1, -.16), "calf_r": n(.02, 1, .27), "foot_l": n(-.5, .8, -.1), "foot_r": n(0, -.25, -1), "upperarm_l": n(.14, -.05, -1), "lowerarm_l": n(.02, -.88, -.62), "upperarm_r": n(-.14, -.05, -1), "lowerarm_r": n(-.02, -.88, -.62), "head": S([1, 0, 0], 14)},
    "diam": {**KAKI, **JATUH}, "niat": {**KAKI, **JATUH, "upperarm_r": n(-.22, -.05, -1), "lowerarm_r": n(.85, -.75, .42)},
    "wajah": {**KAKI, "upperarm_l": n(.42, -.80, -.02), "lowerarm_l": n(-.50, -.02, 1), "upperarm_r": n(-.42, -.80, -.02), "lowerarm_r": n(.50, -.02, 1)},
    "siku": {**KAKI, "upperarm_l": n(.10, -.42, -.85), "lowerarm_l": n(-.62, -.85, .10), "upperarm_r": n(-.10, -.52, -.75), "lowerarm_r": n(.95, -.55, .05), "head": S([1, 0, 0], 12)},
    "kepala": {**KAKI, "upperarm_l": n(.42, -1, .62), "lowerarm_l": n(-.42, .06, 1), "upperarm_r": n(-.42, -1, .62), "lowerarm_r": n(.42, .06, 1)},
    "kaki": {"thigh_l": n(.34, -.95, .30), "calf_l": n(-.06, .60, -1), "thigh_r": n(-.34, -.95, .30), "calf_r": n(.06, .60, -1), "spine_01": n(0, -.80, 1), "upperarm_l": n(-.05, -.50, -1), "lowerarm_l": n(-.35, -.30, -1), "upperarm_r": n(.05, -.50, -1), "lowerarm_r": n(.10, -.30, -1), "head": S([1, 0, 0], 4)},
    "tepuk": {"thigh_l": n(.34, -.95, .30), "calf_l": n(-.06, .60, -1), "thigh_r": n(-.34, -.95, .30), "calf_r": n(.06, .60, -1), "spine_01": n(0, -.80, 1), "upperarm_l": n(.02, -.85, -1), "lowerarm_l": n(-.10, -.60, -1), "hand_l": n(0, -1, -.1), "upperarm_r": n(-.02, -.85, -1), "lowerarm_r": n(.10, -.60, -1), "hand_r": n(0, -1, -.1), "head": S([1, 0, 0], 4)},
}
SAMPING = ("berdiri", "takbir", "ruku", "itidal", "sujud", "duduk")
POSE.update({"p_" + q: v for q, v in PERAGA.items()})
# raut muka per sikap: mulut, lirik (samping, atas), kedip, sipit, alis (naik, miring)
RAUT = {"diam": ("senyum", (0, 0), 0, 0, (.2, -.28)), "sapa": ("tawa", (0, 2), 0, .15, (.55, -.3)), "tunjuk": ("a", (-10, 2), 0, 0, (.45, -.2)), "ulur": ("e", (0, -2), 0, .1, (.35, -.3)), "marah": ("cemberut", (0, 0), 0, .25, (-.45, .75)),
        "duduk": ("senyum", (0, -3), 0, .05, (.2, -.28)), "senang": ("tawa", (0, 5), 0, .45, (.7, -.32)), "doa": ("m", (0, -14), .35, 0, (.2, -.35)), "sedih": ("sedih", (0, -16), 0, .15, (.35, -1.15)), "kaget": ("kaget", (0, 0), -.22, 0, (1, -.25)), "jalan": ("senyum", (0, 0), 0, 0, (.25, -.28))}

RAUT.update({"p_" + q: ("m", (0, -14), .28 if q in SAMPING else 0, 0, (.45, -.55)) for q in PERAGA})


def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1,)


def jala(nama, v, f, halus=0, bahan=None):
    pakai = sorted({i for q in f for i in q}); m = {i: k for k, i in enumerate(pakai)}
    me = bpy.data.meshes.new(nama); me.from_pydata([tuple(v[i]) for i in pakai], [], [[m[i] for i in q] for q in f]); me.update()
    o = bpy.data.objects.new(nama, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    if halus:
        s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = halus
    if bahan: me.materials.append(bahan)
    return o, pakai


def terap(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    for p in me.polygons: p.use_smooth = True
    return me


def titik(me):
    a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", a); return a.reshape(-1, 3)


def atur(me, a):
    me.vertices.foreach_set("co", np.asarray(a, float).ravel()); me.update()


def normal(me):
    a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("normal", a); return a.reshape(-1, 3)


def bahan(nama, warna, kasar=.75, sss=0, serat=0, kerut=0, atr=None, kilau=.3):
    m = bpy.data.materials.new(nama); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; L = t.links.new
    b.inputs["Base Color"].default_value = warna; b.inputs["Roughness"].default_value = kasar; b.inputs["Specular IOR Level"].default_value = kilau
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (1, .35, .2); b.inputs["Subsurface Scale"].default_value = .012
    if atr:
        a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = atr; L(a.outputs["Color"], b.inputs["Base Color"])
    if serat or kerut:
        co = t.nodes.new("ShaderNodeTexCoord"); terakhir = None
        for sk, kuat, dist, st in ((900, serat, .0006, (1, 1, 1)), (9, kerut, .02, (1, 1, .35))):
            if not kuat: continue
            mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = st; L(co.outputs["Object"], mp.inputs[0])
            ns = t.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = sk; ns.inputs["Detail"].default_value = 3; ns.inputs["Distortion"].default_value = 1.2 if sk < 50 else 0; L(mp.outputs[0], ns.inputs["Vector"])
            bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = kuat; bp.inputs["Distance"].default_value = dist; L(ns.outputs[0], bp.inputs["Height"])
            if terakhir: L(terakhir.outputs[0], bp.inputs["Normal"])
            terakhir = bp
        L(terakhir.outputs[0], b.inputs["Normal"])
    return m


def warnai(me, nama, C):
    a = me.color_attributes.new(nama, "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.c_[C, np.ones(len(C))].ravel())


def lembut(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def besarkan_kepala(v, kali):
    """perbandingan tokoh film animasi: kepala lebih besar, badan tetap badan manusia"""
    c = B.sendi(v)["neck_01"][1] + n(0, 0, -.02); w = lembut(v[:, 2], c[2] - .01, c[2] + .045) * (np.abs(v[:, 0]) < .16); return v + (v - c) * (w * (kali - 1))[:, None]


def tetangga(X, S, W, k=5):
    from mathutils.kdtree import KDTree
    t = KDTree(len(S))
    for i, p in enumerate(S): t.insert(p, i)
    t.balance(); out = np.zeros((len(X), W.shape[1]))
    for i, p in enumerate(X):
        for _, j, d in t.find_n(p, k): out[i] += W[j] / (d * d + 1e-6)
    return out / out.sum(1, keepdims=True)


def muka_poli(me):
    ls = np.empty(len(me.polygons), int); lt = ls.copy(); me.polygons.foreach_get("loop_start", ls); me.polygons.foreach_get("loop_total", lt); lv = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", lv)
    return [lv[a:a + b].tolist() for a, b in zip(ls, lt)]


def buat(k, pose):
    T = TOKOH[k]; v = B.ke_blender(B.bentuk(T.get("jk", "male"), T["umur"], T.get("tinggi", 0), T.get("berat", 0), RAS, T.get("lain", ())))
    anak = T["umur"].get("child", 0); kk = T.get("kepala", .164 + .012 * anak)
    W = B.BOBOT; J = B.sendi(v); P = POSE[pose]; G = B.kerangka(v, P); gerak = lambda X, w: B.kulitkan(X, w, G)
    dom = W.argmax(1); nm = np.array(B.URUT)[dom]; ini = lambda *p: np.array([any(x.startswith(q) for q in p) for x in nm])
    fb = [f for f, g in zip(B.F, B.FG) if g == "body"]; ft = [f for f, g in zip(B.F, B.FG) if g == "helper-tights"]; fs = [f for f, g in zip(B.F, B.FG) if g == "helper-skirt"]; fh = [f for f, g in zip(B.F, B.FG) if g == "helper-hair"]
    cw = T.get("kerudung"); obj = []; zn = J["neck_01"][0][2]; zp, zl, zk = J["pelvis"][0][2], J["calf_l"][0][2], J["foot_l"][0][2]; tb = (v[:13380, 2].max() - v[:13380, 2].min()) / 1.7
    # ---- kulit badan (kepalanya dari tools/film/boneka.py) ----
    suci = pose.startswith("p_") and pose[2:] not in SAMPING   # bersuci: tanpa peci, lengan baju digulung di atas siku
    bagian = (("upperarm",) if suci else ()) + ("neck", "hand", "index", "middle", "ring", "pinky", "thumb", "foot", "ball", "lowerarm")
    kulitF = [f for f in fb if max(v[i][2] for i in f) < zn + .085 * tb and (nm[f[0]].split("_")[0] in bagian + ("head",) or (nm[f[0]].startswith(("spine", "clavicle")) and v[f[0]][2] > zn - .05) or (nm[f[0]].startswith("calf") and v[f[0]][2] < zk + .16 * tb))]
    kp = K.Boneka(k, 1.4, badan=False, k=kk); warna = kp.sk; o, pk = jala("kulit", v, kulitF, 2); me = terap(o); R = titik(me); C = np.tile(warna, (len(R), 1))
    if cw: q_ = lembut(-R[:, 2], -zk - .10 * tb, -zk - .09 * tb)[:, None]; C = C * (1 - q_) + n(*rgb("#EADFCB")[:3]) * q_   # kaus kaki
    warnai(me, "wr", C); me.materials.clear(); me.materials.append(K.bahan("kulit" + k, None, .46, .22)); obj.append(o); atur(me, gerak(R, tetangga(R, v[pk], W[pk], 3)))
    pkp = n(0, J["head"][0][1] - .10 * kk, zn + .93 * kk + .012); mulut, lirik, kedip, sipit, alis = RAUT[pose]; kp.raut(mulut, lirik, kedip, sipit, alis)
    # ---- pakaian: dijahit pada sikap dasar, dipotong rapi, lalu ikut gerak badan ----
    ts = B.anggota("helper-tights"); sk = B.anggota("helper-skirt"); hh = B.anggota("helper-hair"); tmp, pp = jala("t", v, ft + fs + fh); N = np.zeros_like(v); N[pp] = normal(tmp.data); bpy.data.objects.remove(tmp)
    bagW = lambda *p: W[:, [i for i, b in enumerate(B.URUT) if b.startswith(p)]].sum(1); wl, wb, wk = bagW("upperarm", "lowerarm"), bagW("lowerarm"), bagW("thigh", "calf")
    def jahit(nama, faces, off, warna, potong=(), vox=.007, ulang=6, kerut=.35, buang=None):
        r = v + N * np.asarray(off)[:, None] * tb
        if nama in ("gamis", "sarung"):   # kain sampai mata kaki
            lt = v[:13380, 2].min() + (.012 if nama == "gamis" else .07) * tb; b_ = r[sk][:, 2].min(); z_ = r[sk][:, 2]; r[sk, 2] = np.where(z_ < zp, zp + (z_ - zp) * (zp - lt + .02 * tb) / (zp - b_), z_)
        if nama == "gamis":   # potongan lurus dan longgar, tidak mengikuti lekuk badan
            badan_ = np.array(sorted({i for f in faces for i in f if wl[i] < .35 and r[i][2] < zn - .10 * tb})); cy = (r[badan_, 1].max() + r[badan_, 1].min()) / 2; Y = r[badan_] - n(0, cy, 0); sud = np.arctan2(Y[:, 1], Y[:, 0]); rad_ = np.hypot(Y[:, 0], Y[:, 1])
            ta = np.linspace(-math.pi, math.pi, 49)[:-1]; tz = np.linspace(zn - .10 * tb, zk - .06 * tb, 40); M = np.zeros((40, 48))
            for iz, z_ in enumerate(tz):
                for ia, a_ in enumerate(ta): s_ = (np.abs(Y[:, 2] - z_) < .03 * tb) & (np.abs(np.angle(np.exp(1j * (sud - a_)))) < .14); M[iz, ia] = rad_[s_].max() if s_.any() else 0
            M = np.maximum.accumulate(M, 0); M[1:] += (np.linspace(0, .045, 39) * tb)[:, None]
            for _ in range(4): M = (np.roll(M, 1, 1) + 2 * M + np.roll(M, -1, 1)) / 4
            iz = np.clip((zn - .10 * tb - Y[:, 2]) / (tz[0] - tz[1]), 0, 38.99); ia = (sud + math.pi) / (2 * math.pi) * 48 % 48; i0, j0 = iz.astype(int), ia.astype(int) % 48; fz, fa = iz - i0, ia - ia.astype(int); g_ = lambda p, q: M[p, q % 48]
            baru = (g_(i0, j0) * (1 - fa) + g_(i0, j0 + 1) * fa) * (1 - fz) + (g_(i0 + 1, j0) * (1 - fa) + g_(i0 + 1, j0 + 1) * fa) * fz; k_ = np.maximum(baru, rad_) / np.maximum(rad_, 1e-6); w_ = lembut(-r[badan_, 2], -(zn - .10 * tb), -(zn - .18 * tb)) * (1 - wl[badan_]); r[badan_, :2] = n(0, cy) + Y[:, :2] * (1 + (k_ - 1) * w_)[:, None]
        ob, pk = jala(nama, r, faces)
        so = ob.modifiers.new("so", "SOLIDIFY"); so.thickness = vox * 1.7; so.offset = 0; rm = ob.modifiers.new("r", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = vox; rm.use_smooth_shade = True; sm = ob.modifiers.new("h", "SMOOTH"); sm.factor = .5; sm.iterations = ulang
        me = terap(ob); X = titik(me); wt = tetangga(X, v[pk], W[pk], 5)
        for hanya, ti, no in potong:   # hanya: awalan tulang; buang sisi searah no
            bm = bmesh.new(); bm.from_mesh(me); X = titik(me); wt = tetangga(X, v[pk], W[pk], 5); d = wt.argmax(1); bm.verts.ensure_lookup_table(); ok = {i for i in range(len(X)) if B.URUT[d[i]].startswith(hanya)}
            fs_ = [f for f in bm.faces if any(q.index in ok for q in f.verts)]; ge = fs_ + list({e for f in fs_ for e in f.edges}) + list({q for f in fs_ for q in f.verts})
            bmesh.ops.bisect_plane(bm, geom=ge, dist=1e-5, plane_co=tuple(ti), plane_no=tuple(no), clear_outer=True); bm.to_mesh(me); bm.free(); me.update()
        if buang:
            d = buang(titik(me)); bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[int(i)] for i in np.where(d)[0]], context="VERTS"); bm.to_mesh(me); bm.free(); me.update()
        X = titik(me); wt = tetangga(X, v[pk], W[pk], 6); atur(me, gerak(X, wt))
        sm = ob.modifiers.new("h", "SMOOTH"); sm.factor = .5; sm.iterations = 3; dp = ob.modifiers.new("d", "DISPLACE"); tx = bpy.data.textures.new(nama, "CLOUDS"); tx.noise_scale = .10; tx.noise_depth = 1; dp.texture = tx; dp.strength = .012 * kerut / .35; dp.mid_level = .5; dp.texture_coords = "GLOBAL"
        me = terap(ob); me.materials.clear(); me.materials.append(bahan(nama, rgb(warna), .85, 0, .5, kerut, None, .2)); obj.append(ob); return ob
    def ujung(s_, u=1.03): a, b = J[("upperarm_" if suci else "lowerarm_") + s_]; return ("lowerarm_" + s_, "hand_" + s_) + (("upperarm_" + s_, "index", "middle", "ring", "pinky", "thumb") if suci else ()), a + (b - a) * (.74 if suci else u), b - a
    ats = ini("spine", "clavicle", "upperarm", "lowerarm", "neck", "pelvis", "head"); atas = [f for f in ft if all(ats[i] for i in f)]; leher = (("neck", "head", "spine_03"), n(0, J["neck_01"][0][1], zn + .030 * tb), n(0, -.35, 1))
    off = np.zeros(len(v)); off[ts] = .010 + .004 * wl[ts] + .006 * wb[ts]; semua = tuple(B.URUT)
    if T["jenis"] == "gamis":
        off[sk] = .016; jahit("gamis", atas + fs, off, T["baju"], (ujung("l"), ujung("r"), leher, (semua, n(0, 0, v[:13380, 2].min() + .012 * tb), n(0, 0, -1))), ulang=9, buang=lambda X: (X[:, 2] > zn - .225 * tb) & (np.abs(X[:, 0]) < .215 * tb))
    else:
        o2 = off.copy(); o2[sk] = .030; hem = zp - .23 * tb; jahit("baju", atas + fs, o2, T["baju"], (ujung("l"), ujung("r"), leher, (("pelvis", "thigh", "calf", "foot", "spine_01"), n(0, 0, hem if pose not in ("duduk", "p_sujud", "p_duduk", "p_kaki") else zp - .05 * tb), n(0, 0, -1))), ulang=10)
        if T["jenis"] == "sarung": o3 = off * 0; o3[sk] = .008; jahit("sarung", fs, o3, T["kain"], ((semua, n(0, 0, v[:13380, 2].min() + .07 * tb), n(0, 0, -1)),), ulang=9)
        else: o3 = off * 0; o3[ts] = .008 + .012 * wk[ts]; bw = ini("thigh", "calf", "pelvis", "foot"); jahit("celana", [f for f in ft if all(bw[i] for i in f)], o3, T["kain"], ((("calf_l", "foot_l"), n(0, 0, zk + .02 * tb), n(0, 0, -1)), (("calf_r", "foot_r"), n(0, 0, zk + .02 * tb), n(0, 0, -1))))
    if T["jenis"] != "gamis":
        bj = next(x for x in obj if x.name.startswith("baju")).data; X = titik(bj); F2 = muka_poli(bj); Nb = normal(bj); w3 = tetangga(X, v[ts], W[ts], 1)
        Ri, Ti = [np.array(z) for z in G[B.URUT.index("spine_03")]]; Y = (X - Ti) @ Ri   # kembali ke sikap dasar dada
        c = n(*rgb(T["baju"])[:3]); aks = n(*rgb(T.get("lis", "#F3E9CF"))[:3]); dada = w3[:, [B.URUT.index(q) for q in ("spine_01", "spine_02", "spine_03", "neck_01")]].sum(1) > .5; zt = zn + .03 * tb
        lis = lembut(-np.abs(Y[:, 0]), -.0155 * tb, -.0125 * tb) * (Y[:, 1] < 0) * (Y[:, 2] > zn - .20 * tb) * (Y[:, 2] < zt + .1) * dada; C = c * (1 - lis[:, None]) + aks * lis[:, None]; warnai(bj, "wk", C); bj.materials.clear(); bj.materials.append(bahan("baju2", (1, 1, 1, 1), .85, 0, .5, .35, "wk", .2))
        # kerah berdiri mengikuti lubang leher
        cn = n(0, J["neck_01"][0][1], zn + .018 * tb); pt = []; from mathutils.bvhtree import BVHTree; bv = BVHTree.FromPolygons([tuple(q) for q in Y], F2)
        for i in range(48):
            a = i / 48 * 2 * math.pi; d = n(math.cos(a), math.sin(a), 0); h = None
            for zc in (-.010, -.018, -.026): 
                h = h or bv.ray_cast(tuple(cn + d * .16 + n(0, 0, zc * tb + d[1] * .35 * .09)), tuple(-d))[0]
            pt.append(np.array(h) if h else cn + d * .05)
        pt = np.array(pt); 
        for _ in range(6): pt = (np.roll(pt, 1, 0) + 2 * pt + np.roll(pt, -1, 0)) / 4
        ring = [];
        for dz_, s1 in ((-.010, .97), (.004, .99), (.026, .97), (.030, .94), (.026, .91), (0, .92)): ring.append(cn + (pt - cn) * n(s1, s1, 1) + n(0, 0, dz_ * tb))
        Q = np.vstack(ring); Fk = [[a * 48 + i, a * 48 + (i + 1) % 48, (a + 1) * 48 + (i + 1) % 48, (a + 1) * 48 + i] for a in range(5) for i in range(48)]; ke, _ = jala("kerah", Q @ Ri.T + Ti, Fk, 2, bahan("kerah", rgb(T.get("lis", "#F3E9CF")), .8, 0, .5, 0, None, .2)); obj.append(ke)
        for zc in (-.03, -.08, -.13):
            h = bv.ray_cast((0, -.6, zn + zc * tb), (0, 1, 0))[0]
            if h: bpy.ops.mesh.primitive_uv_sphere_add(radius=.0065 * tb, location=tuple(Ri @ np.array(h) + Ti)); kc = bpy.context.object; kc.data.materials.append(bahan("kancing", rgb("#C99A3B"), .3, 0, 0, 0, None, .6)); obj.append(kc)
    # ---- kepala dan kerudung ----
    Rh, Th = G[B.URUT.index("head")]; from mathutils import Matrix, Vector
    M = Matrix([list(map(float, r)) for r in Rh]).to_4x4(); M.translation = Vector([float(q) for q in np.array(Rh) @ pkp + np.array(Th)]); kp.kepala.parent = None; kp.kepala.matrix_world = M @ Matrix.Rotation(math.radians(0 if pose.startswith("p_") else -15), 4, "Z") @ Matrix.Diagonal((kk, kk, kk, 1)); obj.append(kp.kepala)
    if suci:
        for a_ in kp.kepala.children: a_.hide_render = a_.hide_render or a_.name.startswith("peci")
    T["_kp"] = kp
    if cw:
        from mathutils.bvhtree import BVHTree
        fbd = [f for f in fb if zp < max(v[i][2] for i in f) < zn + .06 * tb and all(abs(v[i][0]) < .24 * tb * 1.2 for i in f)]; kv, kf = K.dari_rumus(lambda P: K.gabung(K.telur(P, (0, .06, .24), (.86, .90, .80)), K.telur(P, (0, -.10, -.36), (.72, .68, .62)), .25), (-1.1,) * 3, (1.1,) * 3, .06); kv = kv * kk + pkp; kf = kf.tolist(); bv = BVHTree.FromPolygons([tuple(q) for q in v] + [tuple(q) for q in kv], fbd + [[i + len(v) for i in f] for f in kf]); mu = kk / .115; zm = pkp[2]; dagu = pkp[2] - .93 * kk; c = pkp + n(0, .06, .10) * kk; ns = 96; Q = []
        def jauh(asal, d, bawaan):
            h = bv.ray_cast(tuple(asal + d * .5), tuple(-d))[0]; return (np.array(h) - asal) @ d if h else bawaan
        for e in np.linspace(89, 0, 18):   # tempurung kepala
            el = math.radians(e)
            for i in range(ns): a = i / ns * 2 * math.pi; d = n(math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)); Q.append(c + d * (jauh(c, d, .09 * mu) + .016 * mu))
        r0 = np.array([np.hypot(*(p - c)[:2]) for p in Q[-ns:]]); bawah = zn - .29 * tb; zs = np.linspace(c[2], bawah, 30)[1:]; r1 = r0.copy(); turun = zs[0] - zs[1]
        for z in zs:   # jatuh menutup leher, bahu, dan dada
            as_ = n(0, c[1], z); r2 = np.array([jauh(as_, n(math.cos(i / ns * 2 * math.pi), math.sin(i / ns * 2 * math.pi), 0), 0) for i in range(ns)]); dag = z < dagu + .06 * kk
            r1 = np.maximum(r2 + (.018 if not dag else .034) * tb, r1 - turun * (.12 if not dag else -.10)); r1 = np.minimum(r1, .245 * tb)
            for _ in range(3): r1 = (np.roll(r1, 1) + 2 * r1 + np.roll(r1, -1)) / 4
            for i in range(ns): a = i / ns * 2 * math.pi; lp = 1 + .022 * lembut(zn + .05 - z, 0, .12) * math.sin(a * 11 + 1.3); Q.append(as_ + n(math.cos(a), math.sin(a), 0) * r1[i] * lp)
        Q = np.array(Q); nb = len(Q) // ns; dg = zm - .08 * kk   # bukaan wajah lonjong
        el = ((Q[:, 0]) / (.675 * kk)) ** 2 + ((Q[:, 2] - dg) / np.where(Q[:, 2] > dg, .70 * kk, .86 * kk)) ** 2; dpn = Q[:, 1] < c[1]
        for i in np.where(dpn & (el < 1.35))[0]:   # tepi merapat ke pipi, lalu melipat ke dalam
            d = Q[i] - n(0, 0, 0); h = bv.ray_cast((Q[i][0], -1, Q[i][2]), (0, 1, 0))[0]
            if h: Q[i][1] += (h[1] - .006 * mu - Q[i][1]) * lembut(1.35 - el[i], 0, .35)
        Fh = [[a * ns + i, a * ns + (i + 1) % ns, (a + 1) * ns + (i + 1) % ns, (a + 1) * ns + i] for a in range(nb - 1) for i in range(ns)]; Fh.append(list(range(ns))[::-1]); Fh = [f for f in Fh if not all(dpn[i] and el[i] < 1 for i in f)]
        ob, pk = jala("kerudung", Q, Fh); m4 = ob.data; bm = bmesh.new(); bm.from_mesh(m4)
        for _ in range(12):   # tepi dihaluskan
            tp = {q: None for e in bm.edges if e.is_boundary for q in e.verts}
            for q in tp: nb_ = [e.other_vert(q).co for e in q.link_edges if e.is_boundary]; tp[q] = (q.co * 2 + nb_[0] + nb_[1]) / 4 if len(nb_) == 2 else q.co.copy()
            for q, p in tp.items(): q.co = p
        bm.to_mesh(m4); bm.free(); X = titik(m4); hd = np.zeros(W.shape[1]); hd[B.URUT.index("head")] = 1; wt = tetangga(X, v[:13380], W[:13380], 12); wh = lembut(X[:, 2], dagu - .15 * kk, dagu + .35 * kk)[:, None]; wt = wt * (1 - wh) + hd * wh
        put = np.radians(-15) * wh[:, 0]; Y = X - pkp; X = np.c_[Y[:, 0] * np.cos(put) - Y[:, 1] * np.sin(put), Y[:, 0] * np.sin(put) + Y[:, 1] * np.cos(put), Y[:, 2]] + pkp   # ikut menoleh bersama kepala
        lg = [i for i, b_ in enumerate(B.URUT) if b_.startswith(("upperarm", "lowerarm"))]; s3 = B.URUT.index("spine_03"); wt[:, s3] += wt[:, lg].sum(1) * .55; wt[:, lg] *= .45; atur(m4, gerak(X, wt))
        so = ob.modifiers.new("so", "SOLIDIFY"); so.thickness = .004; su = ob.modifiers.new("s", "SUBSURF"); su.levels = 1; terap(ob).materials.append(bahan("kerudung", rgb(cw), .85, 0, .4, .25, None, .2)); obj.append(ob)
    return obj


def panggung(cepat):
    bpy.ops.wm.read_factory_settings(use_empty=True); K._B.clear(); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 16 if cepat else 64; sc.cycles.use_denoising = True; sc.render.threads_mode = "FIXED"; sc.render.threads = os.cpu_count(); sc.render.film_transparent = True
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = .4
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.80, .88, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .55
    for nm, loc, e, sz, c in (("kunci", (-2.2, -3, 3.2), 230, 1.6, (1, .94, .85)), ("isi", (3, -2.5, 1.5), 60, 2.5, (.85, .92, 1)), ("tepi", (1.5, 2.6, 2.6), 170, 1.2, (1, .95, .88))):
        l = bpy.data.lights.new(nm, "AREA"); l.energy = e; l.size = sz; l.color = c; o = bpy.data.objects.new(nm, l); o.location = loc; bpy.context.collection.objects.link(o)
        o.rotation_euler = (bpy.mathutils_arah(o.location) if False else __import__("mathutils").Vector((0, 0, .8)) - o.location).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.lens = 90; cam.sensor_width = 36; return sc, co


def gambar(k, pose, keluar, cepat=False, putar=28):
    t0 = time.time(); sc, cam = panggung(cepat); obj = buat(k, pose); print("jahit", round(time.time() - t0, 1), flush=True); induk = bpy.data.objects.new("i", None); bpy.context.collection.objects.link(induk)
    a = titik(obj[0].data); zmin = a[:, 2].min()
    if pose.startswith("p_"): zmin = min(titik(o.data)[:, 2].min() for o in obj if o.type == "MESH"); putar = 80 if pose[2:] in SAMPING else 0
    for o in obj: o.parent = induk
    induk.location = (0, 0, -zmin); induk.rotation_euler = (0, 0, math.radians(putar))
    # bayangan di lantai
    me = bpy.data.meshes.new("l"); me.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)]); l = bpy.data.objects.new("l", me); l.is_shadow_catcher = True; bpy.context.collection.objects.link(l)
    lebar, tinggi = 1.7, 2.0; jarak = 6.2; sc.render.resolution_x, sc.render.resolution_y = int(lebar * PX), int(tinggi * PX); cam.data.type = "PERSP"; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24; cam.data.lens = 24 / tinggi * jarak
    cam.location = (0, -jarak, 1.15); cam.rotation_euler = (math.radians(90), 0, 0); cam.data.shift_y = -(1.15 - (tinggi / 2 - .12)) / tinggi
    sc.render.filepath = os.path.abspath(f"{keluar}/{k}_{pose}.png" if not pose.startswith("p_") else f"{keluar}/peraga_{pose[2:]}.png"); sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; bpy.ops.render.render(write_still=True)
    if not pose.startswith("p_"): gerak_muka(k, pose, keluar, sc, cam, lebar, tinggi)


def gerak_muka(k, pose, keluar, sc, cam, lebar, tinggi):
    """empat potongan wajah (mulut a, o, tertutup, lalu mata berkedip) supaya tokoh di aplikasi tampak berbicara dan berkedip; letaknya dicatat di muka_<tokoh>.json"""
    from bpy_extras.object_utils import world_to_camera_view; from PIL import Image, ImageFilter
    kp = TOKOH[k]["_kp"]; bpy.context.view_layer.update(); W_, H_ = sc.render.resolution_x, sc.render.resolution_y; M = kp.kepala.matrix_world; q = lambda *a: world_to_camera_view(sc, cam, M @ __import__("mathutils").Vector(a)); m, a, b = q(0, -.75, -.10), q(-.85, -.5, .55), q(.85, -.5, -1.02)
    r = int(1.02 * PX * kp.k) + 4; cx, cy = int(m.x * W_), int((1 - m.y) * H_); x0, y0 = cx - r, cy - r; mulut, lirik, kedip, sipit, alis = RAUT[pose]; lembar = Image.new("RGBA", (8 * r, 2 * r)); R_ = sc.render; asal = R_.filepath
    R_.use_border = True; R_.use_crop_to_border = False; R_.border_min_x, R_.border_max_x, R_.border_min_y, R_.border_max_y = x0 / W_, (x0 + 2 * r) / W_, 1 - (y0 + 2 * r) / H_, 1 - y0 / H_
    for i, (ml, kd) in enumerate((("a", kedip), ("o", kedip), ("lurus" if mulut in ("cemberut", "sedih", "kaget") else "m", kedip), (mulut, 1))):
        kp.raut(ml, lirik, kd, sipit, alis); R_.filepath = f"/tmp/_muka_{k}.png"; bpy.ops.render.render(write_still=True); gb = Image.open(R_.filepath).convert("RGBA").crop((x0, y0, x0 + 2 * r, y0 + 2 * r))
        tepi = Image.new("L", gb.size); from PIL import ImageDraw; d = ImageDraw.Draw(tepi); pm, pe = q(0, -.75, -.50), q(0, -.55, .06); px_, py_ = (pm.x * W_ - x0, (1 - pm.y) * H_ - y0) if i < 3 else (pe.x * W_ - x0, (1 - pe.y) * H_ - y0); rx, ry = ((.56, .30) if i < 3 else (.76, .33)); u = PX * kp.k; d.ellipse((px_ - rx * u, py_ - ry * u, px_ + rx * u, py_ + ry * u), fill=255); tepi = tepi.filter(ImageFilter.GaussianBlur(max(1.5, .035 * u)))
        al = np.minimum(np.array(gb.getchannel("A")), np.array(tepi)); gb.putalpha(Image.fromarray(al)); lembar.paste(gb, (i * 2 * r, 0))
    lembar.save(f"{keluar}/{k}_{pose}_m.png"); R_.use_border = False; R_.filepath = asal; jf = f"{keluar}/muka_{k}.json"; J_ = json.load(open(jf)) if os.path.exists(jf) else {}; J_[pose] = [round(x0 / W_, 4), round(y0 / H_, 4), round(2 * r / W_, 4), round(2 * r / H_, 4)]; json.dump(J_, open(jf, "w"), sort_keys=True)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; cepat = "--cepat" in sys.argv; os.makedirs(a[0], exist_ok=True)
    for x in a[1:] or TOKOH:
        k, _, p = x.partition(".")
        if k == "peraga": k = "adik"; pilihan_ = ["p_" + p] if p else [q for q in POSE if q.startswith("p_")]
        else: pilihan_ = [p] if p else [q for q in POSE if not q.startswith("p_")]
        for ps in pilihan_: gambar(k, ps, a[0], cepat)
