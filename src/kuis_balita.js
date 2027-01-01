// v9.47 Main bergambar: permainan untuk adik yang belum bisa membaca (pilihan Anak dan Semua). Gambar besar, sedikit tulisan, tidak bisa kalah:
// jawaban yang belum tepat cukup bergoyang lalu boleh dicoba lagi. Suara orang = rekaman; nama huruf hijaiyah tidak dibacakan; bacaan ayat memakai suara qari. Isinya tinggal tiga: huruf kembar, hewan di Al-Qur'an, dengar surah (1 Jan 2027).
import { IsiTulis } from "./tulis_huruf.js";
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { rng, acak } from "./hariini.js";
import { Gb, useKuis } from "./kuis_rupa.js";
import { pasangHuruf } from "./quran.js";
import { HURUF } from "./buku_peta.js";
import { SURAH } from "./quran_meta.js";
import { bunyi, bicara, sorak, izinAyat, bacaAyat, hentiAyat, ayatMain, ayatTuntas, useSuara } from "./kuis_suara.js";
import { catatMain, catatMisi, klaimMisi, getar, Panggung } from "./kuis_dasar.js";
import { Kelopak } from "./kebun.js";

// hewan yang disebut dalam Al-Qur'an (terjemah Kemenag 2019)
const HEWAN = [["gajah", "gajah", 105, 1], ["lebah", "lebah", 16, 68], ["semut", "semut", 27, 18], ["labalaba", "laba-laba", 29, 41], ["sapi", "sapi", 2, 67], ["unta", "unta", 88, 17], ["burung", "burung", 67, 19], ["kuda", "kuda", 100, 1], ["ikan", "ikan", 37, 142], ["serigala", "serigala", 12, 13], ["katak", "katak", 7, 133], ["ular", "ular", 20, 20]];
export const KEMBAR = ["masjid", "bulan", "matahari", "lebah", "ikan", "kucing", "apel", "anggur", "balon", "unta", "perahu", "ayam"];
const SURAT = [1, 112, 113, 114, 108, 103, 110, 105];
const LAIN = [["ب", "ت", "ث"], ["ج", "ح", "خ"], ["د", "ذ"], ["ر", "ز"], ["س", "ش"], ["ص", "ض"], ["ط", "ظ"], ["ع", "غ"], ["ف", "ق"]]; // huruf yang mirip baru dipasangkan di soal akhir
const GAMES = [
  { id: "huruf", n: "Huruf kembar", w: "#2F7FC1", ajak: "Cari huruf yang sama." },
  { id: "hewan", n: "Hewan di Al-Qur'an", w: "#7A5BC0", ajak: "Cari hewannya." },
  { id: "dengar", n: "Dengar surah", w: "#0E6B5D", ajak: "Pilih surah, lalu dengarkan." }];
export const HURUF_AR = [...new Set(HURUF.map(h => h.ar))].filter(x => x.length === 1);
export const mirip = a => (LAIN.find(x => x.includes(a)) || []).filter(x => x !== a);

function susun(g, seed) {
  const r = rng(seed), ak = l => acak(l, Math.floor(r() * 1e9)), ambil = (l, n) => ak(l).slice(0, n);
  if (g === "huruf") return ambil(HURUF_AR, 5).map((a, i) => { const m = i >= 3 ? mirip(a) : [], sisa = ak(HURUF_AR.filter(x => x !== a && !mirip(a).includes(x))); return { a, op: ak([a, ...m, ...sisa].slice(0, i < 2 ? 3 : 4)) }; });
  if (g === "hewan") return ambil(HEWAN, 5).map((h, i) => ({ h, op: ak([h, ...ak(HEWAN.filter(x => x !== h)).slice(0, i < 2 ? 1 : 3)]) }));
  return [];
}
const teksAjak = (g, s) => (g === "hewan" ? `Mana ${s.h[1]}?` : (GAMES.find(x => x.id === g) || {}).ajak);
const surahN = s => SURAH[s - 1][0];

export function KuisBalita({ g }) {
  useApp(); pasangHuruf(); const { H, err } = useKuis();
  const x = GAMES.find(k => k.id === g);
  if (!H) return html`<div class="kl qz qb" style="--kw:#2F7FC1"><${Panggung} lagu="adik" judul=${x ? x.n : "Main bergambar"} /><div class="wrap qz-isi">${err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`;
  return x ? html`<${Main} g=${x} key=${g} />` : html`<${Rak} />`;
}
const contoh = { huruf: html`<i class="qb-h">ب</i><i class="qb-h">ب</i>` };
function Rak() {
  useEffect(() => { const w = setTimeout(() => bicara("Mau main apa?"), 500); return () => clearTimeout(w); }, []);
  const G2 = { hewan: ["gajah"], dengar: ["masjid"] };
  return html`<div class="kl qz qb" style="--kw:#2F7FC1"><${Panggung} lagu="adik" judul="Main bergambar"><p class="qb-ajak">Mau main apa?</p></${Panggung}>
    <div class="wrap qz-isi"><div class="qb-rak">${GAMES.map(x => html`<button type="button" key=${x.id} class=${"g-" + x.id} style=${`--kw:${x.w}`} onClick=${() => { bunyi("pilih"); nav.go("kuisBalita", { g: x.id }); }}><span class="qb-c">${contoh[x.id] || G2[x.id].map((n, i) => html`<${Gb} key=${i} n=${n} />`)}</span><b>${x.n}</b></button>`)}</div>
      <p class="qz-ket">Gambar besar dan dibacakan, untuk adik yang belum bisa membaca. Gambar: Noto Emoji (Apache-2.0).</p></div></div>`;
}
const Ulangi = ({ t }) => html`<button type="button" class="qb-ulang" aria-label=${"Bacakan lagi: " + t} onClick=${() => bicara(t)}><${Icon} n="volume" s=${28} w=${2.2} /></button>`;

function Main({ g }) {
  const [s, setS] = useState(() => ({ q: susun(g.id, Date.now() & 0x7fffffff), i: 0 })), [ok, setOk] = useState(false), [salah, setSalah] = useState([]), [tamat, setTamat] = useState(null), jd = useRef(0);
  const q = s.q[s.i], ajak = q ? teksAjak(g.id, q) : g.ajak;
  useEffect(() => { if (tamat || g.id === "dengar") return; const w = setTimeout(() => bicara(ajak), s.i ? 250 : 600); return () => clearTimeout(w); }, [s, !!tamat]);
  useEffect(() => () => clearTimeout(jd.current), []);
  const benar = (kata, lama = 1700) => { if (ok) return; setOk(true); getar(14); bunyi("benar", Math.min(5, s.i + 1)); if (!(kata && bicara(kata))) sorak("benar", 0.15); jd.current = setTimeout(maju, lama); };
  const maju = () => { clearTimeout(jd.current); setOk(false); setSalah([]); if (s.i < s.q.length - 1) { setS({ ...s, i: s.i + 1 }); return; } const naik = catatMain(10); catatMisi("g"); klaimMisi(); bunyi("lulus", 3); setTimeout(() => sorak(naik ? "naik" : "menang"), 900); setTamat({ naik }); };
  const coba = i => { if (ok || salah.includes(i)) return; setSalah([...salah, i]); getar(18); bunyi("salah"); };
  const lagi = () => { setTamat(null); setS({ q: susun(g.id, Date.now() & 0x7fffffff), i: 0 }); };
  if (g.id === "dengar") return html`<${Dengar} g=${g} />`;
  if (tamat) return html`<div class="kl qz qb" style=${`--kw:${g.w}`}><${Panggung} lagu="adik" judul=${g.n} kelas="hebat"><${Kelopak} /><div class="qb-hebat"><${Gb} n="bintang" /><h2>MasyaAllah, hebat!</h2><p>+10 poin</p></div></${Panggung}><div class="wrap qz-isi qb-akhir"><button type="button" class="kl-lanjut" onClick=${lagi}><${Icon} n="repeat" s=${24} w=${2.4} />Main lagi</button><button type="button" class="kl-kedua" onClick=${() => nav.back()}>Pilih permainan lain</button></div></div>`;
  const Isi = { huruf: IsiHuruf, hewan: IsiHewan }[g.id];
  return html`<div class="kl qz qb" style=${`--kw:${g.w}`}><${Panggung} lagu="adik" judul=${g.n} ruas=${s.q.map((_, i) => (i < s.i || (i === s.i && ok) ? "ok" : i === s.i ? "kini" : ""))} label=${`${s.i + 1} dari ${s.q.length}`}><div class="qb-tanya"><h2>${ajak}</h2><${Ulangi} t=${ajak} /></div></${Panggung}>
    <div class="wrap qz-isi" key=${s.i}><${Isi} q=${q} ok=${ok} salah=${salah} benar=${benar} coba=${coba} /></div>${ok ? html`<${Kelopak} />` : null}</div>`;
}
const kls = (ok, betul, kena) => (ok ? (betul ? " benar" : " redup") : kena ? " kena" : "");
export const IsiHuruf = ({ q, ok, salah, benar, coba }) => html`<div class="qb-besar qb-h" dir="rtl" aria-hidden="true">${q.a}</div><div class="qb-op" data-n=${q.op.length}>${q.op.map(a => html`<button type="button" key=${a} class=${"qb-h" + kls(ok, a === q.a, salah.includes(a))} aria-label=${"Huruf " + a} onClick=${() => (a === q.a ? benar() : coba(a))}>${a}</button>`)}</div>`;
export const IsiHewan = ({ q, ok, salah, benar, coba }) => html`<div class="qb-op g" data-n=${q.op.length}>${q.op.map(h => html`<button type="button" key=${h[0]} class=${kls(ok, h === q.h, salah.includes(h[0])).trim()} aria-label=${h[1]} onClick=${() => (h === q.h ? benar("", 3600) : coba(h[0]))}><${Gb} n=${h[0]} /></button>`)}</div>
  ${ok ? html`<p class="qb-kabar"><b>${q.h[1][0].toUpperCase() + q.h[1].slice(1)}</b> disebut dalam Surah ${surahN(q.h[2])} ayat ${q.h[3]}</p>` : null}`;
export { IsiTulis };
// surah pendek dibacakan qari ayat demi ayat; ayat yang dibaca diperbesar
function Dengar({ g }) {
  useSuara(); const { H } = useKuis(), [s, setS] = useState(0), [a, setA] = useState(0), [jalan, setJalan] = useState(false), [gagal, setGagal] = useState(false), kini = ayatMain(), lalu = useRef(""), ini = useRef({});
  const ayat = s ? H.pendek[s] || [] : []; ini.current = { s, a, jalan, n: ayat.length };
  const putar = async (x, i) => { setGagal(false); setA(i); setJalan(true); if (await bacaAyat(x, i + 1) === "gagal") { setGagal(true); setJalan(false); } };
  useEffect(() => { const c = ini.current, dulu = lalu.current; lalu.current = kini; if (!dulu || kini || !c.jalan || dulu !== `${c.s}:${c.a + 1}` || ayatTuntas() !== dulu) return; if (c.a < c.n - 1) putar(c.s, c.a + 1); else { setJalan(false); catatMain(5); bunyi("lulus", 2); bicara("Alhamdulillah, selesai.", false, 0.6); } }, [kini]);
  useEffect(() => () => hentiAyat(), []);
  const pilih = x => { izinAyat(); setS(x); putar(x, 0); };
  if (!s) return html`<div class="kl qz qb" style=${`--kw:${g.w}`}><${Panggung} lagu="adik" judul=${g.n}><div class="qb-tanya"><h2>${g.ajak}</h2><${Ulangi} t=${g.ajak} /></div></${Panggung}><div class="wrap qz-isi"><div class="qb-surah">${SURAT.filter(n => H.pendek[n]).map(n => html`<button type="button" key=${n} onClick=${() => pilih(n)}><i><${Icon} n="play" s=${22} /></i><b>${surahN(n)}</b><small>${H.pendek[n].length} ayat</small></button>`)}</div></div></div>`;
  return html`<div class="kl qz qb" style=${`--kw:${g.w}`}><${Panggung} lagu="adik" judul=${surahN(s)} onBack=${() => { setJalan(false); hentiAyat(); setS(0); }} ruas=${ayat.map((_, i) => (i < a ? "ok" : i === a ? "kini" : ""))} label=${`Ayat ${a + 1} dari ${ayat.length}`}><p class="qb-ayat" dir="rtl" key=${a}>${ayat[a]}</p></${Panggung}>
    <div class="wrap qz-isi qb-putar"><button type="button" aria-label="Ayat sebelumnya" disabled=${!a} onClick=${() => putar(s, a - 1)}><${Icon} n="left" s=${28} w=${2.6} /></button><button type="button" class="besar" aria-label=${jalan ? "Berhenti" : "Dengarkan"} onClick=${() => { if (jalan) { setJalan(false); hentiAyat(); } else putar(s, a); }}><${Icon} n=${jalan ? "pause" : "play"} s=${40} /></button><button type="button" aria-label="Ayat berikutnya" disabled=${a >= ayat.length - 1} onClick=${() => putar(s, a + 1)}><${Icon} n="right" s=${28} w=${2.6} /></button></div>
    <p class="qb-kabar">${gagal ? "Suara qari perlu sinyal. Coba lagi saat internet tersambung." : `Ayat ${a + 1} dari ${ayat.length}. Ikuti bacaannya.`}</p></div>`;
}
