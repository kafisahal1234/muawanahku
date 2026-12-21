// v8.51 — pecah teks Arab & terjemah jadi paragraf pendek berpasangan (Arab lalu artinya langsung di bawahnya).
// Kalimat dijajarkan menurut panjangnya (cara Gale–Church): 1:1, 1:2, 2:1, 1:3, 3:1, 2:2. Hasil digabung jadi paragraf ±30 kata.
const potA = s => s.split(/(?<=[.!؟]["'”’»)]?)\s+/).filter(Boolean);
const potT = s => s.split(/(?<=[.!?]["'”’)]?)\s+(?=["'“‘(]?[A-Z])/).filter(Boolean);
const kata = s => s.split(/\s+/).filter(Boolean).length;
const V = 0.07; // sebaran (log) panjang terjemah ÷ panjang Arab; rasio rata-rata dihitung per blok
const BEAD = [[1, 1, 0], [2, 2, 2.2], [2, 3, 3.2], [3, 2, 3.2]];
for (let k = 2; k <= 9; k++) BEAD.push([1, k, 1.2 + 0.7 * (k - 2)], [k, 1, 1.2 + 0.7 * (k - 2)]);
const _c = new Map();
export function jajar(ar, tr) {
  const A = potA(ar), T = potT(tr), n = A.length, m = T.length;
  if (!n || !m) return [[ar, tr]];
  if (n === 1 || m === 1) return [[A.join(" "), T.join(" ")]];
  const la = A.map(x => x.length), lt = T.map(x => x.length), INF = 1e9, R = lt.reduce((s, x) => s + x, 0) / la.reduce((s, x) => s + x, 0);
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(INF)), P = Array.from({ length: n + 1 }, () => new Int8Array(m + 1).fill(-1));
  D[0][0] = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (D[i][j] >= INF) continue;
    BEAD.forEach(([a, t, p], bi) => {
      if (i + a > n || j + t > m) return;
      let sa = 0, st = 0; for (let x = 0; x < a; x++) sa += la[i + x]; for (let x = 0; x < t; x++) st += lt[j + x];
      const r = Math.log((st + 4) / ((sa + 4) * R)), c = D[i][j] + r * r / V + p;
      if (c < D[i + a][j + t]) { D[i + a][j + t] = c; P[i + a][j + t] = bi; }
    });
  }
  if (D[n][m] >= INF) return [[ar, tr]];
  const out = []; let i = n, j = m;
  while (i > 0 || j > 0) { const [a, t] = BEAD[P[i][j]]; out.unshift([A.slice(i - a, i).join(" "), T.slice(j - t, j).join(" ")]); i -= a; j -= t; }
  // pasangan yang panjangnya tidak wajar digabung dengan tetangganya (lebih baik paragraf agak panjang daripada arti salah tempat)
  const lr = p => Math.abs(Math.log((p[1].length + 4) / ((p[0].length + 4) * R)));
  for (;;) {
    let w = -1, wv = 0.5; out.forEach((p, k) => { const v = lr(p); if (v > wv) { wv = v; w = k; } });
    if (w < 0 || out.length < 2) break;
    const gab = (k) => [out[k][0] + " " + out[k + 1][0], out[k][1] + " " + out[k + 1][1]];
    const kiri = w > 0 ? lr(gab(w - 1)) : 9, kanan = w < out.length - 1 ? lr(gab(w)) : 9, k = kiri <= kanan ? w - 1 : w;
    out.splice(k, 2, gab(k));
  }
  return out;
}
// paragraf: gabungkan pasangan kecil berurutan selama Arabnya ≤ maks kata
export function paragraf(ar, tr, maks = 30) {
  if (!ar || !tr) return [{ ar, tr }];
  const kunci = ar.length + "|" + ar.slice(0, 40) + "|" + tr.length; if (_c.has(kunci)) return _c.get(kunci);
  const out = [];
  for (const [a, t] of jajar(ar, tr)) {
    const akhir = out[out.length - 1];
    if (akhir && kata(akhir.ar) + kata(a) <= maks) { akhir.ar += " " + a; akhir.tr += " " + t; } else out.push({ ar: a, tr: t });
  }
  _c.set(kunci, out); return out;
}
