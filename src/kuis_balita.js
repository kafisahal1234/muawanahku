// v9.47 Main bergambar: permainan untuk adik yang belum bisa membaca (pilihan Anak dan Semua). Gambar besar, sedikit tulisan, tidak bisa kalah:
// jawaban yang belum tepat cukup bergoyang lalu boleh dicoba lagi. Suara orang = rekaman; nama huruf hijaiyah tidak dibacakan; bacaan ayat memakai suara qari. v9.50: pecah balon, yang beda, lanjutkan pola.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { rng, acak } from "./hariini.js";
import { Gb, Bangun, useKuis, WARNA } from "./kuis_rupa.js";
import { pasangHuruf } from "./quran.js";
import { HURUF } from "./buku_peta.js";
import { SURAH } from "./quran_meta.js";
import { bunyi, bicara, sorak, izinAyat, bacaAyat, hentiAyat, ayatMain, ayatTuntas, useSuara } from "./kuis_suara.js";
import { catatMain, catatMisi, klaimMisi, getar, Panggung } from "./kuis_dasar.js";
import { Kelopak } from "./kebun.js";

// hewan yang disebut dalam Al-Qur'an (terjemah Kemenag 2019)
const HEWAN = [["gajah", "gajah", 105, 1], ["lebah", "lebah", 16, 68], ["semut", "semut", 27, 18], ["labalaba", "laba-laba", 29, 41], ["sapi", "sapi", 2, 67], ["unta", "unta", 88, 17], ["burung", "burung", 67, 19], ["kuda", "kuda", 100, 1], ["ikan", "ikan", 37, 142], ["serigala", "serigala", 12, 13], ["katak", "katak", 7, 133], ["ular", "ular", 20, 20]];
export const BUAH = [["apel", "apel"], ["pisang", "pisang"], ["jeruk", "jeruk"], ["stroberi", "stroberi"], ["semangka", "semangka"], ["bintang", "bintang"], ["balon", "balon"], ["ikan", "ikan"]];
export const BAYANG = ["gajah", "unta", "sapi", "kucing", "kelinci", "katak", "ular", "masjid", "bulan", "payung", "bus", "perahu", "apel", "pisang", "anggur", "ayam", "ikan", "burung"];
export const KEMBAR = ["masjid", "bulan", "matahari", "lebah", "ikan", "kucing", "apel", "anggur", "balon", "unta", "perahu", "ayam"];
const SURAT = [1, 112, 113, 114, 108, 103, 110, 105];
const LAIN = [["ب", "ت", "ث"], ["ج", "ح", "خ"], ["د", "ذ"], ["ر", "ز"], ["س", "ش"], ["ص", "ض"], ["ط", "ظ"], ["ع", "غ"], ["ف", "ق"]]; // huruf yang mirip baru dipasangkan di soal akhir
export const WB = ["merah", "kuning", "biru", "hijau", "jingga", "ungu", "merah muda", "cokelat"], BP = ["lingkaran", "segitiga", "persegi", "bintang", "hati", "belah ketupat"];
export const SERUPA = [["kucing", "singa"], ["apel", "stroberi"], ["pisang", "semangka"], ["ikan", "burung"], ["bulan", "bintang"], ["balon", "payung"], ["bus", "perahu"], ["kelinci", "ayam"], ["matahari", "bulan"], ["mobil", "sepeda"], ["buku", "pensil"], ["kupu", "lebah"]];
const GAMES = [
  { id: "balon", n: "Pecah balon", w: "#D9468A", ajak: "Pecahkan balon!" },
  { id: "huruf", n: "Huruf kembar", w: "#2F7FC1", ajak: "Cari huruf yang sama." },
  { id: "tulis", n: "Tulis huruf", w: "#C2542B", ajak: "Ikuti hurufnya dengan jari." },
  { id: "hitung", n: "Ayo berhitung", w: "#1E8A6B", ajak: "Ada berapa?" },
  { id: "beda", n: "Cari yang beda", w: "#C2542B", ajak: "Mana yang beda?" },
  { id: "pola", n: "Lanjutkan pola", w: "#5B4A9E", ajak: "Lanjutannya apa?" },
  { id: "hewan", n: "Hewan di Al-Qur'an", w: "#7A5BC0", ajak: "Cari hewannya." },
  { id: "bayang", n: "Cari bayangan", w: "#B5476B", ajak: "Ini bayangan apa?" },
  { id: "kembar", n: "Kartu kembar", w: "#9A6A0B", ajak: "Buka dua kartu yang sama." },
  { id: "dengar", n: "Dengar surah", w: "#0E6B5D", ajak: "Pilih surah, lalu dengarkan." }];
export const HURUF_AR = [...new Set(HURUF.map(h => h.ar))].filter(x => x.length === 1);
export const mirip = a => (LAIN.find(x => x.includes(a)) || []).filter(x => x !== a);

function susun(g, seed) {
  const r = rng(seed), ak = l => acak(l, Math.floor(r() * 1e9)), ambil = (l, n) => ak(l).slice(0, n);
  if (g === "huruf") return ambil(HURUF_AR, 5).map((a, i) => { const m = i >= 3 ? mirip(a) : [], sisa = ak(HURUF_AR.filter(x => x !== a && !mirip(a).includes(x))); return { a, op: ak([a, ...m, ...sisa].slice(0, i < 2 ? 3 : 4)) }; });
  if (g === "tulis") return ambil(HURUF_AR, 4).map(a => ({ a }));
  if (g === "hitung") return ambil(BUAH, 5).map((b, i) => { const n = 1 + Math.floor(r() * (i < 2 ? 4 : 6)) + (i > 2 ? 3 : 0); const op = new Set([n]); while (op.size < 3) { const x = n + Math.floor(r() * 5) - 2; if (x > 0) op.add(x); } return { b, n, op: [...op].sort((p, q) => p - q) }; });
  if (g === "hewan") return ambil(HEWAN, 5).map((h, i) => ({ h, op: ak([h, ...ak(HEWAN.filter(x => x !== h)).slice(0, i < 2 ? 1 : 3)]) }));
  if (g === "bayang") return ambil(BAYANG, 5).map((a, i) => ({ a, op: ak([a, ...ak(BAYANG.filter(x => x !== a)).slice(0, i < 2 ? 2 : 3)]) }));
  if (g === "balon") return ambil(WB, 5).map((w, i) => { const n = 2 + (i > 1) + (i > 3), lain = WB.filter(x => x !== w); return { w, n, b: ak([...Array.from({ length: n }, () => w), ...Array.from({ length: 4 + (i > 2 ? 2 : 0) }, () => lain[Math.floor(r() * lain.length)])]) }; });
  if (g === "beda") return ambil(SERUPA, 5).map(([a, b], i) => { const n = [3, 4, 6, 6, 9][i], k = Math.floor(r() * n), tukar = r() < 0.5; return { k, l: Array.from({ length: n }, (_, j) => ((j === k) !== tukar ? b : a)) }; });
  if (g === "pola") return [0, 1, 2, 3, 4].map(i => { const w = ambil(WB, 3), b = i % 2 ? ambil(BP, 3) : Array(3).fill(ambil(BP, 1)[0]), kod = i < 3 ? [0, 1, 0, 1, 0] : [0, 1, 2, 0, 1], jw = i < 3 ? 1 : 2; return { p: kod.map(x => [b[x], w[x]]), jw, isi: [0, 1, 2].map(x => [b[x], w[x]]), op: ak([0, 1, 2]) }; });
  if (g === "kembar") return [3, 4].map(n => ({ kartu: ak(ambil(KEMBAR, n).flatMap(x => [x, x])) }));
  return [];
}
const teksAjak = (g, s) => (g === "balon" ? `Pecahkan balon ${s.w}!` : g === "hitung" ? `Ada berapa ${s.b[1]}?` : g === "hewan" ? `Mana ${s.h[1]}?` : (GAMES.find(x => x.id === g) || {}).ajak);
const surahN = s => SURAH[s - 1][0];

export function KuisBalita({ g }) {
  useApp(); pasangHuruf(); const { H, err } = useKuis();
  const x = GAMES.find(k => k.id === g);
  if (!H) return html`<div class="kl qz qb" style="--kw:#2F7FC1"><${Panggung} lagu="adik" judul=${x ? x.n : "Main bergambar"} /><div class="wrap qz-isi">${err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`;
  return x ? html`<${Main} g=${x} key=${g} />` : html`<${Rak} />`;
}
const contoh = { balon: html`<${Balon} w="merah" /><${Balon} w="kuning" /><${Balon} w="biru" />`, pola: html`<${Bangun} b="lingkaran" w="kuning" /><${Bangun} b="bintang" w="putih" /><${Bangun} b="lingkaran" w="kuning" />`, huruf: html`<i class="qb-h">ب</i><i class="qb-h">ب</i>`, tulis: html`<i class="qb-h titik">ج</i>` };
function Rak() {
  useEffect(() => { const w = setTimeout(() => bicara("Mau main apa?"), 500); return () => clearTimeout(w); }, []);
  const G2 = { hitung: ["apel", "apel", "apel"], beda: ["kucing", "kucing", "singa"], hewan: ["gajah"], bayang: ["kucing"], kembar: ["bulan", "bulan"], dengar: ["masjid"] };
  return html`<div class="kl qz qb" style="--kw:#2F7FC1"><${Panggung} lagu="adik" judul="Main bergambar"><p class="qb-ajak">Mau main apa?</p></${Panggung}>
    <div class="wrap qz-isi"><div class="qb-rak">${GAMES.filter(x => ["huruf", "hewan", "dengar"].includes(x.id)).map(x => html`<button type="button" key=${x.id} class=${"g-" + x.id} style=${`--kw:${x.w}`} onClick=${() => { bunyi("pilih"); nav.go("kuisBalita", { g: x.id }); }}><span class="qb-c">${contoh[x.id] || G2[x.id].map((n, i) => html`<${Gb} key=${i} n=${n} kelas=${x.id === "bayang" ? "hitam" : ""} />`)}</span><b>${x.n}</b></button>`)}</div>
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
  const Isi = { huruf: IsiHuruf, tulis: IsiTulis, hitung: IsiHitung, hewan: IsiHewan, bayang: IsiBayang, kembar: IsiKembar, balon: IsiBalon, beda: IsiBeda, pola: IsiPola }[g.id];
  return html`<div class="kl qz qb" style=${`--kw:${g.w}`}><${Panggung} lagu="adik" judul=${g.n} ruas=${s.q.map((_, i) => (i < s.i || (i === s.i && ok) ? "ok" : i === s.i ? "kini" : ""))} label=${`${s.i + 1} dari ${s.q.length}`}><div class="qb-tanya"><h2>${ajak}</h2><${Ulangi} t=${ajak} /></div></${Panggung}>
    <div class="wrap qz-isi" key=${s.i}><${Isi} q=${q} ok=${ok} salah=${salah} benar=${benar} coba=${coba} /></div>${ok ? html`<${Kelopak} />` : null}</div>`;
}
const kls = (ok, betul, kena) => (ok ? (betul ? " benar" : " redup") : kena ? " kena" : "");
export const IsiHuruf = ({ q, ok, salah, benar, coba }) => html`<div class="qb-besar qb-h" dir="rtl" aria-hidden="true">${q.a}</div><div class="qb-op" data-n=${q.op.length}>${q.op.map(a => html`<button type="button" key=${a} class=${"qb-h" + kls(ok, a === q.a, salah.includes(a))} aria-label=${"Huruf " + a} onClick=${() => (a === q.a ? benar() : coba(a))}>${a}</button>`)}</div>`;
export const IsiHewan = ({ q, ok, salah, benar, coba }) => html`<div class="qb-op g" data-n=${q.op.length}>${q.op.map(h => html`<button type="button" key=${h[0]} class=${kls(ok, h === q.h, salah.includes(h[0])).trim()} aria-label=${h[1]} onClick=${() => (h === q.h ? benar("", 3600) : coba(h[0]))}><${Gb} n=${h[0]} /></button>`)}</div>
  ${ok ? html`<p class="qb-kabar"><b>${q.h[1][0].toUpperCase() + q.h[1].slice(1)}</b> disebut dalam Surah ${surahN(q.h[2])} ayat ${q.h[3]}</p>` : null}`;
export const IsiBayang = ({ q, ok, salah, benar, coba }) => html`<div class=${"qb-besar" + (ok ? " buka" : "")}><${Gb} n=${q.a} kelas="hitam" /></div><div class="qb-op g" data-n=${q.op.length}>${q.op.map(a => html`<button type="button" key=${a} class=${kls(ok, a === q.a, salah.includes(a)).trim()} aria-label=${a} onClick=${() => (a === q.a ? benar() : coba(a))}><${Gb} n=${a} /></button>`)}</div>`;
/** satu balon berwarna dengan talinya */
function Balon({ w }) { return html`<svg class="qb-bl" viewBox="0 0 80 122" aria-hidden="true"><path d="M40 84c-7 12 8 16 0 36" fill="none" stroke="#8A979F" stroke-width="2.500" stroke-linecap="round" /><path d="M34 88h12l-6-9z" fill=${WARNA[w]} /><ellipse cx="40" cy="43" rx="34" ry="40" fill=${WARNA[w]} /><ellipse cx="28" cy="27" rx="8" ry="12" fill="#fff" opacity=".5" transform="rotate(24 28 27)" /></svg>`; }
export function IsiBalon({ q, ok, benar }) {
  const [pecah, setPecah] = useState([]), [goyang, setGoyang] = useState(-1);
  const ketuk = i => { if (ok || pecah.includes(i)) return; if (q.b[i] !== q.w) { bunyi("salah"); getar(18); setGoyang(i); setTimeout(() => setGoyang(-1), 420); return; }
    const p = [...pecah, i]; setPecah(p); bunyi("letus"); getar(16); if (p.length === q.n) setTimeout(() => benar(), 260); else bicara(ANGKA[p.length - 1], false, 0.12); };
  return html`<div class="qb-langit" data-n=${q.b.length}>${q.b.map((w, i) => html`<button type="button" key=${i} style=${`--i:${i};--wb:${WARNA[w]}`} class=${(pecah.includes(i) ? "pecah" : "") + (goyang === i ? " goyang" : "")} aria-label=${`Balon ${w}`} disabled=${pecah.includes(i)} onClick=${() => ketuk(i)}><span><${Balon} w=${w} /></span>${pecah.includes(i) ? html`<i aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map(k => html`<u key=${k} style=${`--a:${k * 45}deg`}></u>`)}</i>` : null}</button>`)}</div>`;
}
export const IsiBeda = ({ q, ok, salah, benar, coba }) => html`<div class="qb-beda" data-n=${q.l.length}>${q.l.map((n, i) => html`<button type="button" key=${i} class=${kls(ok, i === q.k, salah.includes(i)).trim()} aria-label=${`Gambar ${i + 1}`} onClick=${() => (i === q.k ? benar() : coba(i))}><${Gb} n=${n} /></button>`)}</div>`;
export const IsiPola = ({ q, ok, salah, benar, coba }) => html`<div class="qb-pola">${q.p.map((x, i) => html`<${Bangun} key=${i} b=${x[0]} w=${x[1]} />`)}${ok ? html`<${Bangun} b=${q.isi[q.jw][0]} w=${q.isi[q.jw][1]} kelas="jadi" />` : html`<i>?</i>`}</div>
  <div class="qb-op" data-n="3">${q.op.map(x => html`<button type="button" key=${x} class=${kls(ok, x === q.jw, salah.includes(x)).trim()} aria-label=${q.isi[x].join(" ")} onClick=${() => (x === q.jw ? benar() : coba(x))}><${Bangun} b=${q.isi[x][0]} w=${q.isi[x][1]} /></button>`)}</div>`;
export const ANGKA = ["Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh"];
export function IsiHitung({ q, ok, salah, benar, coba }) {
  const [hit, setHit] = useState([]); // gambar yang sudah diketuk: menghitung sambil menyentuh
  const ketuk = i => { if (hit.includes(i) || ok) return; const h = [...hit, i]; setHit(h); bunyi("ketuk"); bicara(ANGKA[h.length - 1]); };
  return html`<div class="qb-kumpul" data-n=${q.n}>${Array.from({ length: q.n }, (_, i) => html`<button type="button" key=${i} class=${hit.includes(i) ? "on" : ""} aria-label=${`${q.b[1]} ke-${i + 1}`} onClick=${() => ketuk(i)}><${Gb} n=${q.b[0]} />${hit.includes(i) ? html`<em>${hit.indexOf(i) + 1}</em>` : null}</button>`)}</div>
    <div class="qb-op" data-n="3">${q.op.map(n => html`<button type="button" key=${n} class=${"angka" + kls(ok, n === q.n, salah.includes(n))} onClick=${() => (n === q.n ? benar(ANGKA[n - 1], 1900) : coba(n))}>${n}</button>`)}</div>`;
}
function IsiKembar({ q, ok, benar }) {
  const [buka, setBuka] = useState([]), [jadi, setJadi] = useState([]), tunda = useRef(0); useEffect(() => () => clearTimeout(tunda.current), []);
  const ketuk = i => { if (ok || buka.length > 1 || buka.includes(i) || jadi.includes(i)) return; bunyi("ketuk"); const b = [...buka, i]; setBuka(b); if (b.length < 2) return;
    if (q.kartu[b[0]] === q.kartu[b[1]]) { const j = [...jadi, ...b]; setJadi(j); setBuka([]); getar(12); if (j.length === q.kartu.length) benar("Hebat, semua ketemu."); else { bunyi("benar", j.length / 2); bicara("Sama."); } } else tunda.current = setTimeout(() => { setBuka([]); }, 950); };
  return html`<div class="qb-kartu" data-n=${q.kartu.length}>${q.kartu.map((n, i) => { const b = buka.includes(i) || jadi.includes(i); return html`<button type="button" key=${i} class=${(b ? "buka" : "") + (jadi.includes(i) ? " jadi" : "")} aria-label=${b ? n : `Kartu ${i + 1}, tertutup`} onClick=${() => ketuk(i)}><span class="blk" aria-hidden="true"><svg viewBox="0 0 24 24" width="44%"><path d="M12 2l2.900 4.100L20 5l-1.100 5L23 12l-4.100 2 1.100 5-5.100-1.100L12 22l-2.900-4.100L4 19l1.100-5L1 12l4.100-2L4 5l5.100 1.100z" fill="#fff" opacity=".55" /></svg></span><span class="dpn"><${Gb} n=${n} /></span></button>`; })}</div>`;
}
// menulis huruf: jari mewarnai huruf besar; selesai bila hampir seluruh huruf terisi
export function IsiTulis({ q, ok, benar }) {
  const kv = useRef(null), st = useRef(null), [isi, setIsi] = useState(0);
  useEffect(() => { let mati = false; const c = kv.current, S = 300; if (!c) return; c.width = c.height = S; const x = c.getContext("2d");
    const siap = () => { if (mati) return; const m = document.createElement("canvas"); m.width = m.height = S; const y = m.getContext("2d", { willReadFrequently: true }); let u = 210; y.direction = q.lt ? "ltr" : "rtl"; y.textAlign = "center"; y.textBaseline = "alphabetic";
      const ukur = () => { y.font = q.lt ? `700 ${u}px Baloo, Inter, sans-serif` : `${u}px LPMQ, Amiri, serif`; return y.measureText(q.a); }; let k = ukur(); const t = () => k.actualBoundingBoxAscent + k.actualBoundingBoxDescent, l = () => k.actualBoundingBoxLeft + k.actualBoundingBoxRight; u = Math.min(420, u * Math.min(230 / t(), 240 / l())); k = ukur();
      const px = S / 2 + (k.actualBoundingBoxLeft - k.actualBoundingBoxRight) / 2, py = S / 2 + (k.actualBoundingBoxAscent - k.actualBoundingBoxDescent) / 2; y.fillStyle = "#000"; y.strokeStyle = "#000"; y.lineWidth = 9; y.lineJoin = "round"; y.fillText(q.a, px, py); y.strokeText(q.a, px, py);
      const d = y.getImageData(0, 0, S, S).data, titik = []; for (let j = 4; j < S; j += 6) for (let i = 4; i < S; i += 6) if (d[(j * S + i) * 4 + 3] > 120) titik.push([i, j, 0]);
      st.current = { m, titik, x, kena: 0, lalu: null }; const gb = document.createElement("canvas"); gb.width = gb.height = S; st.current.cat = gb; gambar(); };
    if (document.fonts && document.fonts.load) document.fonts.load(q.lt ? "700 80px Baloo" : "80px LPMQ", q.a).then(siap, siap); else siap(); return () => { mati = true; }; }, [q.a]);
  const warnai = (ctx, m, w) => { const t = document.createElement("canvas"); t.width = t.height = 300; const y = t.getContext("2d"); y.drawImage(m, 0, 0); y.globalCompositeOperation = "source-in"; y.fillStyle = w; y.fillRect(0, 0, 300, 300); ctx.drawImage(t, 0, 0); };
  const gambar = () => { const s = st.current; if (!s) return; s.x.clearRect(0, 0, 300, 300); const gelap = document.documentElement.dataset.tema === "gelap"; if (!s.dasar) { s.dasar = document.createElement("canvas"); s.dasar.width = s.dasar.height = 300; warnai(s.dasar.getContext("2d"), s.m, gelap ? "#3A4652" : "#DCE3E8"); s.isi = document.createElement("canvas"); s.isi.width = s.isi.height = 300; }
    s.x.drawImage(s.dasar, 0, 0); const y = s.isi.getContext("2d"); y.globalCompositeOperation = "source-over"; y.clearRect(0, 0, 300, 300); y.drawImage(s.cat, 0, 0); y.globalCompositeOperation = "source-in"; y.drawImage(s.m, 0, 0); y.globalCompositeOperation = "source-in"; y.fillStyle = "#E2703A"; y.fillRect(0, 0, 300, 300); s.x.drawImage(s.isi, 0, 0); };
  const letak = e => { const r = kv.current.getBoundingClientRect(); return [(e.clientX - r.left) * 300 / r.width, (e.clientY - r.top) * 300 / r.height]; };
  const gores = e => { const s = st.current; if (!s || ok) return; const p = letak(e), a = s.lalu || p, y = s.cat.getContext("2d"); y.lineWidth = 46; y.lineCap = "round"; y.strokeStyle = "#000"; y.beginPath(); y.moveTo(a[0], a[1]); y.lineTo(p[0] + 0.01, p[1]); y.stroke();
    const dx = p[0] - a[0], dy = p[1] - a[1], pj = dx * dx + dy * dy || 1; for (const t of s.titik) if (!t[2]) { const k = Math.max(0, Math.min(1, ((t[0] - a[0]) * dx + (t[1] - a[1]) * dy) / pj)), ex = t[0] - a[0] - k * dx, ey = t[1] - a[1] - k * dy; if (ex * ex + ey * ey < 24 * 24) { t[2] = 1; s.kena++; } } s.lalu = p; gambar(); const n = s.kena / s.titik.length; setIsi(n); if (n > 0.9) { s.cat.getContext("2d").fillRect(0, 0, 300, 300); gambar(); benar(q.kata || "Hebat, hurufnya jadi."); } };
  return html`<div class=${"qb-tulis" + (ok ? " jadi" : "")}><canvas ref=${kv} role="img" aria-label=${"Huruf " + q.a + ", warnai dengan jari"} onPointerDown=${e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } if (st.current) st.current.lalu = null; gores(e); }} onPointerMove=${e => { if (e.buttons || e.pointerType === "touch") gores(e); }} onPointerUp=${() => { if (st.current) st.current.lalu = null; }}></canvas></div><div class="qb-isi" aria-hidden="true"><i style=${`transform:scaleX(${Math.min(1, isi / 0.9)})`}></i></div>`;
}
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
/** gambar kecil di spanduk halaman utama */
export const GambarBalita = () => html`<span class="qb-spanduk" aria-hidden="true"><i class="qb-h">ا</i><i class="qb-h">ب</i><i>3</i></span>`;
