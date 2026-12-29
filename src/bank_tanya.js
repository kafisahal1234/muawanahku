// v8.61 — Bank tanya jawab: jawaban singkat, langkah, contoh, dan dasar kitabnya (isi di src/bank/*, ikut paket "kitab").
// Teks Arab & terjemah TIDAK ditulis di bank; `dasarBank` mengambilnya langsung dari kitab lewat potongan terjemah.
import { paragraf } from "./paragraf.js";
import { halamanDari } from "./maktabah_isi.js";
import { kitabById } from "./maktabah_data.js";

export const KITAB_BANK = { as: "abisyuja", ta: "tuhfah", jl: "jalalain", fu: "futuhat", sf: "safinah", fq: "fathulqarib", bm: "bulugh", ar: "arbain", rs: "riyadh", tb: "tibyan", tm: "talim", ks: "kasyifah", ih: "ihya", jz: "jazariyah",
  aq: "aqidah", wq: "waraqat", bq: "baiquniyah", nk: "nukhbah", aj: "ajurumiyah", ts: "tashrif", hk: "hikam", hd: "hidayah", ns: "nashaih", lb: "lubb", ad: "adabdunya", nw: "nawabigh", mj: "minhajul", um: "umdah", ay: "ayyuhal", ny: "r-nurulyaqin", iq: "r-iqna" };
export const kitabMasalah = m => [...new Set((m.src || []).map(s => (kitabById(KITAB_BANK[s[0]]) || {}).judul).filter(Boolean))];

// satu penunjuk [kode, n halaman, potongan terjemah] → {k, n, b (indeks blok), judul, bab, ar, tr}; null bila tidak ketemu
export function dasarBank([kode, n, potongan], halaman) {
  const h = halaman.find(x => x.n === n), cari = potongan.toLowerCase();
  if (!h) return null;
  const ada = t => (t || "").toLowerCase().includes(cari);
  const b = h.blok.findIndex(x => ada(x.tr));
  if (b < 0) return null;
  const x = h.blok[b], p = x.bait ? null : paragraf(x.ar, x.tr, 24).find(q => ada(q.tr)), no = /^(\d+)\. /.exec(x.tr);
  return { k: KITAB_BANK[kode], n, b, bab: h.bab, judul: h.judul + (no ? (kode === "jl" ? ` ayat ${no[1]}` : `, hadits ${no[1]}`) : ""), sumber: h.sumber || "", ...(x.bait ? { ar: x.bait.join(" * "), tr: x.tr } : p || { ar: x.ar, tr: x.tr }) };
}
// semua dasar satu pertanyaan. isi = {kitab: paket kitab, dzikir}; halaman kitab dihitung sekali
const _hal = new Map();
const halaman = (k, isi) => { if (_hal.has(k)) return _hal.get(k); const m = kitabById(k), d = m && (m.src === "arbain" ? isi.dzikir : (isi.kitab || {})[k]); if (!d) return null; const h = halamanDari(m, d); _hal.set(k, h); return h; };
export const dasarMasalah = (m, isi) => (m.src || []).map(s => { const h = halaman(KITAB_BANK[s[0]], isi); return h && dasarBank(s, h); }).filter(Boolean);
// v18.2 keterangan yang searah dari kitab lain (src/bank/luas.js): {.., pot: potongan yang dipilih}; yang sama dengan dasarnya tidak diulang
export const luasMasalah = (m, isi, dasar = []) => { const ada = new Set(dasar.map(d => d.k + d.n + d.tr)); return (m.luas || []).flatMap(s => dasarMasalah({ src: [s] }, isi).map(d => ({ ...d, pot: s[2] }))).filter(d => !ada.has(d.k + d.n + d.tr)); };
// kalimat yang memuat potongan pilihannya, untuk ditulis di dalam jawaban; teks utuhnya tetap ada di daftar dalil
export function intiKutip(d) {
  const t = d.tr.replace(/^[\d–-]+\. /, "").replace(/\s+/g, " ").trim(); if (t.length <= 260) return t;
  const l = t.split(/(?<=[.!?]["'”’»)]*)\s+(?=["'“‘«(]?[A-Z])/), i = l.findIndex(x => x.toLowerCase().includes(String(d.pot || "").toLowerCase()) && d.pot); if (i < 0) return l[0];
  let s = l[i]; if (s.length < 60 && l[i + 1]) s += " " + l[i + 1]; if ((s.match(/"/g) || []).length % 2) s = s.replace(/^"|"(?=[.]?$)/, "") ; return (s.match(/"/g) || []).length % 2 ? s.replace(/"/g, "") : s;
}
// kitab besar (Nurul Yaqin, Al-Iqna') yang dipakai soal ini: dimuat dulu sebelum dalilnya ditampilkan
export const teksSoalPerlu = m => [...new Set([...((m && m.src) || []), ...((m && m.luas) || [])].map(s => kitabById(KITAB_BANK[s[0]])).filter(k => k && k.src === "teks").map(k => k.teks))];
