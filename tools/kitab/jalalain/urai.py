# Uraikan Tafsir Jalalain Juz 30 (OpenITI 0911Suyuti.TafsirJalalayn.Shamela0012876-ara1) → entri per ayat,
# potongan ayat {..} dicocokkan dengan mushaf Kemenag (aset_quran/arab.json) agar ayat memakai rasm & harakat mushaf.
import re, json, sys, difflib
SRC = sys.argv[1]
L = open(SRC, encoding='utf-8').read().split('\n')
i0 = [k for k, l in enumerate(L) if 'عم} عن أي شيء' in l][0]
ent = []; cur = None
for l in L[i0 - 3:]:
    if l.startswith('# PageV'):
        if cur is not None: ent.append(cur)
        cur = ''; continue
    if re.match(r'^### \| ?\d+( ms\d+)? - ?$', l.strip()): continue
    if l.startswith('### |'):
        x = l[5:].strip()
        if cur is None: continue
        if re.sub(r'\s*ms\d+\s*$', '', cur.rstrip()).endswith('سورة'): cur += ' @@' + x + '@@ '
        elif re.search(r'(^|[ {])و$', cur.rstrip()): cur = cur.rstrip() + x
        elif cur.count('{') > cur.count('}') and not x.endswith('}'): cur += ' ' + x + '}'
        else: cur += ' ' + x
        continue
    if l.startswith('~~'): cur = (cur or '') + ' ' + l[2:]
    elif l.startswith('# '): cur = (cur or '') + ' ' + l[2:]
if cur: ent.append(cur)
ent = [re.sub(r'\s+', ' ', re.sub(r'PageV\d+P\d+|ms\d+', '', e)).strip() for e in ent]
# pisahkan penanda surah
sur = []  # [nama, [entri]]
for e in ent:
    m = re.search(r'(?:= ?\d+ )?سورة @@(.+?)@@', e)
    if m:
        pre = e[:m.start()].strip()
        if pre and sur: sur[-1][1].append(pre)
        sur.append([m.group(1).strip('{} '), []])
        post = e[m.end():].strip()
        if post: sur[-1][1].append(post)
    else:
        sur[-1][1].append(e)
print(len(sur), [s[0] for s in sur][:5], file=sys.stderr)
Q = json.load(open('aset_quran/arab.json'))['a']
H = re.compile('[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]')
WAQF = re.compile('[\u06D6-\u06DC\u06DD\u06DE\u06E9\u06D5\u08D6\u06DF]')
def sk(w):
    w = H.sub('', w); w = w.replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي')
    return re.sub('[اأإآٱء]', '', w)
KUTIP = {'ويغفر ما دون ذلك لمن يشاء': (4, 48), 'ليغفر لك الله ما تقدم من ذنبك': (48, 2)}
def rentang(s, a, frag):
    ws = [bersih(w) for w in Q[s - 1][a - 1].split()]; ws = [w for w in ws if w and sk(w)]
    f = ''.join(sk(x) for x in frag.split()); best = (0, 0, 0)
    for i in range(len(ws)):
        for j in range(i + 1, min(len(ws), i + 12) + 1):
            r = difflib.SequenceMatcher(None, f, ''.join(sk(x) for x in ws[i:j])).ratio()
            if r > best[0]: best = (r, i, j)
    return ' '.join(ws[best[1]:best[2]])
def rapiKurung(e):
    out = []; buka = -1
    for ch in e:
        if ch == '{':
            if buka >= 0: out[buka] = ''
            buka = len(out); out.append(ch)
        elif ch == '}':
            if buka < 0: continue
            buka = -1; out.append(ch)
        else: out.append(ch)
    if buka >= 0: out[buka] = ''
    return ''.join(out)
def bersih(w): return WAQF.sub('', w).strip()
for s_ in sur: s_[1] = [rapiKurung(e) for e in s_[1]]
out = []
for si, (nama, es) in enumerate(sur):
    s = 78 + si
    MW = []  # (ayat, kata)
    for a, t in enumerate(Q[s - 1], 1):
        for w in t.split():
            w2 = bersih(w)
            if w2 and sk(w2): MW.append((a, w2))
    frags = []  # (entri, idx frag, kata)
    for ei, e in enumerate(es):
        for fi, fr in enumerate(re.findall(r'\{([^}]*)\}', e)):
            if fr.strip() in KUTIP: continue
            for w in fr.split(): frags.append((ei, fi, w))
    n, m = len(frags), len(MW); INF = 1e9
    D = [[INF] * (m + 1) for _ in range(n + 1)]; P = [[None] * (m + 1) for _ in range(n + 1)]; D[0][0] = 0
    sim = lambda a, b: difflib.SequenceMatcher(None, a, b).ratio() if a or b else 1
    for i in range(n + 1):
        for j in range(m + 1):
            d = D[i][j]
            if d >= INF: continue
            cands = []
            if i < n and j < m: cands.append((i + 1, j + 1, 1 - sim(sk(frags[i][2]), sk(MW[j][1]))))
            if i + 1 < n and j < m and frags[i][0] == frags[i+1][0]: cands.append((i + 2, j + 1, 1 - sim(sk(frags[i][2]) + sk(frags[i + 1][2]), sk(MW[j][1])) + .3))
            if i < n and j + 1 < m: cands.append((i + 1, j + 2, 1 - sim(sk(frags[i][2]), sk(MW[j][1]) + sk(MW[j + 1][1])) + .3))
            if j < m: cands.append((i, j + 1, 1.0))   # kata mushaf tidak dikutip
            if i < n: cands.append((i + 1, j, 1.4))   # kata kutipan tidak ada di mushaf
            for a, b, c in cands:
                if d + c < D[a][b]: D[a][b] = d + c; P[a][b] = (i, j)
    i, j = n, m; peta = {}; lemah = []
    while i > 0 or j > 0:
        pi, pj = P[i][j]
        fs = list(range(pi, i)); ms = list(range(pj, j))
        for f in fs: peta.setdefault(f, []).extend(ms)
        if fs and ms:
            sc = sim(''.join(sk(frags[f][2]) for f in fs), ''.join(sk(MW[k][1]) for k in ms))
            if sc < .6: lemah.append((s, [frags[f][2] for f in fs], [MW[k][1] for k in ms], round(sc, 2)))
        if fs and not ms: lemah.append((s, [frags[f][2] for f in fs], '-', 0))
        i, j = pi, pj
    # susun per entri
    E = []
    for ei, e in enumerate(es):
        idx = [k for k, f in enumerate(frags) if f[0] == ei]
        parts = re.split(r'(\{[^}]*\})', e); fi = 0; arr = []; ay = None
        for p in parts:
            if p.startswith('{') and p.strip('{}').strip() in KUTIP:
                arr.append(['Q', rentang(*KUTIP[p.strip('{}').strip()], p.strip('{}')), p.strip('{}'), 'kutip']); fi += 1; continue
            if p.startswith('{'):
                ks = [k for k in idx if frags[k][1] == fi]; mk = sorted(set(x for k in ks for x in peta.get(k, [])))
                if mk and ay is None: ay = MW[mk[0]][0]
                arr.append(['Q', ' '.join(MW[x][1] for x in mk) if mk else p.strip('{}'), p.strip('{}')]); fi += 1
            elif p.strip(): arr.append(['K', p.strip()])
        E.append({'a': ay, 'p': arr})
    # entri tanpa ayat (lanjutan) ikut ayat sebelumnya
    for k, x in enumerate(E):
        if x['a'] is None: x['a'] = E[k - 1]['a'] if k else 1
    # cek kata mushaf yang tidak terkutip
    dipakai = set(x for v in peta.values() for x in v)
    luput = [MW[x][1] for x in range(m) if x not in dipakai]
    out.append({'s': s, 'nama': nama, 'e': E, 'luput': luput, 'lemah': lemah})
json.dump(out, open('/tmp/jl_urai.json', 'w'), ensure_ascii=False, indent=0)
for o in out:
    if o['luput'] or o['lemah']: print(o['s'], o['nama'], 'luput', o['luput'][:12], 'lemah', o['lemah'][:6])
print('entri', sum(len(o['e']) for o in out))
