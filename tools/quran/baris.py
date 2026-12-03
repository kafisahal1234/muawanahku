# Membuat aset_quran/baris.json: susunan 15 baris per halaman (604 hlm) agar tampilan Per Halaman seperti mushaf cetak.
# Sumber letak baris: Mushaf Madinah cetakan 1405H dari paket npm "quran-madina-html" (lisensi Waqf GPL 2.0, ojuba.org) — susunan halamannya sama
# dengan Mushaf Standar Indonesia 604 halaman (halaman tiap ayat identik dengan data Kemenag kita). Teks tetap teks Kemenag.
# Hasil: B[p] = daftar baris; baris = ["s", surah] (kepala surah) | ["b"] (basmalah) | [[surah, ayat, kataAwal, kataAkhir], ...]
# indeks kata = indeks "kelompok kata" pada teks Kemenag (lihat kelompok() — aturan sama dengan src/quran.js).
import json, glob, sys, unicodedata
madina, arabjson, out = sys.argv[1], sys.argv[2], sys.argv[3]
# huruf = ada huruf selain "ە" (U+06D5: di teks Kemenag "ەۙ" dsb. adalah tanda, bukan kata)
huruf = lambda x: any(unicodedata.category(c)[0] == "L" and c != "\u06d5" for c in x)
def kelompok(t):
    g = []
    for x in t.split():
        if huruf(x) and not (g and not huruf(g[-1])): g.append(x)
        elif g: g[-1] += " " + x
        else: g.append(x)
    return g
A = json.load(open(arabjson))["a"]
seg, kepala = {}, {}
for f in sorted(glob.glob(madina + "/juz-*.json")):
    for s, a, p, segs in json.load(open(f))["d"]:
        if a < 2:
            for g in segs:
                if a == 1 and not g["t"].strip(): continue  # At-Taubah: tanpa basmalah
                kepala[(p, g["l"])] = ["s", s + 1] if (a == 0 or s == 0) else ["b"]
            continue
        k = (s + 1, a - 1)
        for g in segs:
            n = len([x for x in g["t"].split() if not x.startswith("۝") and huruf(x)])
            seg.setdefault(k, []).append([p, g["l"], n])
B = [[] for _ in range(605)]; baris = {}
selisih = 0
for (s, a), l in seg.items():
    n = len(kelompok(A[s - 1][a - 1])); m = sum(x[2] for x in l)
    if n != m: selisih += 1
    kum = 0
    for i, (p, ln, c) in enumerate(l):
        g0 = round(kum * n / m); kum += c; g1 = n if i == len(l) - 1 else round(kum * n / m)
        if g1 > g0: baris.setdefault((p, ln), []).append([s, a, g0, g1])
for (p, ln), v in kepala.items(): baris[(p, ln)] = v
for p in range(1, 605):
    nomor = sorted(ln for (pp, ln) in baris if pp == p)
    B[p] = [baris[(p, ln)] for ln in nomor]
    assert nomor == list(range(1, len(nomor) + 1)), (p, nomor)
json.dump(B, open(out + "/baris.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("ok halaman", sum(1 for b in B if b), "ayat selisih kata", selisih, "baris/hlm", sorted({len(b) for b in B[1:]}))
