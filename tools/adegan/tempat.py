"""Menggambar tempat Games Islami dalam bentuk 3D (Blender/bpy, Cycles), sudut pandang sama dengan orang.py.
python3 tools/adegan/tempat.py <folder hasil> [tempat ...] [--cepat]
Ukuran meter. Kaki tokoh berdiri di y = 0; dinding belakang di y = 2..2,6; kamera di y = -6,2."""
import math, os, random, sys, time
import bpy
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
LEBAR, TINGGI, DASAR, JARAK, MATA = 4.865, 2.838, .27, 6.2, 1.15


def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1,)


_B = {}
def bahan(w, kasar=.7, jenis="polos", w2=None, skala=1.0, kilau=.3, pijar=0, tembus=0):
    kunci = (w, kasar, jenis, w2, skala, kilau, pijar, tembus)
    if kunci in _B: return _B[kunci]
    m = bpy.data.materials.new("b"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; L = t.links.new; I = b.inputs
    I["Base Color"].default_value = rgb(w); I["Roughness"].default_value = kasar; I["Specular IOR Level"].default_value = kilau
    if pijar: I["Emission Color"].default_value = rgb(w); I["Emission Strength"].default_value = pijar
    if tembus: I["Transmission Weight"].default_value = tembus; I["Roughness"].default_value = .05
    def N(k, **a):
        n = t.nodes.new(k)
        for x, y in a.items(): setattr(n, x, y)
        return n
    if jenis != "polos":
        co = N("ShaderNodeTexCoord"); mp = N("ShaderNodeMapping"); L(co.outputs["Object"], mp.inputs[0]); campur = N("ShaderNodeMix", data_type="RGBA"); campur.inputs["A"].default_value = rgb(w); campur.inputs["B"].default_value = rgb(w2 or w); bp = N("ShaderNodeBump")
        ns = N("ShaderNodeTexNoise"); L(mp.outputs[0], ns.inputs["Vector"]); ns.inputs["Detail"].default_value = 6; f = ns.outputs[0]
        if jenis == "kayu": mp.inputs["Scale"].default_value = (1.2 * skala, 14 * skala, 14 * skala); ns.inputs["Scale"].default_value = 2.5; ns.inputs["Distortion"].default_value = 1.0; bp.inputs["Strength"].default_value = .15
        if jenis == "kayut": mp.inputs["Scale"].default_value = (14 * skala, 14 * skala, 1.2 * skala); ns.inputs["Scale"].default_value = 2.5; ns.inputs["Distortion"].default_value = 1.0; bp.inputs["Strength"].default_value = .15
        if jenis == "kasar": ns.inputs["Scale"].default_value = 6 * skala; bp.inputs["Strength"].default_value = .25
        if jenis == "kain": ns.inputs["Scale"].default_value = 160 * skala; bp.inputs["Strength"].default_value = .5
        if jenis in ("ubin", "bata"):
            br = N("ShaderNodeTexBrick"); L(mp.outputs[0], br.inputs["Vector"]); br.inputs["Color1"].default_value = rgb(w); br.inputs["Color2"].default_value = rgb(w2 or w); br.inputs["Mortar"].default_value = rgb("#D9D4C8" if jenis == "ubin" else "#BDB2A2"); br.inputs["Scale"].default_value = skala; br.inputs["Mortar Size"].default_value = .012
            if jenis == "ubin": br.offset = 0; br.inputs["Brick Width"].default_value = .5; br.inputs["Row Height"].default_value = .5
            L(br.outputs["Color"], I["Base Color"]); inv = N("ShaderNodeMath", operation="SUBTRACT"); inv.inputs[0].default_value = 1; L(br.outputs["Fac"], inv.inputs[1]); L(inv.outputs[0], bp.inputs["Height"]); bp.inputs["Strength"].default_value = .3; L(bp.outputs[0], I["Normal"]); m["mp"] = 1
            _B[kunci] = m; return m
        r = N("ShaderNodeMapRange"); r.inputs[1].default_value = .35; r.inputs[2].default_value = .65; L(f, r.inputs[0]); L(r.outputs[0], campur.inputs["Factor"]); L(campur.outputs["Result"], I["Base Color"]); L(f, bp.inputs["Height"]); bp.inputs["Distance"].default_value = .01; L(bp.outputs[0], I["Normal"])
    _B[kunci] = m; return m


def pasang(o, b, halus=0):
    o.data.materials.clear(); o.data.materials.append(b)
    if halus:
        for p in o.data.polygons: p.use_smooth = True
    return o


def kotak(x, y, z, l, d, t, b, tumpul=.012, putar=0):
    """x,y = tengah; z = alas; l lebar, d dalam, t tinggi"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + t / 2), rotation=(0, 0, math.radians(putar))); o = bpy.context.object; o.scale = (l, d, t); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if tumpul: m = o.modifiers.new("b", "BEVEL"); m.width = min(tumpul, l / 3, d / 3, t / 3); m.segments = 3
    return pasang(o, b, 1 if tumpul else 0)


def tabung(x, y, z, r, t, b, r2=None, n=48, tumpul=.004, arah=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=t, location=(x, y, z + t / 2)); o = bpy.context.object
    if arah: o.rotation_euler = arah
    if tumpul: m = o.modifiers.new("b", "BEVEL"); m.width = tumpul; m.segments = 2; m.limit_method = "ANGLE"
    return pasang(o, b, 1)


def bola(x, y, z, r, b, s=(1, 1, 1), kasar=0, benih=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale = s
    if kasar:
        d = o.modifiers.new("d", "DISPLACE"); t = bpy.data.textures.new("t", "CLOUDS"); t.noise_scale = r * .55; t.noise_depth = 3; d.texture = t; d.texture_coords = "GLOBAL"; d.strength = kasar * r
    return pasang(o, b, 1)


def bidang(pts, b, tebal=0, y=None):
    """bidang tegak dari titik (x, z) pada y tertentu, dengan lubang bila perlu"""
    cu = bpy.data.curves.new("c", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = tebal / 2; cu.bevel_depth = .004
    for p in pts:
        s = cu.splines.new("POLY"); s.points.add(len(p) - 1); s.use_cyclic_u = True
        for i, (x, z) in enumerate(p): s.points[i].co = (x, z, 0, 1)
    o = bpy.data.objects.new("c", cu); bpy.context.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0); cu.materials.append(b); return o


def lengkung(x, l, z0, z1, n=24, runcing=.12):
    """garis lubang pintu/jendela berlengkung"""
    r = l / 2; zs = z1 - r - runcing; p = [(x - r, z0)]
    for i in range(n + 1): a = math.pi - math.pi * i / n; p.append((x + r * math.cos(a), zs + (r + runcing * math.sin(a) ** 3) * math.sin(a)))
    return p + [(x + r, z0)]


def segi(x0, z0, x1, z1): return [(x0, z0), (x0, z1), (x1, z1), (x1, z0)]


def sinar(x, y, z, e, r=.3, w="#FFE2B0", jenis="AREA", ke=None):
    l = bpy.data.lights.new("l", jenis); l.energy = e; l.color = rgb(w)[:3]
    if jenis == "AREA": l.size = r
    elif jenis == "SUN": l.angle = math.radians(r)
    else: l.shadow_soft_size = r
    o = bpy.data.objects.new("l", l); o.location = (x, y, z); bpy.context.collection.objects.link(o); o.rotation_euler = (Vector(ke or (0, 0, .5)) - Vector((x, y, z))).to_track_quat("-Z", "Y").to_euler(); return o


def langit(atas, bawah, kuat=1.0):
    w = bpy.context.scene.world; t = w.node_tree; L = t.links.new; bg = t.nodes["Background"]; bg.inputs[1].default_value = kuat
    co = t.nodes.new("ShaderNodeTexCoord"); se = t.nodes.new("ShaderNodeSeparateXYZ"); ra = t.nodes.new("ShaderNodeValToRGB"); L(co.outputs["Generated"], se.inputs[0]); L(se.outputs["Z"], ra.inputs[0]); L(ra.outputs[0], bg.inputs[0]); ra.color_ramp.elements[0].position = .0; ra.color_ramp.elements[0].color = rgb(bawah); ra.color_ramp.elements[1].position = .24; ra.color_ramp.elements[1].color = rgb(atas)


def awan(n=7, benih=1, w="#FFFFFF", y=60):
    R = random.Random(benih); b = bahan(w, 1, kilau=0, pijar=.35)
    for i in range(n):
        x, z = R.uniform(-26, 26), R.uniform(9, 20)
        for j in range(6): bola(x + (j - 2.5) * 1.1 + R.uniform(-.4, .4), y, z + R.uniform(-.2, .5), R.uniform(.7, 1.4), b, (1.3, 1, .75), .35)


def pohon(x, y, t=3.2, w="#4E8F45", w2="#7DB65A", benih=0):
    R = random.Random(benih); tabung(x, y, 0, .10 * t / 3, t * .55, bahan("#7A5534", .9, "kasar", "#5E3F26", 3), .06 * t / 3); b = bahan(w, .9, "kasar", w2, 4, 0.1)
    for i in range(16): a = R.uniform(0, 6.28); q = R.uniform(0, .23) * t; bola(x + math.cos(a) * q, y + math.sin(a) * q, t * R.uniform(.55, .95), t * R.uniform(.10, .17), b, (1.1, 1.1, .85), .55)


def kurma(x, y, t=3.4, benih=0):
    R = random.Random(benih); bt = bahan("#8B6842", .95, "kasar", "#5F4427", 9)
    for i in range(int(t / .13)): tabung(x + .10 * math.sin(i / t * .28), y, i * .13, .085 + .02 * (i == 0), .15, bt, .115)
    x += .10 * math.sin(t / .13 / t * .28); b = bahan("#5E8B3E", .7, "kasar", "#86A853", 5)
    for k in range(20):
        a = k * 2.4; ang = R.uniform(.1, .95); V, F = [], []; pj = t * .36; m = 14
        for i in range(m + 1):
            s = i / m; r = pj * s * math.cos(ang * .6); z = t + pj * (ang * s - 1.15 * s * s); lb = .17 * math.sin(math.pi * min(1, s * .9 + .1)) ** .6
            for q in (-1, 0, 1): V.append((x + r * math.cos(a) - q * lb * math.sin(a), y + r * math.sin(a) + q * lb * math.cos(a), z - abs(q) * lb * .55))
        for i in range(m):
            if i % 1 == 0:
                for q in (0, 1): F.append((i * 3 + q, i * 3 + q + 1, i * 3 + q + 4, i * 3 + q + 3))
        me = bpy.data.meshes.new("d"); me.from_pydata(V, [], F); o = bpy.data.objects.new("d", me); bpy.context.collection.objects.link(o); pasang(o, b, 1)


def rumput(x0, x1, y0, y1, n, benih=0, w="#6CA548", w2="#A3C962", t=.09):
    R = random.Random(benih); V, F = [], []
    for i in range(n):
        x, y = R.uniform(x0, x1), R.uniform(y0, y1); a = R.uniform(0, 6.28); h = t * R.uniform(.5, 1.3); l = .008; k = len(V); dx, dy = math.cos(a) * l, math.sin(a) * l; cx, cy = R.uniform(-.4, .4) * h, R.uniform(-.4, .4) * h
        V += [(x - dx, y - dy, 0), (x + dx, y + dy, 0), (x + cx, y + cy, h)]; F.append((k, k + 1, k + 2))
    me = bpy.data.meshes.new("r"); me.from_pydata(V, [], F); o = bpy.data.objects.new("r", me); bpy.context.collection.objects.link(o); return pasang(o, bahan(w, .8, "kasar", w2, 1, .1))


def lantai(b, y0=-4, y1=2.6, l=12): return kotak(0, (y0 + y1) / 2, -.1, l, y1 - y0, .1, b, 0)
def gundukan(b, y0, y1, l, tinggi, skala, benih=0, z=0):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=100, size=1, location=(0, (y0 + y1) / 2, z)); o = bpy.context.object; o.scale = (l, y1 - y0, 1); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); d = o.modifiers.new("d", "DISPLACE"); t = bpy.data.textures.new("t", "CLOUDS"); t.noise_scale = skala; t.noise_depth = 2; d.texture = t; d.texture_coords = "GLOBAL"; d.strength = tinggi; d.mid_level = .35; return pasang(o, b, 1)


def dinding(b, y=2.6, lubang=(), tinggi=4, l=12): return bidang([segi(-l / 2, 0, l / 2, tinggi), *lubang], b, .16, y + .08)
def bingkai(p, b, y, lebar=.05):
    cu = bpy.data.curves.new("k", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = lebar / 2; cu.bevel_resolution = 3; s = cu.splines.new("POLY"); s.points.add(len(p) - 1); s.use_cyclic_u = True
    for i, (x, z) in enumerate(p): s.points[i].co = (x, y, z, 1)
    o = bpy.data.objects.new("k", cu); bpy.context.collection.objects.link(o); cu.materials.append(b); return o


def buku(x, y, z, n, benih=0, arah=1):
    R = random.Random(benih)
    for i in range(n): l = R.uniform(.022, .045); kotak(x + l / 2, y, z, l * .93, .15, R.uniform(.17, .24), bahan(R.choice(["#B5432F", "#2F7F73", "#D8A33C", "#41689A", "#6E4E93", "#E9DEC4", "#23493E"]), .6), .004); x += l
def rehal(x, y, z=0, s=1):
    """rehal kayu bersilang dilihat dari depan, dengan mushaf terbuka di atasnya"""
    k = bahan("#8A5730", .5, "kayut", "#6A3F20"); h = bahan("#F9F4E4", .8)
    for q in (-1, 1): o = kotak(x, y, z, .022 * s, .26 * s, .40 * s, k, .004); o.rotation_euler = (0, q * math.radians(46), 0); o.location = (x, y, z + .145 * s)
    for q in (-1, 1): o = kotak(x, y, z, .19 * s, .25 * s, .022 * s, h, .004); o.rotation_euler = (0, q * math.radians(-44), 0); o.location = (x + q * .075 * s, y - .01, z + .235 * s)
def ranjang(x, y, w):
    k = bahan("#A06A3C", .45, "kayut", "#7E4F29"); ky = bahan("#A06A3C", .45, "kayu", "#7E4F29")
    for a in (-.92, .92):
        for b_ in (-.42, .42): kotak(x + a, y + b_, 0, .07, .07, 1.85, k)
    for z, kain in ((.30, w), (1.18, "#E3E9EE")):
        for b_ in (-.42, .42): kotak(x, y + b_, z, 1.84, .035, .14, ky)
        kotak(x, y, z + .10, 1.76, .80, .14, bahan("#F4F1EA", .9, "kain"), .05); kotak(x + .22, y - .01, z + .13, 1.30, .84, .13, bahan(kain, .9, "kain"), .05); kotak(x - .68, y, z + .22, .34, .56, .12, bahan("#FFFFFF", .9, "kain"), .055)
    kotak(x + .1, y - .42, 1.45, 1.6, .03, .06, ky)
    for i in range(5): kotak(x + .74, y - .47, .28 + i * .24, .30, .035, .035, ky)
    kotak(x + .59, y - .47, .1, .035, .04, 1.4, k); kotak(x + .89, y - .47, .1, .035, .04, 1.4, k)
def lampu_gantung(x, y, z, r=.16, e=14):
    tabung(x, y, z, .008, 3, bahan("#B8923F", .3)); tabung(x, y, z - .02, r, .12, bahan("#D9A441", .25, kilau=.8), r * .35); bola(x, y, z - .02, r * .45, bahan("#FFF1C9", .5, pijar=6)); sinar(x, y, z - .15, e, .1, "#FFDCA0", "POINT")
def pot(x, y, s=1, benih=0):
    R = random.Random(benih); tabung(x, y, 0, .11 * s, .24 * s, bahan("#C26B43", .8, "kasar", "#A9552F", 3), .16 * s); b = bahan("#3F8A4A", .55, "kasar", "#6BB05A", 3)
    for i in range(16):
        a = R.uniform(0, 6.28); e = R.uniform(.35, 1.2); o = bola(x + math.cos(a) * .15 * s * math.cos(e), y + math.sin(a) * .15 * s * math.cos(e), .30 * s + .22 * s * math.sin(e), .16 * s, b, (.28, .05, 1)); o.rotation_euler = (0, math.pi / 2 - e, a)


# ---------- dalam ruangan ----------
def ruang(tembok="#F1E9DA", lt=None, lubang=(), y=2.6, list_=None):
    lantai(lt or bahan("#E8DFCF", .25, "ubin", "#E0D5C2", 1.0, .5), y1=y); dinding(bahan(tembok, .95, "kasar", tembok, 1), y, lubang)
    if list_: kotak(0, y - .02, 0, 12, .03, .12, bahan(list_, .5), .004)
def asrama(malam=False):
    J = segi(-.55, 1.15, .55, 2.25); ruang("#DDE7E6", bahan("#D8CBB4", .3, "ubin", "#CFC0A6", 1.1, .5), [J], list_="#7E5A3A"); bingkai(J, bahan("#F7F5EF", .4), 2.56, .07); kotak(0, 2.56, 1.15, .03, .04, 1.1, bahan("#F7F5EF", .4)); kotak(0, 2.56, 1.68, 1.1, .04, .03, bahan("#F7F5EF", .4)); kotak(0, 2.50, 1.10, 1.3, .2, .04, bahan("#F7F5EF", .4))
    ranjang(-2.35, 1.95, "#3F7F9C"); ranjang(2.45, 1.95, "#5E9A6D")
    for x, w in ((-.98, "#C98D52"), (.98, "#C98D52")): kotak(x, 2.38, 0, .55, .40, 1.72, bahan(w, .45, "kayut", "#AE7440"), .015); kotak(x, 2.17, .06, .012, .02, 1.6, bahan("#7A4E2A"), 0); bola(x + .05, 2.16, .9, .02, bahan("#D9B45A", .3))
    buku(-1.20, 2.35, 1.72, 9, 3); kotak(0, 2.3, 0, 1.1, .4, .42, bahan("#C98D52", .45, "kayu", "#AE7440"), .015); buku(-.45, 2.28, .42, 8, 5); pot(.35, 2.3, .8, 2).location if False else None
    kotak(0, .9, 0, 2.3, 1.5, .012, bahan("#A5433C", .95, "kain", "#8C332E"), .005); kotak(0, .9, .003, 2.05, 1.28, .012, bahan("#C9685A", .95, "kain", "#B85649"), .005)
    pohon(-1.5, 8, 4.5, benih=3); pohon(2.2, 10, 5, benih=5)
    if malam: langit("#0C1A3C", "#1D3566", 1.1); bola(1.4, 12, 3.9, .38, bahan("#FFF3C4", 1, pijar=5)); sinar(1.5, 7, 5, 700, 1.5, "#8FB2FF", ke=(-.3, 0, 0)); sinar(-3, -4, 3.5, 300, 2.5, "#8FAEF5"); sinar(2.2, -2, 2.6, 60, .6, "#FFC98A"); sinar(-1.1, 1.6, 1.9, 7, .1, "#FFC46B", "POINT")
    else: langit("#2F9BEA", "#BFE6FB", 1.1); sinar(2.5, 9, 7, 1500, 2, "#FFF0CF", ke=(-.4, 0, 0)); siang()
def siang(e=260): sinar(-3, -4.2, 3.7, e, 2.4, "#FFF1DC", ke=(0, 1.2, .7)); sinar(3.2, -3, 2.4, e * .3, 3, "#DDEBFF", ke=(0, 1.2, .7))
def halaqah():
    P = [lengkung(x, 1.35, .0, 2.35) for x in (-1.7, 0, 1.7)]; lantai(bahan("#EDE4D2", .2, "ubin", "#E5D9C2", 1.0, .6)); dinding(bahan("#F6F0E2", .9, "kasar", "#F0E8D6", 1), 2.4, P)
    for p in P: bingkai(p, bahan("#C9A24B", .35, kilau=.6), 2.38, .05)
    for x in (-2.55, -.85, .85, 2.55): tabung(x, 2.25, 0, .10, 1.6, bahan("#FBF7EC", .5), .09); kotak(x, 2.25, 0, .28, .28, .12, bahan("#C9A24B", .4)); kotak(x, 2.25, 1.58, .27, .27, .10, bahan("#C9A24B", .4))
    kotak(0, .55, 0, 5.4, 2.7, .015, bahan("#1F6E5C", .95, "kain", "#175748"), .005)
    for i in range(9): kotak(-2.4 + i * .6, .55, .004, .035, 2.6, .014, bahan("#D9B45A", .9), 0)
    rehal(0, .62, .02, 1.05); kotak(0, 5, -.12, 30, 5, .1, bahan("#79B35A", .9, "kasar", "#5C9A46", 2), 0); rumput(-6, 6, 2.8, 6, 9000, 1)
    pohon(-2.6, 5.4, 3.6, benih=1); pohon(1.4, 6.5, 4, benih=2); pohon(4, 5.5, 3.6, benih=4); langit("#2F9BEA", "#BFE6FB", 1.15); awan(5); sinar(-9, 2, 12, 3.2, 2, "#FFF0D2", "SUN", (0, 4, 0)); siang(230); lampu_gantung(-.85, 1.4, 2.35, .13, 5); lampu_gantung(.85, 1.4, 2.35, .13, 5)
def sekolah():
    J = [segi(-3.4, 1.0, -1.95, 2.2)]; ruang("#F5E7C6", bahan("#C99A62", .35, "kayu", "#B08048", .8, .5), J, list_="#8A5A34"); bingkai(J[0], bahan("#FFFFFF", .4), 2.56, .07); kotak(-2.67, 2.56, 1, .035, .04, 1.2, bahan("#FFFFFF"))
    kotak(.25, 2.52, .95, 2.9, .06, 1.35, bahan("#A06A3C", .5, "kayu", "#7E4F29")); kotak(.25, 2.48, 1.02, 2.75, .04, 1.21, bahan("#23594A", .9, "kasar", "#2B6856", .7), .004); kotak(.25, 2.42, .93, 2.7, .1, .03, bahan("#A06A3C", .5))
    for i, (l, z) in enumerate(((1.4, 1.95), (1.9, 1.72), (1.1, 1.49))): kotak(-.95 + l / 2, 2.455, z, l, .004, .018, bahan("#E9EFE8", 1), 0)
    kotak(2.35, 2.35, 0, .85, .34, 1.9, bahan("#B97B45", .5, "kayut", "#9A6233"))
    for i in range(3): kotak(2.35, 2.2, .35 + i * .5, .76, .22, .44, bahan("#5E3C20"), 0); buku(1.99, 2.13, .37 + i * .5, 17, i)
    for x in (-1.9, 1.75):
        kotak(x, 1.35, .58, .95, .5, .04, bahan("#D9A768", .4, "kayu", "#BF8A4C"))
        for a in (-.42, .42):
            for b_ in (-.2, .2): kotak(x + a, 1.35 + b_, 0, .045, .045, .58, bahan("#6E7F88", .4))
        kotak(x - .1, 1.32, .62, .24, .3, .03, bahan("#C4573B", .6)); tabung(x + .28, 1.4, .62, .04, .11, bahan("#41689A", .5))
        for q in range(3): o = tabung(x + .27 + q * .012, 1.4, .68, .005, .16, bahan(["#E9B75B", "#C4573B", "#2F7F73"][q], .5)); o.rotation_euler = (.12 * q - .1, .1 * q, 0)
    pohon(-3.6, 7, 4, benih=2); langit("#2F9BEA", "#BFE6FB", 1.1); sinar(-6, 8, 7, 1500, 2, "#FFF0CF", ke=(0, 0, 0)); siang(280)
def masjid():
    P = [lengkung(-1.85, .95, .35, 2.1), lengkung(1.85, .95, .35, 2.1), lengkung(0, 1.35, 0, 2.45)]; lantai(bahan("#A93F3A", .95, "kain", "#96332F", .5)); dinding(bahan("#F7F2E6", .85, "kasar", "#F1EADA", 1), 2.4, P)
    for i in range(5): kotak(0, .1 + i * .62 - .8, .002, 12, .02, .004, bahan("#E2BE6A", .9), 0)
    for p in P: bingkai(p, bahan("#C9A24B", .3, kilau=.7), 2.37, .06)
    bidang([lengkung(0, 1.7, 0, 2.72), P[2]], bahan("#1F6E5C", .5, "kasar", "#247A67", 2), .05, 2.37); bingkai(lengkung(0, 1.7, 0, 2.72), bahan("#C9A24B", .3, kilau=.7), 2.33, .05); kotak(0, 3.1, 0, 1.8, .1, 3.2, bahan("#E9D9B4", .8, "ubin", "#DEC898", 5)); kotak(0, 3.0, 0, 1.5, .02, .9, bahan("#1F6E5C", .5))
    for x in (-1.12, 1.12, -2.6, 2.6): tabung(x, 2.2, 0, .10, 1.95, bahan("#FBF8EF", .35, kilau=.5), .09); kotak(x, 2.2, 0, .27, .27, .14, bahan("#C9A24B", .35, kilau=.6)); kotak(x, 2.2, 1.93, .27, .27, .12, bahan("#C9A24B", .35, kilau=.6))
    k = bahan("#8A5730", .4, "kayu", "#6A3F20")
    for i in range(3): kotak(1.72 , 1.75 + i * .0 - .0 + (i - 1) * .22 + .1, 0, .62, .24, .18 * (i + 1), k)
    lampu_gantung(0, .9, 2.42, .26, 18); lampu_gantung(-1.8, 1.3, 2.25, .13, 5); lampu_gantung(1.8, 1.3, 2.25, .13, 5)
    kotak(0, 6, -.12, 30, 6, .1, bahan("#79B35A", .9, "kasar", "#5C9A46", 2), 0); pohon(-2.9, 6, 3.8, benih=1); pohon(3, 6.5, 4, benih=6); langit("#2F9BEA", "#BFE6FB", 1.1); siang(210); sinar(0, 2.75, 2.3, 9, .3, "#FFDDA0", "POINT")
def kamar():
    J = segi(-2.2, .95, -1.0, 2.1); ruang("#CFE0E6", bahan("#C99A62", .35, "kayu", "#B08048", .8, .5), [J], list_="#FFFFFF"); bingkai(J, bahan("#FFFFFF", .4), 2.56, .07); kotak(-1.6, 2.56, .95, .035, .04, 1.15, bahan("#FFFFFF"))
    for x in (-2.35, -.85):
        for i in range(5): tabung(x + (i - 2) * .055, 2.46, .75, .036, 1.5, bahan("#E58B4A", .95, "kain", "#D97B3A"), n=16)
    tabung(-2.6, 2.46, 2.27, .02, 2.0, bahan("#8A5730", .4), arah=(0, math.pi / 2, 0)).location = (-1.6, 2.46, 2.29)
    kotak(1.75, 1.95, 0, 1.9, 1.0, .32, bahan("#A06A3C", .45, "kayu", "#7E4F29")); kotak(1.75, 1.95, .30, 1.82, .95, .2, bahan("#F6F3EC", .9, "kain"), .07); kotak(1.52, 1.92, .40, 1.4, 1.0, .15, bahan("#4F86B5", .9, "kain", "#3E739F"), .06); kotak(2.45, 1.95, .47, .36, .62, .16, bahan("#FFFFFF", .9, "kain"), .07); kotak(2.72, 1.95, 0, .07, 1.02, .95, bahan("#A06A3C", .45, "kayut", "#7E4F29"))
    kotak(1.55, 2.48, 1.55, 1.2, .22, .035, bahan("#A06A3C", .45, "kayu", "#7E4F29")); buku(1.0, 2.46, 1.585, 12, 2); bola(1.85, 2.46, 1.68, .09, bahan("#E9B75B", .5)); kotak(-.05, 2.36, 0, .62, .4, .75, bahan("#D9A768", .45, "kayu", "#BF8A4C")); tabung(-.05, 2.36, .75, .07, .03, bahan("#C9A24B", .3)); tabung(-.05, 2.36, .78, .012, .2, bahan("#C9A24B", .3)); tabung(-.05, 2.36, .95, .13, .17, bahan("#FFE7B0", .8, pijar=1.2), .08)
    o = tabung(-.2, .75, 0, .95, .014, bahan("#E9DCC0", .95, "kain", "#DCCBA8")); o.scale = (1.35, .8, 1); o = tabung(-.2, .75, .004, .72, .014, bahan("#5FA08F", .95, "kain", "#4F8D7D")); o.scale = (1.35, .8, 1)
    pohon(-2, 7, 4, benih=2); langit("#2F9BEA", "#BFE6FB", 1.1); sinar(-5, 9, 7, 1400, 2, "#FFF0CF", ke=(0, 0, 0)); siang(260)
def dapur():
    J = segi(.75, 1.25, 1.95, 2.2); ruang("#F8E3C4", bahan("#E7D2B0", .3, "ubin", "#C98B5B", 1.0, .5), [J]); bingkai(J, bahan("#FFFFFF", .4), 2.56, .06); kotak(1.35, 2.56, 1.25, .03, .04, .95, bahan("#FFFFFF"))
    kotak(0, 2.56, .84, 12, .02, .42, bahan("#FFFFFF", .2, "ubin", "#CFE6DF", 4, .6), 0); kotak(0, 2.2, 0, 7, .6, .78, bahan("#7FA99B", .5)); kotak(0, 2.17, .78, 7.1, .68, .06, bahan("#F1ECE2", .25, "kasar", "#E2DACB", 4, .5))
    for i in range(9): x = -2.8 + i * .7; kotak(x, 1.89, .06, .64, .02, .66, bahan("#8DB8AA", .45)); tabung(x + .24, 1.87, .5, .012, .02, bahan("#C9A24B", .3), arah=(math.pi / 2, 0, 0))
    kotak(-1.25, 2.42, 1.62, 1.9, .28, .035, bahan("#A06A3C", .45, "kayu", "#7E4F29"))
    for i, w in enumerate(("#C4573B", "#E9B75B", "#2F8F7E", "#41689A", "#F3EDDF", "#C4573B")): tabung(-2.0 + i * .3, 2.42, 1.655, .075, .17, bahan(w, .35, kilau=.5)); tabung(-2.0 + i * .3, 2.42, 1.825, .06, .03, bahan("#8A5730", .5))
    kotak(-1.4, 2.15, .84, .8, .46, .05, bahan("#3A3F42", .3)); tabung(-1.55, 2.12, .9, .16, .18, bahan("#B9C2C6", .2, kilau=.9)); tabung(-1.55, 2.12, 1.08, .165, .02, bahan("#9AA5AA", .2, kilau=.9)); bola(-1.55, 2.12, 1.12, .025, bahan("#23282B")); o = tabung(-1.18, 2.1, .9, .13, .05, bahan("#2B2F31", .3), .15)
    for a, b_, w in ((0, 0, "#D94A34"), (.13, .02, "#E8A53A"), (.06, .10, "#6FA84B"), (-.10, .06, "#D94A34")): bola(.25 + a, 2.05 + b_, .93, .065, bahan(w, .35))
    tabung(.28, 2.1, .84, .2, .05, bahan("#D9A768", .5), .24); pot(2.45, 2.1, .01); tabung(2.4, 2.1, .84, .05, .22, bahan("#F3EDDF", .3), .06)
    pohon(1.6, 7, 4, benih=2); langit("#2F9BEA", "#BFE6FB", 1.1); sinar(5, 9, 7, 1400, 2, "#FFF0CF", ke=(0, 0, 0)); siang(270)
def makan():
    J = segi(1.35, 1.1, 2.6, 2.15); ruang("#F3D9B5", bahan("#C99A62", .35, "kayu", "#B08048", .8, .5), [J], list_="#8A5A34"); bingkai(J, bahan("#FFFFFF", .4), 2.56, .07); kotak(1.97, 2.56, 1.1, .035, .04, 1.05, bahan("#FFFFFF")); kotak(0, 2.55, 0, 12, .03, .85, bahan("#B97B45", .5, "kayut", "#9A6233"), .004); kotak(0, 2.53, .85, 12, .05, .04, bahan("#8A5A34"))
    kotak(-1.75, 2.55, 1.3, .95, .04, .68, bahan("#A06A3C", .5, "kayu", "#7E4F29")); kotak(-1.75, 2.52, 1.36, .83, .02, .56, bahan("#9CCBE0", .8)); bola(-1.95, 2.52, 1.42, .22, bahan("#5E9A52"), (1.3, .04, .7)); bola(-1.55, 2.515, 1.40, .2, bahan("#78B25F"), (1.4, .04, .6)); bola(-1.5, 2.51, 1.78, .06, bahan("#F2C65A"), (1, .1, 1))
    kotak(0, .75, 0, 4.0, 1.5, .012, bahan("#A5433C", .95, "kain", "#8C332E"), .005); kotak(0, .75, .003, 3.75, 1.28, .012, bahan("#D8A25C", .95, "kain", "#C99049"), .005); lampu_gantung(0, 1.2, 2.3, .24, 22); pot(2.75, 2.2, 1.5, 4); pot(-2.8, 2.2, 1.3, 7)
    pohon(2.5, 7, 4, benih=2); langit("#2F9BEA", "#BFE6FB", 1.1); sinar(5, 9, 7, 1200, 2, "#FFF0CF", ke=(0, 0, 0)); siang(240)
def wudhu():
    lantai(bahan("#BFD0D2", .12, "ubin", "#B2C5C8", 1.6, .8)); dinding(bahan("#F4FAFA", .9), 2.3); kotak(0, 2.24, 0, 12, .03, 1.75, bahan("#A9D3DC", .12, "ubin", "#D7ECEF", 2.4, .7), 0); kotak(0, 2.22, 1.75, 12, .05, .05, bahan("#2F7F8F", .3)); o = tabung(0, 2.18, 1.0, .035, 8, bahan("#AAB6BB", .2, kilau=1), arah=(0, math.pi / 2, 0)); o.location = (0, 2.18, 1.05)
    for x in (-2.1, -.7, .7, 2.1):
        o = tabung(x, 2.05, 1, .022, .18, bahan("#C8D1D4", .12, kilau=1), arah=(math.pi / 2, 0, 0)); o.location = (x, 2.08, 1.05); tabung(x, 1.99, .97, .02, .09, bahan("#C8D1D4", .12, kilau=1)); tabung(x, 2.06, 1.06, .012, .07, bahan("#C8D1D4", .12, kilau=1)); o = kotak(x, 2.06, 1.13, .1, .02, .015, bahan("#C8D1D4", .12, kilau=1)); tabung(x, 1.99, .06, .011, .92, bahan("#BFE9F7", .05, tembus=.6, pijar=.25), .007); tabung(x, 1.62, 0, .15, .30, bahan("#E8DFCF", .5, "kasar", "#D9CDB8", 3), .14)
    kotak(0, 1.98, 0, 12, .42, .05, bahan("#8FB4BC", .2, "ubin", "#8FB4BC", 3), .01); kotak(0, 1.98, .05, 12, .30, .012, bahan("#9ADCF0", .03, kilau=1, pijar=.08), 0); kotak(0, 1.76, 0, 12, .06, .13, bahan("#DCE8E9", .3))
    langit("#8CC8EE", "#E7F5FB", 1.0); siang(290)
# ---------- luar ruangan ----------
def tanah(b, w="#79B35A", w2="#5C9A46"): kotak(0, 20, -.12, 120, 60, .1, bahan(w, .95, "kasar", w2, .6, .1), 0); kotak(0, -.9, -.1, 40, 5.2, .1, b, 0)
def rumah(x, y, w, atap, s=1, putar=0, malam=0):
    t = 2.0 * s; l = 2.5 * s; kotak(x, y, 0, l, 2 * s, t, bahan(w, .9, "kasar", w, 1)); V = [(-l * .62, -1.35 * s, t), (l * .62, -1.35 * s, t), (l * .62, 1.35 * s, t), (-l * .62, 1.35 * s, t), (-l * .35, 0, t + 1.05 * s), (l * .35, 0, t + 1.05 * s)]; me = bpy.data.meshes.new("a"); me.from_pydata([(x + a, y + b_, z) for a, b_, z in V], [], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)]); o = bpy.data.objects.new("a", me); bpy.context.collection.objects.link(o); pasang(o, bahan(atap, .8, "bata", atap, 4)); o.modifiers.new("s", "SOLIDIFY").thickness = .08
    d = y - 1 * s; kotak(x, d, 0, .5 * s, .05, 1.35 * s, bahan("#8A5730", .5, "kayut", "#6A3F20"))
    for q in (-.72, .72): kotak(x + q * s, d, .75 * s, .56 * s, .05, .62 * s, bahan("#FFFFFF", .5)); kotak(x + q * s, d - .02, .79 * s, .48 * s, .03, .54 * s, bahan("#FFCF6B", .3, pijar=3) if malam else bahan("#9CC9DD", .08, kilau=.8)); kotak(x + q * s, d - .04, .79 * s, .03, .03, .54 * s, bahan("#FFFFFF", .5))
def jalan():
    tanah(bahan("#D9BE92", .95, "kasar", "#C6A876", 1.2)); rumput(-7, 7, 1.7, 5.2, 16000, 2); rumput(-6, 6, -1.15, -.75, 1500, 5) if False else None
    rumah(-2.7, 5.2, "#F3DDB4", "#B9502F", 1.05); rumah(3.0, 5.6, "#DDE8EE", "#3E6F92", 1.05); pohon(-.3, 7.5, 3.6, benih=1); pohon(.95, 9, 4.2, benih=2); pohon(-5.4, 6, 3.6, benih=3); pohon(5.8, 6, 3.4, benih=8)
    for i in range(15): x = -5.2 + i * .28; (kotak(x, 1.95, 0, .10, .025, .52, bahan("#FBF7EC", .6)) if not -1.2 < x < -.2 else None)
    kotak(-3.25, 1.98, .16, 4.0, .025, .05, bahan("#FBF7EC", .6)); kotak(-3.25, 1.98, .36, 4.0, .025, .05, bahan("#FBF7EC", .6))
    R = random.Random(3)
    for i in range(34): x, y = R.uniform(1.0, 3.3), R.uniform(1.8, 2.5); z = R.uniform(.1, .2); tabung(x, y, 0, .005, z, bahan("#4F8A3C")); bola(x, y, z, .03, bahan(R.choice(["#E25A4A", "#F2C230", "#FFFFFF", "#D977B8"]), .7), (1, 1, .6))
    langit("#2B95E8", "#BFE6FB", 1.1); awan(8, 4); sinar(-7, -8, 11, 3.6, 1.5, "#FFF0D2", "SUN", (0, 1, 0))
def malam():
    tanah(bahan("#6E7F6C", .95, "kasar", "#5C6D5A", 1.2), "#4D7A55", "#3D6646"); rumah(-2.5, 5.0, "#C9CDE0", "#3A4668", 1.05, malam=1); rumah(3.2, 6.4, "#C9CDE0", "#4A3E68", 1.0, malam=1); pohon(.4, 8, 3.8, "#2F6148", "#44805A", 1); pohon(5.4, 6, 3.6, "#2F6148", "#44805A", 3); pohon(-5.4, 6.5, 3.6, "#2F6148", "#44805A", 5)
    langit("#0B1838", "#2B4A86", .9); R = random.Random(2); [bola(R.uniform(-17, 17), 50, R.uniform(4, 19), R.uniform(.05, .13), bahan("#FFF6D8", 1, pijar=9)) for _ in range(90)]; bola(6.2, 50, 13.5, 1.7, bahan("#FFF1C4", 1, pijar=3)); bola(7.0, 49, 14.1, 1.6, bahan("#13234C", 1, kilau=0, pijar=.35))
    kotak(0, .5, .002, 4.0, 1.5, .02, bahan("#B0683A", .95, "kain", "#96532B")); sinar(6, 6, 10, 1.1, 3, "#A9C2FF", "SUN", (0, 0, 0)); sinar(-3, -4, 3.6, 110, 2.5, "#9DB5F0"); sinar(-2.5, 3.3, 1.5, 40, .3, "#FFC46B", "POINT")
def pasar():
    tanah(bahan("#DBC49A", .95, "kasar", "#C9AF80", 1.2)); k = bahan("#8A5730", .5, "kayut", "#6A3F20"); ky = bahan("#B97B45", .5, "kayu", "#9A6233")
    for cx, w in ((-1.6, "#D2562B"), (1.6, "#2F8F7E")):
        for a in (-1.42, 1.42):
            for y in (1.45, 2.6): kotak(cx + a, y, 0, .08, .08, 2.15, k)
        for i in range(10):
            o = kotak(cx - 1.4 + i * .311, 1.95, 2.18, .311, 1.55, .03, bahan(w if i % 2 else "#FFF6E3", .9, "kain"), 0); o.rotation_euler = (math.radians(14), 0, 0); o = tabung(cx - 1.4 + i * .311, 1.19, 1.96, .155, .025, bahan(w if i % 2 else "#FFF6E3", .9, "kain"), arah=(math.pi / 2, 0, 0)); o.location = (cx - 1.4 + i * .311, 1.19, 1.98)
        kotak(cx, 1.7, 0, 2.7, .75, .62, ky); kotak(cx, 1.68, .62, 2.85, .9, .05, bahan("#D9A768", .45, "kayu", "#BF8A4C"))
        R = random.Random(int(cx * 10)); 
        for j, bw in enumerate((["#D93A2B", "#F29A1F", "#6FA84B"] if cx < 0 else ["#F2C230", "#8E4FA0", "#E2703A"])):
            x0 = cx - .9 + j * .9; o = kotak(x0, 1.62, .66, .74, .6, .13, bahan("#C48A50", .6, "kayu", "#A56D38"))
            for a in range(6):
                for b_ in range(4): bola(x0 - .28 + a * .112 + R.uniform(-.015, .015), 1.42 + b_ * .13, .82 + (.05 if 0 < a < 5 and 0 < b_ < 3 else 0) + R.uniform(0, .02), .058, bahan(bw, .35, kilau=.5), (1, 1, .94))
    pohon(-4.8, 5.5, 3.8, benih=1); pohon(0, 7, 4.2, benih=2); rumah(4.8, 6.6, "#F3DDB4", "#B9502F", 1.05); rumah(-2.4, 8, "#E6D3E0", "#7A4E6E", 1); langit("#2B95E8", "#BFE6FB", 1.1); awan(6, 4); sinar(-6, -9, 11, 3.4, 1.5, "#FFF0D2", "SUN", (0, 1, 0)); sinar(0, -4, 2.2, 70, 3, "#FFE9CC", ke=(0, 2, .9))
# ---------- Sirah: hanya tempat, tidak ada sosok ----------
PASIR = lambda: bahan("#E0B982", .95, "kasar", "#CFA267", .8, .1)
def gunung(x, y, l, t, benih, w="#A67C58", w2="#7E5A3E"):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=140, y_subdivisions=140, size=2, location=(x, y, 0)); o = bpy.context.object; me = o.data; R = random.Random(benih); f = [(R.uniform(0, 6.28), R.uniform(2, 9), R.uniform(0, 6.28)) for _ in range(7)]; from mathutils import noise
    for v in me.vertices:
        p = v.co.copy(); r = p.length; q = noise.fractal(Vector((p.x * 2.2 + benih, p.y * 2.2, benih)), 1, 2, 6); g = 1 - abs(noise.noise(Vector((p.x * 3 + benih * 2, p.y * 3, 1)))) * 1.1; v.co = (p.x * l, p.y * l, max(-.2, t * max(0, 1 - r) ** .85 * (.72 + .30 * g) + .16 * t * q * max(0, 1 - r * .9)))
    return pasang(o, bahan(w, .95, "kasar", w2, .5, .1), 1)
def rumah_arab(x, y, l, d, t, benih=0, putar=0, w="#D9B486"):
    R = random.Random(benih); b = bahan(w, .95, "kasar", "#C79E6C", 1.5, .1); kotak(x, y, 0, l, d, t, b, .05, putar)
    for i in range(int(l / .3)): kotak(x - l / 2 + .15 + i * .3, y - d / 2 + .06, t, .16, .12, .12, b, .02)
    g = bahan("#4A2F1C", .9); o = bidang([lengkung(x, .5, 0, 1.25, runcing=.05)], bahan("#7A4F2C", .7, "kayut", "#5E3A1E"), .04, y - d / 2 - .02)
    for q in (-l * .33, l * .33): bidang([lengkung(x + q, .24, t * .62, t * .62 + .42, runcing=.03)], g, .03, y - d / 2 - .01)
    for i in range(int(l / .45)): tabung(x - l / 2 + .2 + i * .45, 0, 0, .03, .28, bahan("#6A4526", .9), arah=(math.pi / 2, 0, 0)).location = (x - l / 2 + .2 + i * .45, y - d / 2 - .06, t - .16)
def makkah():
    """kota lama di lembah gunung, dengan Ka'bah"""
    gundukan(PASIR(), -5, 30, 60, .12, 1.6); [gunung(x, y, l, t, s) for x, y, l, t, s in ((-14, 34, 14, 10, 1), (8, 38, 17, 12, 2), (24, 32, 13, 9, 3), (-30, 36, 15, 10, 4))]
    h = bahan("#17171A", .85, "kain", "#1E1E22"); kotak(0, 9.5, 0, 2.9, 2.9, 3.3, h, .02); kotak(.75, 8.03, .55, .55, .04, 1.15, bahan("#8A5A2E", .6, "kayut", "#5E3A1E"), .01); kotak(0, 9.5, -.02, 3.4, 3.4, .22, bahan("#E9DFCB", .7, "kasar", "#D8CBB2", 2))
    for i, (x, y, l, t) in enumerate(((-4.6, 8, 2.2, 1.9), (-7.4, 10, 2.4, 2.3), (-3.9, 12.8, 2, 1.8), (4.7, 8.4, 2.3, 2.0), (7.4, 10.8, 2.5, 2.4), (4.2, 13.4, 2.2, 1.9), (-9.5, 14, 2.4, 2.1), (9.6, 15, 2.6, 2.3))): rumah_arab(x, y, l, 2, t, i)
    kurma(-2.75, 4.2, 2.5, 1); kurma(3.0, 5.0, 2.7, 2); langit("#46A3E6", "#F3E3C4", 1.05); awan(3, 7, y=90); sinar(-8, -6, 9, 3.6, 1.5, "#FFE9C4", "SUN", (0, 3, 0))
def gua():
    """Jabal Nur menjelang malam: mulut gua dan kota di kejauhan"""
    gundukan(bahan("#8F7560", .95, "kasar", "#6E5847", 1, .1), -5, 8, 40, .35, .9); b = bahan("#86705F", .95, "kasar", "#5E4C40", 1.2, .1); R = random.Random(4)
    for i in range(26):
        a = R.uniform(0, 1); x = -3.6 + a * 2.6 + R.uniform(-.5, .5); y = 2.0 + R.uniform(0, 1.4); bola(x - .4, y, R.uniform(0, 2.1) * (1 - a * .4), R.uniform(.45, .85), b, (1.1, 1, .85), .6)
    bola(-1.45, 1.35, 1.75, .75, b, (1.35, 1, .5), .6); bola(-1.75, 1.42, .55, .62, bahan("#120C0A", 1, kilau=0), (.75, .4, 1.15)); [bola(R.uniform(1.2, 3.6), R.uniform(1.4, 3), .02, R.uniform(.12, .38), b, (1.2, 1, .8), .6) for _ in range(12)]
    [gunung(x, y, l, t, s, "#5B5672", "#454058") for x, y, l, t, s in ((10, 60, 20, 11, 2), (-8, 70, 24, 13, 5), (34, 64, 18, 10, 3))]; R2 = random.Random(9); [bola(R2.uniform(1, 16), 45, R2.uniform(.1, .9), .09, bahan("#FFCB6B", 1, pijar=8)) for _ in range(38)]
    kotak(0, 50, -.5, 200, 90, .1, bahan("#5B4A42", 1), 0); langit("#1B3A86", "#E79A6B", 1.25); [bola(R.uniform(-17, 17), 80, R.uniform(14, 32), R.uniform(.06, .15), bahan("#FFF6D8", 1, pijar=9)) for _ in range(60)]; sinar(8, 9, 5, 1.4, 4, "#FFB98A", "SUN", (0, 0, 0)); sinar(-2, -4, 4, 520, 2.5, "#B4C4F5"); sinar(-1.75, .9, .8, 40, .2, "#FFC67A", "POINT")
def padang():
    """jalan hijrah: padang pasir, kurma, dan gunung batu"""
    kotak(0, 120, -.6, 400, 200, .1, PASIR(), 0)
    gundukan(PASIR(), -5, 40, 90, 1.0, 5.5, z=-.28); kotak(0, -.6, -.1, 40, 4.6, .1, PASIR(), 0); [gunung(x, y, l, t, s, "#B98A62", "#91684A") for x, y, l, t, s in ((-22, 60, 20, 10, 1), (20, 64, 24, 12, 2), (0, 75, 18, 7, 6))]; kurma(-2.7, 4.2, 2.9, 1); kurma(-3.7, 5.6, 3.3, 3); kurma(3.2, 7, 3.2, 5)
    b = bahan("#A9805C", .95, "kasar", "#81603F", 1.2, .1); [bola(x, y, .05, r, b, (1.3, 1, .8), .6) for x, y, r in ((2.4, 2.2, .32), (2.95, 2.5, .22), (-1.2, 3.4, .2), (1.4, 4.6, .3))]; langit("#3FA0E8", "#FBE6BE", 1.1); awan(3, 5, y=90); sinar(-9, -5, 7, 3.6, 1.2, "#FFE4B5", "SUN", (0, 2, 0))
def madinah():
    """kebun kurma, rumah tanah, dan masjid sederhana beratap pelepah"""
    gundukan(PASIR(), -5, 30, 60, .10, 1.6); b = bahan("#CFA574", .95, "bata", "#BE9260", 2.2, .1); kotak(0, 6.4, 0, 5.2, .35, 1.75, b, .03); kotak(-2.5, 8, 0, .3, 3.4, 1.75, b, .03); kotak(2.5, 8, 0, .3, 3.4, 1.75, b, .03); bidang([lengkung(0, .95, 0, 1.45, runcing=.06)], bahan("#3A2616", .9), .04, 6.19)
    for i in range(6): tabung(-2.2 + i * .88, 5.55, 0, .085, 1.8, bahan("#7F5B38", .95, "kasar", "#5C4024", 6))
    o = kotak(0, 5.9, 1.8, 5.5, 1.25, .06, bahan("#8A8A48", .95, "kasar", "#A9995A", 3)); R = random.Random(3)
    for i in range(170): o = kotak(R.uniform(-2.8, 2.8), R.uniform(5.25, 6.5), 1.85 + R.uniform(0, .05), R.uniform(.5, .9), .05, .012, bahan(R.choice(["#7C8A45", "#98985A", "#B2A162"]), .9), 0, R.uniform(50, 130))
    rumah_arab(-5.2, 8.5, 2.3, 2, 1.8, 1); rumah_arab(5.4, 9, 2.4, 2, 2.0, 2); rumah_arab(8.4, 12, 2.4, 2, 2.0, 3); [kurma(x, y, t, i) for i, (x, y, t) in enumerate(((-2.9, 3.8, 2.7), (3.1, 4.0, 2.9), (-4.2, 10.5, 4), (4.0, 12, 4.4), (-7, 12, 4.2), (1.2, 14, 4.6), (-1.6, 13, 4.3), (7, 8, 3.6)))]; rumput(-3.6, -2, 3.2, 4.4, 900, 3, "#7FA24E", "#B2BE6B", .14); rumput(2.4, 3.9, 3.4, 4.6, 900, 4, "#7FA24E", "#B2BE6B", .14)
    [gunung(x, y, l, t, s, "#B98A62", "#91684A") for x, y, l, t, s in ((-20, 60, 20, 9, 1), (18, 64, 24, 10, 2))]; langit("#3FA0E8", "#FBE9C8", 1.1); awan(4, 5, y=90); sinar(-8, -6, 9, 3.6, 1.5, "#FFEBCB", "SUN", (0, 3, 0))


TEMPAT = {"asrama": asrama, "asramaMalam": lambda: asrama(True), "halaqah": halaqah, "jalan": jalan, "sekolah": sekolah, "masjid": masjid, "malam": malam, "kamar": kamar, "dapur": dapur, "makan": makan, "pasar": pasar, "wudhu": wudhu, "makkah": makkah, "gua": gua, "padang": padang, "madinah": madinah}


def gambar(k, keluar, cepat):
    t0 = time.time(); _B.clear(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = 24 if cepat else 56; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; r.threads_mode = "FIXED"; r.threads = os.cpu_count(); sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = .45
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; TEMPAT[k]()
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); sc.camera = o; r.resolution_x, r.resolution_y = (720, 420) if cepat else (1440, 840); c.sensor_fit = "HORIZONTAL"; c.sensor_width = 36; c.lens = 36 / LEBAR * JARAK; o.location = (0, -JARAK, MATA); o.rotation_euler = (math.pi / 2, 0, 0); c.shift_y = -(MATA - (TINGGI / 2 - DASAR)) / LEBAR; c.clip_end = 400
    c.dof.use_dof = True; c.dof.focus_distance = JARAK + 1; c.dof.aperture_fstop = 5.6; r.filepath = os.path.abspath(f"{keluar}/{k}.png"); r.image_settings.file_format = "PNG"; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t0), "detik", flush=True)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; os.makedirs(a[0], exist_ok=True)
    for k in a[1:] or TEMPAT: gambar(k, a[0], "--cepat" in sys.argv)
