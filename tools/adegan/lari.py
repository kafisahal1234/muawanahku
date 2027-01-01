"""Tokoh berlari tampak belakang untuk permainan "Lari" (Games Islami). Empat gambar cukup: empat berikutnya = cermin kiri-kanan, digabung jadi satu lembar.
PX=230 python3 tools/adegan/lari.py <folder hasil> [tokoh ...] [--cepat]"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orang as O
import bpy
from PIL import Image, ImageEnhance

n, S = O.n, O.S


def langkah(f, gamis):
    """f = 0..1, satu putaran penuh dua langkah; -y = ke depan"""
    P = {"spine_01": n(0, -.16, 1)}
    for s, tb, x in (("l", 0, 1), ("r", .5, -1)):
        a = 2 * math.pi * (f + tb); maju = math.sin(a); ang = math.cos(a)   # ang > 0: kaki sedang diayun ke depan (terangkat)
        kecil = .6 if gamis else 1; th = math.radians(8 + 44 * maju * kecil); lutut = math.radians(14 + 88 * max(0, ang) ** 1.2 * (.75 if gamis else 1) + 24 * max(0, -maju))
        P["thigh_" + s] = n(.05 * x, -math.sin(th), -math.cos(th)); P["calf_" + s] = n(.02 * x, -math.sin(th - lutut), -math.cos(th - lutut)); tl = th - lutut - math.radians(62 + 20 * max(0, ang)); P["foot_" + s] = n(.02 * x, -math.sin(tl + math.radians(140)), -math.cos(tl + math.radians(140)))
        ay = math.radians(-46 * maju); P["upperarm_" + s] = n(.30 * x, -math.sin(ay), -math.cos(ay)); sk = ay + math.radians(86); P["lowerarm_" + s] = n(-.10 * x, -math.sin(sk), -math.cos(sk))
    return P


def gambar(k, i, P, keluar, cepat):
    O.POSE["_lari"] = P; O.RAUT["_lari"] = O.RAUT["jalan"]; sc, cam = O.panggung(cepat); obj = O.buat(k, "_lari"); induk = bpy.data.objects.new("i", None); bpy.context.collection.objects.link(induk)
    for o in obj: o.parent = induk
    zmin = min(O.titik(o.data)[:, 2].min() for o in obj if o.type == "MESH"); induk.location = (0, 0, -zmin + (.10 if i % 4 in (1, 2) else .03)); induk.rotation_euler = (0, 0, math.radians(180))
    lebar, tinggi, jarak = .84, 1.65, 6.2; sc.render.resolution_x, sc.render.resolution_y = int(lebar * O.PX), int(tinggi * O.PX); cam.data.type = "PERSP"; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24; cam.data.lens = 24 / tinggi * jarak
    e = math.radians(14); pusat = .78; cam.location = (0, -jarak * math.cos(e), pusat + jarak * math.sin(e)); cam.rotation_euler = (math.radians(90) - e, 0, 0)
    f = f"{keluar}/lari_{k}_{i}.png"; sc.render.filepath = os.path.abspath(f); sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; bpy.ops.render.render(write_still=True); return f


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; cepat = "--cepat" in sys.argv; os.makedirs(a[0], exist_ok=True)
    for k in a[1:] or ("adik", "putri"):
        gm = O.TOKOH[k]["jenis"] == "gamis"; l = [gambar(k, i, langkah(i / 8, gm), a[0], cepat) for i in range(4)]
        g = [Image.open(x).convert("RGBA") for x in l]; w, h = g[0].size; L = Image.new("RGBA", (w * 4, h))
        for i, x in enumerate(g): al = x.getchannel("A"); y = ImageEnhance.Color(x.convert("RGB")).enhance(1.14).convert("RGBA"); y.putalpha(al); L.paste(y, (i * w, 0))
        L.save(f"{a[0]}/lari_{k}.webp", quality=80, alpha_quality=80, method=6); print(k, L.size, os.path.getsize(f"{a[0]}/lari_{k}.webp"))
