# Potongan menurut halaman cetakan (PDF kiriman, hal. 3 sampai 176).
# halaman.txt: "nomor-halaman  kata-kata awal syarah di halaman itu". Hasil: [halaman, paragraf, kata ke-, huruf terjemah ke-]
import re

def norm(w):
    w = re.sub(r'[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06EDـ]', '', w)
    w = re.sub('[أإآٱ]', 'ا', w).replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي')
    return re.sub(r'[^\u0621-\u064A]', '', w)

# kata awal yang tidak ikut tersalin persis: pakai kata tetangga terdekat
GANTI = {141: "وهذا النهي لمن قال ذلك", 149: "ورؤية التقصير واغله بنار المحبة", 169: "ومحب الفقراء والمساكين واليتامى",
         170: "حسنات وسخي قال القشيري", 175: "لأن السخي قريب إلى الجنة وبعيد"}
# halaman pembuka bab: tepat di awal judul (nomor judul di kitab)
BAB = {19: 8, 45: 14, 68: 17, 93: 19, 110: 21, 118: 22, 124: 23, 130: 24}

def potong(fasal, berkas):
    par = [p for f in fasal for p in f["isi"]]
    awal_f, n = [], 0
    for f in fasal:
        awal_f.append(n); n += len(f["isi"])
    tok = [(norm(w), i, j) for i, p in enumerate(par) for j, w in enumerate(p["ar"].split()) if norm(w)]
    words = [t[0] for t in tok]
    hal = []
    for l in open(berkas, encoding="utf-8"):
        if l.strip():
            p = int(l.split()[0])
            hal.append((p, [norm(w) for w in GANTI.get(p, " ".join(l.split()[1:])).split() if norm(w)]))
    def cari(q, dari, sampai):
        n, best = min(len(q), 6), None
        for k in range(dari, min(sampai, len(words))):
            for off in range(max(1, len(q) - 2)):
                sub = q[off:off + n]
                if len(sub) < min(3, len(q)): break
                r = sum(a == b for a, b in zip(sub, words[k:k + len(sub)])) / len(sub)
                key = (r, len(sub), -off, -k)
                if r >= 0.66 and (best is None or key > best[0]): best = (key, max(dari, k - off))
            if best and best[0][0] == 1 and best[0][1] >= 4: break
        return best[1] if best else None
    pos, last = {}, 0
    for p, q in hal:
        if p == 3: r = 0
        elif p in BAB: r = next(k for k, t in enumerate(tok) if t[1] >= awal_f[BAB[p]])
        else: r = cari(q, last, last + 2500)
        if r is not None: pos[p] = r; last = r + 5
    ada = sorted(pos)
    taksir = [p for p, _ in hal if p not in pos]
    for p in taksir:  # tidak ketemu: dibagi rata di antara dua halaman tetangganya
        a, b = max(x for x in ada if x < p), min(x for x in ada if x > p)
        pos[p] = pos[a] + (pos[b] - pos[a]) * (p - a) // (b - a)
    hasil = []
    for p, _ in hal:
        _, i, j = tok[pos[p]]
        w = par[i]["ar"].split()
        if j and norm(w[j - 1]) == "و" and w[j - 1].startswith("("): j -= 1
        # jangan memotong di dalam kurung
        buka = 0; kurung = None
        for x in range(j):
            for c in w[x]:
                if c == "(":
                    if not buka: kurung = x
                    buka += 1
                elif c == ")": buka = max(0, buka - 1)
        if buka and j - kurung <= 25: j = kurung
        t = par[i]["tr"]
        c = 0
        if j:
            sasaran = len(t) * j // len(w)
            akhir = [m.end() for m in re.finditer(r'[.!?;]["\')”]*\s+', t)]
            if not akhir or min(abs(x - sasaran) for x in akhir) > 160:
                akhir += [m.end() for m in re.finditer(r'[,:]["\')”]*\s+', t)]
            c = min(akhir, key=lambda x: abs(x - sasaran)) if akhir else sasaran
        if hasil and (i, j) <= (hasil[-1][1], hasil[-1][2]): continue
        if hasil and hasil[-1][1] == i: c = max(c, hasil[-1][3])
        hasil.append([p, i, j, c])
    return hasil, taksir
