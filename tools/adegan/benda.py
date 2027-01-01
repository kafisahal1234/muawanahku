"""Benda 3D untuk permainan bergerak Games Islami (Lari, Ketapel, Gelembung, Menara): digambar satu per satu, dipangkas, lalu disatukan.
python3 tools/adegan/benda.py <folder png> [nama ...]   lalu   python3 tools/adegan/benda.py --satukan <folder png> aset_adegan/main.webp src/seru/letak.js"""
import glob, json, math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

KULIT = ("#E5483B", "#F5B921", "#2F86D6", "#35A556", "#8B55C7", "#F0853A")   # enam warna pemain: merah, kuning, biru, hijau, ungu, jingga


def daftar(T, bpy, Vector):
    K, B, O, Z = T.bahan, T.bola, T.kotak, T.tabung
    kayu = lambda w="#9A6638", w2="#6E4320": K(w, .7, "kayut", w2, 1)
    def kubah(x, y, z, r, w="#1F8A70", e="#E9B93C"):
        B(x, y, z + r * .55, r, K(w, .35, kilau=.6), (1, 1, 1.02)); Z(x, y, z, r * .93, r * .5, K("#F7F2E6", .7)); Z(x, y, z + r * 1.5, .02 + r * .03, r * .45, K(e, .3, kilau=.8)); B(x, y, z + r * 2.0, r * .09, K(e, .3, kilau=.8))
    def menara(x, y, t, w="#FBF7EC"):
        Z(x, y, 0, .30, t, K(w, .7), .24); Z(x, y, t * .72, .38, .12, K("#E9D9AE", .6)); Z(x, y, t, .36, .14, K("#E9D9AE", .6)); kubah(x, y, t + .12, .27)
    def masjid():
        w = K("#FBF5E6", .75); O(0, 0, 0, 4.2, 2.6, 1.9, w, .04); O(0, 0, 1.9, 4.4, 2.8, .16, K("#E6D6A8", .6), .03); kubah(0, 0, 2.05, 1.05); kubah(-1.55, -.4, 2.05, .42); kubah(1.55, -.4, 2.05, .42)
        for x in (-1.35, 0, 1.35): T.bidang([T.lengkung(x, .78 if x == 0 else .62, 0, 1.45 if x == 0 else 1.3, runcing=.10)], K("#1E6F5C", .5) if x else K("#8A5A2C", .5, "kayut", "#643C1B"), .05, -1.31)
        menara(-2.75, .2, 3.5); menara(2.75, .2, 3.5)
    def gerbang():
        for x in (-2.55, 2.55): O(x, 0, 0, .62, .62, 3.0, K("#FBF5E6", .7), .04); O(x, 0, 3.0, .78, .78, .14, K("#E6D6A8", .6), .03); kubah(x, 0, 3.12, .34)
        O(0, 0, 2.52, 4.9, .42, .62, K("#1F8A70", .5), .05); O(0, -.02, 2.46, 4.9, .46, .07, K("#E9B93C", .35, kilau=.7), .02); O(0, -.02, 3.08, 4.9, .46, .07, K("#E9B93C", .35, kilau=.7), .02); kubah(0, 0, 3.14, .52)
        for i in range(7):
            o = B(-1.8 + i * .6, -.24, 2.83, .15, K("#F6D77A", .35, kilau=.7), (1, .25, 1)); o.rotation_euler = (0, math.pi / 4, 0)
    def batu():
        for x, y, z, r, b in ((0, 0, .26, .42, 1), (.38, -.1, .16, .26, 2), (-.36, -.05, .14, .24, 3)): B(x, y, z, r, K("#9C978D", .95, "kasar", "#77736B", 1.4, .1), (1.15, 1, .8), .35, b)
    def kayuroboh():
        o = Z(0, 0, .05, .24, 2.0, K("#8A5B33", .9, "kasar", "#5E3B1E", 3), arah=(0, math.pi / 2, 0)); o.location = (0, 0, .25)
        for s in (-1, 1): q = Z(0, 0, 0, .215, .04, K("#E0B77F", .8), arah=(0, math.pi / 2, 0)); q.location = (s * 1.0, 0, .25); q = Z(0, 0, 0, .12, .05, K("#C7955B", .8), arah=(0, math.pi / 2, 0)); q.location = (s * 1.005, 0, .25)
        q = Z(0, 0, 0, .06, .4, K("#8A5B33", .9), .04); q.location = (.35, 0, .55); q.rotation_euler = (0, .5, 0); B(.47, 0, .78, .13, K("#67A847", .9), (1.2, 1, .7), .3)
    def pagar():
        for x in (-.8, .8): O(x, 0, 0, .14, .14, .95, K("#F4EFE2", .6), .03); B(x, 0, 1.0, .11, K("#E5483B", .4, kilau=.6))
        for z in (.30, .64):
            for i in range(6): O(-.625 + i * .25, -.02, z, .25, .09, .19, K("#E5483B" if i % 2 else "#F8F4EA", .5), .01)
    def semak():
        R = random.Random(4)
        for i in range(11): B(R.uniform(-.55, .55), R.uniform(-.2, .2), R.uniform(.18, .48), R.uniform(.20, .32), K("#4C9A45", .9, "kasar", "#83C05B", 4, .1), (1.1, 1, .9), .5, i)
        for i in range(8): B(R.uniform(-.6, .6), -.42, R.uniform(.2, .6), .06, K(("#F27BA5", "#FFD452")[i % 2], .6))
    def lampu():
        Z(0, 0, 0, .16, .12, K("#2B3A42", .5)); Z(0, 0, .1, .05, 2.3, K("#2B3A42", .5)); O(0, 0, 2.35, .34, .34, .06, K("#2B3A42", .5)); B(0, 0, 2.62, .19, K("#FFE3A0", .3, pijar=2.2), (1, 1, 1.15)); Z(0, 0, 2.82, .24, .18, K("#2B3A42", .5), .02)
    def awan():
        b = K("#FFFFFF", 1, kilau=0, pijar=1.1)
        for x, z, r in ((-.9, .42, .42), (-.35, .62, .62), (.35, .58, .56), (.95, .40, .40), (0, .36, .48)): B(x, 0, z, r, b, (1.15, .7, .9), .12)
    def bintang():
        import bmesh
        me = bpy.data.meshes.new("s"); bm = bmesh.new(); V = []
        for i in range(10): a = math.pi / 2 + i * math.pi / 5; r = .5 if i % 2 == 0 else .25; V.append(bm.verts.new((r * math.cos(a), 0, .5 + r * math.sin(a))))
        d, e = bm.verts.new((0, -.17, .5)), bm.verts.new((0, .17, .5))
        for i in range(10): bm.faces.new((V[i], V[(i + 1) % 10], d)); bm.faces.new((V[(i + 1) % 10], V[i], e))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); o = bpy.data.objects.new("s", me); bpy.context.collection.objects.link(o); m = o.modifiers.new("b", "BEVEL"); m.width = .05; m.segments = 4; m.limit_method = "NONE"; T.pasang(o, K("#FFC928", .28, kilau=.7, pijar=.18), 1)
    def balon(w):
        def f():
            B(0, 0, 1.75, .95, K(w, .45, kilau=.5), (1, 1, 1.08)); Z(0, 0, .55, .22, .55, K(w, .45, kilau=.5), .70)
            for i in range(8):
                a = i * math.pi / 4 + .39; o = B(0, 0, 1.75, .955, K("#FFF6DF", .45, kilau=.5), (.14, 1.006, 1.085)); o.rotation_euler = (0, 0, a)
            for x in (-.17, .17):
                for y in (-.17, .17): Z(x, y, .28, .012, .36, K("#6E4320", .8))
            O(0, 0, 0, .46, .46, .32, K("#B07A3E", .9, "kasar", "#7F5224", 9), .05); O(0, 0, .28, .52, .52, .06, K("#7F5224", .8), .02)
        return f
    def ketapel():
        w = K("#9A6638", .7, "kayut", "#6E4320", 1); Z(0, 0, 0, .13, 1.0, w, .11)
        for s in (-1, 1): q = Z(0, 0, 0, .10, .85, w, .08); q.location = (s * .24, 0, 1.28); q.rotation_euler = (0, s * .55, 0); q = Z(0, 0, 0, .105, .10, K("#2B3A42", .6)); q.location = (s * .41, 0, 1.56); q.rotation_euler = (0, s * .55, 0)
        B(0, 0, .98, .135, w)
    def gelembung(w):
        return lambda: B(0, 0, .5, .5, K(w, .16, kilau=.9))
    def bolatanah(): B(0, 0, .5, .5, K("#B5673A", .8, "kasar", "#8F4A26", 3, .2))
    D = {"pohon": lambda: T.pohon(0, 0, 3.4, benih=1), "pohon2": lambda: T.pohon(0, 0, 3.0, "#3F8A52", "#6DB670", 6), "kurma": lambda: T.kurma(0, 0, 3.4, 2), "rumah": lambda: T.rumah(0, 0, "#F3DDB4", "#B9502F", 1.05), "rumah2": lambda: T.rumah(0, 0, "#DDE8EE", "#3E6F92", 1.05), "arab": lambda: T.rumah_arab(0, 0, 3, 2, 2.5, 3),
         "masjid": masjid, "gerbang": gerbang, "batu": batu, "kayu": kayuroboh, "pagar": pagar, "semak": semak, "lampu": lampu, "awan": awan, "bintang": bintang, "ketapel": ketapel, "peluru": bolatanah}
    for i, w in enumerate(KULIT): D[f"bola{i}"] = gelembung(w); D[f"balon{i}"] = balon(w)
    return D


TINGGI = {"masjid": (7.0, 400), "gerbang": (6.4, 420), "pohon": (3.9, 250), "pohon2": (3.6, 230), "kurma": (4.8, 280), "rumah": (4.2, 250), "rumah2": (4.2, 250), "arab": (4.4, 250), "lampu": (3.3, 210), "awan": (3.2, 170), "ketapel": (2.2, 230), "kayu": (2.5, 200), "pagar": (2.2, 180), "batu": (1.7, 130), "semak": (1.9, 140), "bintang": (1.25, 90), "peluru": (1.15, 70)}


def gambar(nama, keluar):
    import bpy; from mathutils import Vector; import tempat as T
    T._B.clear(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; r.film_transparent = True; r.threads_mode = "FIXED"; r.threads = os.cpu_count(); sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"; sc.view_settings.exposure = .45
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; T.langit("#9CCBEA", "#F2F7F4", .75); daftar(T, bpy, Vector)[nama]()
    lb, px = TINGGI.get(nama, (1.1, 96) if nama.startswith("bola") else (3.2, 190)); T.sinar(-6, -7, 9, 3.2, 3, "#FFF0D8", "SUN", (0, 0, .5)); T.sinar(5, 4, 5, 1.1, 5, "#DCEBFF", "SUN", (0, 0, .5))
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); sc.camera = o; c.type = "ORTHO"; c.ortho_scale = lb; r.resolution_x = r.resolution_y = px; e = math.radians(0 if nama.startswith(("bola", "peluru", "bintang")) else 9); pusat = lb / 2 - .04 * lb
    o.location = (0, -20 * math.cos(e), pusat + 20 * math.sin(e)); o.rotation_euler = (math.radians(90) - e, 0, 0); r.filepath = os.path.abspath(f"{keluar}/{nama}.png"); r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; bpy.ops.render.render(write_still=True)


def satukan(dari, webp, js):
    from PIL import Image, ImageEnhance
    G = []
    for f in glob.glob(dari + "/*.png"): g = Image.open(f).convert("RGBA"); nm = os.path.basename(f)[:-4]; b = g.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox(); G.append((nm, g.crop(b), TINGGI.get(nm, (1.1, 96) if nm.startswith("bola") else (3.2, 190))))
    G.sort(key=lambda x: -x[1].size[1]); L = 1024; x = y = t = 0; P = {}
    for nm, g, (lb, px) in G:
        w, h = g.size
        if x + w + 2 > L: x = 0; y += t + 2; t = 0
        P[nm] = [x, y, w, h, round(lb / px * h, 2)]; x += w + 2; t = max(t, h)
    S = Image.new("RGBA", (L, y + t))
    for nm, g, _ in G: al = g.getchannel("A"); g = ImageEnhance.Color(g.convert("RGB")).enhance(1.25).convert("RGBA"); g = ImageEnhance.Brightness(g).enhance(1.3 if nm == "awan" else 1.04); g.putalpha(al); S.paste(g, tuple(P[nm][:2]))
    S.save(webp, quality=82, alpha_quality=85, method=6); open(js, "w").write("// Letak tiap benda di aset_adegan/main.webp: [x, y, lebar, tinggi, tinggi dalam meter]. Dibuat tools/adegan/benda.py, jangan diubah dengan tangan.\nexport const LETAK = " + json.dumps(dict(sorted(P.items())), separators=(",", ":")) + ";\n"); print(S.size, os.path.getsize(webp))


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "--satukan": satukan(*a[1:4])
    else:
        os.makedirs(a[0], exist_ok=True); import tempat, bpy; from mathutils import Vector
        for k in a[1:] or daftar(tempat, bpy, Vector): gambar(k, a[0]); print(k, flush=True)
