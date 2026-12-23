// memuat bank soal + mesin pemahaman pertanyaan (paham.js) di luar aplikasi: judul video/artikel → soal yang paling cocok
globalThis.__ASETV__ = "x"; globalThis.__PAKET__ = {}; globalThis.window = globalThis;
globalThis.document = { hidden: true, addEventListener() { }, documentElement: { classList: { add() { }, remove() { } } } };
globalThis.localStorage = { getItem() { return null; }, setItem() { } };
const R = "../../src/";
await import(R + "paket_kitab.js"); const K = await import(R + "paket.js"), F = await import(R + "fiqih_peta.js"), p = K.paket("kitab"); if (p && p.bank) F.pasangBank(p.bank);
export const MASALAH = F.MASALAH, T = await import(R + "tanya_kitab.js");
// nama penceramah, nama acara, dan tanggal di judul bukan bagian dari perkaranya
export const EKOR = /\b(buya yahya( menjawab)?|al-?bahjah( tv)?|ustadz?(ah)? [\w.']+( [\w.']+)?|ust\.? [\w.']+( [\w.']+)?|gus [\w']+( [\w']+)?|kh\.? [\w.']+( [\w.']+)?|kyai [\w']+|habib [\w']+( [\w']+)?|syaikh [\w']+( [\w']+)?|adi hidayat|abdul somad|\buas\b|\buah\b|khalid basalamah|quraish shihab|gus baha'?|nu online|tanya jawab|kajian (islam|fiqih|kitab)?|ceramah (singkat|agama)?|part ?\d+|eps?(isode)?\.? ?\d+|\d{1,2} \w+ (20|14)\d\d( [mh])?|konsultasi syariah|menjawab|fiqih (wanita|muslimah|nisa|sehari-hari)|official)\b/gi;
export const inti = j => { const b = j.replace(/[“”"«»]/g, "").replace(/#\S+/g, " ").split(/\s*(?:\||–|—| - |:|\/\/|⁉️|‼️)\s*/).map(x => x.replace(EKOR, " ").replace(/[^\p{L}\p{N}' ?,.-]/gu, " ").replace(/\s+/g, " ").trim()).filter(x => x.length > 5); return b.length ? b : [j.replace(EKOR, " ")]; };
export function cocokBank(j) {
  const l = inti(j); let y = null;
  for (const t of [...new Set([...l, l.join(" ")])].slice(0, 5)) { const x = T.cariTanya(t, 1)[0]; if (x) { const n = x.s * (x.kurang && x.kurang.length ? 1 - 0.12 * x.kurang.length : 1) * (t === l.join(" ") ? 1 : 0.96); if (!y || n > y.n) y = { id: x.m.id, n, c: x.c, p: x.p, t: x.t, s: x.s, tegas: !!T.cocokTegas(x), kurang: x.kurang || [], beda: x.beda, m: x.m }; } }
  return y;
}
// Lebih ketat daripada pencocokan pertanyaan: judul orang lain tidak dibetulkan ejaannya, dan perkaranya harus benar-benar sama.
// Tiap ungkapan soal (judul + padanan) harus seluruhnya disebut di judul itu, dan judulnya memang tentang hal itu (bukan sekadar menyebut).
const P = await import(R + "paham.js"), BIASA = new Set("islam muslim allah nabi rasulullah hukum cara tata benar arti penjelasan dalil lengkap beserta menurut apa bagaimana umat agama hadits ayat tafsir surat surah ahkam kitab ngaji belajar tanya jawaban hari orang boleh sah wajib sunnah haram halal syarat rukun macam jenis keutamaan bacaan niat waktu doa manusia hamba ulama syekh kapan siapa".split(" "));
const pokok = t => P.maknaTeks(t).filter(x => !x.r).map(x => x.k);
let _ix = null; function indeks() { if (_ix) return _ix; const df = new Map(), l = MASALAH.flatMap(m => [m.t, ...(m.alias || [])].map((f, i) => ({ m, f, i, k: new Set(pokok(f)) }))).filter(x => x.k.size); l.forEach(x => x.k.forEach(k => df.set(k, (df.get(k) || new Set()).add(x.m.id)))); return (_ix = { l, b: k => (BIASA.has(k) ? 0.35 : 1) * (df.has(k) ? 0.5 + Math.min(1, 2 / df.get(k).size) : 1) }); }
export function cocokJudul(j) {
  const { l, b } = indeks(), s = inti(j); let y = null;
  for (const t of new Set([...s, s.join(" ")])) {
    const kt = new Set(pokok(t)); if (!kt.size) continue; const tot = [...kt].reduce((a, k) => a + b(k), 0);
    for (const x of l) {
      const h = [...x.k].filter(k => kt.has(k)); if (!h.length) continue;
      const bf = [...x.k].reduce((a, k) => a + b(k), 0), bh = h.reduce((a, k) => a + b(k), 0), c = bh / bf, d = bh / tot, isi = h.filter(k => !BIASA.has(k)).length;
      if (c < (x.i ? 0.99 : 0.8) || d < 0.5 || !isi) continue;
      const n = (2 * c * d) / (c + d) + 0.08 * Math.min(3, isi) + (x.i ? 0 : 0.03); if (!y || n > y.n) y = { id: x.m.id, n, c, d, isi, h, f: x.f, m: x.m };
    }
  }
  return y;
}
// video/artikel yang membahas satu kitab di Maktabah (ngaji kitab)
export const KITAB_JUDUL = { safinah: /safinah|safinatun? ?najah|safinatunnaja/i, kasyifah: /kasyifa(tus|h)/i, abisyuja: /ab[iu] syuja|taqrib\b|matan taqrib/i, fathulqarib: /fath?h?ul q[ao]rib/i, bulugh: /bulugh?h?ul mar[ao]m/i, riyadh: /riyadh?us sh?h?o?a?lihin|riyadus/i, arbain: /arba'?in (an-?)?nawawi/i, talim: /ta'?limul? ?muta'?allim/i, tibyan: /at-? ?tibyan|\btibyan\b/i, ihya: /ihya'?/i, jalalain: /jalalain/i, jazariyah: /jazariyy?ah|al-? ?jazari/i };
export const kitabJudul = j => Object.keys(KITAB_JUDUL).find(k => KITAB_JUDUL[k].test(j)) || "";
