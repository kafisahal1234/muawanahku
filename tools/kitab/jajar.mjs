// v8.74 Jajarkan Arab ↔ terjemah semua kitab per paragraf pendek memakai kamus kata yang dipelajari dari kitab-kitab itu sendiri
// (IBM Model 1 dua arah + pemrograman dinamis). Hasil: src/jajar_<paket>.js = {sidik teks: "kata Arab:kata terjemah …"} (titik potong),
// dipakai paragraf() di src/paragraf.js. Teks berubah → sidik tidak cocok → otomatis kembali ke cara lama (menurut panjang kalimat).
// Pakai: node tools/kitab/jajar.mjs [--baru] [--contoh k n]   (ulangi setiap kali isi kitab berubah)
import fs from "fs";
import { fileURLToPath } from "url";
const AKAR = fileURLToPath(new URL("../../", import.meta.url));
const { halamanDari, hapusHarakat } = await import(AKAR + "src/maktabah_isi.js");
const { halamanCetak, cetakan } = await import(AKAR + "src/halaman_cetak.js");
const { KITAB } = await import(AKAR + "src/maktabah_data.js");
const { sidikTeks, PAKET_LAIN, PAKET_KITAB } = await import(AKAR + "src/paragraf.js");
const grup = k => PAKET_LAIN[k] || "kitab", MIN = 30;   // blok ≤ 30 kata Arab tidak dibagi
// --baru: hanya menjajarkan blok yang belum ada di peta (±1 menit); kamus dilatih dari kitab yang berubah + sebagian kitab lain
const BARU = process.argv.includes("--baru"), LAMA = {};
if (BARU) for (const g of PAKET_KITAB) if (fs.existsSync(`${AKAR}src/jajar_${g}.js`)) Object.assign(LAMA, (await import(`${AKAR}src/jajar_${g}.js`))[`JAJAR_${g.toUpperCase()}`]);
let L = [];
for (const m of KITAB.filter(x => x.src === "paket" && x.k !== "jazariyah")) {
  const d = (await import(`${AKAR}src/kitab_${m.k}.js`))[m.k.toUpperCase()]; if (!d) continue;
  for (const h of halamanDari(m, d)) h.blok.forEach((b, i) => { if (b.ar && b.tr) L.push({ k: m.k, n: h.n, i, ar: b.ar, tr: b.tr }); });
  if (cetakan(m.k)) for (const h of halamanCetak(m.k, halamanDari(m, d))) h.blok.forEach((b, i) => { if (b.ar && b.tr && (b.asal[2] || b.ar.split(/\s+/).length > 30)) L.push({ k: m.k, n: h.n, i, ar: b.ar, tr: b.tr }); }); // potongan halaman cetak
}
// ---------- kata ----------
const normA = w => hapusHarakat(w).replace(/[أإآٱ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه").replace(/[^\u0621-\u064A\u0660-\u0669]/g, "");
const akarA = w => { let x = normA(w); if (x.length > 3) x = x.replace(/^[وف](?=...)/, ""); if (x.length > 4) x = x.replace(/^(بال|كال|لل|ال)(?=..)/, ""); if (x.length > 4) x = x.replace(/(هما|كما|هم|كم|هن|ها|نا|ه|ك|ي)$/, ""); return x; };
const STOP_T = new Set("yang dan di ke dari ia itu ini adalah akan telah pada dengan untuk maka lalu bahwa".split(" "));
const normT = w => { let x = w.toLowerCase().replace(/[^a-z0-9']/g, "").replace(/^'+|'+$/g, ""); if (x.length > 5) x = x.replace(/(nya|lah|kah|ku|mu)$/, ""); return x; };
const pecah = s => s.split(/\s+/).filter(Boolean);
const SIMPAN = Object.fromEntries(PAKET_KITAB.map(g => [g, {}]));
if (BARU) {
  for (const x of L) { const g = grup(x.k), s = sidikTeks(x.ar, x.tr); if (LAMA[s] != null) SIMPAN[g][s] = LAMA[s]; else if (pecah(x.ar).length > MIN) x.baru = 1; }
  const ubah = new Set(L.filter(x => x.baru).map(x => x.k)); L = L.filter((x, i) => x.baru || ubah.has(x.k) || i % 5 === 0);
  console.log("blok baru", L.filter(x => x.baru).length, "kitab", [...ubah].join(" "), "| dilatih dari", L.length, "blok");
}
for (const x of L) { x.A = pecah(x.ar); x.T = pecah(x.tr); x.a = x.A.map(akarA); x.t = x.T.map(normT); }
// ---------- kamus ----------
const idA = new Map(), idT = new Map(), nomor = (M, w) => { let i = M.get(w); if (i == null) M.set(w, i = M.size + 1); return i; };
for (const x of L) { x.ia = Int32Array.from(x.a, w => w ? nomor(idA, w) : 0); x.it = Int32Array.from(x.t, w => w ? nomor(idT, w) : 0); }
const N = idT.size + 1;
function model(S, D, ulang = 6) {           // p(d|s) ; pasangan disimpan jarang (kunci s*K+d)
  const K = 1 << 17; let P = new Map();
  for (let it = 0; it < ulang; it++) {
    const C = new Map(), tot = new Map();
    for (const x of L) {
      const s = [0, ...x[S]], d = x[D]; if (d.length > 260) continue;
      for (const w of d) { if (!w) continue; let z = 0; const q = new Float64Array(s.length);
        for (let i = 0; i < s.length; i++) { const p = it ? (P.get(s[i] * K + w) || 1e-9) : 1; q[i] = p; z += p; }
        for (let i = 0; i < s.length; i++) { const c = q[i] / z; if (c < 1e-4) continue; const kk = s[i] * K + w; C.set(kk, (C.get(kk) || 0) + c); tot.set(s[i], (tot.get(s[i]) || 0) + c); } }
    }
    P = new Map(); for (const [k, c] of C) { const p = c / tot.get(Math.floor(k / K)); if (p > 1e-5) P.set(k, p); }
  }
  return (a, b) => P.get(a * K + b) || 0;
}
console.time("kamus"); const pT = model("ia", "it"), pA = model("it", "ia"); console.timeEnd("kamus");
const frek = f => { const m = new Map(); let n = 0; for (const x of L) for (const w of x[f]) if (w) { m.set(w, (m.get(w) || 0) + 1); n++; } return w => (m.get(w) || 0.5) / n; };
const uT = frek("it"), uA = frek("ia");
// ---------- potongan calon ----------
const AKH = /[»"'”’)\]]*$/;
const kelas = (w, arab) => { const x = w.replace(AKH, m => m.replace(/[»]/g, "»")); const inti = w.replace(/[»"'”’)\]]+$/, ""), c = inti.slice(-1), ttp = /[»]/.test(w.slice(inti.length)) || /»[.,،؛:]?$/.test(w);
  if (/[.!؟?]/.test(c)) return 3; if (ttp) return 3; if (/[;؛]/.test(c)) return 2; if (/[:]/.test(c)) return 1.2; if (/[,،]/.test(c)) return 1; if (/["”)\]]$/.test(w)) return arab ? 0 : 1; return 0; };
// kata di dalam kurung (ayat, rujukan surah [النور: 27], matan, keterangan) tidak dijadikan titik potong
function dalamKurung(W) { const o = new Uint8Array(W.length); for (const [b, c] of [["(", ")"], ["[", "]"]]) { let mulai = -1; W.forEach((w, i) => { if (w.includes(b) && mulai < 0) mulai = i; if (mulai >= 0 && w.lastIndexOf(c) > (mulai === i ? w.indexOf(b) : -1)) { if (i - mulai < 130) o.fill(1, mulai, i); mulai = w.lastIndexOf(b) > w.lastIndexOf(c) ? i : -1; } }); } return o; }
function atom(W, arab) { const o = [], q = dalamKurung(W); let m = 0; W.forEach((w, i) => { const k = i === W.length - 1 ? 3 : q[i] || /^[([][^)\]]*(:|[\])]|$)/.test(W[i + 1]) && /»/.test(w) ? 0 : kelas(w, arab); if (k) { o.push([m, i + 1, k]); m = i + 1; } }); return o; }
function sejajar(x) {
  const A = atom(x.A, true), T = atom(x.T, false), n = A.length, m = T.length; if (n < 2 || m < 2) return null;
  const nA = x.A.length, nT = x.T.length, R = nT / nA;
  // skor kata × kata: baris = kata T, kolom = awalan jumlah p(t|a) per batas atom
  const cT = x.T.map((_, j) => { const w = x.it[j], c = new Float64Array(nA + 1); for (let i = 0; i < nA; i++) c[i + 1] = c[i] + (w && x.ia[i] ? pT(x.ia[i], w) : 0); return c; });
  const cA = x.A.map((_, i) => { const w = x.ia[i], c = new Float64Array(nT + 1); for (let j = 0; j < nT; j++) c[j + 1] = c[j] + (w && x.it[j] ? pA(x.it[j], w) : 0); return c; });
  const skor = (a0, a1, t0, t1) => { let s = 0; const la = a1 - a0 + 1, lt = t1 - t0 + 1;
    for (let j = t0; j < t1; j++) { const w = x.it[j]; if (!w) continue; const p = (cT[j][a1] - cT[j][a0] + 0.02 * uT(w)) / la, b = STOP_T.has(x.t[j]) ? 0.35 : 1; s += b * Math.max(-2.5, Math.log((p + 1e-6) / (uT(w) + 1e-6))); }
    for (let i = a0; i < a1; i++) { const w = x.ia[i]; if (!w) continue; const p = (cA[i][t1] - cA[i][t0] + 0.02 * uA(w)) / lt; s += Math.max(-2.5, Math.log((p + 1e-6) / (uA(w) + 1e-6))); }
    const r = Math.log(((t1 - t0) + 1.5) / ((a1 - a0 + 1.5) * R)); return s - 3 * r * r; };
  const INF = -1e9, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(INF)), P = Array.from({ length: n + 1 }, () => new Array(m + 1)); D[0][0] = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { if (D[i][j] <= INF) continue;
    for (let a = 1; a <= 8 && i + a <= n; a++) for (let t = 1; t <= 18 && j + t <= m; t++) { if (a > 3 && t > 3 || a > 1 && t > 9) continue;
      const s = skor(A[i][0], A[i + a - 1][1], T[j][0], T[j + t - 1][1]) - 1.5 * (a + t - 2) + 0.5 - ((A[i + a - 1][2] === 1.2) !== (T[j + t - 1][2] === 1.2) ? 3 : 0);
      if (D[i][j] + s > D[i + a][j + t]) { D[i + a][j + t] = D[i][j] + s; P[i + a][j + t] = [a, t, s]; } } }
  if (D[n][m] <= INF) return null;
  const B = []; let i = n, j = m; while (i > 0) { const [a, t, s] = P[i][j]; B.unshift({ a0: A[i - a][0], a1: A[i - 1][1], t0: T[j - t][0], t1: T[j - 1][1], ka: A[i - 1][2], kt: T[j - 1][2], s }); i -= a; j -= t; }
  // pilih titik potong: panjang ±24 kata Arab, utamakan akhir kalimat, hindari potongan yang katanya tidak cocok
  const nb = B.length, C = new Float64Array(nb + 1).fill(1e9), Q = new Int32Array(nb + 1); C[0] = 0;
  const batas = b => { const k = Math.min(b.ka, b.kt); if ((b.ka === 1.2) !== (b.kt === 1.2)) return 5; return k >= 3 ? 0 : k >= 2 ? 0.6 : k >= 1.2 ? 2 : 1.7; };
  for (let e = 1; e <= nb; e++) for (let s = e - 1; s >= 0; s--) {
    const l = B[e - 1].a1 - B[s].a0; if (l > 60 && e - s > 1) break;
    let sk = 0; for (let q = s; q < e; q++) sk += B[q].s; const rata = sk / (l + (B[e - 1].t1 - B[s].t0));
    const c = C[s] + (l < 24 ? ((24 - l) / 11) ** 2 : ((l - 24) / 14) ** 2) + (e < nb ? batas(B[e - 1]) : 0) + (rata < 0.55 ? (0.55 - rata) * 6 : 0) + 0.15;
    if (c < C[e]) { C[e] = c; Q[e] = s; }
  }
  const out = []; for (let e = nb; e > 0; e = Q[e]) out.unshift([B[e - 1].a1, B[e - 1].t1]);
  return out;
}
const peta = SIMPAN; let bagi = 0, dua = 0, maks = 0;
for (const x of L) { if (x.A.length <= MIN || BARU && !x.baru) continue; const p = sejajar(x); if (!p) continue; x.p = p; bagi++;
  const s = sidikTeks(x.ar, x.tr), g = peta[grup(x.k)]; if (g[s] != null) dua++;
  let a = 0, t = 0; g[s] = p.slice(0, -1).map(([u, v]) => { const r = (u - a).toString(36) + ":" + (v - t).toString(36); a = u; t = v; return r; }).join(" "); maks = Math.max(maks, ...p.map((q, i) => q[0] - (i ? p[i - 1][0] : 0))); }
console.log("blok", L.length, "dibagi", bagi, "sidik kembar", dua, "paragraf terpanjang", maks, "kata Arab");
for (const [g, o] of Object.entries(peta)) { const f = AKAR + `src/jajar_${g}.js`; fs.writeFileSync(f, `// Dibuat oleh tools/kitab/jajar.mjs — jangan diubah tangan. {sidik teks: titik potong paragraf (jumlah kata Arab:terjemah, basis 36)}\nexport const JAJAR_${g.toUpperCase()} = ${JSON.stringify(o)};\n`); console.log(f.split("/").pop(), Object.keys(o).length, (fs.statSync(f).size / 1024).toFixed(0) + " KB"); }
if (process.argv.includes("--ragu")) {   // paragraf yang kecocokan katanya paling rendah (untuk diperiksa mata)
  const R = []; for (const x of L) if (x.p) { let a = 0, t = 0; const nR = x.T.length / x.A.length; for (const [u, v] of x.p) { let h = 0, n = 0; for (let j = t; j < v; j++) { const w = x.it[j]; if (!w || STOP_T.has(x.t[j])) continue; n++; let m = 0; for (let i = a; i < u; i++) m = Math.max(m, x.ia[i] ? pT(x.ia[i], w) : 0); if (m > 0.04) h++; }
    R.push([h / Math.max(1, n) - 0.15 * Math.abs(Math.log((v - t) / ((u - a) * nR))), x, a, u, t, v]); a = u; t = v; } }
  R.sort((p, q) => p[0] - q[0]); console.log("rata", (R.reduce((s, r) => s + r[0], 0) / R.length).toFixed(2), "paragraf", R.length, "< 0,35:", R.filter(r => r[0] < 0.35).length);
  for (const [s, x, a, u, t, v] of R.slice(0, 45)) console.log(s.toFixed(2), x.k, x.n, x.i, "\n   ", x.A.slice(a, u).join(" ").slice(0, 420), "\n    →", x.T.slice(t, v).join(" ").slice(0, 420));
}
const i = process.argv.indexOf("--contoh");
if (i > 0) { const [k, n, b] = process.argv.slice(i + 1); for (const x of L.filter(x => x.k === k && x.p && (x.tr.startsWith(n + ". ") || (b != null && x.n === +n && x.i === +b)))) { let a = 0, t = 0; for (const [u, v] of x.p) { console.log("  " + x.A.slice(a, u).join(" ") + "\n    → " + x.T.slice(t, v).join(" ")); a = u; t = v; } console.log("--"); } }
