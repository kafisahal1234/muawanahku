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
// v8.71 kalimat yang sangat panjang (percakapan / deretan ayat tanpa titik): dibagi di tanda yang sama-sama ada di Arab & terjemah —
// penutup kutipan » atau rujukan ayat [النور: 27] ↔ (An-Nur: 27) — hanya bila jumlah tandanya sama dan panjang tiap bagian wajar.
const TANDA = [[/»\S*(?=\s)/g, /»\S*(?=\s)/g], [/\]\S*(?=\s)/g, /\([^()]{2,40}: ?\d[\d,\s–-]*\)\S*(?=\s)/g]];
const potong = (s, re) => { const o = []; let i = 0; for (const m of s.matchAll(re)) { const e = m.index + m[0].length; o.push(s.slice(i, e).trim()); i = e; } o.push(s.slice(i).trim()); return o.filter(Boolean); };
function halus([ar, tr], maks) {
  if (kata(ar) <= maks * 2) return [[ar, tr]];
  const R = tr.length / ar.length, wajar = (a, t) => Math.abs(Math.log((t.length + 4) / ((a.length + 4) * R))) < 0.4;
  let baik = [[ar, tr]];
  for (const [ra, rt] of TANDA) {
    const A = potong(ar, ra), T = potong(tr, rt); if (A.length !== T.length || A.length < 2) continue;
    const out = []; let a = "", t = "";
    A.forEach((x, i) => { a = a ? a + " " + x : x; t = t ? t + " " + T[i] : T[i]; if (kata(a) >= maks * 0.7 && wajar(a, t)) { out.push([a, t]); a = t = ""; } });
    if (a) { if (out.length && (kata(a) < 8 || !wajar(a, t))) { const z = out.pop(); out.push([z[0] + " " + a, z[1] + " " + t]); } else out.push([a, t]); }
    if (out.length > baik.length) baik = out;
  }
  return baik;
}
// v8.74 titik potong yang sudah dihitung sebelumnya (tools/kitab/jajar.mjs: dicocokkan per kata, bukan menurut panjang saja), ikut paket kitab
export function sidikTeks(ar, tr) { let h = 0x811c9dc5, g = 0x01000193; for (const s of [ar, "|", tr]) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = Math.imul(h ^ c, 16777619); g = Math.imul(g + c, 0x5bd1e995) ^ (g >>> 13); } return (h >>> 0).toString(36) + ((g >>> 0) & 0xffff).toString(36); }
// paket berisi kitab; kitab di luar daftar PAKET_LAIN ada di paket "kitab"
export const PAKET_LAIN = { bulugh: "hadits", riyadh: "hadits", umdah: "hadits", ihya: "ihya" }, PAKET_KITAB = ["kitab", "hadits", "ihya"];
const _p = new Map(), petaPaket = () => PAKET_KITAB.map(k => (globalThis["__P_" + k] || {}).jajar).filter(Boolean);
function dariPeta(ar, tr) {
  if (kata(ar) <= 30) return null;
  const s = sidikTeks(ar, tr), g = petaPaket().find(p => p[s] != null); if (!g) return null;
  const A = ar.split(/\s+/).filter(Boolean), T = tr.split(/\s+/).filter(Boolean), out = []; let a = 0, t = 0;
  for (const x of g[s] ? g[s].split(" ") : []) { const [u, v] = x.split(":").map(y => parseInt(y, 36)); if (a + u >= A.length || t + v >= T.length) return null; out.push({ ar: A.slice(a, a + u).join(" "), tr: T.slice(t, t + v).join(" ") }); a += u; t += v; }
  out.push({ ar: A.slice(a).join(" "), tr: T.slice(t).join(" ") }); return out;
}
// paragraf: gabungkan pasangan kecil berurutan selama Arabnya ≤ maks kata
export function paragraf(ar, tr, maks = 30) {
  if (!ar || !tr) return [{ ar, tr }];
  if (maks <= 30) { const m = _p.get(ar); if (m && m.tr === tr) return m.out; const siap = dariPeta(ar, tr); if (siap) { _p.set(ar, { tr, out: siap }); return siap; } }
  const kc = maks + ar, ada = _c.get(kc); if (ada && ada.tr === tr) return ada.out; // kunci = teks utuh (dulu 40 huruf pertama + panjang: dua hadits mirip bisa tertukar)
  const out = [];
  for (const [a, t] of jajar(ar, tr).flatMap(p => halus(p, maks))) {
    const akhir = out[out.length - 1];
    if (akhir && kata(akhir.ar) + kata(a) <= maks) { akhir.ar += " " + a; akhir.tr += " " + t; } else out.push({ ar: a, tr: t });
  }
  _c.set(kc, { tr, out }); return out;
}
