import { sekarangWib } from "./waktu.js";
// Semua unduhan dokumen berbentuk PDF.
// - Surat & rapor: tiap halaman A4 dirender tajam (2x) lalu disusun jadi PDF, tampilan sama persis dengan pratinjau.
// - Rekap: tabel PDF asli (teks bisa dicari/disalin), kop pondok di tiap halaman, nomor halaman.
import { toast } from "./store.js";
import { getDownloads } from "./s_system.js";
import { muatPaket } from "./paket.js";

let libP = null;
export function muatPdf() {
  if (window.MKPDF) return Promise.resolve(window.MKPDF);
  if (!libP) libP = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "vendor/pdfkit.js"; s.async = true;
    s.onload = () => (window.MKPDF ? res(window.MKPDF) : rej(new Error("pdf")));
    s.onerror = () => { libP = null; s.remove(); rej(new Error("Pembuat PDF belum termuat. Periksa koneksi internet lalu coba lagi.")); };
    document.head.appendChild(s);
  });
  return libP;
}
const tunggu = ms => new Promise(r => setTimeout(r, ms));

// Render halaman-halaman A4 dari sebuah dokumen HTML (surat/rapor) menjadi PDF
// opsi: jpeg = mutu JPEG 0–1 (halaman bergambar foto, berkas jauh lebih kecil), tiap(kanvas, i, n) = pratinjau sambil dibuat (kembalikan false untuk berhenti)
export async function htmlKePdf(docHtml, pilihHalaman, { jpeg = 0, tiap = null } = {}) {
  const { jsPDF, html2canvas, FONT_CSS } = await muatPdf();
  const fr = document.createElement("iframe");
  fr.setAttribute("aria-hidden", "true"); fr.setAttribute("tabindex", "-1");
  fr.style.cssText = "position:fixed;left:-12000px;top:0;width:820px;height:1200px;border:0;pointer-events:none";
  document.body.appendChild(fr);
  try {
    // TINTA: huruf sedikit lebih tebal & hitam pekat agar hasil print/fotokopi tidak buram (warna tabel & kop tetap)
    const TINTA = `body,.rp{color:#141517 !important;font-weight:500;-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}`;
    const html = docHtml.replace(/<link[^>]+fonts\.googleapis[^>]+>/g, "").replace("</head>", `<style>${FONT_CSS}${TINTA}</style></head>`);
    await new Promise(r => { fr.onload = r; fr.srcdoc = html; });
    const d = fr.contentDocument;
    try { await Promise.all(["400", "500", "600", "700", "800"].map(w => d.fonts.load(`${w} 12px Montserrat`))); await d.fonts.ready; } catch (e) { }
    await Promise.all([...d.images].map(im => (im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))));
    await tunggu(150); // beri waktu skrip penyesuai ukuran halaman
    const pages = [...d.querySelectorAll(pilihHalaman)];
    if (!pages.length) throw new Error("Halaman dokumen tidak ditemukan.");
    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    for (let i = 0; i < pages.length; i++) {
      // v5.42: skala 3 ≈ 300 dpi (standar cetak; sebelumnya 2 ≈ 190 dpi + JPEG → huruf buram saat dicetak).
      // HP dengan batas kanvas kecil (iPhone ±16 juta piksel) turun otomatis ke skala 2,5.
      const r = pages[i].getBoundingClientRect(), sk = r.width * r.height * 9 > 15.5e6 ? 2.5 : 3;
      const c = await html2canvas(pages[i], { scale: sk, backgroundColor: "#ffffff", logging: false, useCORS: true, windowWidth: 820 });
      if (i) pdf.addPage();
      // PNG = tanpa noda kompresi di sekitar huruf; jsPDF memampatkan tanpa mengurangi ketajaman
      if (jpeg) pdf.addImage(c.toDataURL("image/jpeg", jpeg), "JPEG", 0, 0, 210, 297, "hal" + i); else pdf.addImage(c, "PNG", 0, 0, 210, 297, "hal" + i, "MEDIUM");
      if (tiap && tiap(c, i, pages.length) === false) return null;
      c.width = c.height = 0; // lepaskan memori kanvas segera (HP)
    }
    return pdf.output("blob");
  } finally { fr.remove(); }
}


// v5.51 Dokumen HTML → PDF VEKTOR (teks asli, tajam di layar & cetak, ringan untuk HP).
// Halaman dirender di iframe tersembunyi seperti pratinjau, lalu setiap teks, garis tabel, latar sel, dan gambar
// digambar ulang di PDF pada posisi yang sama (1 px CSS = 210/794 mm). Huruf Montserrat TTF disematkan.
const rgb = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return v.length > 3 && v[3] === 0 ? null : v.slice(0, 3); };
export async function htmlKePdfVektor(docHtml, pilihHalaman) {
  const { jsPDF, FONT_CSS, TTF } = await muatPdf();
  if (!TTF) throw new Error("Huruf PDF belum termuat.");
  const fr = document.createElement("iframe");
  fr.setAttribute("aria-hidden", "true"); fr.setAttribute("tabindex", "-1");
  fr.style.cssText = "position:fixed;left:-12000px;top:0;width:820px;height:1200px;border:0;pointer-events:none;zoom:1";
  document.body.appendChild(fr);
  try {
    const html = docHtml.replace(/<link[^>]+fonts\.googleapis[^>]+>/g, "").replace("</head>", `<style>${FONT_CSS}</style></head>`);
    await new Promise(r => { fr.onload = r; fr.srcdoc = html; });
    const d = fr.contentDocument, w = fr.contentWindow;
    try { await Promise.all(["400", "700"].map(x => d.fonts.load(`${x} 12px Montserrat`))); await d.fonts.ready; } catch (e) { }
    await Promise.all([...d.images].map(im => (im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))));
    await tunggu(120);
    const pages = [...d.querySelectorAll(pilihHalaman)];
    if (!pages.length) throw new Error("Halaman dokumen tidak ditemukan.");
    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    pdf.addFileToVFS("M-R.ttf", TTF.r); pdf.addFont("M-R.ttf", "Mont", "normal");
    pdf.addFileToVFS("M-B.ttf", TTF.b); pdf.addFont("M-B.ttf", "Mont", "bold");
    const gambarKe = {}, webpKe = {};
    pages.forEach((pg, pi) => {
      if (pi) pdf.addPage();
      const R = pg.getBoundingClientRect(), K = 210 / R.width, X = x => (x - R.left) * K, Y = y => (y - R.top) * K;
      // 1) gambar (latar kop/kaki, tanda tangan)
      pg.querySelectorAll("img").forEach(im => {
        const r = im.getBoundingClientRect(), src = im.currentSrc || im.src; if (!r.width || !src) return;
        const jenis = /^data:image\/png/.test(src) ? "PNG" : "JPEG";
        if (/^data:image\/webp/.test(src) && !webpKe[src]) { // jsPDF mengubah WebP bening jadi latar hitam → dialasi putih dulu
          const c = d.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); if (im.classList.contains("ft")) x.fillRect(0, 0, c.width, 1); /* tepi abu-abu bawaan gambar kaki */ webpKe[src] = c.toDataURL("image/jpeg", 0.93);
        }
        try { pdf.addImage(webpKe[src] || src, jenis, X(r.left), Y(r.top), r.width * K, r.height * K, gambarKe[src] || (gambarKe[src] = "g" + Object.keys(gambarKe).length), "FAST"); } catch (e) { }
      });
      // 2) latar & garis elemen (sel tabel, kotak, garis judul)
      pg.querySelectorAll("*").forEach(el => {
        if (el.tagName === "IMG") return;
        const cs = w.getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return;
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        const bg = el === pg ? null : rgb(cs.backgroundColor);
        if (bg) { pdf.setFillColor(...bg); const rad = parseFloat(cs.borderTopLeftRadius) || 0; rad ? pdf.roundedRect(X(r.left), Y(r.top), r.width * K, r.height * K, rad * K, rad * K, "F") : pdf.rect(X(r.left), Y(r.top), r.width * K, r.height * K, "F"); }
        [["Top", r.left, r.top, r.right, r.top], ["Bottom", r.left, r.bottom, r.right, r.bottom], ["Left", r.left, r.top, r.left, r.bottom], ["Right", r.right, r.top, r.right, r.bottom]].forEach(([sisi, x1, y1, x2, y2]) => {
          const bw = parseFloat(cs["border" + sisi + "Width"]) || 0, st = cs["border" + sisi + "Style"]; if (!bw || st === "none" || st === "hidden") return;
          const c = rgb(cs["border" + sisi + "Color"]); if (!c) return;
          // sel tabel: garis tipis tepat di tepi (garis sel bersebelahan saling menimpa, bukan menumpuk jadi tebal)
          const sel = el.tagName === "TD" || el.tagName === "TH", o = sel ? 0 : sisi === "Top" || sisi === "Left" ? bw / 2 : -bw / 2;
          pdf.setDrawColor(...c); pdf.setLineWidth((sel ? Math.min(bw, 0.75) : bw) * K);
          if (sisi === "Top" || sisi === "Bottom") pdf.line(X(x1), Y(y1 + o), X(x2), Y(y2 + o)); else pdf.line(X(x1 + o), Y(y1), X(x2 + o), Y(y2));
        });
      });
      // 3) teks: per kata diukur, dikelompokkan per baris, lalu ditulis di posisi yang sama
      const tw = d.createTreeWalker(pg, 4); let n;
      while ((n = tw.nextNode())) {
        const t = n.textContent; if (!t.trim()) continue;
        const el = n.parentElement, cs = w.getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") continue;
        const fs = parseFloat(cs.fontSize), bold = (parseInt(cs.fontWeight) || 400) >= 600, col = rgb(cs.color) || [20, 21, 23], ls = parseFloat(cs.letterSpacing) || 0;
        const up = cs.textTransform === "uppercase", deco = /underline/.test(cs.textDecorationLine || cs.textDecoration);
        const kata = [], rg = d.createRange(), re = /\S+/g; let m;
        while ((m = re.exec(t))) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const rs = rg.getClientRects(); if (!rs.length) continue; const q = rs[0]; kata.push({ s: m[0], x: q.left, top: q.top, h: q.height, r: q.right }); }
        const baris = []; kata.forEach(k => { const b = baris[baris.length - 1]; if (b && Math.abs(b.top - k.top) < fs * 0.4) { b.s += " " + k.s; b.r = k.r; } else baris.push({ ...k }); });
        pdf.setFont("Mont", bold ? "bold" : "normal"); pdf.setFontSize(fs * K / 0.3528); pdf.setTextColor(...col);
        // rata kanan-kiri: tiap kata digambar di posisinya sendiri (jarak antarkata sama seperti di layar)
        if (cs.textAlign === "justify") { kata.forEach(k => { pdf.text(up ? k.s.toUpperCase() : k.s, X(k.x), Y(k.top + k.h * (0.968 / 1.219))); }); continue; }
        baris.forEach(b => {
          const teks = up ? b.s.toUpperCase() : b.s, base = b.top + b.h * (0.968 / 1.219);
          const opsi = ls ? { charSpace: ls * K } : {};
          // regangkan sedikit bila lebar PDF berbeda dari lebar layar (menjaga rata kanan/tengah)
          const lebarPdf = pdf.getTextWidth(teks) + (ls ? ls * K * teks.length : 0), lebarHtml = (b.r - b.x) * K;
          if (!ls && teks.length > 1 && Math.abs(lebarPdf - lebarHtml) > 0.3 && Math.abs(lebarPdf - lebarHtml) / lebarHtml < 0.08) opsi.charSpace = (lebarHtml - lebarPdf) / (teks.length - 1);
          pdf.text(teks, X(b.x), Y(base), opsi);
          if (deco) { pdf.setDrawColor(...col); pdf.setLineWidth(fs * K * 0.06); pdf.line(X(b.x), Y(base + fs * 0.12), X(b.r), Y(base + fs * 0.12)); }
        });
      }
    });
    return pdf.output("blob");
  } finally { fr.remove(); }
}

// Gambar kop (webp) → JPEG berlatar putih untuk jsPDF; versi utuh (tegak) dan potongan logo + ornamen (mendatar)
let kopP = null;
function kopJpeg() {
  if (!kopP) kopP = new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const w = im.naturalWidth, h = im.naturalHeight;
      const potong = (x0, x1) => { const c = document.createElement("canvas"); c.width = Math.round((x1 - x0) * w); c.height = h; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, -x0 * w, 0); return { src: c.toDataURL("image/jpeg", 0.92), r: h / c.width }; };
      res({ utuh: potong(0, 1), kiri: potong(0, 0.42), kanan: potong(0.6, 1) });
    };
    im.onerror = () => res(null); muatPaket("dok").then(d => { im.src = d.SURAT_HEAD; }, () => res(null));
  });
  return kopP;
}
// Rekap / tabel → PDF asli. bagian: [{ judul, kol: [...], rows: [[...]] }]
export async function tabelKePdf({ judul, sub, catatan, bagian, oleh, ttd }) {
  const { jsPDF, autoTable } = await muatPdf();
  const kop = await kopJpeg();
  const lebar = Math.max(...bagian.map(b => b.kol.length)) > 8;
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: lebar ? "landscape" : "portrait", compress: true });
  const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), M = 14;
  const NAVY = [24, 25, 31], SLATE = [61, 97, 120], GOLD = [229, 168, 72];
  const kopH = kop ? (lebar ? 27 : Math.min(30, (W - 8) * kop.utuh.r)) : 0;
  const kepala = () => {
    if (kop && !lebar) pdf.addImage(kop.utuh.src, "JPEG", 4.5, 0, kopH / kop.utuh.r, kopH, "kop", "FAST");
    else if (kop) { pdf.addImage(kop.kiri.src, "JPEG", 4.5, 0, kopH / kop.kiri.r, kopH, "kopL", "FAST"); const wr = kopH / kop.kanan.r; pdf.addImage(kop.kanan.src, "JPEG", W - wr, 0, wr, kopH, "kopR", "FAST"); }
    else { pdf.setFont("helvetica", "bold"); pdf.setFontSize(12); pdf.setTextColor(...NAVY); pdf.text("Kampung Qur'an Al Muawanah", M, 14); }
  };
  const kaki = () => {
    const n = pdf.internal.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      pdf.setPage(i); pdf.setDrawColor(...GOLD); pdf.setLineWidth(0.8); pdf.line(M, H - 11, W - M, H - 11);
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(7.5); pdf.setTextColor(70, 78, 90);
      pdf.text(`Kampung Qur'an Al Muawanah · ${judul}${sub ? " · " + sub : ""}`, M, H - 6.5);
      pdf.text(`Halaman ${i} dari ${n}`, W - M, H - 6.5, { align: "right" });
    }
  };
  kepala();
  let y = kopH + 8;
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(15); pdf.setTextColor(...NAVY); pdf.text(judul.toUpperCase(), W / 2, y, { align: "center" });
  pdf.setFillColor(...GOLD); pdf.roundedRect(W / 2 - 13, y + 2.2, 26, 1.3, 0.6, 0.6, "F"); y += 8;
  if (sub) { pdf.setFont("helvetica", "bold"); pdf.setFontSize(9.5); pdf.setTextColor(...SLATE); pdf.text(sub, W / 2, y, { align: "center" }); y += 5.5; }
  if (catatan) { pdf.setFont("helvetica", "normal"); pdf.setFontSize(8.3); pdf.setTextColor(80, 90, 100); const ls = pdf.splitTextToSize(catatan, W - 2 * M); pdf.text(ls, M, y + 1); y += ls.length * 3.8 + 2; }
  if (oleh) { pdf.setFontSize(8); pdf.setTextColor(70, 78, 90); pdf.text(oleh, M, y + 1); y += 4.5; }
  for (const b of bagian) {
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(10.5); pdf.setTextColor(...NAVY); pdf.text(b.judul, M, y + 4); y += 6;
    autoTable(pdf, {
      startY: y, head: [b.kol], body: b.rows.length ? b.rows.map(r => r.map(v => (v == null ? "" : String(v)))) : [[{ content: "Tidak ada data pada periode ini.", colSpan: b.kol.length, styles: { halign: "center", textColor: [120, 128, 140] } }]],
      margin: { left: M, right: M, top: kopH + 6, bottom: 16 }, theme: "grid",
      styles: { font: "helvetica", fontSize: lebar ? 7.6 : 8.3, cellPadding: 1.6, lineColor: [140, 150, 162], lineWidth: 0.2, textColor: NAVY, valign: "middle", overflow: "linebreak" },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold", fontSize: lebar ? 7.4 : 8 },
      alternateRowStyles: { fillColor: [245, 247, 249] },
      columnStyles: b.kol[0] === "No" ? { 0: { cellWidth: 9, halign: "center" }, 1: { fontStyle: "bold" } } : { 0: { fontStyle: "bold", cellWidth: lebar ? 42 : "auto" } },
      didDrawPage: d => { if (d.pageNumber > 1 || pdf.internal.getNumberOfPages() > 1) kepala(); },
    });
    y = pdf.lastAutoTable.finalY + 8;
    if (y > H - 30) { pdf.addPage(); kepala(); y = kopH + 8; }
  }
  if (ttd && ttd.img) {
    // Metro, tanggal · jabatan · tanda tangan · nama (rata kanan)
    if (y > H - 54) { pdf.addPage(); kepala(); y = kopH + 10; } else y -= 2;
    const bw = 70, cx = W - M - bw / 2, d = sekarangWib(), BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(...NAVY);
    pdf.text(`Metro, ${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`, cx, y + 2, { align: "center" });
    pdf.text(ttd.jabatan || "", cx, y + 6.5, { align: "center" });
    const r = (ttd.h || 1) / (ttd.w || 1), iw = Math.min(46, 20 / r), ih = iw * r;
    try { pdf.addImage(ttd.img, "PNG", cx - iw / 2, y + 8 + (20 - ih) / 2, iw, ih, "ttd", "FAST"); } catch (e) { }
    pdf.setFont("helvetica", "bold"); pdf.text(String(ttd.nama || "").replace(/^Ust(dzh)?\.\s*/, ""), cx, y + 33, { align: "center" });
    const tw = pdf.getTextWidth(String(ttd.nama || "").replace(/^Ust(dzh)?\.\s*/, "")); pdf.setDrawColor(...NAVY); pdf.setLineWidth(0.25); pdf.line(cx - tw / 2, y + 34, cx + tw / 2, y + 34);
  }
  kaki();
  return pdf.output("blob");
}

// Simpan file ke perangkat: unduhan biasa; di iPhone/iPad (aplikasi terpasang) memakai menu Bagikan → Simpan ke File
export async function simpanFile(nama, blob) {
  const word = /\.docx$/i.test(nama), excel = /\.xlsx$/i.test(nama), jenis = word ? "File Word" : excel ? "File Excel" : "PDF", mime = word ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : excel ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/pdf";
  const d = await getDownloads();
  if (d) { try { await d.save({ filename: nama, data: blob }); toast(`${jenis} diunduh.`); return; } catch (e) { if (e && e.code === "declined") return; } }
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const file = typeof File === "function" ? new File([blob], nama, { type: mime }) : null;
  if (ios && file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nama }); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  try {
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = nama; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000); toast(`${jenis} diunduh. Cek folder Unduhan.`);
  } catch (e) { toast("File tidak bisa diunduh di perangkat ini.", "err"); }
}
// Satu pintu: siapkan PDF lalu simpan, dengan pesan proses
let sibuk = false;
export async function unduhPdf(nama, buat) {
  if (sibuk) return; sibuk = true;
  toast("Menyiapkan PDF…");
  try { const blob = await buat(); await simpanFile(/\.pdf$/i.test(nama) ? nama : nama + ".pdf", blob); }
  catch (e) { toast((e && e.message && e.message.length < 120 ? e.message : "PDF gagal dibuat. Coba lagi."), "err"); }
  finally { sibuk = false; }
}

// ---------- Laporan Ziyadah Hafalan Al-Qur'an (per halaqah; bulanan / tengah semester / semester) ----------
// lembar: [{ info: [[label, nilai], ...] (2 kolom), rows: [[no, nama, juz, jumlah, dari, sampai, ket]], ringkas: "…", kiri: ttd|null, kanan: ttd }]
// ttd: { atas: "Mengetahui,", jabatan, nama, img, w, h }
export async function laporanZiyadahPdf({ judul, lembar, tempatTgl }) {
  const { jsPDF, autoTable } = await muatPdf();
  const kop = await kopJpeg();
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), M = 14;
  const NAVY = [24, 25, 31], TEAL = [11, 107, 67], GOLD = [229, 168, 72];
  const kopH = kop ? Math.min(30, (W - 8) * kop.utuh.r) : 0;
  const kepala = () => { if (kop) pdf.addImage(kop.utuh.src, "JPEG", 4.5, 0, kopH / kop.utuh.r, kopH, "kop", "FAST"); else { pdf.setFont("helvetica", "bold"); pdf.setFontSize(12); pdf.setTextColor(...NAVY); pdf.text("Kampung Qur'an Al Muawanah", M, 14); } };
  const blok = (t, cx, y) => {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(...NAVY);
    if (t.atas) pdf.text(t.atas, cx, y, { align: "center" });
    pdf.text(t.jabatan || "", cx, y + 4.5, { align: "center" });
    if (t.img) { const r = (t.h || 1) / (t.w || 1), iw = Math.min(42, 18 / r), ih = iw * r; try { pdf.addImage(t.img, "PNG", cx - iw / 2, y + 6.5 + (18 - ih) / 2, iw, ih, undefined, "FAST"); } catch (e) { } }
    const nm = String(t.nama || "").replace(/^Ust(dzh)?\.\s*/, "");
    pdf.setFont("helvetica", "bold"); pdf.text(nm || "( ............................ )", cx, y + 29, { align: "center" });
    if (nm) { const tw = pdf.getTextWidth(nm); pdf.setDrawColor(...NAVY); pdf.setLineWidth(0.25); pdf.line(cx - tw / 2, y + 30, cx + tw / 2, y + 30); }
  };
  lembar.forEach((lb, li) => {
    if (li) pdf.addPage();
    kepala();
    let y = kopH + 8;
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(13.5); pdf.setTextColor(...NAVY); pdf.text(judul.toUpperCase(), W / 2, y, { align: "center" });
    pdf.setFillColor(...GOLD); pdf.roundedRect(W / 2 - 15, y + 2.2, 30, 1.2, 0.6, 0.6, "F"); y += 9;
    // identitas: dua kolom label : nilai
    pdf.setFontSize(9.2);
    const kol = [M, W / 2 + 6], lw = 24;
    lb.info.forEach(([l, v], i) => {
      const x = kol[i % 2], yy = y + Math.floor(i / 2) * 5;
      pdf.setFont("helvetica", "normal"); pdf.setTextColor(95, 105, 115); pdf.text(l, x, yy);
      pdf.setTextColor(...NAVY); pdf.text(":", x + lw, yy); pdf.setFont("helvetica", "bold"); pdf.text(String(v || "—"), x + lw + 3, yy);
    });
    y += Math.ceil(lb.info.length / 2) * 5 + 2;
    autoTable(pdf, {
      startY: y, head: [["No", "Nama Santri", "Juz Ziyadah", "Jumlah Ziyadah", "Dari", "Sampai", "Keterangan"]],
      body: lb.rows.length ? lb.rows.map(r => r.map(v => (v == null ? "" : String(v)))) : [[{ content: "Belum ada santri di halaqah ini.", colSpan: 7, styles: { halign: "center" } }]],
      margin: { left: M, right: M, top: kopH + 6, bottom: 18 }, theme: "grid",
      styles: { font: "helvetica", fontSize: 8.4, cellPadding: { top: 2.4, bottom: 2.4, left: 1.8, right: 1.8 }, lineColor: [135, 152, 143], lineWidth: 0.2, textColor: NAVY, valign: "middle", overflow: "linebreak" },
      headStyles: { fillColor: TEAL, textColor: 255, fontStyle: "bold", fontSize: 8.4, valign: "middle" },
      alternateRowStyles: { fillColor: [244, 249, 246] },
      columnStyles: { 0: { cellWidth: 9, halign: "center" }, 1: { cellWidth: 37, fontStyle: "bold" }, 2: { cellWidth: 16 }, 3: { cellWidth: 27 }, 4: { cellWidth: 28 }, 5: { cellWidth: 28 } },
      didParseCell: d => { if (d.section === "body" && d.column.index === 6 && /lulus|siap|tercapai/i.test(String(d.cell.raw))) { d.cell.styles.textColor = TEAL; d.cell.styles.fontStyle = "bold"; } },
      didDrawPage: d => { if (d.pageNumber > 1) kepala(); },
    });
    y = pdf.lastAutoTable.finalY + 5;
    if (lb.ringkas) { pdf.setFont("helvetica", "normal"); pdf.setFontSize(8.4); pdf.setTextColor(80, 90, 100); const ls = pdf.splitTextToSize(lb.ringkas, W - 2 * M); pdf.text(ls, M, y + 1); y += ls.length * 3.8 + 3; }
    if (y > H - 52) { pdf.addPage(); kepala(); y = kopH + 10; }
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(...NAVY);
    const cxR = W - M - 35, cxL = M + 35;
    pdf.text(tempatTgl, cxR, y + 3, { align: "center" });
    if (lb.kiri) blok(lb.kiri, cxL, y + 3);
    blok(lb.kanan, cxR, y + 3);
  });
  const n = pdf.internal.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i); pdf.setDrawColor(...GOLD); pdf.setLineWidth(0.8); pdf.line(M, H - 11, W - M, H - 11);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(7.5); pdf.setTextColor(70, 78, 90);
    pdf.text(`Kampung Qur'an Al Muawanah · ${judul}`, M, H - 6.5); pdf.text(`Halaman ${i} dari ${n}`, W - M, H - 6.5, { align: "right" });
  }
  return pdf.output("blob");
}

// ---------- v6.22 Jawaban Asisten AI → PDF polos (tanpa kop), dibuat di HP, tanpa kuota AI ----------
// Markdown ringan: # judul, **tebal**, butir "- ", daftar bernomor, tabel |a|b|, garis ---
const bersihPdf = s => String(s || "")
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/[−–]/g, "-").replace(/—/g, " - ")
  .replace(/[←-⇿]/g, "->").replace(/[•●▪]/g, "-").replace(/✓|✔|✅/g, "v").replace(/ /g, " ")
  .replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ]/g, "").replace(/[ \t]{2,}/g, " ");
const tanpaTanda = s => bersihPdf(s).replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1$2").replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
export async function jawabanKePdf(teks) {
  const { jsPDF, autoTable } = await muatPdf();
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), M = 18, LB = W - 2 * M, BAWAH = H - 18;
  const HITAM = [20, 24, 28];
  let y = M + 2;
  const baru = need => { if (y + need > BAWAH) { pdf.addPage(); y = M; } };
  const tulis = (s, { uk = 10.5, tebal = false, x = M, lebar = LB, jarak = 1.5 } = {}) => {
    pdf.setFont("helvetica", tebal ? "bold" : "normal"); pdf.setFontSize(uk); pdf.setTextColor(...HITAM);
    const lh = uk * 0.42;
    for (const l of pdf.splitTextToSize(s, lebar)) { baru(lh); pdf.text(l, x, y + lh * 0.8); y += lh; }
    y += jarak;
  };
  const baris = String(teks || "").replace(/\r/g, "").split("\n");
  for (let i = 0; i < baris.length; i++) {
    const raw = baris[i], t = raw.trim();
    if (!t) { y += 2; continue; }
    // tabel
    if (/^\|.*\|\s*$/.test(t)) {
      const blok = []; while (i < baris.length && /^\|.*\|\s*$/.test(baris[i].trim())) blok.push(baris[i++].trim()); i--;
      const sel = r => r.replace(/^\||\|$/g, "").split("|").map(c => tanpaTanda(c.trim()));
      const isi = blok.filter(r => !/^\|[\s:|-]+\|$/.test(r)).map(sel);
      if (isi.length) {
        const [head, ...body] = isi;
        autoTable(pdf, { startY: y + 1, head: [head], body, margin: { left: M, right: M, top: M, bottom: 18 }, theme: "grid",
          styles: { font: "helvetica", fontSize: 9, cellPadding: 1.6, textColor: HITAM, lineColor: [120, 120, 120], lineWidth: 0.2, overflow: "linebreak" },
          headStyles: { fillColor: [235, 235, 235], textColor: HITAM, fontStyle: "bold" } });
        y = pdf.lastAutoTable.finalY + 4;
      }
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { baru(4); pdf.setDrawColor(150, 150, 150); pdf.setLineWidth(0.2); pdf.line(M, y + 1.5, W - M, y + 1.5); y += 4; continue; }
    const hd = t.match(/^(#{1,6})\s+(.*)$/);
    if (hd) { const uk = hd[1].length === 1 ? 15 : hd[1].length === 2 ? 13 : 11.5; y += 1.5; tulis(tanpaTanda(hd[2]), { uk, tebal: true, jarak: 2 }); continue; }
    const bt = raw.match(/^(\s*)[-*+]\s+(.*)$/), nm = raw.match(/^(\s*)(\d+)[.)]\s+(.*)$/);
    if (bt || nm) {
      const ind = Math.min(2, Math.floor(((bt || nm)[1].length) / 2)), x0 = M + 2 + ind * 6, tanda = bt ? "-" : nm[2] + ".";
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5); pdf.setTextColor(...HITAM);
      baru(4.5); pdf.text(tanda, x0, y + 3.6);
      const isi = tanpaTanda(bt ? bt[2] : nm[3]), tebal = /^\*\*[^*]+\*\*:?$/.test((bt ? bt[2] : nm[3]).trim());
      tulis(isi, { x: x0 + (bt ? 4 : 6), lebar: LB - (x0 - M) - 6, tebal, jarak: 0.8 }); continue;
    }
    tulis(tanpaTanda(t), { tebal: /^\*\*[^*]+\*\*:?$/.test(t) });
  }
  // kaki halaman (polos)
  const n = pdf.internal.getNumberOfPages(), d = sekarangWib(), BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  for (let p = 1; p <= n; p++) {
    pdf.setPage(p); pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(110, 110, 110);
    pdf.text(`${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`, M, H - 9);
    if (n > 1) pdf.text(`Halaman ${p} dari ${n}`, W - M, H - 9, { align: "right" });
  }
  return pdf.output("blob");
}
