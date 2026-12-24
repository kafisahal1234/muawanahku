"""Badan 3D dasar untuk tokoh Games Islami.
Sumber bentuk: MakeHuman/MPFB2 (CC0), diambil dari paket pip `anny` (folder anny/data/mpfb2). Lihat LANGKAH.md."""
import gzip, json, os
import numpy as np

AKAR = os.environ.get("MPFB", "/tmp/ad/anny/data/mpfb2")


def _obj():
    v, f, g, k = [], [], [], ""
    for l in open(f"{AKAR}/3dobjs/base.obj"):
        if l.startswith("v "):
            v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith("g "):
            k = l.split()[1]
        elif l.startswith("f "):
            f.append([int(x.split("/")[0]) - 1 for x in l.split()[1:]]); g.append(k)
    return np.array(v), f, g


V0, F, FG = _obj()
RIG = json.load(open(f"{AKAR}/rigs/standard/rig.game_engine.json"))
_W = json.load(open(f"{AKAR}/rigs/standard/weights.game_engine.json"))["weights"]
GRUP = json.load(open(f"{AKAR}/mesh_metadata/basemesh_vertex_groups.json"))


def anggota(g):
    return np.concatenate([np.arange(a, b + 1) for a, b in GRUP[g]])


URUT = []
def _susun():
    sisa = dict(RIG)
    while sisa:
        for k in list(sisa):
            p = sisa[k].get("parent") or ""
            if p == "" or p in URUT:
                URUT.append(k); del sisa[k]
_susun()
BOBOT = np.zeros((len(V0), len(URUT)))
for k, l in _W.items():
    if k in URUT:
        for i, w in l:
            BOBOT[int(i), URUT.index(k)] = w
_s = BOBOT.sum(1, keepdims=True)
BOBOT[_s[:, 0] == 0, 0] = 1
BOBOT /= BOBOT.sum(1, keepdims=True)


def target(nama):
    d = np.zeros_like(V0)
    for l in gzip.open(f"{AKAR}/targets/{nama}.target.gz", "rt"):
        if l[0] in "#\n":
            continue
        i, x, y, z = l.split(); d[int(i)] = float(x), float(y), float(z)
    return d


def bentuk(jk="male", umur={"child": 1}, tinggi=0, berat=0, ras=(("asian", 1),), lain=()):
    """umur: campuran child/young/old; tinggi & berat -1..1; lain: [(target, nilai)]"""
    v = V0.copy()
    bw = "averageweight" if berat == 0 else ("maxweight" if berat > 0 else "minweight")
    for u, w in umur.items():
        for r, q in ras:
            v += w * q * target(f"macrodetails/{r}-{jk}-{u}")
        v += w * (1 - abs(berat)) * target(f"macrodetails/universal-{jk}-{u}-averagemuscle-averageweight")
        if berat:
            v += w * abs(berat) * target(f"macrodetails/universal-{jk}-{u}-averagemuscle-{bw}")
        if tinggi:
            v += w * abs(tinggi) * target(f"macrodetails/height/{jk}-{u}-averagemuscle-averageweight-{'max' if tinggi > 0 else 'min'}height")
    for t, w in lain:
        v += w * target(t)
    return v


def ke_blender(v):
    return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) / 10


def sendi(v):
    """titik kepala dan ujung tiap tulang (koordinat Blender, meter)"""
    out = {}
    for k in URUT:
        p = []
        for u in ("head", "tail"):
            c = RIG[k][u]
            if c.get("cube_name") in GRUP:
                p.append(v[anggota(c["cube_name"])].mean(0))
            elif c.get("vertex_indices"):
                p.append(v[c["vertex_indices"]].mean(0))
            elif "vertex_index" in c:
                p.append(v[c["vertex_index"]])
            else:
                p.append(np.array(c["default_position"]))
        out[k] = p
    return out


def putar(a, b):
    """matriks putar terpendek dari arah a ke arah b"""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = a @ b
    if c < -0.9999:
        s = np.cross(a, [0, 0, 1.0]); s /= np.linalg.norm(s); return 2 * np.outer(s, s) - np.eye(3)
    x = np.cross(a, b); K = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def sumbu(x, t):
    x = np.array(x, float); x /= np.linalg.norm(x); t = np.radians(t); K = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


def kerangka(v, pose):
    """gerak tiap tulang [(R, T)] menurut URUT. pose: {tulang: arah (3) | matriks (3,3) putaran tambahan}, dalam ruang badan"""
    J = sendi(v); G = {}
    for k in URUT:
        h, t = J[k]; p = RIG[k].get("parent") or ""
        Rp, Tp = G[p] if p else (np.eye(3), np.zeros(3))
        R = Rp; q = pose.get(k)
        if q is not None:
            q = np.asarray(q, float)
            R = q @ Rp if q.ndim == 2 else putar(Rp @ (t - h), q) @ Rp
        G[k] = (R, Rp @ h + Tp - R @ h)
    return [G[k] for k in URUT]


def kulitkan(X, W, G):
    out = np.zeros_like(X)
    for i, (R, T) in enumerate(G):
        w = W[:, i:i + 1]
        if w.any():
            out += w * (X @ R.T + T)
    return out
