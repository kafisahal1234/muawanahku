// Berkas silabus (Word, Excel, PDF, CSV, TXT) → "blok" untuk silabus_baca.js. Semuanya dibaca di perangkat ini: tanpa AI, tanpa mengirim
// atau menyimpan berkasnya (keputusan pemilik 31 Des 2026: "cukup isinya aja"). Berkas dilepas dari memori sesudah dibaca.
import { bacaBerkas, muatPDF, muatXLSXLokal, parseCSV } from "./berkas.js";
import { susunHalaman } from "./dok_ebook.js";

// .doc ikut bisa dipilih supaya guru mendapat penjelasan cara menyimpannya ulang
export const TERIMA_SILABUS = ".docx,.doc,.xlsx,.xls,.xlsm,.ods,.csv,.tsv,.txt,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAKS_HAL = 60, MAKS_BARIS = 3000;
// galat yang dipahami guru: judul + jalan keluarnya
export class GalatSilabus extends Error { constructor(judul, saran) { super(judul); this.saran = saran; } }
const SIMPAN_ULANG = "Buka berkasnya di Word, pilih Simpan Sebagai, lalu pilih jenis Word (.docx). Setelah itu unggah lagi.";

let titipan = null; // berkas yang dipilih di layar Silabus, dibaca sekali oleh layar Unggah
export const titip = f => { titipan = f; };
export const ambilTitipan = () => { const f = titipan; titipan = null; return f; };

let bukaNanti = ""; // cara lain yang dipilih guru di layar unggah: "ketik" | "tempel"
export const titipBuka = b => { bukaNanti = b; };
export const ambilBuka = () => { const b = bukaNanti; bukaNanti = ""; return b; };

const rapi = t => String(t || "").replace(/[ \t\u00a0]+/g, " ").trim();

// ---------- Word ----------
const TERAS = /^(P|LI|H[1-6]|DIV)$/;
function teksSel(td) {
  const out = [], jalan = (el, awalan) => { let buf = ""; const tutup = () => { if (rapi(buf)) out.push(awalan + rapi(buf)); buf = ""; };
    el.childNodes.forEach(n => { if (n.nodeType === 3) buf += n.nodeValue; else if (n.nodeType !== 1) return; else if (n.tagName === "BR") tutup(); else if (/^(UL|OL)$/.test(n.tagName)) { tutup(); [...n.children].forEach((li, i) => jalan(li, n.tagName === "OL" ? i + 1 + ". " : "• ")); }
      else if (n.tagName === "TABLE") { tutup(); n.querySelectorAll("td,th").forEach(x => { if (rapi(x.textContent)) out.push(rapi(x.textContent)); }); } else if (TERAS.test(n.tagName)) { tutup(); jalan(n, awalan); } else if (n.querySelector && n.querySelector("br,p,ul,ol")) { tutup(); jalan(n, awalan); } else buf += n.textContent; }); tutup(); };
  jalan(td, ""); return out.join("\n");
}
// tabel HTML → kotak penuh; sel gabungan = objek yang sama
function kotakTabel(t) {
  const baris = [], tr = [...t.rows];
  tr.forEach((r, i) => { baris[i] = baris[i] || []; let k = 0; [...r.cells].forEach(c => { while (baris[i][k]) k++; const s = { t: teksSel(c) }, a = Math.max(1, c.rowSpan || 1), b = Math.max(1, c.colSpan || 1); for (let y = 0; y < a && i + y < tr.length; y++) { baris[i + y] = baris[i + y] || []; for (let x = 0; x < b; x++) baris[i + y][k + x] = s; } k += b; }); });
  const n = Math.max(0, ...baris.map(r => r.length)); return baris.map(r => Array.from({ length: n }, (_, k) => r[k] || null));
}
export function blokHtml(isi) {
  const out = []; let teks = null; const tulis = (t, lv, tp) => String(t).split("\n").map(rapi).filter(Boolean).forEach(x => { if (!teks) out.push(teks = { jenis: "teks", baris: [] }); teks.baris.push({ t: x, lv, tp }); });
  const daftar = (el, lv) => [...el.children].forEach(li => { const k = li.cloneNode(true); k.querySelectorAll("ol,ul,table").forEach(x => x.remove()); k.querySelectorAll("br").forEach(b => b.replaceWith("\n")); tulis(rapi(k.textContent.replace(/\n/g, " ")), lv, el.tagName === "OL" ? "ol" : "ul"); [...li.children].filter(x => /^(OL|UL)$/.test(x.tagName)).forEach(x => daftar(x, lv + 1)); });
  const jalan = el => [...el.children].forEach(n => {
    if (n.tagName === "TABLE") { const b = kotakTabel(n); if (b.length) { out.push({ jenis: "tabel", baris: b }); teks = null; } }
    else if (/^(OL|UL)$/.test(n.tagName)) daftar(n, 0);
    else if (n.tagName === "DIV" || n.querySelector("table")) jalan(n);
    else { n.querySelectorAll("br").forEach(b => b.replaceWith("\n")); tulis(n.textContent, 0, /^H[1-6]$/.test(n.tagName) ? n.tagName.toLowerCase() : "p"); } });
  const dom = new DOMParser().parseFromString(isi, "text/html"), gambar = dom.images.length; dom.querySelectorAll("img").forEach(x => x.remove()); jalan(dom.body);
  return { blok: out, gambar };
}

// ---------- Excel ----------
async function blokExcel(u8) {
  const X = await muatXLSXLokal(), wb = X.read(u8, { type: "array" }), out = [], sembunyi = ((wb.Workbook || {}).Sheets || []);
  wb.SheetNames.forEach((nm, i) => {
    if (sembunyi[i] && sembunyi[i].Hidden) return; const ws = wb.Sheets[nm]; if (!ws || !ws["!ref"]) return;
    const rg = X.utils.decode_range(ws["!ref"]), akhir = Math.min(rg.e.r, rg.s.r + MAKS_BARIS), lebar = Math.min(rg.e.c, rg.s.c + 60), baris = [];
    for (let r = rg.s.r; r <= akhir; r++) { const b = []; for (let c = rg.s.c; c <= lebar; c++) { const s = ws[X.utils.encode_cell({ r, c })]; b.push(s && s.v != null && String(s.v).trim() ? { t: String(s.w != null ? s.w : s.v) } : null); } baris.push(b); }
    (ws["!merges"] || []).forEach(m => { const a = (baris[m.s.r - rg.s.r] || [])[m.s.c - rg.s.c]; if (!a) return; for (let r = m.s.r; r <= Math.min(m.e.r, akhir); r++) for (let c = m.s.c; c <= Math.min(m.e.c, lebar); c++) if (baris[r - rg.s.r]) baris[r - rg.s.r][c - rg.s.c] = a; });
    const isi = baris.filter(b => b.some(Boolean)); if (isi.length) out.push({ jenis: "tabel", nama: nm, baris: isi });
  });
  return out;
}

// ---------- PDF ----------
const kali = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
// garis mendatar (H) dan tegak (V) di halaman: goresan, atau kotak isi yang sangat tipis (cara Word menulis garis tabel)
function garisHalaman(ops, O) {
  const H = [], V = [], tumpuk = []; let m = [1, 0, 0, 1, 0, 0];
  const tambah = (x1, y1, x2, y2) => { const dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1); if (dy <= 1.6 && dx >= 4) H.push({ p: (y1 + y2) / 2, a: Math.min(x1, x2), b: Math.max(x1, x2) }); else if (dx <= 1.6 && dy >= 4) V.push({ p: (x1 + x2) / 2, a: Math.min(y1, y2), b: Math.max(y1, y2) }); };
  ops.fnArray.forEach((f, i) => { const a = ops.argsArray[i];
    if (f === O.save) tumpuk.push(m); else if (f === O.restore) m = tumpuk.pop() || m; else if (f === O.transform) m = kali(m, a);
    else if (f === O.paintFormXObjectBegin) { tumpuk.push(m); if (a && a[0]) m = kali(m, a[0]); } else if (f === O.paintFormXObjectEnd) m = tumpuk.pop() || m;
    else if (f === O.constructPath) { const cara = a[0], d = a[1] && a[1][0]; if (!d || cara === O.endPath) return; const gores = [O.stroke, O.closeStroke, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke].includes(cara), isi = !gores || cara !== O.stroke && cara !== O.closeStroke;
      const T = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; let sub = [], kini = null; const tutup = () => { if (sub.length > 1) { const xs = sub.map(p => p[0]), ys = sub.map(p => p[1]), x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
          if (isi && (x2 - x1 <= 2.6 || y2 - y1 <= 2.6)) { if (x2 - x1 > y2 - y1) tambah(x1, (y1 + y2) / 2, x2, (y1 + y2) / 2); else tambah((x1 + x2) / 2, y1, (x1 + x2) / 2, y2); }
          else if (gores) for (let k = 1; k < sub.length; k++) tambah(...sub[k - 1], ...sub[k]); } sub = []; };
      for (let k = 0; k < d.length;) { const o = d[k++]; if (o === 0) { tutup(); kini = T(d[k], d[k + 1]); sub = [kini]; k += 2; } else if (o === 1) { sub.push(T(d[k], d[k + 1])); k += 2; } else if (o === 2) { sub = []; k += 6; } else if (o === 3) { sub = []; k += 4; } else if (o === 4) { if (sub.length) sub.push(sub[0]); } else break; }
      tutup(); } });
  return { H, V };
}
const satukan = (l, tol = 2) => { const g = []; [...l].sort((a, b) => a.p - b.p || a.a - b.a).forEach(s => { const x = g[g.length - 1]; if (x && s.p - x.p <= tol) x.l.push(s); else g.push({ p: s.p, l: [s] }); });
  return g.map(x => { const o = []; x.l.sort((a, b) => a.a - b.a).forEach(s => { const z = o[o.length - 1]; if (z && s.a <= z.b + 3) z.b = Math.max(z.b, s.b); else o.push({ a: s.a, b: s.b }); }); return { p: x.l.reduce((a, s) => a + s.p, 0) / x.l.length, l: o }; }); };
// kelompok garis yang saling bersentuhan = satu tabel
function petakTabel({ H, V }) {
  const h = satukan(H).flatMap(g => g.l.map(s => ({ h: 1, p: g.p, ...s }))), v = satukan(V).flatMap(g => g.l.map(s => ({ h: 0, p: g.p, ...s }))), S = [...h, ...v], induk = S.map((_, i) => i), cari = i => (induk[i] === i ? i : (induk[i] = cari(induk[i])));
  h.forEach((a, i) => v.forEach((b, j) => { if (b.p >= a.a - 3 && b.p <= a.b + 3 && a.p >= b.a - 3 && a.p <= b.b + 3) induk[cari(i)] = cari(h.length + j); }));
  const g = new Map(); S.forEach((s, i) => { const k = cari(i); g.set(k, [...(g.get(k) || []), s]); });
  const garis = (l, tol = 3) => { const o = []; [...l].sort((a, b) => a - b).forEach(x => { if (!o.length || x - o[o.length - 1] > tol) o.push(x); }); return o; };
  return [...g.values()].map(l => { const hh = l.filter(s => s.h), vv = l.filter(s => !s.h); if (hh.length < 2 || !vv.length) return null;
    const x1 = Math.min(...hh.map(s => s.a)), x2 = Math.max(...hh.map(s => s.b)), xs = garis([...vv.map(s => s.p), x1, x2], 5), ys = garis(hh.map(s => s.p)).reverse(); return xs.length > 2 && ys.length > 2 ? { xs, ys, hh, vv } : null; }).filter(Boolean).sort((a, b) => b.ys[0] - a.ys[0]);
}
const ARAB = /[\u0590-\u08ff\ufb1d-\ufefc]/g;
const sambungBaris = l => { const t = l.map(x => x.t).join(""), arab = (t.match(ARAB) || []).length > t.replace(/\s/g, "").length / 2, u = [...l].sort((a, b) => (arab ? b.x - a.x : a.x - b.x)); let o = "";
  u.forEach((x, i) => { const p = u[i - 1], jarak = p ? (arab ? p.x - x.x2 : x.x - p.x2) : 0; o += (p && (p.sp || x.sa || jarak > x.h * .16) ? " " : "") + x.t; }); return rapi(o); };
const kelompokBaris = l => { const b = []; [...l].sort((a, c) => c.y - a.y || a.x - c.x).forEach(x => { const a = b.find(z => Math.abs(z.y - x.y) < Math.max(2, x.h * .4)); if (a) a.l.push(x); else b.push({ y: x.y, h: x.h, l: [x] }); }); return b.sort((a, c) => c.y - a.y).map(z => ({ y: z.y, h: Math.max(...z.l.map(x => x.h)), x: Math.min(...z.l.map(x => x.x)), x2: Math.max(...z.l.map(x => x.x2)), t: sambungBaris(z.l), l: z.l })); };
const AWALBUTIR = /^(?:[-–—•▪●○◦*➢➤✓✔]|\(?\d{1,2}[.)]|\(?[a-zA-Z][.)]|\d{1,2}\.\d{1,2}\.?)\s+/; // "3.1 Memahami" = kompetensi baru
// tulisan satu sel: baris yang putus karena lebar kolom disambung, baris yang sengaja diganti (Enter) tetap terpisah
function teksKotak(l, kanan) {
  const b = kelompokBaris(l); let o = ""; const berbutir = b.some(x => AWALBUTIR.test(x.t));
  b.forEach((x, i) => { const p = b[i - 1]; if (!p) { o = x.t; return; } const kata = x.t.split(" ")[0], lebarKata = ((x.x2 - x.x) / Math.max(1, x.t.length)) * (kata.length + 1), muat = !/^\p{Ll}/u.test(x.t) && p.x2 + lebarKata < kanan - 10, jauh = p.y - x.y > x.h * 2.1;
    o += (AWALBUTIR.test(x.t) || jauh || (!berbutir && muat) ? "\n" : /[A-Za-z]-$/.test(o) && /^\p{Ll}/u.test(x.t) ? "" : " ") + x.t; });
  return o;
}
function isiPetak(T, item) {
  const { xs, ys, hh, vv } = T, R = ys.length - 1, C = xs.length - 1, induk = Array.from({ length: R * C }, (_, i) => i), cari = i => (induk[i] === i ? i : (induk[i] = cari(induk[i])));
  const adaV = (x, y) => vv.some(s => Math.abs(s.p - x) <= 5 && s.a <= y && s.b >= y), adaH = (y, x) => hh.some(s => Math.abs(s.p - y) <= 3 && s.a <= x && s.b >= x);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const y = (ys[r] + ys[r + 1]) / 2, x = (xs[c] + xs[c + 1]) / 2; if (c + 1 < C && !adaV(xs[c + 1], y)) induk[cari(r * C + c + 1)] = cari(r * C + c); if (r + 1 < R && !adaH(ys[r + 1], x)) induk[cari((r + 1) * C + c)] = cari(r * C + c); }
  const isi = new Map(), kanan = new Map(), sisa = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = cari(r * C + c); kanan.set(k, Math.max(kanan.get(k) || 0, xs[c + 1])); }
  item.forEach(it => { const x = (it.x + it.x2) / 2, y = it.y + it.h * .3; let c = -1, r = -1; if (x > xs[0] && x < xs[C]) c = xs.findIndex((v, i) => i < C && x >= v && x < xs[i + 1]); if (y < ys[0] && y > ys[R]) r = ys.findIndex((v, i) => i < R && y <= v && y > ys[i + 1]); if (c < 0 || r < 0) return sisa.push(it); const k = cari(r * C + c); isi.set(k, [...(isi.get(k) || []), it]); });
  const sel = new Map(), ambil = k => { if (!sel.has(k)) sel.set(k, { t: isi.has(k) ? teksKotak(isi.get(k), kanan.get(k)) : "" }); return sel.get(k); };
  return { sisa, atas: ys[0], bawah: ys[R], baris: Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => ambil(cari(r * C + c)))).filter(b => b.some(s => s.t)) };
}
// tabel tanpa garis: kolom dari letak judulnya; hanya dipakai bila judul kolomnya jelas
function tabelTanpaGaris(baris) {
  const pecah = b => { const u = [...b.l].sort((a, c) => a.x - c.x), o = []; u.forEach(x => { const a = o[o.length - 1]; if (a && x.x - a.x2 < x.h * .9) { a.l.push(x); a.x2 = Math.max(a.x2, x.x2); } else o.push({ x: x.x, x2: x.x2, l: [x] }); }); return o.map(z => ({ x: z.x, x2: z.x2, t: sambungBaris(z.l) })); };
  const JUDUL = /^(no\.?|pekan|minggu|pertemuan|bab|materi|tujuan|alokasi|waktu|jp|topik|pokok bahasan|sub materi|kompetensi|tema|keterangan|ket\.?|kegiatan)\b/i;
  const i = baris.findIndex(b => { const p = pecah(b); return p.length >= 2 && p.filter(x => JUDUL.test(x.t)).length >= 2 && p.some(x => /materi|topik|bahasan|tujuan/i.test(x.t)); }); if (i < 0) return null;
  const kol = pecah(baris[i]), out = [kol.map(k => ({ t: k.t }))]; let lalu = baris[i], jarak = 0;
  for (let r = i + 1; r < baris.length; r++) { const p = pecah(baris[r]), b = kol.map(() => ""); p.forEach(x => { let k = 0; kol.forEach((c, j) => { if (x.x >= c.x - 8) k = j; }); b[k] = rapi(b[k] + " " + x.t); });
    const d = lalu.y - baris[r].y; if (r === i + 2) jarak = d; const sambung = out.length > 1 && !b[0] && b.filter(Boolean).length < kol.length && d <= Math.max(jarak || 0, baris[r].h * 1.7); if (sambung) { const a = out[out.length - 1]; b.forEach((t, k) => { if (t) a[k].t = rapi(a[k].t + " " + t); }); } else out.push(b.map(t => ({ t }))); lalu = baris[r]; }
  return out.length > 2 ? { sebelum: baris.slice(0, i), baris: out } : null;
}
async function blokPdf(u8, onTahap) {
  const pdfjs = await muatPDF(); let tugas, doc;
  try { tugas = pdfjs.getDocument({ data: u8 }); doc = await tugas.promise; } catch (e) { if (e && e.name === "PasswordException") throw new GalatSilabus("PDF ini terkunci kata sandi", "Simpan ulang tanpa kata sandi, atau unggah berkas Word aslinya."); throw new GalatSilabus("PDF ini tidak bisa dibuka", "Berkasnya mungkin rusak atau belum selesai diunduh. Coba unduh atau simpan ulang, lalu pilih lagi."); }
  try {
    const O = pdfjs.OPS, hal = [], n = Math.min(doc.numPages, MAKS_HAL); let huruf = 0, bergambar = 0;
    for (let i = 1; i <= n; i++) {
      onTahap && onTahap(`Membaca halaman ${i} dari ${n}`);
      const pg = await doc.getPage(i), tc = await pg.getTextContent(), ops = await pg.getOperatorList(), item = [];
      tc.items.forEach(it => { if (!it.str || !it.str.trim()) { if (it.str && item.length) item[item.length - 1].sp = true; return; } const h = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10; if (Math.abs(it.transform[1]) > Math.abs(it.transform[0])) return; const x = it.transform[4]; item.push({ t: it.str, x, x2: x + it.width, y: it.transform[5], h, sp: /\s$/.test(it.str), sa: /^\s/.test(it.str) }); });
      const nh = item.reduce((a, x) => a + x.t.trim().length, 0); huruf += nh; if (nh < 25 && ops.fnArray.some(f => f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintImageMaskXObject)) bergambar++;
      let sisa = item; const T = petakTabel(garisHalaman(ops, O)).map(t => { const r = isiPetak(t, sisa); sisa = r.sisa; return r; }).filter(t => t.baris.length); hal.push({ T, baris: kelompokBaris(sisa) }); pg.cleanup();
    }
    if (huruf < 25 * Math.max(1, n) && bergambar) throw new GalatSilabus("PDF ini hasil scan", "Isinya berupa gambar, jadi tulisannya belum bisa dibaca. Unggah berkas Word atau Excel aslinya, atau ketik materinya.");
    // kop dan nomor halaman yang berulang di luar tabel dibuang
    const hit = new Map(), pol = t => t.replace(/\d+/g, "#").toLowerCase(); hal.forEach(h => new Set(h.baris.map(b => pol(b.t))).forEach(k => hit.set(k, (hit.get(k) || 0) + 1)));
    const ulang = b => (n >= 3 && hit.get(pol(b.t)) >= n * .6) || /^(-\s*)?(hal(aman)?\.?\s*)?\d{1,3}(\s*(dari|of|\/)\s*\d+)?(\s*-)?$/i.test(b.t); hal.forEach(h => { h.baris = h.baris.filter(b => !ulang(b)); });
    const blok = [], teks = l => { if (l.length) blok.push({ jenis: "teks", baris: l.map(b => ({ t: b.t })) }); };
    if (hal.some(h => h.T.length)) hal.forEach(h => { let a = h.baris; h.T.forEach(t => { teks(a.filter(b => b.y > t.atas)); a = a.filter(b => b.y <= t.atas); blok.push({ jenis: "tabel", lunak: true, baris: t.baris }); }); teks(a); });
    else { const tg = hal.map(h => tabelTanpaGaris(h.baris)); if (tg.some(Boolean)) hal.forEach((h, i) => { if (tg[i]) { teks(tg[i].sebelum); blok.push({ jenis: "tabel", lunak: true, tebak: true, baris: tg[i].baris }); } else teks(h.baris); });
      else teks(susunHalaman(hal.map(h => h.baris)).replace(/ ((?:Tujuan(?: pembelajaran)?|Indikator|Alokasi(?: waktu)?|Waktu|Pekan|Pertemuan)\s*:)/gi, "\n$1").split("\n").filter(t => t.trim()).map(t => ({ t }))); }
    return { blok, sebagian: bergambar, terpotong: doc.numPages > n };
  } finally { if (tugas) tugas.destroy(); }
}

// ---------- pintu utama ----------
export async function bacaSilabus(f, onTahap) {
  const nama = f.name || "berkas", ext = (nama.split(".").pop() || "").toLowerCase(), kosong = () => new GalatSilabus("Berkas ini kosong", "Tidak ada tulisan yang bisa dibaca di dalamnya. Pastikan berkasnya benar, lalu pilih lagi.");
  if (!f.size) throw kosong(); if (f.size > 25e6) throw new GalatSilabus("Berkas terlalu besar", "Paling besar 25 MB. Hapus gambar di dalamnya atau pisahkan berkasnya.");
  if (/^image\//.test(f.type) || /^(jpe?g|png|webp|heic|heif|gif|bmp)$/.test(ext)) throw new GalatSilabus("Foto belum bisa dibaca", "Unggah berkas Word, Excel, atau PDF aslinya. Bila hanya ada fotonya, ketik materinya satu per satu.");
  const u8 = new Uint8Array(await f.arrayBuffer()), ole = u8[0] === 0xd0 && u8[1] === 0xcf, zip = u8[0] === 0x50 && u8[1] === 0x4b, pdf = String.fromCharCode(...u8.subarray(0, 1024)).includes("%PDF"), H = { nama, sebagian: 0, terpotong: false };
  onTahap && onTahap("Membaca isi berkas");
  if (pdf) return { ...H, ...(await blokPdf(u8, onTahap)) };
  if (ext === "pdf") throw new GalatSilabus("PDF ini tidak bisa dibuka", "Berkasnya mungkin rusak atau belum selesai diunduh. Coba unduh atau simpan ulang, lalu pilih lagi.");
  if (ext === "doc" || (ext === "docx" && ole)) throw new GalatSilabus(ext === "doc" ? "Format Word lama (.doc) belum bisa dibaca" : "Word ini terkunci atau berformat lama", ext === "doc" ? SIMPAN_ULANG : "Buka di Word, hapus kata sandinya, lalu simpan ulang sebagai .docx.");
  if (/^(xlsx|xlsm|xls|ods)$/.test(ext)) { let blok; try { blok = await blokExcel(u8); } catch (e) { if (/gagal dimuat|import|fetch/i.test(String(e && e.message))) throw e; throw new GalatSilabus("Excel ini tidak bisa dibuka", "Berkasnya mungkin rusak atau terkunci kata sandi. Simpan ulang sebagai .xlsx, lalu pilih lagi."); } if (!blok.length) throw kosong(); return { ...H, blok }; }
  if (ext === "docx" && zip) { let r; try { r = blokHtml((await bacaBerkas(f, { html: true })).html); } catch (e) { if (/Pustaka/.test(String(e && e.message))) throw e; throw new GalatSilabus("Word ini tidak bisa dibuka", "Berkasnya mungkin rusak. " + SIMPAN_ULANG); }
    if (!r.blok.length) { if (r.gambar) throw new GalatSilabus("Isi Word ini berupa gambar", "Tulisannya belum bisa dibaca. Unggah berkas aslinya yang bisa diketik, atau ketik materinya."); throw kosong(); } return { ...H, blok: r.blok }; }
  if (/^(csv|tsv|txt)$/.test(ext) || (!ext && /^text\//.test(f.type))) { const t = new TextDecoder().decode(u8), b = t.split(/\r?\n/).filter(x => x.trim()); if (!b.length) throw kosong();
    if (ext !== "txt" || b.filter(x => /\t|\|/.test(x)).length > b.length * .6) { const r = b.filter(x => x.includes("|")).length > b.length * .6 ? b.map(x => x.replace(/^\||\|$/g, "").split("|").map(rapi)).filter(x => !x.every(y => /^:?-+:?$/.test(y))) : parseCSV(t), n = Math.max(...r.map(x => x.length)); return { ...H, blok: [{ jenis: "tabel", baris: r.map(x => Array.from({ length: n }, (_, k) => (x[k] ? { t: x[k] } : null))) }] }; }
    return { ...H, blok: [{ jenis: "teks", baris: b.map(x => ({ t: x })) }] }; }
  if (ext === "docx") throw new GalatSilabus("Word ini tidak bisa dibuka", "Berkasnya mungkin rusak. " + SIMPAN_ULANG);
  throw new GalatSilabus("Jenis berkas ini belum bisa dibaca", "Yang bisa dibaca: Word (.docx), Excel, dan PDF yang bukan hasil scan.");
}
