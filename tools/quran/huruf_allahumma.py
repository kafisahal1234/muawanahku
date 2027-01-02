# v29.8 Huruf LPMQ: gabungan "allahumma" (gambar yang sudah berisi harakat) dibuat untuk tulisan tanpa harakat, seperti di lima ayat
# data Kemenag (3:26, 5:114, 8:32, 10:10, 39:46). Aslinya ikut dipakai pada tulisan berharakat (doa), sehingga harakatnya dobel dan bertumpuk.
# Skrip ini memindahkannya ke aturan sendiri yang hanya berlaku bila tidak ada harakat. Aman dijalankan ulang.
# Pakai: python3 tools/quran/huruf_allahumma.py   (perlu fonttools dan brotli)
import copy
from fontTools.ttLib import TTFont

P = "aset_quran/lpmq.woff2"
t = TTFont(P); g = t["GSUB"].table; L = g.LookupList.Lookup
isi = lambda l: [getattr(s, "ExtSubTable", s) for s in l.SubTable]
i = next(k for k, l in enumerate(L) for s in isi(l) for v in (getattr(s, "ligatures", None) or {}).values() for x in v if x.LigGlyph == "allahumma")
if not L[i].LookupFlag & 8: raise SystemExit("sudah dipisah")
baru = copy.deepcopy(L[i]); baru.LookupFlag &= ~(8 | 16 | 0xFF00); baru.MarkFilteringSet = None
for l, ambil in ((baru, True), (L[i], False)):
    for s in isi(l): s.ligatures = {a: y for a, v in s.ligatures.items() if (y := [x for x in v if (x.LigGlyph == "allahumma") == ambil])}
for l in L + [baru]:  # nomor aturan sesudahnya bergeser satu
    for s in isi(l):
        tumpuk = [s]
        while tumpuk:
            o = tumpuk.pop()
            if isinstance(o, list): tumpuk += o; continue
            if not hasattr(o, "__dict__"): continue
            if type(o).__name__ == "SubstLookupRecord" and o.LookupListIndex >= i: o.LookupListIndex += 1
            tumpuk += [v for v in vars(o).values() if isinstance(v, list) or type(v).__module__.endswith("otTables")]
L.insert(i, baru); g.LookupList.LookupCount = len(L)
for r in g.FeatureList.FeatureRecord:
    n = r.Feature.LookupListIndex; r.Feature.LookupListIndex = sorted({x + (x >= i) for x in n} | ({i} if i in n else set())); r.Feature.LookupCount = len(r.Feature.LookupListIndex)
t.flavor = "woff2"; t.save(P); print("dipisah")
