// Bagian kitab yang dirujuk diberi stabilo saat kitabnya dibuka dari sebuah rujukan (permintaan pengguna 26 Des 2026).
// Pemakaian: nav.go("maktabahBaca", { k, n, tr: 1, pas: { ar, tr, no } }), semua kolom pas boleh kosong:
//   tepat = letak yang sudah ditulis tangan (rujuk_tepat.js),
//   ar = kutipan Arab (boleh tanpa harakat, boleh terpotong "…"), tr = terjemah/kutipan Indonesianya, no = nomor hadits.
// Yang ditandai hanya bagian yang memang ketemu di halaman itu; bila tidak ketemu, kitab dibuka tanpa stabilo (lebih baik daripada salah tanda).
import { paragraf } from "./paragraf.js";

const katanya = t => String(t || "").split(/\s+/).filter(Boolean); // sama dengan pecahKata di maktabah_coret.js: indeksnya = nomor kata di layar
export const normAr = w => w.replace(/[^\u0621-\u064A\u0671]/g, "").replace(/ـ/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
const normId = w => w.toLowerCase().replace(/[^a-z0-9]/g, "");
const isiBlok = b => (b.ar != null ? b.ar : (b.bait || []).join(" "));
const kunci = (t, f) => { const o = []; katanya(t).forEach((w, i) => { const x = f(w); if (x) o.push([x, i]); }); return o; };

// potongan `cari` di dalam `teks`: [kata pertama, kata terakhir, nilai 0..1] atau null. Sama persis didahulukan, lalu yang mirip (beda cetakan, terpotong di tengah).
export function letak(teks, cari, f) {
  const T = kunci(teks, f), C = kunci(cari, f).map(x => x[0]), n = C.length; if (!n || !T.length) return null;
  for (let i = 0; i + n <= T.length; i++) { let j = 0; while (j < n && T[i + j][0] === C[j]) j++; if (j === n) return [T[i][1], T[i + n - 1][1], 1]; }
  if (n < 4) return null;
  // urutan kata yang sama paling panjang (selisih kecil dibolehkan): dari tiap kata pertama yang cocok, maju bersama
  const mirip = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.endsWith(b) || b.endsWith(a) || a.startsWith(b) || b.startsWith(a)));
  let baik = null;
  for (let i = 0; i < T.length; i++) for (let s = 0; s < Math.min(n, 6); s++) { if (!mirip(T[i][0], C[s])) continue;
    let a = i, c = s, ok = 0, akhir = i;
    while (a < T.length && c < n) {
      if (mirip(T[a][0], C[c])) { ok++; akhir = a; a++; c++; continue; }
      let maju = null; for (let d = 1; d <= 6 && !maju; d++) for (let x = 0; x <= d; x++) { const y = d - x; if (a + x < T.length && c + y < n && mirip(T[a + x][0], C[c + y]) && (T[a + x][0].length > 2 || d < 3)) { maju = [x, y]; break; } }
      if (!maju) break; a += maju[0]; c += maju[1]; }
    const nilai = ok / Math.max(n, akhir - i + 1); if (!baik || nilai > baik[2]) baik = [T[i][1], T[akhir][1], nilai, ok]; }
  return baik && baik[2] >= 0.6 && baik[3] >= 4 ? baik.slice(0, 3) : null;
}
// "A …" = dari A sampai akhir kalimatnya, "A … B" = dari A sampai B; hanya untuk letak yang ditulis tangan (rujuk_tepat.js), jadi harus sama persis
function letakTepat(teks, pola) {
  const [a, b] = pola.split("…").map(x => x.trim()), T = katanya(teks), r = letak(teks, a, normAr); if (!r || r[2] < 1) return null;
  if (b) { const s = letak(T.slice(r[1] + 1).join(" "), b, normAr); return s && s[2] === 1 ? [r[0], r[1] + 1 + s[1], 1] : null; }
  if (b === "") { let i = r[1]; while (i < T.length - 1 && !/[.؟]["»)\]]*$/.test(T[i])) i++; return [r[0], i, 1]; }
  return r;
}

// letak satu kutipan di satu blok → { a, b } nomor kata Arab yang diberi stabilo
function diBlok(b, pas) {
  const ar = isiBlok(b); let baik = null;
  if (pas.tepat) { const r = letakTepat(ar, pas.tepat); return r ? { a: r[0], b: r[1], s: 1 } : null; }
  if (pas.ar) { const r = letak(ar, pas.ar.replace(/…$/, ""), normAr); if (r) baik = { a: r[0], b: r[1], s: r[2] }; }
  if (!baik && pas.tr && b.tr) { const t = String(pas.tr).replace(/…$/, ""), r = letak(b.tr, t, normId); if (r) baik = { ...dariTerjemah(b, r[0], r[1]), s: r[2] * 0.95 }; }
  return baik;
}
// rentang kata terjemah → rentang kata Arab, menurut pasangan paragraf yang tampil di layar
function dariTerjemah(b, t0, t1) {
  const n = katanya(isiBlok(b)).length; if (b.bait || !b.ar) return { a: 0, b: n - 1 };
  let a = 0, t = 0, dari = -1, ke = n - 1;
  for (const p of paragraf(b.ar, b.tr)) { const na = katanya(p.ar).length, nt = katanya(p.tr).length; if (t + nt > t0 && t <= t1) { if (dari < 0) dari = a; ke = a + na - 1; } a += na; t += nt; }
  return { a: Math.max(0, dari), b: ke };
}
// kutipan panjang yang aslinya beberapa paragraf berurutan: semua paragrafnya ditandai → rentang di paragraf pertama + lain = [{ j, a, b }]
function sambung(h, i, blok, ar) {
  const C = kunci(ar, normAr).map(x => x[0]); if (C.length < 8) return null;
  for (let j0 = blok != null ? blok : 0; j0 <= (blok != null ? blok : h.blok.length - 2); j0++) {
    const T = kunci(isiBlok(h.blok[j0]), normAr); let p = T.findIndex((x, k) => T.length - k >= 3 && T.length - k < C.length && T.slice(k).every((y, m) => y[0] === C[m])); if (p < 0) continue;
    const l = [{ j: j0, a: T[p][1], b: T[T.length - 1][1] }]; let c = T.length - p;
    for (let j = j0 + 1; c < C.length && j < h.blok.length; j++) { const U = kunci(isiBlok(h.blok[j]), normAr); let m = 0; while (m < U.length && c < C.length && U[m][0] === C[c]) { m++; c++; } if (!m) break; l.push({ j, a: 0, b: U[m - 1][1] }); if (m < U.length) break; }
    if (l.length > 1 && c >= C.length * 0.9) return { i, ...l[0], lain: l.slice(1) }; }
  return null;
}
// hal = semua halaman kitab, i = halaman yang dirujuk, blok = indeks paragraf (boleh kosong) → { i, j, a, b } atau null
export function cariRujukan(hal, i, blok, pas) {
  const h = hal[i]; if (!h) return null; pas = pas || {};
  const calon = [i]; for (let x = i + 1; x < hal.length && x <= i + 6 && hal[x].ke; x++) calon.push(x); // halaman sambungan fasal yang sama
  const penuh = (x, j) => ({ i: x, j, a: 0, b: katanya(isiBlok(hal[x].blok[j])).length - 1 });
  if (pas.ar || pas.tr || pas.tepat) {
    if (blok != null && h.blok[blok]) { const r = diBlok(h.blok[blok], pas); if (r) return { i, j: blok, a: r.a, b: r.b }; }
    const s = pas.ar && sambung(h, i, blok, pas.ar); if (s) return s;
    let baik = null; for (const x of calon) hal[x].blok.forEach((b, j) => { if (baik && baik.s === 1) return; const r = diBlok(b, pas); if (r && (!baik || r.s > baik.s)) baik = { i: x, j, ...r }; });
    if (baik) return { i: baik.i, j: baik.j, a: baik.a, b: baik.b };
  }
  if (blok != null && h.blok[blok]) return penuh(i, blok);
  if (pas.no != null) for (const x of calon) { const j = hal[x].blok.findIndex(b => { const m = /^(\d+)(?:[–-](\d+))?\. /.exec(b.tr || ""); return m && +pas.no >= +m[1] && +pas.no <= +(m[2] || m[1]); }); if (j >= 0) return penuh(x, j); }
  return null;
}
// bagian terjemah yang ikut ditandai di satu paragraf layar: [awal, akhir] nomor kata, atau null. ruj = hasil cariRujukan, mulai/n = kata Arab paragraf ini
export function tandaTerjemah(tr, pas, ruj, mulai, n) {
  const a = Math.max(ruj.a, mulai), b = Math.min(ruj.b, mulai + n - 1); if (a > b) return null;
  if (pas && pas.tr) { const r = letak(tr, String(pas.tr).replace(/…$/, ""), normId); if (r) return [r[0], r[1]]; }
  return (b - a + 1) / n >= 0.5 ? [0, katanya(tr).length - 1] : null; // sebagian kecil saja yang dirujuk: Arabnya saja yang ditandai
}
