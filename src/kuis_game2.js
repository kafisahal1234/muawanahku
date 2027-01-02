// v9.2 Tiga permainan tambahan (dipasang di kuis_game.js):
//  jejak = Jejak Ayat (tarik jari atau ketuk dari kata ke kata yang bersebelahan sampai menjadi ayat)
//  panen = Panen Buah (petik semua buah yang sesuai: huruf tajwid, surah, rukun, kata dalam surah)
//  simak = Simak Qari (dengarkan bacaan qari, lalu pilih ayat, surah, atau lanjutannya)
// Isi TIDAK dikarang: teks ayat mushaf Kemenag (paket harian), data surah, huruf dari Pelajaran Tajwid, rukun & sunnah dari Safinatun Najah dan Matan Abi Syuja'.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import { SURAH } from "./quran_meta.js";
import { acak, namaSurah } from "./hariini.js";
import { puji, getar } from "./kuis_dasar.js";
import { Daun, Lebah } from "./kebun.js";
import { bunyi, bacaAyat, bacaNanti, hentiAyat, ayatMain, siapkanAyat, useSuara, Gelombang, TombolAyat } from "./kuis_suara.js";
import { SURAH_TK, semuaAyat, Ruas, Kaki, jawabSoal, maju } from "./kuis_game.js";

const urut = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), acakR = (l, r) => acak(l, Math.floor(r() * 1e9));
const bersih = w => w.replace(/[\u06D6-\u06DC\u06DD\u06DE\u0615\u08D6-\u08DE\s]+/g, ""); // tanpa tanda waqaf
const polos = w => w.replace(/[^\u0621-\u064A\u0671]/g, "").replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627"), KOL = 3;

// ---------- Jejak Ayat ----------
const BARIS = [3, 3, 4, 4, 5], JANGKA = [[3, 4], [4, 5], [5, 6], [6, 8], [7, 9]];
const sebelah = (a, b) => Math.abs((a % KOL) - (b % KOL)) + Math.abs(Math.floor(a / KOL) - Math.floor(b / KOL)) === 1;
function jalur(n, petak, r) { // jalan acak tanpa menyilang
  for (let k = 0; k < 400; k++) { const j = [Math.floor(r() * petak)]; while (j.length < n) { const c = urut(0, petak - 1).filter(x => !j.includes(x) && sebelah(x, j[j.length - 1])); if (!c.length) break; j.push(c[Math.floor(r() * c.length)]); } if (j.length === n) return j; }
  return urut(0, n - 1).map(i => { const b = Math.floor(i / KOL), k = i % KOL; return b * KOL + (b % 2 ? KOL - 1 - k : k); }); // ular
}
export function buatJejak(H, tk, r) {
  const [lo, hi] = JANGKA[tk - 1], baris = BARIS[tk - 1], petak = baris * KOL, semua = semuaAyat(H, SURAH_TK[tk - 1]), out = [];
  const c = acakR(semua, r).filter(x => x.k.length >= lo && x.k.length <= hi && new Set(x.k.map(polos)).size === x.k.length && x.k.every(w => polos(w).length <= 11));
  c.forEach(x => {
    if (out.length >= 5 || out.some(y => y.t === x.t || (y.s === x.s && c.length > 25))) return;
    const j = jalur(x.k.length, petak, r), ada = new Set(x.k.map(polos)), isi = Array(petak).fill(""), lain = [];
    acakR(semua, r).some(y => { if (y.t !== x.t) y.k.forEach(w => { const p = polos(w); if (!ada.has(p) && p.length > 1 && p.length <= 9 && lain.length < petak) { ada.add(p); lain.push(w); } }); return lain.length >= petak; });
    j.forEach((p, i) => { isi[p] = x.k[i]; }); const u = acakR(lain, r); for (let i = 0; i < petak; i++) if (!isi[i]) isi[i] = u.pop() || ""; if (isi.every(Boolean)) out.push({ ...x, isi, j, baris });
  });
  return out.sort((a, b) => a.k.length - b.k.length);
}
export function Jejak({ s, segar }) {
  const q = s.q[s.i], n = s.q.length, jw = s.jw[s.i], [k, setK] = useState(jw ? q.k.length : 0), [keliru, setKeliru] = useState(0), [macet, setMacet] = useState(0), [goyang, setGoyang] = useState(-1), el = useRef(null), g = useRef(null), kini = useRef(0), w = useRef(0);
  kini.current = k; useEffect(() => () => clearTimeout(w.current), []);
  const injak = p => { // true bila kata itu benar
    const i = kini.current; if (jw || i >= q.k.length || q.j.slice(0, i).includes(p)) return false;
    if (q.j[i] === p) { kini.current = i + 1; setK(i + 1); setMacet(0); getar(8); if (i + 1 < q.k.length) bunyi("kata", i); else { jawabSoal(s, { ok: keliru <= 1, poin: keliru === 0 ? 14 : keliru === 1 ? 9 : 3 }, segar); bacaNanti(q.s, q.a); } return true; }
    setKeliru(x => x + 1); setMacet(x => x + 1); setGoyang(p); getar(20); bunyi("batal"); clearTimeout(w.current); w.current = setTimeout(() => setGoyang(-1), 420); return false;
  };
  const petak = (e, longgar) => { const b = el.current.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * KOL, y = (e.clientY - b.top) / b.height * q.baris; if (x < 0 || y < 0 || x >= KOL || y >= q.baris) return -1; const dx = Math.abs(x % 1 - 0.5), dy = Math.abs(y % 1 - 0.5); return longgar || (dx < 0.33 && dy < 0.36) ? Math.floor(y) * KOL + Math.floor(x) : -1; };
  const turun = e => { if (jw || e.button > 0) return; const p = petak(e, true); if (p < 0) return; try { el.current.setPointerCapture(e.pointerId); } catch (x) { } const lama = q.j.slice(0, kini.current).includes(p); g.current = { p, buntu: lama ? false : !injak(p) }; };
  const gerak = e => { const d = g.current; if (!d || jw) return; const p = petak(e); if (p < 0 || p === d.p) return; d.p = p; const i = kini.current; if (q.j.slice(0, i).includes(p)) { d.buntu = false; return; } if (p === q.j[i]) { d.buntu = !injak(p); return; } if (!d.buntu) d.buntu = !injak(p); };
  const lepas = () => { g.current = null; }, di = k ? q.j[k - 1] : -1, titik = p => `${(p % KOL) + 0.5},${Math.floor(p / KOL) + 0.5}`;
  return html`<${Ruas} s=${s} n=${n} /><div class="kl-soal"><h2>QS. ${namaSurah(q.s)} ayat ${q.a}</h2>
    <p class=${"gm-ayat kecil" + (jw ? " jadi" : "")} dir="rtl" aria-live="polite">${q.k.slice(0, k).map((t, i) => html`<span key=${i}>${t} </span>`)}${jw ? html`<${Daun} />` : html`<i aria-hidden="true"></i>`}</p>
    <p class="kl-cara">${jw ? "" : macet >= 2 ? "Kata berikutnya sudah ditandai." : k ? "Teruskan ke kata di sebelahnya." : "Tarik jari dari kata pertama, lalu ke kata di sebelahnya."}</p>
    <div class="gj" ref=${el} style=${`--b:${q.baris}`} onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${lepas} onPointerCancel=${lepas}>
      <svg class="gj-garis" viewBox=${`0 0 ${KOL} ${q.baris}`} preserveAspectRatio="none" aria-hidden="true"><polyline points=${q.j.slice(0, k).map(titik).join(" ")} /></svg>
      ${q.isi.map((t, p) => { const i = q.j.indexOf(p), lewat = i >= 0 && i < k; return html`<button type="button" key=${p} dir="rtl" class=${(lewat ? "lewat" : "") + (goyang === p ? " goyang" : "") + (macet >= 2 && i === k ? " bantu" : "") + (jw && !lewat ? " redup" : "")} disabled=${!!jw} aria-pressed=${lewat} onClick=${e => { if (e.detail === 0) injak(p); }}><span class=${polos(t).length > 7 ? "pj" : ""}>${t}</span></button>`; })}
      ${di >= 0 ? html`<span class="gj-lebah" style=${`transform:translate(${(di % KOL) * 100}%,${Math.floor(di / KOL) * 100}%)`}><${Lebah} mood=${jw ? "ok" : ""} s=${30} /></span>` : null}</div></div>
    ${jw ? html`<${Kaki} ok=${jw.ok} judul=${jw.ok ? puji(s.i, s.run) : "Jejaknya sudah ketemu"} poin=${jw.poin} akhir=${s.i === n - 1} onLanjut=${() => maju(s, n, segar)}>${jw.ok ? null : html`<p>Lebih dari satu kali keliru, jadi belum dihitung benar.</p>`}<div class="gm-dua"><${TombolAyat} s=${q.s} a=${q.a} /><button type="button" onClick=${() => nav.go("quranAyat", { s: q.s, a: q.a })}>Buka ayatnya</button></div></${Kaki}>` : null}`;
}

// ---------- Panen Buah ----------
const ISLAM = ["Syahadat", "Sholat", "Zakat", "Puasa Ramadhan", "Haji"], IMAN = ["Malaikat", "Kitab-kitab Allah", "Para rasul", "Hari akhir", "Takdir"];
const F_WUDHU = ["Niat", "Membasuh wajah", "Membasuh tangan sampai siku", "Mengusap sebagian kepala", "Membasuh kaki sampai mata kaki", "Tertib"], S_WUDHU = ["Membaca basmalah", "Berkumur", "Memasukkan air ke hidung", "Mengusap kedua telinga", "Menyela jari tangan dan kaki", "Mendahulukan yang kanan"];
const R_SHOLAT = ["Niat", "Takbiratul ihram", "Membaca Al-Fatihah", "Ruku'", "I'tidal", "Sujud", "Tasyahhud akhir", "Salam pertama", "Tertib"], S_SHOLAT = ["Tasyahhud awal", "Qunut Shubuh", "Doa iftitah", "Ta'awudz", "Mengucap amin", "Tasbih saat ruku'", "Salam kedua", "Surah setelah Al-Fatihah"];
const SF = n => ["kitabFasal", { k: "safinah", n }], AS = n => ["maktabahBaca", { k: "abisyuja", n, tr: 1 }], ABJAD = "ابتثجحخدذرزسشصضطظعغفقكلمنوهي", TJ = "Pelajaran Tajwid, Muqaddimah Al-Jazariyah";
// [tingkat mulai, pertanyaan, yang benar, yang lain, sumber, buka]
const KEBUN = [
  [1, "Petik yang termasuk rukun Islam", ISLAM, IMAN, "Safinatun Najah, fasal rukun Islam dan rukun iman", SF(1)], [1, "Petik yang termasuk rukun iman", IMAN, ISLAM, "Safinatun Najah, fasal rukun iman dan rukun Islam", SF(2)],
  [2, "Petik fardhu wudhu", F_WUDHU, S_WUDHU, "Al-Ghayah wat Taqrib, fardhu dan sunnah wudhu", SF(6)], [2, "Petik sunnah wudhu", S_WUDHU, F_WUDHU, "Al-Ghayah wat Taqrib, fardhu dan sunnah wudhu", AS(5)],
  [3, "Petik rukun sholat", R_SHOLAT, S_SHOLAT, "Al-Ghayah wat Taqrib, rukun dan sunnah sholat", SF(24)], [3, "Petik sunnah sholat", S_SHOLAT, R_SHOLAT, "Al-Ghayah wat Taqrib, rukun dan sunnah sholat", AS(18)],
];
const HURUF = [[1, "Petik huruf qalqalah", "قطبجد", "sifat"], [2, "Petik huruf tenggorokan (halq)", "ءهعحغخ", "makhraj"], [2, "Petik huruf dua bibir", "فبمو", "makhraj"], [3, "Petik huruf tebal (isti'la)", "خصضغطقظ", "sifat"], [4, "Petik huruf idgham bighunnah", "ينمو", "nun"], [4, "Petik huruf hams (napas mengalir)", "فحثهشخصسكت", "sifat"], [5, "Petik huruf ikhfa' haqiqi", "تثجدذزسشصضطظفقك", "nun"], [5, "Petik huruf syamsiyah", "طثصرتضذندسظزشل", "alif-lam"]];
export function buatPanen(H, tk, r) {
  const jadi = (t, y, no, s, buka, x = {}) => { const m = Math.min(y.length, 3 + Math.floor(r() * 3)), a = acakR(y, r).slice(0, m), b = acakR(no, r).slice(0, 9 - m); return a.length + b.length === 9 ? { t, buah: acakR([...a.map(v => ({ v, ok: 1 })), ...b.map(v => ({ v, ok: 0 }))], r), s, buka, ...x } : null; };
  const boleh = l => { const c = l.filter(x => x[0] <= tk), d = c.filter(x => x[0] >= tk - 1); return acakR(d.length ? d : c, r); }, juz30 = urut(78, 114), MUSHAF = "Mushaf Al-Qur'an Standar Indonesia (Kemenag RI)";
  const kebun = () => { const [, t, y, no, s, b] = boleh(KEBUN)[0]; return jadi(t, y, no, s, b); };
  const huruf = () => { const [, t, h, bab] = boleh(HURUF)[0], y = [...h], no = [...(ABJAD.replace("ا", "ء"))].filter(c => !y.includes(c)); return jadi(t, y, no, TJ, ["tajwidBab", { id: bab }], { ar: 1 }); };
  const kata = () => { const s = acakR(tk === 1 ? [1, 112, 113, 114, 108] : tk < 4 ? [1, ...urut(103, 111)] : urut(87, 102), r)[0], isi = new Map(), luar = new Map(), semua = new Set(semuaAyat(H, [s]).flatMap(x => x.k.map(polos))); semuaAyat(H, [s]).forEach(x => x.k.forEach(w => { const p = polos(w); if (p.length > 2 && p.length <= 9 && !/لله$/.test(p)) isi.set(p, bersih(w)); })); acakR(semuaAyat(H, SURAH_TK[tk - 1].filter(v => v !== s)), r).slice(0, 14).forEach(x => x.k.forEach(w => { const p = polos(w); if (p.length > 2 && p.length <= 9 && !/لله$/.test(p) && !semua.has(p)) luar.set(p, bersih(w)); })); return jadi(`Petik kata yang ada dalam Surah ${namaSurah(s)}`, [...isi.values()], [...luar.values()], MUSHAF, ["quranAyat", { s, a: 1 }], { ar: 1, kt: 1 }); };
  const surah = () => { const v = Math.floor(r() * 3), nm = l => l.map(namaSurah); if (tk < 3 || v === 0) return jadi("Petik surah di Juz 30", nm(juz30), nm([2, 3, 12, 14, 18, 19, 24, 31, 36, 44, 47, 55, 56, 62, 67, 71, 73, 76]), MUSHAF, ["quran", {}]); if (v === 1) { const c = [...urut(47, 114)].filter(s => SURAH[s - 1][0].length < 14); return jadi("Petik surah Madaniyah", nm(c.filter(s => SURAH[s - 1][4] === "Madaniyah")), nm(c.filter(s => SURAH[s - 1][4] === "Makkiyah")), MUSHAF, ["quran", {}]); } return jadi("Petik surah yang ayatnya kurang dari 8", nm(juz30.concat(1).filter(s => SURAH[s - 1][3] < 8)), nm(juz30.filter(s => SURAH[s - 1][3] >= 8)), MUSHAF, ["quran", {}]); };
  return acakR([kebun, huruf, kata, surah], r).map(f => { for (let i = 0; i < 30; i++) { const q = f(); if (q) return q; } return null; }).filter(Boolean);
}
export function Panen({ s, segar }) {
  const q = s.q[s.i], n = s.q.length, jw = s.jw[s.i], jml = q.buah.filter(b => b.ok).length, [petik, setPetik] = useState(jw ? q.buah.map((b, i) => (b.ok ? i : -1)).filter(i => i >= 0) : []), [salah, setSalah] = useState([]), w = useRef(0), sisa = jml - petik.length;
  useEffect(() => () => clearTimeout(w.current), []);
  const ketuk = i => { if (jw || petik.includes(i) || salah.includes(i) || !sisa) return;
    if (q.buah[i].ok) { const p = [...petik, i]; setPetik(p); getar(10); bunyi("petik", p.length); if (p.length === jml) { const x = salah.length; w.current = setTimeout(() => jawabSoal(s, { ok: x <= 1, poin: x === 0 ? 12 : x === 1 ? 8 : 3 }, segar), 650); } }
    else { setSalah([...salah, i]); getar(20); bunyi("salah"); } };
  return html`<${Ruas} s=${s} n=${n} /><div class="kl-soal"><div class="gm-tb"><h2>${q.t}</h2><span>${petik.length} dari ${jml}</span></div>
    <div class=${"pn" + (q.ar ? " ar" : "") + (q.kt ? " kt" : "")}><svg class="pn-pohon" viewBox="0 0 330 330" preserveAspectRatio="none" aria-hidden="true"><path d="M148 330c8-40 6-70 4-110h26c-2 40-4 70 6 110z" fill="#8A5A34" /><path d="M165 4c46-6 78 14 92 40 40 2 66 34 60 72 16 30 10 70-20 88-8 38-46 58-84 48-28 20-68 20-96 0-38 10-76-10-84-48-30-18-36-58-20-88-6-38 20-70 60-72 14-26 46-46 92-40z" fill="#4E9E57" /><path d="M165 22c36-4 62 12 74 34 30 2 50 24 46 54-40-26-200-26-240 0-4-30 16-52 46-54 12-22 38-38 74-34z" fill="#6DBB68" /></svg>
      ${q.buah.map((b, i) => html`<button type="button" key=${i} class=${"b" + (i % 4) + (q.kt && polos(b.v).length > 4 ? " pj" : "") + (petik.includes(i) ? " petik" : "") + (salah.includes(i) ? " salah" : "")} style=${`--i:${i}`} disabled=${!!jw || petik.includes(i) || salah.includes(i)} onClick=${() => ketuk(i)}><span dir=${q.ar ? "rtl" : null}>${b.v}</span></button>`)}</div>
    <div class="pn-keranjang" role="status"><svg viewBox="0 0 120 54" aria-hidden="true">${petik.map((_, i) => html`<circle key=${i} class="pn-isi" cx=${30 + (i % 5) * 15} cy=${15 - Math.floor(i / 5) * 9} r="9" fill=${["#E4572E", "#F0B429", "#C2417F", "#E58B1E"][i % 4]} />`)}<path d="M8 18h104l-11 32a6 6 0 0 1-6 4H25a6 6 0 0 1-6-4z" fill="#C98A3C" /><path d="M8 18h104l-2.5 8h-99z" fill="#E0A95B" /><path d="M36 27l5 26M60 27v26M84 27l-5 26M17 38h86" stroke="#A56C28" stroke-width="2.5" fill="none" /></svg><p>${jw ? "Semua buahnya sudah dipetik." : sisa === jml ? `Ada ${jml} buah yang sesuai.` : sisa ? `Tinggal ${sisa} lagi.` : "Semua sudah dipetik."}</p></div></div>
    ${jw ? html`<${Kaki} ok=${jw.ok} judul=${jw.ok ? puji(s.i, s.run) : "Panennya selesai"} poin=${jw.poin} akhir=${s.i === n - 1} onLanjut=${() => maju(s, n, segar)}>${jw.ok ? null : html`<p>Lebih dari satu buah keliru, jadi belum dihitung benar.</p>`}<small>${q.s}</small><div class="gm-dua"><button type="button" onClick=${() => nav.go(q.buka[0], q.buka[1])}>Pelajari</button></div></${Kaki}>` : null}`;
}

// ---------- Simak Qari ----------
const MACAM = [["ayat", "ayat", "surah"], ["surah", "ayat", "surah"], ["surah", "lanjut", "ayat"], ["lanjut", "surah", "lanjut"], ["lanjut", "lanjut", "surah"]];
export function buatSimak(H, tk, r) {
  const set = SURAH_TK[tk - 1], semua = semuaAyat(H, [1, ...urut(78, 114)]), jml = {}; semua.forEach(x => { jml[x.t] = (jml[x.t] || 0) + 1; });
  const c = acakR(semua.filter(x => set.includes(x.s) && jml[x.t] === 1 && x.k.length >= 2 && x.k.length <= 14 && !(x.s === 1 && x.a === 1)), r), out = [];
  for (const x of c) {
    if (out.length >= 5) break; if (out.some(y => y.s === x.s)) continue; const jn = MACAM[tk - 1][out.length % 3]; let opsi = null;
    if (jn === "surah") { const l = acakR(set.filter(v => v !== x.s), r).slice(0, 3); opsi = [{ v: x.s, t: namaSurah(x.s), ok: 1 }, ...l.map(v => ({ v, t: namaSurah(v) }))]; }
    else {
      const b = jn === "ayat" ? x : semua.find(y => y.s === x.s && y.a === x.a + 1); if (!b || b.k.length > 9) continue; const pakai = new Set([b.t, x.t]);
      const dekat = acakR(semua.filter(y => set.includes(y.s) && y.k.length <= 9 && Math.abs(y.k.length - b.k.length) <= 3), r).sort((p, q) => (jn === "lanjut" ? (q.s === x.s) - (p.s === x.s) : 0)), l = []; dekat.forEach(y => { if (l.length < 3 && !pakai.has(y.t)) { pakai.add(y.t); l.push(y); } });
      if (l.length < 3) continue; opsi = [{ v: b.t, ar: b.t, ok: 1 }, ...l.map(y => ({ v: y.t, ar: y.t }))];
    }
    out.push({ s: x.s, a: x.a, t: x.t, jn, opsi: acakR(opsi, r) });
  }
  return out;
}
const TANYA = { ayat: "Ayat mana yang dibaca?", surah: "Ayat ini dari surah apa?", lanjut: "Apa ayat sesudahnya?" };
export function Simak({ s, segar }) {
  const q = s.q[s.i], n = s.q.length, jw = s.jw[s.i], suara = useSuara(), [sudah, setSudah] = useState(!!jw), [muat, setMuat] = useState(false), [gagal, setGagal] = useState(false), main = ayatMain() === `${q.s}:${q.a}`, hidup = useRef(true);
  const putar = async () => { setGagal(false); if (main) { hentiAyat(); return; } setMuat(true); const h = await bacaAyat(q.s, q.a); if (!hidup.current) return; setMuat(false); if (h === "main") setSudah(true); else if (h === "gagal") setGagal(true); };
  useEffect(() => { hidup.current = true; const p = s.q[s.i + 1]; if (p) siapkanAyat(p.s, p.a); const w = s.i && !jw && suara.on ? setTimeout(putar, 450) : 0; return () => { hidup.current = false; clearTimeout(w); }; }, []);
  const jawab = o => { hentiAyat(); jawabSoal(s, { ok: !!o.ok, v: o.v, poin: o.ok ? 12 : 0 }, segar); };
  return html`<${Ruas} s=${s} n=${n} /><div class="kl-soal"><h2>${TANYA[q.jn]}</h2>
    <button type="button" class=${"sm-putar" + (main ? " main" : "") + (muat ? " muat" : "")} aria-label=${main ? "Hentikan bacaan" : sudah ? "Dengarkan lagi" : "Dengarkan ayat"} onClick=${putar}><i aria-hidden="true"></i><i aria-hidden="true"></i><span>${main ? html`<${Gelombang} />` : html`<${Icon} n="volume" s=${44} w=${2} />`}</span></button>
    <p class="kl-cara sm-ket" role="status">${gagal ? "Suaranya belum bisa diputar. Periksa sinyal, lalu ketuk lagi." : muat ? "Menyiapkan bacaan qari." : main ? "Simak baik-baik." : sudah ? "Boleh didengarkan lagi." : "Ketuk untuk mendengar bacaan qari."}</p>
    <div class=${"kl-ops" + (q.jn === "surah" ? " gm-empat" : "") + (sudah ? "" : " tunggu")}>${q.opsi.map(o => html`<button type="button" key=${o.v} class=${"kl-op" + (o.ar ? " arab" : "") + (!jw ? "" : o.ok ? " benar" : o.v === jw.v ? " salah" : " redup")} disabled=${!!jw || !sudah} onClick=${() => jawab(o)}><span dir=${o.ar ? "rtl" : null}>${o.t || o.ar}</span>${jw && jw.ok && o.ok ? html`<${Daun} />` : null}</button>`)}</div></div>
    ${jw ? html`<${Kaki} ok=${jw.ok} judul=${jw.ok ? puji(s.i, s.run) : "Belum tepat"} poin=${jw.poin} akhir=${s.i === n - 1} onLanjut=${() => maju(s, n, segar)}><p>QS. ${namaSurah(q.s)} ayat ${q.a}</p><div class="gm-dua"><${TombolAyat} s=${q.s} a=${q.jn === "lanjut" ? q.a + 1 : q.a} label=${q.jn === "lanjut" ? "Dengarkan lanjutannya" : "Dengarkan"} /><button type="button" onClick=${() => nav.go("quranAyat", { s: q.s, a: q.a })}>Buka ayatnya</button></div></${Kaki}>` : null}`;
}
