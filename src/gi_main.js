// v11.3 Games Islami: satu mesin untuk semua permainan tiap mode (Balita, Anak-anak, Remaja, Dewasa). Lima level, dari yang termudah sampai tersulit, semuanya boleh langsung dibuka.
// Tiap permainan = {buat(k, r, ak, m, l) → daftar babak, Isi, tanya(q), ucap(q)}. Isi menerima {q, k, m, ok, salah, benar(kata, lama), coba(id)}: keliru tidak menghentikan permainan, hanya mengurangi bintang.
// Ajakan dan soal dibacakan sendiri begitu tampil; musik diam selama membaca (kuis_suara.js).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { rng, acak } from "./hariini.js";
import { useKuis, Gb } from "./kuis_rupa.js";
import { pasangHuruf } from "./quran.js";
import { bunyi, bicara, bicaraUrut, sorak, hentiBicara, bisaDibacakan } from "./kuis_suara.js";
import { data, simpan, catatMain, catatMisi, klaimMisi, getar, Panggung, Bintang3 } from "./kuis_dasar.js";
import { Kelopak } from "./kebun.js";
import { MAIN, LEVEL, DASAR } from "./gi_isi.js";
import { PIKIR } from "./gi_pikir.js";
import { GERAK } from "./gi_gerak.js";
import { SENI } from "./gi_gambar.js";

const JENIS = { ...PIKIR, ...GERAK, ...SENI };
const main = id => MAIN.find(x => x.id === id);
/** bintang satu permainan pada satu mode: {1: 3, 2: 2, …} */
export const bintangGi = (g, m) => ((data().gi || {})[g + "." + m] || {});
/** level berikutnya yang belum pernah selesai (1–5) */
export const levelGi = (g, m) => { const b = bintangGi(g, m); for (let l = 1; l <= 5; l++) if (!b[l]) return l; return 5; };
/** jumlah permainan mode ini yang sudah pernah selesai, dan jumlah seluruhnya */
export const mainMode = m => MAIN.filter(x => x.m.split(" ").includes(m));
export const bukaGi = (g, m, l) => { bunyi("pilih"); nav.go("giMain", { g, m, l }); };

export function GiMain({ g, m = "anak", l }) {
  useApp(); pasangHuruf(); const { H, err } = useKuis(), x = main(g);
  if (!x || !JENIS[g]) return html`<div class="kl qz qb gi"><${Panggung} judul="Games Islami" /><p class="kl-kosong">Permainan ini tidak ditemukan.</p></div>`;
  if (!H) return html`<div class="kl qz qb gi" style=${`--kw:${x.w}`}><${Panggung} lagu=${m === "balita" ? "adik" : "main"} judul=${x.n} /><div class="wrap qz-isi">${err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`;
  return html`<${Main} key=${g + m} x=${x} m=${m} awal=${l || levelGi(g, m)} />`;
}

const baru = (x, m, l) => { const r = rng(Date.now() & 0x7fffffff), ak = a => acak(a, Math.floor(r() * 1e9)), k = DASAR[m] + l; return { l, k, i: 0, q: JENIS[x.id].buat(k, r, ak, m, l) }; };
function Main({ x, m, awal }) {
  const J = JENIS[x.id], [s, setS] = useState(() => baru(x, m, awal)), [ok, setOk] = useState(false), [salah, setSalah] = useState([]), [tamat, setTamat] = useState(null), jd = useRef(0), kena = useRef(0), adik = m === "balita" || m === "anak";
  const q = s.q[s.i], tanya = (J.tanya && J.tanya(q, m)) || x.a, ucap = q ? (J.ucap ? J.ucap(q, m) : [tanya]) : [];
  const baca = () => bicaraUrut(ucap, { hp: true });
  // ajakan dibacakan sekali di awal; babak berikutnya hanya bila kalimatnya memang berbeda
  useEffect(() => { if (tamat) return; const daftar = !s.i && ucap[0] !== x.a ? [x.a, ...ucap] : s.i && ucap.length === 1 && ucap[0] === x.a ? [] : ucap; if (!daftar.length) return; let henti = null; const w = setTimeout(() => { henti = bicaraUrut(daftar, { hp: true }); }, s.i ? 260 : 550); return () => { clearTimeout(w); if (henti) henti(); }; }, [s, !!tamat]);
  useEffect(() => () => { clearTimeout(jd.current); hentiBicara(); }, []);
  const maju = () => {
    clearTimeout(jd.current); setOk(false); setSalah([]); if (s.i < s.q.length - 1) { setS({ ...s, i: s.i + 1 }); return; }
    const b = kena.current <= 1 ? 3 : kena.current <= 4 ? 2 : 1, d = data(), kc = x.id + "." + m; d.gi = d.gi || {}; const lalu = (d.gi[kc] || {})[s.l] || 0; d.gi[kc] = { ...(d.gi[kc] || {}), [s.l]: Math.max(lalu, b) }; simpan();
    const naik = catatMain(10 + (b === 3 && lalu < 3 ? 5 : 0)); catatMisi("g"); klaimMisi(); bunyi("lulus", b); setTimeout(() => sorak(naik ? "naik" : "menang"), 800); setTamat({ b, naik, poin: 10 + (b === 3 && lalu < 3 ? 5 : 0) }); window.scrollTo(0, 0);
  };
  const benar = (kata, lama) => { if (ok) return; setOk(true); getar(14); bunyi("benar", Math.min(5, s.i + 1)); const l = [].concat(kata || []).filter(Boolean); if (l.length) bicaraUrut(l, { hp: true }); else sorak("benar", 0.15); if (J.jeda && lama === undefined) return; jd.current = setTimeout(maju, lama || 1700); };
  const coba = id => { if (ok) return; kena.current++; setSalah(v => (v.includes(id) ? v : [...v, id])); getar(18); bunyi("salah"); };
  const mulai = l => { hentiBicara(); clearTimeout(jd.current); kena.current = 0; setTamat(null); setOk(false); setSalah([]); setS(baru(x, m, l)); };
  const b = bintangGi(x.id, m), lagu = m === "balita" ? "adik" : adik ? "rumah" : "main", akar = `kl qz qb gi gg-${x.id} m-${m}`;
  if (tamat) return html`<div class=${akar} style=${`--kw:${x.w}`}><${Panggung} lagu=${lagu} judul=${x.n} kelas="hebat"><${Kelopak} /><div class="gi-hebat"><${Bintang3} b=${tamat.b} /><h2>${adik ? "MasyaAllah, hebat!" : "Alhamdulillah, selesai"}</h2><p>${tamat.poin} poin untukmu</p></div></${Panggung}>
    <div class="wrap qz-isi qb-akhir">${s.l < 5 ? html`<button type="button" class="kl-lanjut" onClick=${() => { bunyi("tingkat"); mulai(s.l + 1); }}><${Icon} n="play" s=${22} />Lanjut ke level ${s.l + 1}</button>` : null}<button type="button" class=${s.l < 5 ? "kl-kedua" : "kl-lanjut"} onClick=${() => mulai(s.l)}><${Icon} n="repeat" s=${20} w=${2.4} />Main lagi</button><button type="button" class="kl-kedua" onClick=${() => nav.back()}>Pilih permainan lain</button></div></div>`;
  const Isi = J.Isi;
  return html`<div class=${akar} style=${`--kw:${x.w}`}><${Panggung} lagu=${lagu} judul=${x.n} ruas=${s.q.length > 1 ? s.q.map((_, i) => (i < s.i || (i === s.i && ok) ? "ok" : i === s.i ? "kini" : "")) : null} label=${`${s.i + 1} dari ${s.q.length}`}>
      <div class="gi-lv" role="group" aria-label="Pilih level">${[1, 2, 3, 4, 5].map(l => html`<button type="button" key=${l} class=${(l === s.l ? "on" : "") + (b[l] ? " ok" : "")} aria-pressed=${l === s.l} aria-label=${`Level ${l}, ${LEVEL[l - 1]}${b[l] ? `, ${b[l]} bintang` : ""}`} onClick=${() => { if (l !== s.l) { bunyi("ketuk"); mulai(l); } }}>${l}${b[l] ? html`<i aria-hidden="true">${[1, 2, 3].map(n => html`<u key=${n} class=${n <= b[l] ? "on" : ""}></u>`)}</i>` : null}</button>`)}</div>
      <div class="qb-tanya"><h2>${tanya}</h2>${bisaDibacakan() ? html`<button type="button" class="qb-ulang" aria-label="Bacakan lagi" onClick=${baca}><${Icon} n="volume" s=${28} w=${2.2} /></button>` : null}</div></${Panggung}>
    <div class="wrap qz-isi gi-isi" key=${s.l + "." + s.i}><${Isi} q=${q} k=${s.k} m=${m} ok=${ok} salah=${salah} benar=${benar} coba=${coba} maju=${maju} /></div>${ok ? html`<${Kelopak} />` : null}</div>`;
}
/** gambar kecil di kartu permainan */
const KARTU = { langkah: "kucing", komik: "buku", cerita: "bulan", warnai: "pelangi", gambar: "pensil", titik: "bintang", balon: "balon", makan: "kelinci", labirin: "lebah", tangkap: "apel", puzzle: "rumah", kembar: "kupu", irama: "telinga", pola: "pelangi", lebah: "lebah", cermin: "kupu", sudoku: "semangka", siapa: "gajah", gosok: "ikan", bayang: "kucing", beda: "singa", cari: "mata", tebakkata: "buku", hitung: "apel", kata: "bola", warung: "roti", hati: "matahari", apung: "perahu", campurwarna: "air" };
const ANGKA_K = { kaligrafi: "ن", abc: "Aa", tulis: "ب", hitung: "3" };
export const GambarGi = ({ g }) => html`<span class=${"gi-gb g-" + g} aria-hidden="true">${ANGKA_K[g] ? html`<b class=${g === "tulis" || g === "kaligrafi" ? "qb-h" : ""}>${ANGKA_K[g]}</b>` : null}${KARTU[g] ? html`<${Gb} n=${KARTU[g]} kelas=${g === "bayang" ? "hitam" : ""} />` : null}</span>`;
