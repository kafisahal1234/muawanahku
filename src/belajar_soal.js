// v9.23 Soal kuis tiap bab untuk mode belajar kitab. Tidak ada soal yang dikarang di sini:
//  1. soal tulisan tangan Safinah & Jazariyah (tools/kuis/kitab.mjs, tiap soal dicocokkan dengan isi fasalnya)
//  2. soal Kuis Islami yang dasar kitabnya ada di bab itu (src/kuis_soal.js, lewat bank tanya jawab)
//  3. soal dari teks kitabnya sendiri: arti sepotong kalimat Arab, dan kalimat ini dibahas di bagian mana
import { paragraf } from "./paragraf.js";
import { paket } from "./paket.js";
import { masalahFq } from "./fiqih_peta.js";
import { KITAB_BANK } from "./bank_tanya.js";

export const JML_SOAL = 5;
const kocok = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const susun = (t, o, lain) => { const p = kocok(o); return { t, p, benar: p.indexOf(o[0]), ...lain }; }; // o[0] = jawaban yang benar

// ---------- pembagian bab: satu kuis = satu bagian 3–12 halaman ----------
// bab panjang dibagi rata ±10 halaman; bab yang hanya 1–2 halaman ikut bab berikutnya (yang terakhir ikut bab sebelumnya)
const namaBagian = l => { const n = [...new Set(l.map(h => h.bab))], p = n.map(x => x.split(" · ")[0]); return n.length === 1 ? n[0] : n.length === 2 ? p.join(" dan ") : `${p[0]} sampai ${p[p.length - 1]}`; };
export function bagianKitab(hal) {
  const bab = [], r = []; hal.forEach(h => { const a = bab[bab.length - 1]; if (a && a[0].bab === h.bab) a.push(h); else bab.push([h]); });
  let sisa = []; bab.forEach(b => { const x = [...sisa, ...b]; sisa = []; if (x.length < 3) sisa = x; else r.push(x); });
  if (sisa.length) { if (r.length) r[r.length - 1].push(...sisa); else r.push(sisa); }
  return r.flatMap(l => {
    const n = l.length > 12 ? Math.ceil(l.length / 10) : 1, out = []; let a = 0;
    for (let i = 0; i < n; i++) { const b = Math.round((i + 1) * l.length / n), h = l.slice(a, b); out.push({ id: h[0].ib ?? h[0].n, judul: namaBagian(h), ke: n > 1 ? i + 1 : 0, dari: n, hal: h }); a = b; }
    return out;
  });
}

// ---------- soal dari teks kitab ----------
const BIASA = new Set("yang dengan untuk dari pada dalam adalah atau karena tidak bila maka akan juga oleh orang seperti kepada mereka allah nabi beliau berkata itulah semua lain setiap tersebut telah sudah agar kitab bagian fasal tentang hadits surah ayat dan ini itu".split(" "));
const kata = t => new Set((t || "").toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(w => w.length > 3 && !BIASA.has(w)));
const sama = (a, b) => { const x = kata(a), y = kata(b); let n = 0; x.forEach(w => { if (y.has(w)) n++; }); return n / Math.max(1, Math.min(x.size, y.size)); };
const bersihNo = p => ({ ...p, ar: p.ar.replace(/^\([٠-٩\s\-–مُكَرَّر]+\)\s*/, ""), tr: p.tr.replace(/^\d+(–\d+)?( \(nomor sama\))?\.\s+/, "") });
const jmlKata = t => t.split(/\s+/).filter(Boolean).length;
// dibaca santri & wali, dan kalimat lepas mudah disalahpahami: yang intim dan yang tentang membunuh tidak dijadikan soal
const PEKA = /zakar|kemaluan|syahwat|setubuh|senggama|gauli|bersenang-senang|jima['’]|\bzina|\bmani\b|bunuh|perangi/i;
const rapi = t => !PEKA.test(t) && /^["'“‘(]?[A-Z]/.test(t) && /[.!?;:,]["'”’)]*$/.test(t) && !/…|\[|\?["'”’)]*$|Catatan tim|Catatan, bukan isi|Al-'Iraqi|^(Diri|Ri)wayat /.test(t) && t.split("(").length === t.split(")").length && (t.match(/["“”]/g) || []).length % 2 === 0;
const utuh = t => rapi(t) && /[.!?]["'”’)]*$/.test(t); // satu kalimat penuh, tanpa bagian yang dipotong
// longgar: untuk kitab yang kalimatnya panjang, dipakai hanya bila potongan pendek tidak cukup
export function potongan(h, longgar) {
  return h.blok.flatMap(b => !b.tr ? [] : b.bait ? [{ ar: b.bait.join(" ۞ "), tr: b.tr }] : paragraf(b.ar, b.tr, 10)).map(bersihNo)
    .filter(p => { const n = jmlKata(p.ar), t = p.tr.length; return longgar ? n >= 4 && n <= 40 && t >= 24 && t <= 260 && rapi(p.tr) : n >= 4 && n <= 22 && t >= 24 && t <= 150 && utuh(p.tr); }).map(p => ({ ar: p.ar.replace(/[،؛:]\s*$/, ""), tr: p.tr.replace(/[;:,]$/, ""), n: h.n, j: h.judul }));
}
const ambilBeda = (l, n, cocok) => { const o = []; for (const x of l) { if (o.length >= n) break; if (cocok(x, o)) o.push(x); } return o; };
function soalArti(p, semua) {
  const s = ambilBeda(kocok(semua), 3, (x, o) => x.tr !== p.tr && x.tr.length > p.tr.length * 0.5 && x.tr.length < p.tr.length * 2 && sama(x.tr, p.tr) < 0.34 && !o.some(y => sama(y.tr, x.tr) > 0.5));
  return s.length < 3 ? null : susun("Apa arti kalimat ini?", [p.tr, ...s.map(x => x.tr)], { ar: p.ar, j: `Ada di bagian "${p.j}".`, n: p.n });
}
function soalTempat(p, bg, hal) {
  if (!p.j || sama(p.tr, p.j) === 0) return null; // kalimatnya harus memang menyebut pokok bahasannya
  const s = ambilBeda([...kocok(bg.hal), ...kocok(hal.filter(h => !bg.hal.includes(h)))], 3, (x, o) => x.n !== p.n && x.judul && sama(x.judul, p.tr) === 0 && sama(x.judul, p.j) === 0 && !o.some(y => sama(y.judul, x.judul) > 0));
  return s.length < 3 ? null : susun("Kalimat ini dibahas di bagian mana?", [p.j, ...s.map(x => x.judul)], { kutip: p.tr, j: "", n: p.n });
}
function soalTeks(bg, hal, perlu, ada) {
  const o = [], pakai = new Set(ada.map(q => q.n)), sudah = new Set();
  for (const longgar of [false, true]) {
    const l = kocok(bg.hal.flatMap(h => potongan(h, longgar))), lain = l.length > 24 ? l : [...l, ...kocok(hal.filter(h => !bg.hal.includes(h))).slice(0, 14).flatMap(h => potongan(h, longgar))];
    for (const putar of [0, 1]) for (const p of l) { // putaran pertama: satu soal per halaman
      if (o.length >= perlu) return o; if ((!putar && pakai.has(p.n)) || sudah.has(p.tr)) continue;
      const q = o.length % 2 ? soalTempat(p, bg, hal) || soalArti(p, lain) : soalArti(p, lain) || soalTempat(p, bg, hal); if (q) { o.push(q); sudah.add(p.tr); pakai.add(p.n); }
    }
  }
  return o;
}
// ---------- soal tulisan tangan ----------
const soalTangan = (k, ns) => (((paket("kitab") || {}).soal || {})[k] || []).filter(q => ns.has(q[0])).map(([n, t, o, j]) => susun(t, o, { j, n }));
let _bank = null; // {kitab: [{n, q}]} soal Kuis Islami menurut halaman kitabnya
export function soalBank(k, ns) {
  const H = paket("kuis"); if (!H || !H.kuis) return [];
  if (!_bank || !Object.keys(_bank).length) { _bank = {}; // kosong = bank jawabannya belum termuat, dicoba lagi
    Object.values(H.kuis).flat(2).forEach(q => { if (q.k !== "p" && q.k !== "b") return; const m = masalahFq(q.id); ((m && m.src) || []).forEach(([kd, n]) => { const kt = KITAB_BANK[kd]; if (kt) (_bank[kt] = _bank[kt] || []).push({ n, q }); }); }); }
  const ada = new Set();
  return (_bank[k] || []).filter(x => ns.has(x.n) && !ada.has(x.q.t) && ada.add(x.q.t)).map(({ n, q }) => q.k === "b"
    ? { t: "Benar atau salah? " + q.t, p: ["Benar", "Salah"], benar: q.y ? 0 : 1, j: q.j, n } : susun(q.t, q.o, { j: q.j, n }));
}
// lima soal: sebanyak mungkin halaman ikut terwakili
export function soalBagian(k, bg, hal) {
  const ns = new Set(bg.hal.map(h => h.n)), sebar = l => { const x = kocok(l), a = [], s = new Set(); x.forEach(q => { if (!s.has(q.n)) { s.add(q.n); a.push(q); } }); return [...a, ...x.filter(q => !a.includes(q))]; };
  let o = sebar(soalTangan(k, ns)).slice(0, JML_SOAL);
  if (o.length < JML_SOAL) o = [...o, ...sebar(soalBank(k, ns)).slice(0, o.length ? JML_SOAL - o.length : 3)];
  if (o.length < JML_SOAL) o = [...o, ...soalTeks(bg, hal, JML_SOAL - o.length, o)];
  return kocok(o);
}
