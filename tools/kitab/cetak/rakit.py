"""Potong kitab menurut halaman cetakan → src/halaman_cetak_isi.js
   <k>.txt: "=== nomor halaman" lalu teks halaman itu (OpenITI/Syamilah, penanda PageV.. di akhir halaman).
   Hasil tiap halaman: [nomor, satuan, paragraf, kata ke-, huruf terjemah ke-] = awal halaman itu di isi aplikasi.
   potong_tr.txt: "kitab halaman | awal terjemah halaman itu" (dibetulkan dengan tangan).
   Dari akar repo: python3 tools/kitab/cetak/rakit.py [--lihat kitab]"""
import json, re, subprocess, sys, difflib, unicodedata
D = "tools/kitab/cetak/"
TAHAP = {"ayyuhal": 2}  # tahap pemindahan tanda di pasangGeser (ayyuhal sudah punya tahap 1 di maktabah.js)
KITAB = {
    "ajurumiyah": "Dar Ash-Shumai'i 1998",
    "waraqat": "tahqiq Dr. 'Abdul Lathif Al-'Abd",
    "jazariyah": "Dar Al-Mughni 2001",
    "ayyuhal": "Majmu'ah Rasa'il Al-Ghazali, Dar Al-Fikr 1416 H",
    "hidayah": "Maktabah Madbuli, Kairo 1993",
    "abisyuja": "'Alam al-Kutub",
}

PAKAI = ["ajurumiyah", "waraqat", "jazariyah", "ayyuhal", "hidayah", "abisyuja"]  # kitab yang sudah dirilis berhalaman cetak; tambah satu per rilis

def norm(w):
    w = re.sub("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06EDـ]", "", w)
    w = re.sub("[أإآٱ]", "ا", w).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub("[^\u0621-\u064A]", "", w)

def satuan(k):
    return json.loads(subprocess.run(["node", D + "satuan.mjs", k], capture_output=True, text=True, check=True).stdout)

GESER = {}

def potong(k, lihat=False):
    U = satuan(k)
    kita = []  # (kata, satuan, paragraf, kata ke-)
    for u, h in enumerate(U):
        for b, x in enumerate(h["blok"]):
            ws = (" ".join(x["bait"]) if x.get("bait") else x["ar"]).split()
            kita += [(norm(w), u, b, j) for j, w in enumerate(ws) if norm(w)]
    asal, hal = [], []
    for blok in re.split(r"^=== ", open(D + k + ".txt", encoding="utf-8").read(), flags=re.M)[1:]:
        p, t = blok.split("\n", 1)
        p = int(p)
        if not hal or hal[-1] != p: hal.append(p)
        asal += [(norm(w), p) for w in t.split() if norm(w)]
    sm = difflib.SequenceMatcher(None, [a[0] for a in kita], [a[0] for a in asal], autojunk=False)
    peta = {}  # indeks sumber → indeks kita
    cocok = 0
    for i, j, n in sm.get_matching_blocks():
        for x in range(n): peta[j + x] = i + x
        cocok += n
    ct = {}
    for l in open(D + "potong_tr.txt", encoding="utf-8").read().splitlines():
        if l.startswith(k + " "):
            a, b = l.split("|", 1)
            ct[int(a.split()[1])] = b.strip()
    out = []
    for x, p in enumerate(hal):
        if x == 0: out.append([p, 0, 0, 0, 0]); continue
        awal = next(j for j, a in enumerate(asal) if a[1] == p)
        # kata pertama yang cocok beruntun di halaman ini
        j = next(j for j in range(awal, len(asal)) if j in peta and (j + 1 not in peta or peta[j + 1] == peta[j] + 1))
        sebelum = next((peta[y] for y in range(j - 1, -1, -1) if y in peta), -1)
        # kata kita yang tidak ada di sumber tepat sebelum titik ini (mis. judul/nomor) ikut halaman ini bila di awal paragraf
        i = peta[j]
        jarak = j - awal
        while i - 1 > sebelum and jarak > 0: i -= 1; jarak -= 1
        _, u, b, w = kita[i]
        z = U[u]["blok"][b]
        if z.get("bait"): w = 0 if w < len(z["bait"][0].split()) else None
        if w is None:  # bait tidak dipotong di tengah
            u, b, w = (u, b + 1, 0) if b + 1 < len(U[u]["blok"]) else (u + 1, 0, 0)
            z = U[u]["blok"][b]
        c = 0
        if w:
            t = z["tr"]; n = len(z["ar"].split())
            if p in ct:
                c = t.index(ct[p])
            else:
                sasaran = len(t) * w // n
                akhir = [m.end() for m in re.finditer(r"[.!?;]['\"”’)]*\s+", t)]
                if not akhir or min(abs(y - sasaran) for y in akhir) > 90:
                    akhir += [m.end() for m in re.finditer(r"[,:]['\"”’)]*\s+", t)]
                c = min(akhir, key=lambda y: abs(y - sasaran)) if akhir else sasaran
        out.append([p, u, b, w, c])
    for a, b in zip(out, out[1:]):
        assert a[1:4] < b[1:4], (k, a, b)
    # tanda, catatan, dan stabilo lama (per satuan) dipindah ke halaman cetak: per satuan = [halaman awalnya, [[halaman, paragraf] tiap paragraf]]
    awal_h = [tuple(o[1:4]) for o in out]
    def di(u, b):
        x = max(i for i, t in enumerate(awal_h) if t <= (u, b, 0))
        _, u0, b0, w0, _ = out[x]
        n = 0
        while (u0, b0) != (u, b):
            b0 += 1; n += 1
            if b0 >= len(U[u0]["blok"]): u0, b0 = u0 + 1, 0
        return [x, n]
    GESER[k] = [[di(u, 0)[0], [di(u, b) for b in range(len(h["blok"]))]] for u, h in enumerate(U)]
    print(f"{k}: {len(out)} halaman ({hal[0]}-{hal[-1]}), kata cocok {cocok}/{len(kita)}", file=sys.stderr)
    if lihat:
        for p, u, b, w, c in out[1:]:
            z = U[u]["blok"][b]
            ws = (" ".join(z["bait"]) if z.get("bait") else z["ar"]).split()
            sblm = ws[max(0, w - 6):w]
            if not w:
                y = U[u]["blok"][b - 1] if b else U[u - 1]["blok"][-1]
                sblm = (" ".join(y["bait"]) if y.get("bait") else y["ar"]).split()[-6:]
            src = " ".join([a[0] for a in asal if a[1] == p][:7])
            print(f"\n## {p}  [{u}.{b}.{w}] {U[u]['judul']}\n{' '.join(sblm)}  ||  {' '.join(ws[w:w+7])}\nSUMBER: {src}")
            if w: print("TR: …" + z["tr"][max(0, c - 80):c] + " || " + z["tr"][c:c + 80] + "…")
    return out

if __name__ == "__main__":
    if "--lihat" in sys.argv:
        potong(sys.argv[-1], True); sys.exit()
    data = {k: {"ed": KITAB[k], "hal": potong(k)} for k in PAKAI}
    open("src/halaman_cetak_isi.js", "w", encoding="utf-8").write(
        "// Dibuat tools/kitab/cetak/rakit.py — jangan diubah tangan. hal: [nomor halaman cetak, satuan, paragraf, kata ke-, huruf terjemah ke-]\n"
        "export const CETAKAN = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
        "export const GESER_CETAK = " + json.dumps([[k, TAHAP.get(k, 1), "peta", GESER[k]] for k in data], separators=(",", ":")) + ";\n")
