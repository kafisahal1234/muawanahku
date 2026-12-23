// v9.9 Jawaban Tanya Kitab & halaman soal → PDF A4 yang rapi: soal, inti, rincian bernomor, contoh, 4 mazhab, istilah, lalu dalil dari kitabnya.
// Tulisan Latin = huruf Montserrat asli (bisa dicari dan disalin). Tulisan Arab digambar per baris (±300 dpi) karena pembuat PDF tidak bisa menyambung huruf Arab.
// Semua dibuat di HP; pustaka PDF sudah disimpan service worker, jadi jalan juga tanpa internet.
import { muatPdf } from "./pdf.js";
import { APP_LOGO } from "./logo_app.js";
import { MAZHAB } from "./fiqih_peta.js";
import { susunJawab, pecahJawab, vonisInti, kitabSumber } from "./susun_jawab.js";
import { PENGINGAT } from "./pengingat.js";
import { siapkanHurufKitab } from "./huruf_kitab.js";
import { sekarangWib } from "./waktu.js";

const TINTA = [24, 33, 29], REDUP = [91, 106, 99], HIJAU = [15, 107, 74], MERAH = [163, 38, 42], GARIS = [214, 224, 219];
const LEMBUT = [232, 244, 237], KERTAS = [248, 246, 239], EMAS = [176, 137, 46], NADA = { ya: HIJAU, tidak: MERAH, awas: [146, 98, 14] };
const KIRI = 20, LEBAR = 170, ATAS = 20, BAWAH = 275, PT = 0.3528, DPI = 300 / 25.4;
const AR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const LATIN = { "ā": "a", "ī": "i", "ū": "u", "ḥ": "h", "ṭ": "t", "ṣ": "s", "ḍ": "d", "ẓ": "z", "Ā": "A", "Ī": "I", "Ū": "U", "Ḥ": "H", "Ṭ": "T", "Ṣ": "S", "Ḍ": "D", "Ẓ": "Z", "→": ">", "\u2060": "", "\u200e": "", "\u200f": "", "\u200b": "", "\u00a0": " " };
const bersih = s => String(s || "").replace(/[āīūḥṭṣḍẓĀĪŪḤṬṢḌẒ→\u2060\u200e\u200f\u200b\u00a0]/g, c => LATIN[c]);
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// ---------- tulisan Arab ----------
let _uk = null;
const hurufAr = pt => `${(pt * PT * DPI).toFixed(1)}px "LPMQ","Noto Naskh Arabic","Amiri",serif`;
const ukur = (t, pt) => { _uk = _uk || document.createElement("canvas").getContext("2d"); _uk.font = hurufAr(pt); _uk.direction = "rtl"; return _uk.measureText(t).width / DPI; };
// satu baris Arab → gambar tembus pandang (harakat boleh bertumpuk dengan baris di atasnya). lebar (mm) + kata renggang bila rata = baris penuh rata kanan-kiri
function gambarAr(kata, pt, lebar, tinggi, warna, rata) {
  const c = document.createElement("canvas"), W = Math.ceil(lebar * DPI), H = Math.ceil(tinggi * DPI); c.width = W; c.height = H;
  const x = c.getContext("2d"); x.fillStyle = `rgb(${warna.join()})`; x.font = hurufAr(pt); x.direction = "rtl"; x.textAlign = "right"; x.textBaseline = "alphabetic";
  const y = H * 0.66;
  if (!rata || kata.length < 2) x.fillText(kata.join(" "), W, y);
  else { const w = kata.map(k => x.measureText(k).width), sela = (W - w.reduce((a, b) => a + b, 0)) / (kata.length - 1); let p = W; kata.forEach((k, i) => { x.fillText(k, p, y); p -= w[i] + sela; }); }
  const url = c.toDataURL("image/png"); c.width = c.height = 0; return url;
}

// ---------- potongan tulisan: kata + tebal/rujukan ----------
function pecahKata(s, tebal) {
  const out = []; let nempel = true;
  bersih(s).replace(/`([^`]+)`/g, "$1").split(/(\*\*[^*]+\*\*|\[S\d+\]|\*[^*\s](?:[^*]*[^*\s])?\*)/).filter(Boolean).forEach(p => {
    const r = /^\[S(\d+)\]$/.exec(p); if (r) { out.push({ t: r[1], ruj: 1, sp: false }); nempel = !0; return; }
    const b = tebal || /^\*\*/.test(p), isi = p.replace(/^\*+|\*+$/g, "");
    isi.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { nempel = false; return; }
      w.split(/([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)/).filter(Boolean).forEach(k => { const ar = AR.test(k), a = out[out.length - 1]; if (ar && a && a.ar && !nempel) { a.t += " " + k; nempel = true; return; } out.push({ t: k, b, ar, sp: !nempel }); nempel = true; }); });
  });
  return out;
}

export async function jawabanPdf({ tanya, t, sumber = [], kutipan, doa, topik }) {
  const [{ jsPDF, autoTable, TTF }] = await Promise.all([muatPdf(), siapkanHurufKitab("lpmq"), siapkanHurufKitab("naskh")]);
  if (!TTF) throw new Error("Huruf PDF belum termuat. Periksa internet lalu coba lagi.");
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.addFileToVFS("M-R.ttf", TTF.r); pdf.addFont("M-R.ttf", "Mont", "normal"); pdf.addFileToVFS("M-B.ttf", TTF.b); pdf.addFont("M-B.ttf", "Mont", "bold");
  let y = ATAS;
  const huruf = (b, uk) => { pdf.setFont("Mont", b ? "bold" : "normal"); pdf.setFontSize(uk); };
  const lebarT = (w, uk) => { if (w.ar) return ukur(w.t, uk * 1.35); huruf(w.b || w.ruj, w.ruj ? uk * 0.72 : uk); return pdf.getTextWidth(w.t) + (w.ruj ? 1.1 : 0); };
  const perlu = mm => { if (y + mm > BAWAH) { pdf.addPage(); y = ATAS; } };
  // paragraf: kata dibungkus sendiri supaya tebal, rujukan, dan tulisan Arab bisa satu baris
  const tulis = (s, { x = KIRI, lebar = LEBAR, uk = 10.5, tebal, warna = TINTA, lh = 1.62, jarak = 2.2, awal, ukurSaja } = {}) => {
    const kt = pecahKata(s, tebal), unit = []; kt.forEach(w => { w.l = lebarT(w, uk); if (w.sp || !unit.length) unit.push([w]); else unit[unit.length - 1].push(w); });
    huruf(tebal, uk); const sp = pdf.getTextWidth(" ") || uk * 0.09, tb = uk * PT * lh, baris = [[]]; let l = 0;
    unit.forEach(u => { const w = u.reduce((a, b) => a + b.l, 0), a = baris[baris.length - 1]; if (a.length && l + sp + w > lebar) { baris.push([u]); l = w; } else { l += (a.length ? sp : 0) + w; a.push(u); } });
    if (ukurSaja) return baris.filter(b => b.length).length * tb + jarak;
    baris.forEach((b, i) => { if (!b.length) return; perlu(tb); const dasar = y + tb * 0.72; if (!i && awal) awal(dasar, tb); let p = x;
      b.forEach((u, j) => { if (j) p += sp; u.forEach(w => { if (w.ar) { const t2 = tb * 1.5; pdf.addImage(gambarAr([w.t], uk * 1.35, w.l, t2, warna), "PNG", p, dasar - t2 * 0.66, w.l, t2); } else { huruf(w.b || w.ruj, w.ruj ? uk * 0.72 : uk); pdf.setTextColor(...(w.ruj ? HIJAU : warna)); pdf.text(w.t, p + (w.ruj ? 0.6 : 0), w.ruj ? dasar - uk * PT * 0.32 : dasar); } p += w.l; }); });
      y += tb; });
    y += jarak;
  };
  const arab = (s, { x = KIRI, lebar = LEBAR, uk = 17, tengah, alas } = {}) => {
    const kata = String(s).replace(/\s+/g, " ").trim().split(" "), sp = ukur("ب ب", uk) - 2 * ukur("ب", uk), tb = uk * PT * 1.95, baris = [[]]; let l = 0;
    kata.forEach(k => { const w = ukur(k, uk), a = baris[baris.length - 1]; if (a.length && l + sp + w > lebar) { baris.push([k]); l = w; } else { l += (a.length ? sp : 0) + w; a.push(k); } });
    if (alas) { const h = baris.length * tb + 3; if (h < BAWAH - ATAS) { perlu(h); pdf.setFillColor(...KERTAS); pdf.roundedRect(x - 3, y - 0.5, lebar + 6, h, 2.5, 2.5, "F"); pdf.setFillColor(...EMAS); pdf.rect(x + lebar + 2.2, y + 2, 0.8, h - 5, "F"); y += 1; } }
    baris.forEach((b, i) => { perlu(tb); const akhir = i === baris.length - 1, isi = akhir ? Math.min(lebar, ukur(b.join(" "), uk) + 1) : lebar; const t2 = tb * 1.4; pdf.addImage(gambarAr(b, uk, isi, t2, TINTA, !akhir), "PNG", tengah && akhir && !i ? x + (lebar - isi) / 2 : x + lebar - isi, y + tb * 0.7 - t2 * 0.66, isi, t2); y += tb; });
    y += 1.5;
  };
  const tanda = (h, warna, dasar, uk) => { const w = ukur(h, uk) + 0.6, tb = uk * PT * 2.2; pdf.addImage(gambarAr([h], uk, w, tb, warna), "PNG", KIRI + 7 - w - 0.5, dasar - tb * 0.66, w, tb); };
  const judul = (s, { warna = HIJAU, uk = 11.5, atas = 2.6, x = KIRI, lebar = LEBAR } = {}) => { if (y > ATAS + 1) y += atas; perlu(uk * PT * 1.6 + 13); tulis(s, { uk, tebal: true, warna, jarak: 1.6, x, lebar, awal: (d) => { pdf.setFillColor(...warna); pdf.roundedRect(x - 4, d - uk * PT * 0.95, 1.6, uk * PT * 1.25, 0.6, 0.6, "F"); } }); };
  // kotak berwarna untuk kesimpulan: diukur dulu, digambar latarnya, baru ditulis
  const kotak = (label, isiTeks, { x, lebar, vonis, kitab = [], jawab }) => {
    const o = { x: x + 4, lebar: lebar - 8, uk: 11.5, tebal: !/\*\*/.test(isiTeks), lh: 1.55, jarak: 1 }, k = kitab.length ? "Dasarnya dari: " + kitab.map(s => s.sb).join(", ") : "", ok = { x: x + 4, lebar: lebar - 8, uk: 8.8, warna: REDUP, jarak: 0 };
    const h = 9 + tulis(isiTeks, { ...o, ukurSaja: 1 }) + (k ? tulis(k, { ...ok, ukurSaja: 1 }) : 0) + 3;
    if (h < BAWAH - ATAS) { perlu(h + 2); pdf.setFillColor(...LEMBUT); pdf.roundedRect(x, y, lebar, h, 3, 3, "F"); pdf.setFillColor(...(vonis ? NADA[vonis.nada] : HIJAU)); pdf.rect(x, y + 3, 1.2, h - 6, "F"); }
    if (jawab) tanda("ج", HIJAU, y + 14.5, 20);
    const d = y + 6.2; huruf(true, 8.6); pdf.setTextColor(...HIJAU); pdf.text(label.toUpperCase(), x + 4, d);
    if (vonis) { const t = bersih(vonis.t), w = pdf.getTextWidth(t) + 6; pdf.setFillColor(...NADA[vonis.nada]); pdf.roundedRect(x + lebar - 4 - w, d - 3.9, w, 5.4, 2.7, 2.7, "F"); pdf.setTextColor(255, 255, 255); pdf.text(t, x + lebar - 4 - w / 2, d, { align: "center" }); }
    y += 9; tulis(isiTeks, o); if (k) tulis(k, ok); y += 5.5;
  };
  const garis = () => { pdf.setDrawColor(...GARIS); pdf.setLineWidth(0.25); pdf.line(KIRI, y, KIRI + LEBAR, y); };

  // kepala halaman pertama
  const kini = sekarangWib();
  pdf.setFillColor(...HIJAU); pdf.rect(0, 0, 210, 27, "F"); pdf.setFillColor(...EMAS); pdf.rect(0, 27, 210, 1.1, "F");
  pdf.setFillColor(255, 255, 255); pdf.roundedRect(KIRI, 8, 12, 12, 3, 3, "F"); pdf.addImage(APP_LOGO, "PNG", KIRI + 1, 9, 10, 10, "logo", "FAST");
  huruf(true, 14); pdf.setTextColor(255, 255, 255); pdf.text("Tanya Kitab", KIRI + 16, 13.6);
  huruf(false, 8.8); pdf.setTextColor(214, 236, 224); pdf.text(bersih(topik || "MuawanahQu"), KIRI + 16, 18.6); pdf.text(`${kini.getDate()} ${BULAN[kini.getMonth()]} ${kini.getFullYear()}`, KIRI + LEBAR, 18.6, { align: "right" });
  y = 36;

  const X = KIRI + 11, L = LEBAR - 11; // jawaban menjorok sedikit, tanda س dan ج di tepinya
  const utama = doa && sumber.find(s => s.ar);
  pecahJawab(t).forEach((p, ip) => {
    if (ip) { y += 5; garis(); y += 5; }
    perlu(30);
    tulis(p.tanya || tanya, { x: X, lebar: L, uk: 15, tebal: true, warna: MERAH, lh: 1.4, jarak: 3.2, awal: d => tanda("س", MERAH, d, 20) });
    const s = susunJawab(p.t, { kutipan });
    if (s.inti) { kotak(s.bagian.some(b => b.jenis === "simpul") ? "Jawaban singkat" : "Kesimpulan", s.inti, { x: X, lebar: L, vonis: vonisInti(s.inti), kitab: ip ? [] : kitabSumber(sumber), jawab: 1 }); }
    if (utama && !ip) { y += 1.5; arab(utama.ar, { x: X, lebar: L, uk: 19, tengah: 1 }); }
    for (const b of s.bagian) {
      if (b.jenis === "simpul") { kotak(b.j || "Kesimpulan", b.isi.map(k => (k.k ? `${k.k}: ` : "") + (k.t || "")).join(" "), { x: X, lebar: L }); continue; }
      if (b.j) judul(b.j, { x: X, lebar: L }); else y += 1;
      if (b.isi.every(k => k.k)) { const lk = b.jenis === "mazhab" ? 24 : 0; // mazhab: nama di kolom kiri berwarna; lainnya: nama lalu artinya
        b.isi.forEach(k => { if (lk) { const w = hex((MAZHAB.find(m => m[1] === k.k) || [])[2] || "#0F6B4A"); tulis(k.t, { x: X + lk, lebar: L - lk, jarak: 1.6, awal: d => { huruf(true, 10.5); pdf.setTextColor(...w); pdf.text(bersih(k.k), X, d); } }); }
          else tulis(`**${k.k.replace(/\*/g, "")}:** ${k.t}`, { x: X, lebar: L, jarak: 1.6 }); });
        continue; }
      for (const k of b.isi) {
        if (k.tabel) { const r = k.tabel.split("\n").filter(q => !/^\|[\s:|-]+\|$/.test(q)).map(q => q.replace(/^\||\|$/g, "").split("|").map(c => bersih(c).replace(/\*\*|\s*\[S\d+\]/g, "").trim())); autoTable(pdf, { startY: y, head: [r[0]], body: r.slice(1), margin: { left: X, right: 210 - KIRI - LEBAR, top: ATAS, bottom: 297 - BAWAH }, styles: { font: "Mont", fontSize: 9, textColor: TINTA, lineColor: GARIS, lineWidth: 0.2, cellPadding: 1.8 }, headStyles: { fillColor: [232, 241, 237], textColor: HIJAU, fontStyle: "bold" }, theme: "grid" }); y = pdf.lastAutoTable.finalY + 4; continue; }
        const dx = k.anak ? 7 : 0;
        if (k.no) tulis(k.t, { x: X + dx + 8, lebar: L - dx - 8, jarak: 1.7, awal: d => { pdf.setFillColor(...HIJAU); pdf.circle(X + dx + 2.6, d - 1.25, 2.6, "F"); huruf(true, 8.2); pdf.setTextColor(255, 255, 255); pdf.text(String(k.no), X + dx + 2.6, d - 0.25, { align: "center" }); } });
        else if (k.btr) tulis(k.t, { x: X + dx + 6, lebar: L - dx - 6, jarak: 1.5, awal: d => { const cx = X + dx + 2, cy = d - 1.2;
          if (b.jenis === "ya") { pdf.setDrawColor(...HIJAU); pdf.setLineWidth(0.55); pdf.line(cx - 1.3, cy, cx - 0.3, cy + 1.1); pdf.line(cx - 0.3, cy + 1.1, cx + 1.6, cy - 1.3); }
          else if (b.jenis === "bukan") { pdf.setDrawColor(...MERAH); pdf.setLineWidth(0.55); pdf.line(cx - 1.1, cy - 1.1, cx + 1.1, cy + 1.1); pdf.line(cx - 1.1, cy + 1.1, cx + 1.1, cy - 1.1); }
          else { pdf.setFillColor(...HIJAU); pdf.circle(cx, cy, 0.7, "F"); } } });
        else tulis(k.t, { x: X, lebar: L });
      }
    }
  });

  y += 3; kotak(PENGINGAT.judul, PENGINGAT.isi, { x: X, lebar: L });

  // dalil: teks kitabnya, terjemah, dan tempatnya
  const l = sumber.filter(s => s !== utama), berAr = l.filter(s => s.ar || (s.tr && !/^(masalah|istilah)$/.test(s.jn || "")));
  if (utama && utama.sumber) { y += 2; tulis(`Sumber: ${utama.sumber}`, { x: X, lebar: L, uk: 9, warna: REDUP }); }
  if (l.length) {
    y += 5; perlu(46); garis(); y += 5; judul("Dalil di kitab", { uk: 13, atas: 0 });
    l.forEach(s => { const no = sumber.indexOf(s) + 1, lengkap = berAr.includes(s), arti = (s.asal && s.asal.tr) || s.arti || s.tr; y += 1.5; perlu(lengkap ? 34 : 9);
      tulis(`${no}. ${s.sb}${s.jd ? ", " + s.jd : ""}`, { uk: 10.5, tebal: true, jarak: s.sumber ? 0.4 : 1.2 }); if (s.sumber) tulis(s.sumber, { uk: 8.5, warna: REDUP, jarak: 1.2 });
      if (!lengkap) return; if (s.ar) arab(s.ar, { x: KIRI + 3, lebar: LEBAR - 6, alas: 1 }); if (arti) tulis(arti.replace(/\n+/g, " "), { uk: 10, warna: [51, 66, 59], jarak: 3 }); });
  }
  const n = pdf.getNumberOfPages();
  for (let i = 1; i <= n; i++) { pdf.setPage(i); pdf.setDrawColor(...GARIS); pdf.setLineWidth(0.25); pdf.line(KIRI, 281, KIRI + LEBAR, 281); huruf(false, 7.8); pdf.setTextColor(...REDUP);
    pdf.text(PENGINGAT.singkat, KIRI, 285.5); pdf.text("Pondok Tahfidz Modern Kampung Qur'an Al Muawanah, login.muawanahqu.com", KIRI, 289.3); pdf.text(`${i} dari ${n}`, KIRI + LEBAR, 285.5, { align: "right" }); }
  const nama = `Tanya Kitab - ${bersih(tanya).replace(/[^\p{L}\p{N} ,-]+/gu, "").replace(/\s+/g, " ").trim().slice(0, 70).trim()}.pdf`, blob = pdf.output("blob");
  return { nama, blob, halaman: n, file: typeof File === "function" ? new File([blob], nama, { type: "application/pdf" }) : null };
}
