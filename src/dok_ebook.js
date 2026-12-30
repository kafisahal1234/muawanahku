// v24.10 Dokumen pondok = ebook (permintaan pemilik 30 Des 2026: "Semua jenis pdf di ganti menjadi Ebook … kecuali yang sifatnya administrasi").
// Berkas PDF/Word yang dipilih di Info Pondok dibaca di HP lalu HANYA TEKSNYA yang disimpan (ringan, bisa dicari, dibaca Asisten AI).
// Baris yang putus karena lebar kertas disambung lagi; kop/kaki berulang dan nomor halaman dibuang; kata-katanya tidak diubah.
// Halaman hasil pindai (gambar) disalin AI apa adanya. Penanda: "# " di awal baris = judul (dari Word).
import { muatPDF, keBase64, bacaBerkas } from "./berkas.js";
import { tanyaAI } from "./ai.js";

export const MAKS_ISI = 60000; // batas aturan database per dokumen
const BUTIR = /^([-•*●▪◦–➢✓]\s|\(?(\d{1,3}|[a-zA-Z]|[ivxIVX]{1,4})[.)]\s)/;
const JUDUL = /^(BAB|PASAL|BAGIAN|Bab|Pasal|Bagian)\s+([IVXLC]+|\d+|[A-Z]|KE\w+|Ke\w+)\b/;
const kapital = t => { const h = t.replace(/[^A-Za-z]/g, ""); return h.length >= 3 && h === h.toUpperCase(); };

// baris satu halaman: [{t, x, x2, y, h}]
async function barisHalaman(pg) {
  const tc = await pg.getTextContent(), l = [];
  for (const it of tc.items) {
    if (!it.str || !it.str.trim()) { if (it.str && l.length) l[l.length - 1].spasi = true; continue; }
    const x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || it.height || 10, x2 = x + it.width, a = l[l.length - 1];
    if (a && Math.abs(a.y - y) < Math.max(3, h * .45) && x >= a.x2 - h) { a.t += (a.spasi || x - a.x2 > h * .18 ? " " : "") + it.str; a.x2 = x2; a.spasi = /\s$/.test(it.str); }
    else l.push({ t: it.str, x, x2, y, h, spasi: /\s$/.test(it.str) });
  }
  return l.map(b => ({ ...b, t: b.t.replace(/\s+/g, " ").trim() })).filter(b => b.t);
}
const polos = t => t.replace(/\d+/g, "#").toLowerCase();
export function susunHalaman(hal) {
  // kop/kaki yang berulang di banyak halaman + nomor halaman
  const hit = new Map(), tepi = b => [...b.slice(0, 3), ...b.slice(-3)];
  hal.forEach(b => new Set(tepi(b).map(x => polos(x.t))).forEach(k => hit.set(k, (hit.get(k) || 0) + 1)));
  const ulang = b => hal.length >= 3 && !JUDUL.test(b.t) && !BUTIR.test(b.t) && hit.get(polos(b.t)) >= Math.max(3, hal.length * .6);
  const nomor = t => /^(-\s*)?\d{1,3}(\s*-)?$/.test(t) || /^(hal(aman)?\.?|page)\s*\d+(\s*(dari|of|\/)\s*\d+)?$/i.test(t);
  let out = "", lalu = null;
  hal.forEach(b => {
    const ujung = new Set(tepi(b)), l = b.filter(x => !(ujung.has(x) && (ulang(x) || nomor(x.t))));
    if (!l.length) return;
    const kanan = Math.max(...l.map(x => x.x2)), kiri = Math.min(...l.map(x => x.x));
    l.forEach((x, i) => {
      const a = i ? l[i - 1] : null, jarak = a ? a.y - x.y : 0;
      // baris sebelumnya penuh sampai tepi kanan = kalimatnya bersambung
      const penuh = a ? a.x2 >= kiri + (kanan - kiri) * .84 : lalu && lalu.penuh && !/[.:;!?]$/.test(lalu.t);
      const jdl = JUDUL.test(x.t) && x.t.length <= 80;
      const sambung = penuh && !jdl && !BUTIR.test(x.t) && !(lalu && JUDUL.test(lalu.t) && lalu.t.length <= 80) && (a ? jarak > 0 && jarak < x.h * 2.3 : true) && !(kapital(x.t) !== kapital(lalu ? lalu.t : x.t));
      if (!out) out = x.t;
      else if (sambung) out += (/[A-Za-z]-$/.test(out) && /^[a-z]/.test(x.t) ? "" : " ") + x.t;
      else out += (jdl || (a && jarak > x.h * 2.3) ? "\n\n" : "\n") + x.t;
      lalu = { t: x.t, penuh: x.x2 >= kiri + (kanan - kiri) * .84 };
    });
  });
  return out.trim();
}

const SALIN = `Salin semua tulisan pada gambar halaman dokumen ini APA ADANYA, urut dari atas ke bawah. Jangan meringkas, menambah, memperbaiki, atau menjelaskan.
Sambung baris yang putus karena lebar kertas menjadi satu paragraf. Pertahankan nomor, huruf, dan butir di awal barisnya. Judul bab atau pasal ditulis di baris sendiri. Tabel: satu baris tabel = satu baris, kolom dipisah " | ".
Lewati nomor halaman. Yang tidak terbaca tulis [tidak terbaca]. Halaman tanpa tulisan: balas [kosong]. Balas hanya hasil salinannya.`;
async function salinGambar(pg) {
  const v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 1500 / Math.max(v1.width, v1.height) }), c = document.createElement("canvas");
  c.width = Math.round(vp.width); c.height = Math.round(vp.height); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvasContext: g, viewport: vp, canvas: c }).promise;
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .85)); c.width = c.height = 0;
  const t = await tanyaAI({ teks: SALIN, berkas: [{ mime: "image/jpeg", b64: keBase64(await blob.arrayBuffer()), blob }] });
  return String(t || "").replace(/^```\w*\n?|```$/g, "").replace(/\*\*/g, "").replace(/^\[kosong\]$/i, "").trim();
}
// { teks, pindai: jumlah halaman yang disalin AI, kurang: [halaman yang belum terbaca] }
export async function teksPdf(u8, { ai = true, onTahap } = {}) {
  const pdfjs = await muatPDF(), tugas = pdfjs.getDocument({ data: u8.slice() }), doc = await tugas.promise;
  try {
    const bagian = [], kurang = []; let hal = [], pindai = 0;
    const tutup = () => { if (hal.length) bagian.push(hal); hal = []; };
    for (let i = 1; i <= doc.numPages; i++) {
      onTahap && onTahap(`Membaca halaman ${i} dari ${doc.numPages}…`);
      const pg = await doc.getPage(i), b = await barisHalaman(pg);
      if (b.reduce((a, x) => a + x.t.length, 0) >= 25) hal.push(b);
      else {
        const ops = await pg.getOperatorList(), O = pdfjs.OPS, gambar = ops.fnArray.some(f => f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintImageMaskXObject);
        if (!gambar) { if (b.length) hal.push(b); }
        else if (!ai) { kurang.push(i); if (b.length) hal.push(b); }
        else try { const t = await salinGambar(pg); if (t) { tutup(); bagian.push(t); pindai++; } } catch (e) { console.warn("salinGambar", i, e); kurang.push(i); }
      }
      pg.cleanup();
    }
    tutup();
    return { teks: bagian.map(x => typeof x === "string" ? x : susunHalaman(x)).filter(Boolean).join("\n\n"), pindai, kurang, n: doc.numPages };
  } finally { tugas.destroy(); }
}

// Word: urutan judul, paragraf, nomor, dan tabel dipertahankan
export function teksHtml(isi) {
  const out = [], rapi = t => t.replace(/\s+/g, " ").trim();
  const daftar = (el, dalam) => { let n = 0; [...el.children].forEach(li => { n++;
    const anak = [...li.children].filter(x => /^(OL|UL)$/.test(x.tagName)), k = li.cloneNode(true); k.querySelectorAll("ol,ul").forEach(x => x.remove());
    const t = rapi(k.textContent); if (t) out.push((el.tagName === "UL" ? "- " : dalam % 2 ? String.fromCharCode(96 + Math.min(n, 26)) + ". " : n + ". ") + t);
    anak.forEach(a => daftar(a, dalam + 1)); }); };
  [...new DOMParser().parseFromString(isi, "text/html").body.children].forEach(el => {
    if (/^H[1-6]$/.test(el.tagName)) { const t = rapi(el.textContent); if (t) out.push("", "# " + t); }
    else if (/^(OL|UL)$/.test(el.tagName)) daftar(el, 0);
    else if (el.tagName === "TABLE") { out.push(""); el.querySelectorAll("tr").forEach(r => out.push([...r.children].map(c => rapi(c.textContent)).join(" | "))); out.push(""); }
    else { el.querySelectorAll("br").forEach(b => b.replaceWith("\n")); el.textContent.split("\n").map(rapi).filter(Boolean).forEach(t => out.push(t)); }
  });
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
export async function berkasKeEbook(f, onTahap) {
  const ext = (f.name.split(".").pop() || "").toLowerCase();
  if (f.size > 25e6) throw new Error("Berkas terlalu besar (maks. 25 MB).");
  if (ext === "pdf" || f.type === "application/pdf") return teksPdf(new Uint8Array(await f.arrayBuffer()), { onTahap });
  if (ext === "docx") { onTahap && onTahap("Membaca isi Word…"); return { teks: teksHtml((await bacaBerkas(f, { html: true })).html), pindai: 0, kurang: [] }; }
  if (ext === "txt") return { teks: (await f.text()).trim(), pindai: 0, kurang: [] };
  throw new Error("Pilih berkas PDF atau Word (.docx).");
}

// dokumen panjang dibagi di awal bab, supaya tidak ada isi yang terpotong diam-diam
export function bagiIsi(t, maks = MAKS_ISI) {
  const out = []; let s = t;
  while (s.length > maks) {
    const p = s.slice(0, maks), bab = Math.max(...[...p.matchAll(/\n(?=(?:# )?(?:BAB|Bab)\s)/g)].map(m => m.index), 0);
    let i = bab > maks * .3 ? bab : p.lastIndexOf("\n\n"); if (i < maks * .3) i = p.lastIndexOf("\n"); if (i < maks * .3) i = p.lastIndexOf(" "); if (i <= 0) i = maks;
    out.push(s.slice(0, i).trim()); s = s.slice(i).trim();
  }
  out.push(s); return out;
}

// ---------- susunan tampilan: [jenis, teks, nomor] — hm = judul bab, h = judul/pasal, js = nama pasal/bab di bawahnya ----------
const namaJudul = b => b.length <= 80 && !/[.,;:]$/.test(b) && b.split(" ").every(w => w.length <= 3 || /^[^a-z]/.test(w) || /^(dalam|untuk|dengan|pada|atau|serta|oleh|dari|kepada|antara|tentang)$/.test(w));
export function susunBlok(t) {
  const blok = [], baris = String(t || "").replace(/\r/g, "").split("\n").map(x => x.trim()); let para = null;
  const tutup = () => { if (para) { blok.push(["p", para]); para = null; } };
  baris.forEach((b, i) => {
    if (!b) return tutup();
    let m; const akhir = blok[blok.length - 1], brk = baris.slice(i + 1).find(Boolean) || "";
    if ((m = b.match(/^#{1,4}\s+(.*)/))) { tutup(); blok.push([/^bab\b/i.test(m[1]) ? "hm" : "h", m[1]]); return; }
    if ((m = b.match(/^[-•*●▪◦–➢✓]\s+(.*)/))) { tutup(); blok.push(["li", m[1]]); return; }
    if ((m = b.match(/^\((\d{1,2}|[a-z])\)\s+(.*)/))) { tutup(); blok.push(["ol", m[2], `(${m[1]})`]); return; }
    if ((m = b.match(/^(\d{1,2}|[a-zA-Z])[.)]\s+(.*)/)) && (/\d/.test(m[1]) || b.length < 200)) { tutup(); blok.push(["ol", m[2], m[1] + "."]); return; }
    if (b.length <= 80 && !/[.,;]$/.test(b) && JUDUL.test(b)) { tutup(); blok.push([/^bab\b/i.test(b) ? "hm" : "h", b.replace(/:$/, "")]); return; }
    if (!para && akhir && /^hm?$/.test(akhir[0]) && JUDUL.test(akhir[1]) && !/[a-z]{3,}.*\s.*[a-z]{3,}/.test(akhir[1].replace(JUDUL, "")) && namaJudul(b) && !/^[a-z]/.test(brk)) { blok.push(["js", b]); return; }
    if (b.length <= 80 && !/[.,;]$/.test(b) && (kapital(b) || /:$/.test(b))) { tutup(); blok.push(["h", b.replace(/:$/, "")]); return; }
    if (para && !/[.:;!?"”)]$/.test(para)) para += " " + b; else { tutup(); para = b; }
  });
  tutup();
  return blok;
}
// daftar isi: bab dan pasal beserta namanya; dokumen tanpa bab/pasal memakai judul biasa
export function daftarIsi(blok) {
  const l = blok.map((b, i) => /^hm?$/.test(b[0]) ? { i, t: b[1], s: blok[i + 1] && blok[i + 1][0] === "js" ? blok[i + 1][1] : "", utama: b[0] === "hm" || !JUDUL.test(b[1]), resmi: JUDUL.test(b[1]) } : null).filter(Boolean);
  return l.length >= 3 ? l : [];
}
