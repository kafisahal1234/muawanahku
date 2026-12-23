#!/usr/bin/env python3
"""v9.49 Musik dan bunyi permainan kuis. Lagu dan bunyinya disusun sendiri di sini, dimainkan alat musik FluidR3 GM (lisensi MIT).
Pakai: apt install fluidsynth fluid-soundfont-gm ffmpeg; pip install mido numpy; python3 tools/suara/musik.py → aset_suara/musik/*.mp3, aset_suara/efek/*.mp3"""
import os, random, subprocess, wave
import mido, numpy as np
AKAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "aset_suara"); SF = "/usr/share/sounds/sf2/FluidR3_GM.sf2"; SR = 44100; TPB = 480
NOTASI = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}

def render(nada, program, bpm, ekor=2.0, gema=0.35):
    """nada = [(saluran, ketukan mulai, lama ketukan, nomor nada, keras)]; saluran 9 = drum. Hasil: larik stereo float."""
    m = mido.MidiFile(ticks_per_beat=TPB); t = mido.MidiTrack(); m.tracks.append(t); ev = [(0, 0, mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(bpm)))]
    for ch, (prg, vol, pan) in program.items():
        if ch != 9: ev.append((0, 1, mido.Message("program_change", channel=ch, program=prg)))
        for c, v in ((7, vol), (10, pan), (91, 45), (93, 10)): ev.append((0, 2, mido.Message("control_change", channel=ch, control=c, value=v)))
    for ch, a, l, n, v in nada:
        ev.append((round(a * TPB), 4, mido.Message("note_on", channel=ch, note=n, velocity=max(1, min(127, int(v)))))); ev.append((round((a + l) * TPB) - 1, 3, mido.Message("note_off", channel=ch, note=n)))
    ev.sort(key=lambda e: (e[0], e[1])); k = 0
    for a, _, p in ev: p.time = a - k; k = a; t.append(p)
    t.append(mido.MetaMessage("end_of_track", time=int(ekor * bpm / 60 * TPB))); m.save("/tmp/ms.mid")
    subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.5", "-r", str(SR), "-R", "1", "-C", "1", "-o", f"synth.reverb.level={gema}", "-o", "synth.reverb.room-size=0.45", "-F", "/tmp/ms.wav", SF, "/tmp/ms.mid"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    with wave.open("/tmp/ms.wav") as w: return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float32) / 32768

def simpan(x, jalur, puncak=0.89, rms=None, laju="96k", mono=False):
    if rms: x = np.tanh(x * (rms / (np.sqrt(np.mean(x ** 2)) + 1e-9)) * 1.15) / 1.15
    m = np.abs(x).max() + 1e-9; x = x * (puncak / m) if (not rms or m > puncak) else x
    os.makedirs(os.path.dirname(jalur), exist_ok=True)
    with wave.open("/tmp/out.wav", "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/tmp/out.wav", *(["-ac", "1"] if mono else []), "-b:a", laju, jalur], check=True)

# ---------- lagu ----------
AKOR = {"C": (48, [60, 64, 67]), "G": (43, [59, 62, 67]), "Am": (45, [60, 64, 69]), "F": (41, [60, 65, 69]), "Dm": (50, [62, 65, 69]), "Em": (40, [59, 64, 67]), "E": (40, [59, 64, 68]), "D": (50, [62, 66, 69])}
def melodi(teks, ch, keras, geser=0, mulai=0, ayun=0.0):
    """'E5:1 G5:.5 -:.5' → nada; '|' hanya pembatas birama"""
    a, l = mulai, []
    for x in teks.replace("|", " ").split():
        n, d = x.split(":"); d = float(d)
        if n != "-":
            naik = "#" in n; h = n.replace("#", ""); s = ayun if abs(a * 2 % 2 - 1) < 0.01 else 0
            l.append((ch, a + s, d * 0.9, 12 * (int(h[1]) + 1) + NOTASI[h[0]] + naik + geser, keras + (9 if a % 4 == 0 else 0) + random.randint(-5, 5)))
        a += d
    return l, a
def iringan(akor, gaya, ayun=0.0):
    l = []
    for b, nm in enumerate(akor):
        a = b * 4; d, isi = AKOR[nm]; akhir = b % 4 == 3
        if gaya in ("ceria", "seru"):
            for k, n in ((0, d), (1.5, d), (2, d + 7), (3.5, d + (12 if akhir else 7))): l.append((1, a + k + (ayun if k % 1 else 0), .42, n, 104))
            for k in (0, 1, 1.5, 2.5, 3, 3.5):  # genjrengan ukulele
                for i, n in enumerate(isi): l.append((2, a + k + i * .018 + (ayun if k % 1 else 0), .3, n + 12, 78 if k % 1 else 88))
            for k in (.5, 1.5, 2.5, 3.5):
                for n in isi[1:]: l.append((3, a + k + ayun, .22, n + 12, 62))
            for k in (0, 2) if gaya == "ceria" else (0, 1.5, 2, 3.5): l.append((9, a + k, .2, 36, 112))
            for k in (1, 3): l.append((9, a + k, .2, 39, 104)); l.append((9, a + k, .2, 40 if gaya == "seru" else 37, 74))
            for i in range(8): l.append((9, a + i / 2 + (ayun if i % 2 else 0), .1, 70 if i % 2 else 42, 66 if i % 2 else 78))
            for k in (.5, 2.5): l.append((9, a + k + ayun, .2, 54, 58))
            if akhir:
                for i, n in enumerate((76, 76, 77, 77)): l.append((9, a + 3 + i / 4, .1, n, 78 + i * 5))
            if b % 8 == 0: l.append((9, a, 1, 49, 64))
        else:  # santai
            for i, n in enumerate([d, isi[1], isi[2], isi[0] + 12, isi[2], isi[1], isi[2], isi[0] + 12]): l.append((2, a + i / 2 + (ayun if i % 2 else 0), .6, n + (0 if i == 0 else 12), 74 if i % 4 else 86))
            l.append((1, a, 1.7, d, 88)); l.append((1, a + 2.5, 1.2, d + 7, 76))
            for k in range(8): l.append((9, a + k / 2 + (ayun if k % 2 else 0), .1, 70, 50 if k % 2 else 62))
            for k in (1, 3): l.append((9, a + k, .1, 37, 58))
    return l
LAGU = {
  # layar utama: riang, ringan
  "rumah": dict(bpm=116, gaya="ceria", ayun=.08, akor="C G Am F C G F C | F G Em Am F G C G".replace("|", "").split(), alat={0: (12, 112, 70), 1: (32, 108, 64), 2: (24, 92, 44), 3: (105, 58, 90), 4: (9, 70, 84), 5: (78, 74, 58), 9: (0, 96, 64)},
    a="E5:.5 G5:.5 G5:.5 A5:.5 G5:1 E5:1 | D5:.5 E5:.5 G5:.5 D5:.5 D5:1.5 -:.5 | C5:.5 E5:.5 E5:.5 G5:.5 A5:1 G5:.5 E5:.5 | F5:.5 A5:.5 G5:.5 F5:.5 E5:1 D5:1 | E5:.5 G5:.5 G5:.5 A5:.5 C6:1 G5:1 | B5:.5 A5:.5 G5:.5 E5:.5 D5:1 G5:1 | A5:.5 G5:.5 F5:.5 A5:.5 G5:.5 F5:.5 D5:.5 B4:.5 | C5:1 E5:.5 G5:.5 C6:1 -:1",
    b="A5:1 A5:.5 C6:.5 A5:1 F5:1 | G5:1 G5:.5 B5:.5 G5:1 D5:1 | E5:.5 G5:.5 B5:.5 G5:.5 B5:1 G5:1 | A5:.5 B5:.5 C6:.5 B5:.5 A5:1.5 -:.5 | A5:1 A5:.5 C6:.5 D6:1 C6:1 | B5:.5 A5:.5 G5:.5 A5:.5 B5:1 G5:1 | C6:.5 G5:.5 E5:.5 G5:.5 C6:1 E6:1 | D6:.5 C6:.5 B5:.5 A5:.5 G5:1 -:1"),
  # saat menjawab dan bermain: cepat dan bersemangat
  "main": dict(bpm=136, gaya="seru", ayun=0, akor="Am F C G Am F C G F G Am C F G C E".split(), alat={0: (13, 112, 70), 1: (38, 100, 64), 2: (25, 82, 40), 3: (4, 60, 90), 4: (11, 84, 86), 5: (80, 46, 60), 9: (0, 104, 64)},
    a="A5:.5 -:.5 A5:.5 C6:.5 -:.5 A5:.5 G5:.5 E5:.5 | F5:.5 -:.5 F5:.5 A5:.5 -:.5 G5:.5 F5:.5 E5:.5 | G5:.5 -:.5 G5:.5 C6:.5 -:.5 E6:.5 D6:.5 C6:.5 | B5:.5 C6:.5 D6:.5 B5:.5 G5:1 -:1 | A5:.5 -:.5 A5:.5 C6:.5 -:.5 E6:.5 D6:.5 C6:.5 | A5:.5 -:.5 C6:.5 A5:.5 -:.5 G5:.5 F5:.5 A5:.5 | G5:.5 E5:.5 G5:.5 C6:.5 E6:1 C6:1 | D6:.5 C6:.5 B5:.5 A5:.5 G5:1 -:1",
    b="F5:.5 A5:.5 C6:.5 F6:.5 E6:.5 C6:.5 A5:1 | G5:.5 B5:.5 D6:.5 G6:.5 F6:.5 D6:.5 B5:1 | E6:1 C6:.5 A5:.5 E6:1 C6:1 | G5:.5 C6:.5 E6:.5 C6:.5 G6:1 E6:1 | F6:.5 E6:.5 C6:.5 A5:.5 F5:1 A5:1 | G6:.5 F6:.5 D6:.5 B5:.5 G5:1 B5:1 | C6:.5 E6:.5 G6:.5 E6:.5 C6:1 G5:1 | E5:.5 G#5:.5 B5:.5 D6:.5 E6:1 -:1"),
  # Main bergambar dan malam hari: lembut tetapi tetap ceria
  "adik": dict(bpm=104, gaya="santai", ayun=.12, akor="C F C G C F G C Am Em F C Dm G C C".split(), alat={0: (10, 112, 70), 1: (32, 92, 64), 2: (24, 88, 44), 4: (12, 78, 86), 5: (78, 70, 56), 9: (0, 84, 64)},
    a="G5:1 E5:.5 G5:.5 C6:1 G5:1 | A5:1 F5:.5 A5:.5 G5:2 | E5:.5 G5:.5 C6:.5 G5:.5 E5:1 C5:1 | D5:.5 E5:.5 D5:.5 B4:.5 G5:2 | G5:1 E5:.5 G5:.5 C6:1 D6:1 | C6:.5 A5:.5 F5:.5 A5:.5 C6:2 | B5:.5 A5:.5 G5:.5 F5:.5 E5:1 D5:1 | C5:.5 E5:.5 G5:.5 E5:.5 C6:2",
    b="C6:1 A5:.5 C6:.5 E6:1 C6:1 | B5:1 G5:.5 B5:.5 E5:2 | A5:.5 C6:.5 A5:.5 F5:.5 A5:1 C6:1 | G5:.5 C6:.5 G5:.5 E5:.5 G5:2 | F5:.5 A5:.5 D6:.5 A5:.5 F5:1 A5:1 | G5:.5 B5:.5 D6:.5 B5:.5 G5:1 F5:1 | E5:.5 G5:.5 C6:.5 G5:.5 E6:1 D6:1 | C6:1 G5:1 C6:1 -:1"),
}
def buat_lagu():
    for nama, x in LAGU.items():
        random.seed(7); akor = x["akor"]; n = iringan(akor, x["gaya"], x["ayun"]); m1, a = melodi(x["a"], 0, 92, ayun=x["ayun"]); m2, b = melodi(x["b"], 0, 94, mulai=a, ayun=x["ayun"]); assert a == 32 and b == 64 and len(akor) == 16, (nama, a, b)
        n += m1 + m2 + [(4, s, l, p + 12 if p < 84 else p, v - 22) for _, s, l, p, v in m2]  # bagian kedua dilapis lonceng
        # putaran kedua: siulan membawa lagu, marimba menghias
        n2 = iringan(akor, x["gaya"], x["ayun"]) + [(5, s, l, p, v - 6) for _, s, l, p, v in m1 + m2] + [(0, s + .5, .3, p - 12, v - 34) for _, s, l, p, v in m1 + m2 if s % 1 == 0] + [(4, s, l, p + 12 if p < 84 else p, v - 26) for _, s, l, p, v in m1]
        satu = n + [(c, s + 64, l, p, v) for c, s, l, p, v in n2]; tiga = [(c, s + k * 128, l, p, v) for k in range(3) for c, s, l, p, v in satu]
        w = render(tiga, x["alat"], x["bpm"], gema=.25); L = 128 * 60 / x["bpm"]; i = int((L - .25) * SR); w = w[i:i + int((L + .75) * SR)]  # dipotong dari putaran tengah: ujungnya sama persis, jadi sambungannya tidak terdengar
        simpan(w, f"{AKAR}/musik/{nama}.mp3", rms=.16, laju="80k"); print(nama, round(L, 2), "dtk")

# ---------- bunyi permainan ----------
def fx(nama, nada, alat, bpm=120, lama=1.0, pudar=.12, puncak=.85, tambah=None):
    w = render(nada, alat, bpm, ekor=2.5, gema=.4); n = int(lama * SR); w = w[:n] if len(w) >= n else np.pad(w, ((0, n - len(w)), (0, 0)))
    for y, g in tambah or []: k = min(len(y), n); w[:k] += y[:k] * g * np.abs(w).max()
    e = int(pudar * SR); w[-e:] *= np.linspace(1, 0, e)[:, None]; simpan(w, f"{AKAR}/efek/{nama}.mp3", puncak=puncak, laju="64k", mono=True)
def desir(lama, f0, f1, naik=.5):  # hembusan angin cepat: derau disaring naik
    n = int(lama * SR); r = np.random.default_rng(3).standard_normal(n); y = np.zeros(n); a = b = 0.
    f = f0 * (f1 / f0) ** (np.arange(n) / n); g = 2 * np.sin(np.pi * f / SR)
    for i in range(n): a += g[i] * b; h = r[i] - a - .5 * b; b += g[i] * h; y[i] = b
    t = np.arange(n) / n; y *= np.where(t < naik, t / naik, (1 - t) / (1 - naik)) ** 1.5; y /= np.abs(y).max(); return np.stack([y, y], 1).astype(np.float32)
def letup(f0, f1, lama=.09):  # bunyi "pop" gelembung
    n = int(lama * SR); t = np.arange(n) / SR; f = f0 * (f1 / f0) ** (np.arange(n) / n); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 32) * np.minimum(1, t * 900); return np.stack([y, y], 1).astype(np.float32)
def buat_efek():
    G, M, X, H, S, B, T, P = 9, 12, 13, 46, 48, 61, 47, 45; A = {0: (M, 120, 64), 1: (G, 112, 64), 2: (X, 112, 64), 3: (H, 118, 64), 4: (S, 100, 64), 5: (B, 112, 64), 6: (T, 120, 64), 7: (P, 120, 64), 8: (126, 120, 64), 9: (0, 118, 64), 10: (14, 90, 64), 11: (8, 110, 64)}
    fx("ketuk", [(2, 0, .1, 84, 70)], A, lama=.16, pudar=.08, puncak=.6, tambah=[(letup(520, 980), 1.6)])
    fx("pilih", [(0, 0, .15, 79, 96), (0, .14, .2, 84, 108), (1, .14, .3, 96, 60)], A, lama=.5, pudar=.2, tambah=[(letup(600, 1200), .9)])
    fx("batal", [(0, 0, .15, 76, 80), (0, .14, .2, 69, 80)], A, lama=.35, puncak=.6)
    fx("kata", [(0, 0, .3, 72, 112), (1, 0, .4, 84, 74)], A, lama=.55, pudar=.3, puncak=.75, tambah=[(letup(700, 1300, .06), .5)])
    for i, d in enumerate((0, 2, 4, 5, 7)):  # makin beruntun makin tinggi dan makin ramai
        n = [(0, 0, .2, 72 + d, 108), (0, .16, .2, 76 + d, 112), (0, .32, .2, 79 + d, 116), (0, .48, .5, 84 + d, 124), (1, .48, .8, 96 + d, 88), (1, .16, .2, 88 + d, 60), (10, .48, .8, 84 + d, 60), (11, .48, .6, 91 + d, 70)] + [(4, .48, .9, 60 + d + k, 78) for k in (0, 4, 7, 12)]
        if i >= 1: n += [(9, .48, .2, 39, 112), (9, .8, .2, 39, 96)]
        if i >= 2: n += [(9, .48, .8, 55, 84), (5, .48, .5, 72 + d, 92), (5, .48, .5, 76 + d, 88), (5, .48, .5, 79 + d, 88)]
        if i >= 3: n += [(9, .96, .2, 39, 112), (9, 1.12, .2, 39, 112), (1, .72, .3, 100 + d, 78), (1, .88, .4, 103 + d, 82)]
        fx(f"benar{i}", n, A, lama=1.1 + i * .08, pudar=.4)
    fx("salah", [(7, 0, .2, 58, 104), (7, .3, .2, 55, 104), (7, .6, .4, 50, 112), (0, 0, .2, 70, 60), (0, .3, .2, 67, 60), (0, .6, .3, 62, 66)], A, lama=.75, pudar=.25, puncak=.7)
    fx("bintang", [(1, 0, .5, 91, 104), (1, .12, .6, 98, 96), (3, 0, .5, 79, 90), (10, 0, .6, 91, 70)] + [(11, .1 + k * .07, .3, 96 + [0, 4, 7, 12][k], 70) for k in range(4)], A, lama=.9, pudar=.45)
    fanfar = [(5, 0, .3, n, 116) for n in (60, 64, 67)] + [(5, .5, .2, n, 110) for n in (60, 64, 67)] + [(5, .75, .2, n, 112) for n in (62, 65, 69)] + [(5, 1, 1.6, n, 124) for n in (64, 67, 72, 76)]
    tepuk = [(8, 1, 5, 60, 112), (8, 1, 5, 64, 96)]
    ramai = fanfar + [(4, 1, 2, n, 100) for n in (48, 60, 67, 72, 76)] + [(6, 0, .3, 48, 110), (6, .5, .2, 48, 100), (6, 1, 1, 48, 127), (9, 1, 2, 49, 112), (9, 1, .3, 36, 120)] + [(1, 1 + k * .125, .4, [84, 88, 91, 96, 100, 103, 108][k], 92) for k in range(7)]
    fx("lulus1", fanfar + [(9, 1, 1, 49, 90)] + [(1, 1 + k * .16, .4, [84, 88, 91, 96][k], 88) for k in range(4)], A, bpm=132, lama=2.2, pudar=.7)
    fx("lulus2", ramai + [(9, 1 + k * .5, .2, 39, 110) for k in range(4)], A, bpm=132, lama=2.8, pudar=.9)
    fx("lulus3", ramai + tepuk + [(5, 3, .3, n, 118) for n in (65, 69, 72, 77)] + [(5, 3.5, 2, n, 127) for n in (67, 72, 76, 79, 84)] + [(4, 3.5, 2.5, n, 104) for n in (48, 60, 67, 72, 79)] + [(9, 3.5, 2, 57, 118), (6, 3.5, 1, 48, 127)] + [(1, 3.5 + k * .125, .4, [91, 96, 100, 103, 108][k], 96) for k in range(5)], A, bpm=132, lama=4.4, pudar=1.4)
    fx("kurang", [(0, 0, .3, 72, 96), (0, .4, .3, 71, 92), (0, .8, .3, 69, 92), (0, 1.2, .6, 72, 100), (4, 1.2, 1, 60, 70), (4, 1.2, 1, 64, 70)], A, lama=1.5, pudar=.5, puncak=.7)
    fx("tingkat", [(3, k * .09, .6, 60 + [0, 4, 7, 12, 16, 19, 24, 28, 31, 36][k], 104) for k in range(10)] + [(4, .9, 2, n, 104) for n in (60, 67, 72, 76, 84)] + [(5, .9, 1.4, n, 112) for n in (64, 67, 72)] + [(9, .9, 1, 49, 104), (1, .9, 1, 96, 104), (1, 1.1, 1, 103, 92)], A, lama=2.3, pudar=.8)
    fx("runtun", [(9, 0, .2, 39, 120), (9, .25, .2, 39, 120), (9, .5, .2, 39, 122), (1, .5, .6, 96, 100), (1, .625, .6, 100, 96), (1, .75, .6, 103, 100), (5, .5, .5, 72, 104), (5, .5, .5, 79, 104)], A, lama=1.0, pudar=.4)
    fx("kartu", [(2, .12, .1, 91, 50)], A, lama=.26, pudar=.06, puncak=.6, tambah=[(desir(.2, 900, 5200), 3)])
    fx("geser", [(2, .2, .1, 60, 5)], A, lama=.26, pudar=.06, puncak=.6, tambah=[(desir(.24, 500, 4200), 30)])
    fx("petik", [(0, .1, .2, 76, 104), (0, .22, .3, 83, 110)], A, lama=.5, pudar=.2, tambah=[(letup(420, 1500, .1), 1.4)])
    fx("letus", [(1, .06, .3, 96, 80), (0, .06, .2, 84, 100)], A, lama=.45, pudar=.2, tambah=[(letup(1500, 300, .07), 2.2), (desir(.07, 3000, 900, .05), 1.2)])
    fx("daun", [(1, 0, .3, 88, 60), (1, .1, .3, 93, 56), (1, .2, .4, 96, 50)], A, lama=.6, pudar=.3, puncak=.55)
    fx("lebah", [(0, 0, .1, 81, 70), (0, .1, .1, 86, 70), (0, .2, .1, 81, 70), (0, .3, .2, 88, 74)], A, lama=.4, pudar=.15, puncak=.55)
    fx("siram", [(1, k * .09, .2, [84, 86, 88, 91][k], 60) for k in range(4)], A, lama=.6, pudar=.3, puncak=.5)
if __name__ == "__main__": buat_efek(); buat_lagu()
