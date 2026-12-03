# Mengubah kalimat Arab poster menjadi path SVG (sudah dibentuk/di-shaping dengan HarfBuzz) agar tampil benar
# di semua HP (Safari iPhone salah menyambung huruf Arab di <text> SVG). Hasil: src/poster_arab.js
import io, json, sys, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
FONT = sys.argv[1]; TEKS = sys.argv[2:]
tt = TTFont(FONT); buf = io.BytesIO(); tt.flavor = None; tt.save(buf); data = buf.getvalue()
face = hb.Face(data); font = hb.Font(face); upm = face.upem; gs = tt.getGlyphSet(); order = tt.getGlyphOrder()
out = {}
for t in TEKS:
    b = hb.Buffer(); b.add_str(t); b.guess_segment_properties(); hb.shape(font, b, {})
    x = 0; pen = SVGPathPen(gs)
    for info, pos in zip(b.glyph_infos, b.glyph_positions):
        g = order[info.codepoint]
        tp = TransformPen(pen, (1, 0, 0, -1, x + pos.x_offset, -pos.y_offset)); gs[g].draw(tp); x += pos.x_advance
    out[t] = {"d": pen.getCommands(), "w": x, "upm": upm}
open("src/poster_arab.js", "w", encoding="utf-8").write("// dibuat oleh tools/poster/arab_path.py — kalimat Arab poster sebagai path SVG (huruf Amiri, sudah tersambung benar)\nexport const ARAB = " + json.dumps(out, ensure_ascii=False) + ";\n")
print({k: v["w"] for k, v in out.items()})
