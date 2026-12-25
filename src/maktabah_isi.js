// v8.59 Isi kitab → halaman (dipakai pembaca Maktabah dan mesin Tanya Kitab). Murni data, tanpa tampilan.
export const angkaArab = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
export const hapusHarakat = t => (t || "").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
export const normAr = t => hapusHarakat(t).replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ـ/g, "");

import { UJUNG, LETAK_TUTUP, PECAH_TUTUP } from "./ujung_kitab.js";
import { panjangJudul } from "./judul_dalam.js";
import { SYARAH_SAFINAH } from "./kasyifah_peta.js"; export { SYARAH_SAFINAH };
export const halCetakKs = p => p < 13 ? p - 5 : p <= 128 ? p - 7 : p - 9; // cetakan 1298 H: PDF 11–12 ganda dengan 13–14, PDF 129–130 ganda dengan 127–128

function pecahTutup(h, [, j, awal, awalTr]) {
  const b = h.blok[j]; if (!b || !b.ar || !b.tr) return;
  const w = b.ar.split(/\s+/), p = w.map(x => x.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, ""));
  const [a, c] = awal.split(" "), i = p.findIndex((x, n) => x === a && p[n + 1] === c), t = b.tr.indexOf(awalTr);
  if (i < 1 || t < 1) return;
  h.blok.splice(j, 1, { ...b, ar: w.slice(0, i).join(" "), tr: b.tr.slice(0, t).trim() }, { ...b, ar: w.slice(i).join(" "), tr: b.tr.slice(t), tutup: 1 });
}
// v13.1 halaman kitab + pembukaan/penutup tambahan + penanda tampilan: awalBab = halaman pertama sebuah bab, jns = "buka" (muqaddimah) | "tutup" (penutup)
const MUKA = /^(muqaddimah|mukadimah|pembukaan|khutbah kitab)( (penulis|juz \d+))?$/i;
export function halamanDari(m, d) {
  const u = (m.src === "paket" && UJUNG[m.k]) || {}, hal = isiHalaman(m, d); if (!hal) return hal;
  if (u.muka) hal.unshift({ ...u.muka }); if (u.tutup) hal.push({ ...u.tutup });
  const lt = LETAK_TUTUP[m.k], pt = PECAH_TUTUP[m.k];
  hal.forEach((h, i) => {
    h.awalBab = !h.ke && (i === 0 || hal[i - 1].bab !== h.bab);
    h.jns = MUKA.test(h.bab) || (i === 0 && /muqad|mukad|pembuk|khutbah/i.test(h.judul)) ? "buka" : /^penutup/i.test(h.bab) || /^penutup/i.test(h.judul) ? "tutup" : "";
    h.blok.forEach((b, j) => { if (b.ar && !b.jd) { const kj = panjangJudul(m.k, h.n, j, b.ar); if (kj) h.blok[j] = { ...b, kj }; } });
    // "باب" yang berdiri sendiri: nama babnya ada di baris berikutnya
    h.blok.forEach((b, j) => { const x = h.blok[j + 1]; if (b.kj === 1 && x && x.ar && !x.jd && !x.kj && b.ar.trim().split(/\s+/).length === 1) { const w = x.ar.trim().split(/\s+/); if (w.length <= 6 && /^ف/.test(w[0])) h.blok[j + 1] = { ...x, kj: w.length }; } });
    if (pt && h.n === pt[0]) pecahTutup(h, pt);
    if (lt && h.n === lt[0] && h.blok[lt[1]]) h.blok[lt[1]] = { ...h.blok[lt[1]], tutup: 1 };
  });
  return hal;
}
function isiHalaman(m, d) {
  if (m.src === "teks") { // v8.97 kitab besar: teks Arab lengkap per halaman cetakan, belum berharakat & belum diterjemah (tools/kitab/teks)
    return d.hal.map(([b, j, jAr, ke, cetak, isi, tr], n) => { const [juz, hl] = cetak.includes("/") ? cetak.split("/") : ["", cetak];
      return { n, bab: d.bagian[b][0], babAr: d.bagian[b][1], kepala: d.bagian[b][1], judul: j, judulAr: ke ? "" : jAr, ke, polos: tr ? 0 : 1, tanpaHarakat: /[\u064B-\u0652]/.test([].concat(isi).join(" ")) ? 0 : 1,
        blok: isi.map((t, x) => ({ ...(t[0] === "§" ? { ar: t.slice(1).trim(), matan: 1 } : t[0] === "#" ? { ar: t.slice(1), jd: 1 } : { ar: t }), ...(tr ? { tr: tr[x] } : null) })), sumber: `${juz ? `Juz ${juz}, h` : "H"}alaman ${hl} cetakan` }; });
  }
  if (m.src === "paket" && m.k === "safinah") {
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(f => f && f.ar).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.n === 0 ? "مُقَدِّمَةٌ" : "فَصْلٌ",
      blok: [{ ar: f.ar, tr: f.tr }], jelas: { k: m.k, n: f.n }, cari: f.cari,
      kait: SYARAH_SAFINAH[f.n] == null ? null : { k: "kasyifah", n: SYARAH_SAFINAH[f.n], t: "Syarah Kasyifatus Saja" } })));
  }
  if (m.src === "paket" && m.k === "abisyuja") {
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.n === 0 ? "مُقَدِّمَةٌ" : f.kp ? b.ar : "فَصْلٌ", blok: [{ ar: f.ar, tr: f.tr }] })));
  }
  if (m.src === "paket" && m.k === "fathulqarib") { // v8.56: syarah per fasal, matan dalam kurung (tebal)
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.ar,
      blok: f.isi.map(x => ({ ar: x.ar, tr: x.tr })) })));
  }
  if (m.src === "paket" && m.k === "bulugh") { // v8.57: satu halaman = satu bab, satu blok = satu hadits (nomor tebal)
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.ar,
      blok: [...(f.intro || []).map(x => ({ ar: x.ar, tr: x.tr })), ...f.hadits.flatMap(h => { const no = h.lb || h.no; // v8.73: lb = nomor gabungan ("189–190") atau nomor dobel di cetakan ("783 (2)")
        return (h.isi || [h]).map((x, i) => i ? { ar: x.ar, tr: x.tr } : { ar: `(${angkaArab(no).replace(/ \((.*)\)/, " مُكَرَّر").replace("–", "-")}) ${x.ar}`, tr: `${String(no).replace(" (2)", " (nomor sama)")}. ${x.tr}` }); })] })));
  }
  if (m.src === "paket" && m.k === "riyadh") { // v8.58: satu halaman = satu bab; pengantar bab (ayat) lalu hadits bernomor
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({ n: f.n, no: f.n, bab: b.j, babAr: b.ar, kepala: f.n ? `بَابٌ ${angkaArab(f.n)}` : b.ar, judul: f.j, judulAr: f.ar,
      blok: [...f.intro.map(x => ({ ar: x.ar, tr: x.tr })), ...f.hadits.flatMap(h => h.isi.map((x, i) => i ? { ar: x.ar, tr: x.tr } : { ar: `(${angkaArab(h.no)}) ${x.ar}`, tr: `${h.no}. ${x.tr}` }))] })));
  }
  if (m.src === "paket" && m.k === "tibyan") { // v8.61: satu halaman = satu fasal; judul bab di fasal pertama tiap bab
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.ar,
      blok: f.isi.map(x => x.s ? { bait: x.s, tr: x.tr, syair: 1 } : { ar: x.ar, tr: x.tr }) })));
  }
  if (m.src === "paket" && m.k === "ihya") { // v8.60: satu halaman = satu tugas (adab murid & guru), syair per bait
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.ar, blok: f.isi.map(x => x.s ? { bait: x.s, tr: x.tr, syair: 1 } : { ar: x.ar, tr: x.tr }) })));
  }
  if (m.src === "paket" && m.k === "kasyifah") { // v8.62: syarah Safinah per pokok bahasan, matan dalam kurung (tebal)
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.ar, kait: { k: "safinah", n: f.f, t: "Matan Safinah" },
      blok: f.isi.map(x => x.s ? { bait: x.s, tr: x.tr, syair: 1 } : { ar: x.ar, tr: x.tr }) })));
  }
  if (m.src === "paket" && ["aqidah", "baiquniyah", "waraqat", "nukhbah", "ajurumiyah", "tashrif", "hikam", "hidayah", "umdah", "lubb", "adabdunya", "nawabigh", "minhajul"].includes(m.k)) { // v9.52: satu halaman = satu bab
    return d.fasal.map(f => ({ n: f.n, bab: f.j, babAr: f.ar, judul: f.j, judulAr: f.ar,
      blok: f.isi.map((x, i) => x.s ? { bait: x.s, no: m.k === "aqidah" || m.k === "baiquniyah" ? d.fasal.slice(0, f.n).reduce((a, y) => a + y.isi.length, 0) + i + 1 : 0, syair: m.k === "aqidah" || m.k === "baiquniyah" ? 0 : 1, tr: x.tr } : { ar: x.ar, tr: x.tr, ...(x.r ? { r: x.r } : null) }) }));
  }
  if (m.src === "paket" && m.k === "nashaih") { // satu halaman = satu halaman cetakan (d.hlm: [halaman, paragraf, kata ke-, huruf terjemah ke-])
    const par = d.fasal.flatMap(f => f.isi.map((x, i) => ({ ...x, f, i }))), dipakai = new Set();
    return d.hlm.map(([hlm, p, w, c], x) => {
      const [, q, wq, cq] = d.hlm[x + 1] || [0, par.length, 0, 0], blok = []; let kepala = null, mulai = null;
      for (let j = p; j <= q && j < par.length; j++) {
        if (j === q && !wq) break;
        const y = par[j], kata = y.ar.split(/\s+/), dari = j === p ? w : 0, ke = j === q ? wq : kata.length, td = j === p ? c : 0, tk = j === q ? cq : y.tr.length;
        if (!dari && !y.i) { mulai = y.f; if (blok.length) blok.push({ ar: y.f.ar, jd: 1 }); else kepala = y.f; }
        blok.push({ ar: kata.slice(dari, ke).join(" "), tr: y.tr.slice(td, tk).trim() });
      }
      const f = mulai || par[p].f, ke = mulai && !dipakai.has(f.n) ? 0 : 1;
      if (mulai) dipakai.add(f.n);
      return { n: ke ? 1000 + hlm : f.n, hlm, bab: f.j, babAr: f.ar, judul: f.j, judulAr: kepala ? f.ar : "", ke, blok: (d.penuh && d.penuh[hlm]) || blok, sumber: `Halaman ${hlm} cetakan` };
    });
  }
  if (m.src === "paket" && m.k === "futuhat") { // satu halaman = satu halaman cetakan, dinomori dari 1
    return d.hal.map((h, i) => {
      const [bab, babAr] = h.hlm < 181 ? ["Mukadimah pensyarah", "مُقَدِّمَةُ الشَّارِحِ"] : ["Cabang-cabang iman", "الْفُتُوْحَاتُ الْمَدَنِيَّةُ فِي الشُّعَبِ الْإِيْمَانِيَّةِ"];
      const ke = h.hlm === 179 || h.hlm === 181 ? 0 : 1;
      return { n: i + 1, bab, babAr, judul: bab, judulAr: "", ke, blok: h.blok };
    });
  }
  if (m.src === "paket" && m.k === "ayyuhal") { // halaman pendek berjudul, dikelompokkan per pokok nasihat
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.ar, blok: f.isi.map(x => ({ ar: x.ar, tr: x.tr })) })));
  }
  if (m.src === "paket" && m.k === "talim") {
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.kp ? b.ar : "",
      blok: f.isi.map(x => x.s ? { bait: x.s, tr: x.tr, syair: 1 } : { ar: x.ar, tr: x.tr }) })));
  }
  if (m.src === "paket" && m.k === "jalalain") { // v8.54 per surah, blok per ayat
    return d.fasal.map(f => ({ n: f.n, bab: "Juz 30", babAr: "الْجُزْءُ الثَّلَاثُوْنَ", judul: f.j, judulAr: f.ar, qs: f.s,
      blok: f.blok.map(b => ({ ar: b.ar, tr: b.a + ". " + b.tr, a: b.a })) }));
  }
  if (m.src === "paket" && (m.k === "jazariyah" || m.k === "tuhfah")) { // v19.10 Tuhfatul Athfal sebentuk dengan Al-Jazariyah
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(f => f && f.bait).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.bab,
      blok: f.bait.map(x => ({ bait: x.a, no: x.no, tr: x.t, j: x.j })), pengantar: (f.jelas || []).map(x => x.join(": ")),
      jelas: { k: m.k, n: f.n }, tj: f.tj })));
  }
  if (m.src === "arbain" && d) {
    const ko = d.koleksi.find(x => x.id === "arbain"); if (!ko) return [];
    let i = 0; const blok = l => (l || []).map(x => ({ ar: x.arab, tr: x.arti }));
    // v9.99: muqaddimah & penutup An-Nawawi; nomor n hadits tetap 0–41 (dipakai bank soal dan pencarian); ib = nilai kuis bagian pertama tetap di nomor lama
    const muka = ko.muka ? [{ n: 42, ib: 0, bab: "Muqaddimah", babAr: "", judul: "Muqaddimah Imam An-Nawawi", judulAr: "الْمُقَدِّمَةُ", blok: blok(ko.muka) }] : [];
    const tutup = ko.tutup ? [{ n: 43, bab: "Penutup", babAr: "", judul: "Penutup", judulAr: "الْخَاتِمَةُ", blok: blok(ko.tutup) }] : [];
    return [...muka, ...ko.sub.flatMap(s => s.isi.map((it, j) => ({ n: i++, bab: "Hadits " + s.judul.replace("Hadits ", ""), babAr: "", judul: it.judul, judulAr: "الْحَدِيْثُ " + angkaArab(it.no || i),
      blok: [{ ar: it.arab, tr: it.arti }, ...blok(it.lanjut)], sumber: it.sumber, dz: { k: "arbain", s: s.id, i: j } }))), ...tutup];
  }
  return [];
}
