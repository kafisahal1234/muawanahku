# Huruf poster Milad (v27): Caveat Brush (tulisan tangan) dan Baloo 2 ExtraBold, keduanya lisensi OFL, dari paket npm @fontsource.
# Pakai: python3 tools/poster/huruf_milad.py <caveat-brush-latin-400.woff2> <baloo-2-latin-800.woff2>  → src/poster_huruf.js (hanya huruf yang dipakai)
import sys, io, base64
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options
teks = "".join(chr(c) for c in range(32, 127)) + "’‘“”…–"
TANGAN = "Selamat milad, Barakallahu fii umrik! Semoga makin sehat, makin baik, dan makin dekat dengan Al-Qur'an."  # kalimat tetap di Milad(); bila diubah, jalankan ulang
css = ""
for nama, berkas, tebal in (("MQ Tangan", sys.argv[1], 400), ("MQ Baloo", sys.argv[2], 800)):
    f = TTFont(berkas); o = Options(); o.flavor = "woff2"; o.layout_features = ["kern", "liga"]
    s = Subsetter(o); s.populate(text=TANGAN if nama == "MQ Tangan" else teks); s.subset(f); f.flavor = "woff2"; b = io.BytesIO(); f.save(b)
    css += f"@font-face{{font-family:'{nama}';src:url(data:font/woff2;base64,{base64.b64encode(b.getvalue()).decode()}) format('woff2');font-weight:{tebal};font-display:block}}"
open("src/poster_huruf.js", "w").write("// Huruf poster Milad (dibuat tools/poster/huruf_milad.py; Caveat Brush dan Baloo 2, lisensi OFL)\nexport const FONT_MILAD = " + '"' + css + '";\n')
print(len(css) // 1024, "KB")
