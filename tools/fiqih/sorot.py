#!/usr/bin/env python3
"""v8.36 Penanda (stabilo) halaman kitab untuk menu Fiqih.
Mencari baris yang memuat kata-kata kunci di satu halaman PDF memakai tesseract (bahasa Arab, keluaran TSV),
lalu menulis kotak penanda dalam pecahan halaman [x, y, lebar, tinggi] (0–1) — sama untuk gambar halaman berapa pun ukurannya.
Pakai: python3 tools/fiqih/sorot.py tugas.json hasil.json
tugas.json = [{"id": "...", "pdf": "/path/kitab.pdf", "hal": 6, "kata": ["لمس", "الاجنبيه"], "maks": 3}, ...]
Kata dicocokkan tanpa harakat & tanpa spasi (OCR sering menyambung kata). Hasil harus dilihat dulu (gambar *_cek.jpg).
"""
import json, os, re, subprocess, sys, tempfile
from collections import defaultdict

def norm(s):
    s = re.sub('[\u064B-\u0652\u0670\u0640\u200c-\u200f\u202a-\u202e]', '', s or '')
    s = s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ى', 'ي').replace('ة', 'ه')
    return re.sub(r'[^\u0621-\u064A]', '', s)

def baris(pdf, hal, dpi=150, psm=3):
    d = tempfile.mkdtemp()
    subprocess.run(['pdftoppm', '-r', str(dpi), '-gray', '-png', '-f', str(hal), '-l', str(hal), pdf, d + '/p'], check=True)
    img = [f for f in os.listdir(d) if f.endswith('.png')][0]
    from PIL import Image
    W, H = Image.open(d + '/' + img).size
    out = subprocess.run(['tesseract', d + '/' + img, '-', '-l', 'ara', '--psm', str(psm), 'tsv'], capture_output=True, text=True).stdout
    L = defaultdict(lambda: {'t': [], 'x0': 1e9, 'y0': 1e9, 'x1': 0, 'y1': 0})
    for r in out.splitlines()[1:]:
        c = r.split('\t')
        if len(c) < 12 or c[0] != '5' or not c[11].strip(): continue
        k = (int(c[2]), int(c[3]), int(c[4])); x, y, w, h = map(int, c[6:10])
        if h > H * 0.06: continue  # bukan huruf (garis/bingkai)
        o = L[k]; o['t'].append(c[11]); o['x0'] = min(o['x0'], x); o['y0'] = min(o['y0'], y); o['x1'] = max(o['x1'], x + w); o['y1'] = max(o['y1'], y + h)
    ls = [L[k] for k in sorted(L)]  # urutan blok → paragraf → baris (kolom terpisah)
    for o in ls: o['n'] = norm(''.join(o['t']))
    return ls, W, H, d + '/' + img

from difflib import SequenceMatcher
def mirip(k, t):
    """kata kunci ada di teks? (toleran salah OCR: potongan terpanjang yang sama ≥ 70%)"""
    if not k or not t: return 0
    if k in t: return 1
    m = SequenceMatcher(None, k, t, autojunk=False).find_longest_match(0, len(k), 0, len(t))
    if m.size / len(k) >= 0.7: return 1
    # kata pendek yang terpotong OCR: coba dua bagian
    h = len(k) // 2
    return 1 if len(k) >= 6 and k[:h] in t and k[h:] in t else 0

def cari(ls, kata, maks):
    kata = [norm(k) for k in kata]; best, sk = None, -1
    for i in range(len(ls)):
        teks = ''
        for j in range(i, min(len(ls), i + maks)):
            teks += ls[j]['n']
            ada = sum(mirip(k, teks) for k in kata)
            if ada > sk or (ada == sk and best and (j - i) < (best[1] - best[0])):
                sk, best = ada, (i, j)
            if ada == len(kata): break
    return best, sk / max(1, len(kata))

def kotak(ls, a, b, W, H, pad=0.006):
    # satu kotak per baris; baris pada kolom yang sama digabung bila berdempetan
    r = []
    for o in ls[a:b + 1]:
        r.append([round(max(0, o['x0'] / W - pad), 4), round(max(0, o['y0'] / H - pad), 4), round(min(1, (o['x1'] - o['x0']) / W + 2 * pad), 4), round(min(1, (o['y1'] - o['y0']) / H + 2 * pad), 4)])
    return r

if __name__ == '__main__':
    tugas = json.load(open(sys.argv[1])); hasil = {}
    from PIL import Image, ImageDraw
    for t in tugas:
        ls, W, H, img = baris(t['pdf'], t['hal'], t.get('dpi', 150), t.get('psm', 3))
        if t.get('utama'): ls = [o for o in ls if (o['x1'] - o['x0']) / W > 0.42]  # hanya kolom isi utama (bukan matan di tepi)
        hit, skor = cari(ls, t['kata'], t.get('maks', 3))
        if not hit: print(t['id'], 'TIDAK KETEMU'); continue
        a, b = hit
        r = kotak(ls, a, b, W, H)
        hasil[t['id']] = {'hal': t['hal'], 'r': r, 'skor': round(skor, 2)}
        im = Image.open(img).convert('RGB'); dr = ImageDraw.Draw(im, 'RGBA')
        for x, y, w, h in r: dr.rectangle([x * W, y * H, (x + w) * W, (y + h) * H], fill=(255, 214, 0, 90), outline=(230, 150, 0, 255))
        im.thumbnail((700, 1000)); im.save(os.path.join(os.path.dirname(sys.argv[2]) or '.', t['id'] + '_cek.jpg'), quality=70)
        print(t['id'], t['hal'], 'skor', round(skor, 2), 'baris', b - a + 1)
    json.dump(hasil, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
