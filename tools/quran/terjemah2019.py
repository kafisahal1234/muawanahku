# v8.15 Terjemah Kemenag Edisi Penyempurnaan 2019 (terbaru) dari basis data resmi LPMQ
# "Qur'an Kemenag in Microsoft Word" 2.0 → app/data/Indonesia2019.ayt
#   (sha256 285bb2fd715ca23c81e2d21454bf6365686765dffabb22e36f7f8c75cf3545ae; asal berkas: lihat tools/quran/tafsir.py).
# Hasil:
#   aset_quran/terjemah.json = [[teks ayat 1, …], …] TANPA penanda catatan kaki (dipakai semua tempat: Al-Qur'an, Tafsir,
#                              Dzikir & Doa, kartu Hari ini) — dijalankan SETELAH tools/quran/siapkan.py.
#   aset_quran/catatan.json  = {"s:a": [teks dengan penanda "[[n]]", [[n, isi catatan], …]]} untuk 678 ayat bercatatan kaki.
# Isi tidak diubah: hanya penanda catatan kaki "n)" dilepas dari teks bersih, spasi dirapikan.
# Jalan: python3 tools/quran/terjemah2019.py <folder berisi Indonesia2019.ayt>
import json, re, sqlite3, sys
src = sys.argv[1]
meta = json.load(open("aset_quran/meta.json"))
rows = {(int(s), int(a)): (t, n, f) for s, a, t, n, f in
        sqlite3.connect(f"{src}/Indonesia2019.ayt").execute("select sura, aya, text, no_fn, text_fn from Indonesia2019")}
assert len(rows) == 6236
sp = lambda t: re.sub(r"\s+", " ", (t or "").replace("\u00a0", " ").replace("\u2029", " ")).strip()
terj, cat = [], {}
for s in range(1, 115):
    out = []
    for a in range(1, meta["surah"][s - 1][3] + 1):
        t, n, f = rows[(s, a)]
        t = sp(t)
        bagian = [x for x in (f or "").split("-><-") if x.strip()]
        # nomor catatan diambil dari awalan "n)" tiap catatan (kolom no_fn kadang salah ketik, mis. 7:137 "279,28")
        nos = [re.match(r"\s*(\d+)", x).group(1) for x in bagian]   # awalan kadang "39 ", "562])", "648 )"
        bersih, tanda, pos = t, t, 0
        for x in nos:                                   # penanda dicari berurutan; ditulis ulang jadi "[[n]]" di teks bertanda
            m = re.compile(x + r"\s?\]?\)").search(tanda, pos)
            if m: tanda = tanda[:m.start()] + f"[[{x}]]" + tanda[m.end():]; pos = m.start()
            else: tanda += f"[[{x}]]"                   # 3 ayat (25:59, 29:10, 34:16) tanpa penanda di teks → di akhir ayat
        bersih = re.sub(r"\[\[\d+\]\]", "", tanda)
        bersih = re.sub(r"\s+([,.;:!?”’)])", r"\1", re.sub(r" {2,}", " ", bersih)).strip()
        out.append(bersih)
        if nos:
            isi = [sp(re.sub(r"^\s*\d+\s*\]?\s*\)?\s*", "", p)) for p in bagian]
            cat[f"{s}:{a}"] = [tanda, [[int(x), c] for x, c in zip(nos, isi)]]
    terj.append(out)
json.dump(terj, open("aset_quran/terjemah.json", "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(cat, open("aset_quran/catatan.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("ok", sum(map(len, terj)), "ayat,", len(cat), "bercatatan kaki")
