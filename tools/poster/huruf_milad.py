# Huruf poster Milad (v27): DM Serif Display miring dan Anton, lisensi OFL, dari paket npm @fontsource.
# Pakai: python3 tools/poster/huruf_milad.py <dm-serif-display-latin-400-italic.woff2> <anton-latin-400-normal.woff2>  → src/poster_huruf.js (hanya huruf Latin dasar)
import sys, io, base64
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options
teks = "".join(chr(c) for c in range(32, 127)) + "’‘“”…–"
css = ""
for nama, berkas in (("MQ Miring", sys.argv[1]), ("MQ Anton", sys.argv[2])):
    f = TTFont(berkas); o = Options(); o.flavor = "woff2"; o.layout_features = ["kern", "liga"]
    s = Subsetter(o); s.populate(text=teks); s.subset(f); f.flavor = "woff2"; b = io.BytesIO(); f.save(b)
    css += f"@font-face{{font-family:'{nama}';src:url(data:font/woff2;base64,{base64.b64encode(b.getvalue()).decode()}) format('woff2');font-weight:400;font-display:block}}"
open("src/poster_huruf.js", "w").write("// Huruf poster Milad (dibuat tools/poster/huruf_milad.py; DM Serif Display dan Anton, lisensi OFL)\nexport const FONT_MILAD = " + '"' + css + '";\n')
print(len(css) // 1024, "KB")
