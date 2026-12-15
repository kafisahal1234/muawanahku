# v6.90 Peta makhraj dari gambar penampang (sagital) baku "VocalTract withNumbers" — Wikimedia Commons (CC BY 3.0),
# berkas sumber: tools/tajwid/vocaltract_wikimedia.svg. Skrip ini membuang angka & garis penunjuk, lalu menghitung bentuk
# daerah makhraj (rongga hidung, rongga mulut-tenggorokan, tenggorokan 3 bagian, lidah, dua bibir) langsung dari gambar itu
# → src/peta_makhraj.js. Jalankan: python3 tools/tajwid/peta.py  (butuh cairosvg, opencv-python, numpy)
import re, json, cairosvg, cv2, numpy as np, pathlib
AKAR = pathlib.Path(__file__).resolve().parents[2]
src = (AKAR / "tools/tajwid/vocaltract_wikimedia.svg").read_text()
D = {}
for pid in ["path2989", "path2991", "path3015", "path3017", "path3019", "path3021", "path3023"]:
    m = re.search(r'<path(?:(?!/>).)*id="%s"(?:(?!/>).)*/>' % pid, src, re.S).group(0)
    d = re.search(r'\bd="([^"]*)"', m).group(1).replace("\n", " ")
    t = re.search(r'transform="([^"]*)"', m)
    D[pid] = (re.sub(r"\s+", " ", d), t.group(1) if t else None)
# raster berwarna untuk menghitung daerah
warna = {"path2989": "#0000ff", "path2991": "#00ff00", "path3015": "#ff0000", "path3017": "#ffff00", "path3019": "none", "path3021": "#000000", "path3023": "#000000"}
isi = "".join(f'<path d="{d}" fill="{warna[k]}" stroke="#000" stroke-width="1"' + (f' transform="{t}"' if t else "") + "/>" for k, (d, t) in D.items())
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="378" height="400" viewBox="0 0 378 400"><rect width="378" height="400" fill="#ff00ff"/>{isi}</svg>'
S = 4
png = cairosvg.svg2png(bytestring=svg.encode(), output_width=378 * S)
im = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_COLOR)
B, G, R = [im[:, :, i].astype(int) for i in range(3)]
mag = ((B > 200) & (G < 60) & (R > 200)).astype(np.uint8)
red = ((R > 200) & (G < 60) & (B < 60)).astype(np.uint8)
grn = ((G > 200) & (R < 60) & (B < 60)).astype(np.uint8)
P = lambda x, y: (int(round(x * S)), int(round(y * S)))
for a, b in [((26, 192), (41, 195)), ((50, 226), (50, 246)), ((175, 213), (188, 207)), ((150, 342), (200, 342))]:
    cv2.line(mag, P(*a), P(*b), 0, 7)
n, lab = cv2.connectedComponents(mag, connectivity=4)
comp = lambda x, y: (lab == lab[int(y * S), int(x * S)]).astype(np.uint8)
yy, xx = np.mgrid[0:im.shape[0], 0:im.shape[1]] / S
nasal, oral = comp(100, 170), comp(184, 250)
halq = oral * ((xx >= 166) & (yy >= 212) & (yy <= 338))
e1 = ((xx - 130) / 58) ** 2 + ((yy - 247) / 40) ** 2 < 1
e2 = ((xx - 168) / 19) ** 2 + ((yy - 262) / 40) ** 2 < 1
lidah = red * ((e1 | e2) & (xx > 76))
bibir = (grn * ((xx < 58) & (yy > 203))) | (red * ((xx < 62) & (yy > 235) & (yy < 262)))
def jalur(mask, eps=0.35, minA=5, buka=True):
    m = mask.astype(np.uint8)
    if buka: m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        if cv2.contourArea(c) / (S * S) < minA: continue
        a = cv2.approxPolyDP(c, eps * S, True)[:, 0, :] / S
        out.append("M" + " ".join(f"{x:.1f} {y:.1f}" for x, y in a) + "Z")
    return "".join(out)
Z = {"khaisyum": jalur(nasal), "jauf": jalur(oral), "halq": jalur(halq), "lisan": jalur(lidah), "syafatain": jalur(bibir)}
for k, (y0, y1) in {"halq3": (212, 255), "halq2": (255, 297), "halq1": (297, 338)}.items():
    Z[k] = jalur(halq * ((yy >= y0) & (yy < y1)))
DASAR = {"kepala": D["path2989"][0], "atas": D["path2991"][0], "bawah": D["path3015"][0], "laring": D["path3017"][0],
         "pita": [D["path3021"][0], D["path3023"][0]], "cincin": D["path3019"]}
(AKAR / "src/peta_makhraj.js").write_text(
    "// dibuat otomatis oleh tools/tajwid/peta.py — jangan diubah tangan\n"
    "// Gambar dasar: \"VocalTract withNumbers\" (Wikimedia Commons, CC BY 3.0) — angka & garis penunjuk dibuang, diwarnai ulang,\n"
    "// daerah makhraj dihitung dari gambar itu.\n"
    "export const DASAR = " + json.dumps(DASAR) + ";\nexport const ZONA = " + json.dumps(Z) + ";\n")
print({k: len(v) for k, v in Z.items()})
