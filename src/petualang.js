// v10.4 Petualangan di Games Islami (permintaan pengguna 24 Des 2026: "isinya bukan hanya pertanyaan, bervariasi, terasa dipandu").
// Satu pemain langkah untuk semua: peta 14 perhentian (kuisPeta), Cerita Pilihan (kuisCerita), dan Pilah (kuisPilah); isinya di petualang_isi.js, gambarnya di adegan.js.
// Keliru tidak menghentikan permainan: dijelaskan lalu dicoba lagi. Bintang dari jumlah keliru. Kemajuan di HP (kuis_dasar.js): data().pt = { "<j>.<id>": bintang }.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon } from "./ui.js";
import { toast } from "./store.js";
import * as L from "./logic.js";
import { data, simpan, catatMain, catatMisi, klaimMisi, HADIAH_MISI, getar, tenang, Panggung, Bintang, Bintang3, Angka, Rayakan } from "./kuis_dasar.js";
import { bunyi, bicara, bicaraUrut, sorakBenar, semangat, hentiBicara, hentiAyat, TombolBacakan, bacaDialog, sedangBicara } from "./kuis_suara.js";
import { PETA, CERITA, PILAH, TANTANGAN, TOKOH, dialog } from "./petualang_isi.js";
import { sesudah as sesudahTangga, mainTangga } from "./arena_tangga.js";
import { Adegan, kamera, TubuhWudhu, TubuhSujud, URUT_WUDHU, TITIK_SUJUD } from "./adegan.js";
import { PeragaSholat } from "./peraga.js";
import { Gb, useKuis, usePaketGambar } from "./kuis_rupa.js";
import { IsiTulis } from "./kuis_balita.js";
import { LatihRekam } from "./tajwid_gambar.js";
import { putarContoh, pasangHuruf } from "./quran.js";
import { Pemandu } from "./kuis_praktik.js";
import { BarisJuara } from "./kuis_juara.js";
import { Pohon, Lebah } from "./kebun.js";
import { Terkait } from "./terkait.js";
import { namaPemain } from "./kuis_pemain.js";
import { acak } from "./hariini.js";
import { PENGINGAT } from "./pengingat.js";

const pt = () => { const d = data(); return d.pt || (d.pt = {}); };
export const bintangPt = (j, id) => pt()[`${j}.${id}`] || 0;
// simulasi yang bisa dibuka langsung, langkahnya diambil dari perhentian di peta
export const SIMULASI = { wudhu: ["Simulasi wudhu", "#1C7FA6", "air", "wudhu", "wudhu"], matahari: ["Cari waktu sholat", "#B4530E", "matahari", "waktu", "matahari"], sujud: ["Tujuh anggota sujud", "#2F6B8F", "masjid", "gerakan", "sujud"] };
const benih = () => Math.floor(Math.random() * 1e9);
const ke = (l, p) => { bunyi("pilih"); nav.go(l, p); };
const mainkan = (j, id) => { _s = null; ke("kuisLangkah", { j, id }); };
export const mainkanLangkah = mainkan;
/** perhentian berikutnya; null bila semuanya selesai */
export const perhentian = () => PETA.find(p => !bintangPt("peta", p.id)) || null;
const selesaiPeta = () => PETA.filter(p => bintangPt("peta", p.id)).length;
/** satu permainan yang bisa dimainkan: { judul, w, umum, s, tk, l: langkah } */
function muat(j, id) {
  if (j === "peta") { const p = PETA.find(x => x.id === id); return p && { ...p, judul: p.n }; }
  if (j === "cerita") { const p = CERITA.find(x => x.id === id); return p && { ...p, judul: p.n }; }
  if (j === "sim") { const [n, w, gb, dari, k] = SIMULASI[id] || []; const p = PETA.find(x => x.id === dari); return p && { id, n, judul: n, w, gb, s: p.s, tk: p.tk, l: p.l.filter(x => x.k === k).slice(0, 1) }; }
  const p = PILAH.find(x => x.id === id); return p && { ...p, judul: p.n, l: [{ k: "pilah", a: p.a, b: p.b, i: p.i, ar: p.ar, gbr: p.gbr, u: "Seret tiap kartu ke keranjang yang benar." }] };
}

// ---------- macam-macam langkah: selesai(kabar) sekali tuntas, keliru() tiap salah ----------
const Pilih = ({ o, benar, onKetuk, salah, jadi }) => html`<div class="kl-ops">${o.map((x, i) => html`<button type="button" key=${x} disabled=${jadi} class=${"kl-op" + (jadi ? (i === benar ? " benar" : " redup") : salah.includes(i) ? " salah" : "")} onClick=${() => onKetuk(i)}><span>${x}</span>${jadi && i === benar ? html`<${Icon} n="check" s=${20} w=${2.8} />` : null}</button>`)}</div>`;
function Soal({ x, jadi, selesai, keliru, cerita }) { // x.o: [teks, benar?, akibat]; cerita: akibat dibacakan pencerita (v11.2)
  const [u] = useState(() => acak(x.o, benih())), [salah, setSalah] = useState([]), [akibat, setAkibat] = useState(""), stop = useRef(null);
  useEffect(() => () => stop.current && stop.current(), []);
  const ceritakan = (t, ms) => { if (!cerita || !t) return; setTimeout(() => { if (stop.current) stop.current(); stop.current = bacaDialog([["narator", t]], () => { }); }, ms); };
  const ketuk = i => { const p = u[i]; if (jadi || salah.includes(i)) return; if (p[1]) { setAkibat(""); selesai(p[2]); ceritakan(p[2], 1300); } else { setSalah([...salah, i]); setAkibat(p[2]); keliru(); ceritakan(p[2], 1100); } };
  return html`<h2 class="pt-t">${x.t}</h2><${Pilih} o=${u.map(p => p[0])} benar=${u.findIndex(p => p[1])} salah=${salah} jadi=${jadi} onKetuk=${ketuk} />${akibat && !jadi ? html`<p class="pt-akibat" role="status" key=${akibat}>${akibat}</p>` : null}`;
}
const dariPilih = x => ({ t: x.t, o: x.o.map((t, i) => [t, i ? 0 : 1, i ? "Belum tepat. Coba pilih lagi." : x.j]) });
const Ajar = ({ x }) => html`${x.g ? html`<div class="pt-gbr"><${Adegan} g=${x.g} /></div>` : x.gb ? html`<div class="pt-benda"><${Gb} n=${x.gb} /></div>` : null}<div class="pt-kt"><h2 class="pt-t">${x.t}</h2><p>${x.x}</p><${TombolBacakan} t=${x.x} panjang=${x.x} /></div>`;
// v11.2 adegan cerita diputar seperti film: kalimat tiap tokoh dibacakan suaranya sendiri, teksnya muncul di layar, tokoh yang berbicara bergerak
const namaTokoh = s => (TOKOH[s] || ["", ""])[0];
function Cerita(p) {
  const { x } = p, l = dialog(x), [i, setI] = useState(-1), [usai, setUsai] = useState(!l.length || !!p.jadi), stop = useRef(null), mati = useRef(false), awal = useRef(0);
  const putar = () => { if (stop.current) stop.current(); setUsai(false); setI(0); stop.current = bacaDialog(l, k => { if (mati.current) return; if (k < 0) { stop.current = null; setUsai(true); } else setI(k); }); };
  useEffect(() => { if (usai) return; let n = 0; const tunggu = () => { if (sedangBicara() && n++ < 30) awal.current = setTimeout(tunggu, 150); else putar(); }; awal.current = setTimeout(tunggu, 650); return () => { mati.current = true; clearTimeout(awal.current); if (stop.current) stop.current(); }; }, []);
  const lewati = () => { clearTimeout(awal.current); if (stop.current) stop.current(); stop.current = null; setUsai(true); }, kini = !usai && i >= 0 ? l[i] : null;
  return html`<div class=${"pt-gbr pt-film" + (x.g.foto ? " foto" : "") + (usai ? "" : " main")}><div class="pt-kam kam" style=${kini ? kamera(x.g, kini[0], i) : null}><${Adegan} g=${x.g} aktif=${kini ? kini[0] : ""} /></div>
      <button type="button" class="pt-film-t" aria-label=${usai ? "Putar adegan lagi" : "Lewati adegan"} onClick=${usai ? putar : lewati}>${usai ? html`<${Icon} n="play" s=${16} />Putar lagi` : html`Lewati<${Icon} n="right" s=${16} w=${2.6} />`}</button></div>
    ${usai ? null : html`<p class=${"pt-sub" + ((kini || l[0])[0] === "narator" ? " nr" : "")} key=${Math.max(0, i)} aria-live="polite">${(kini || l[0])[0] !== "narator" ? html`<b>${namaTokoh((kini || l[0])[0])}</b>` : null}<span>${(kini || l[0])[1]}</span></p>`}
    ${usai ? html`<div class="pt-dlg">${l.map((d, k) => html`<p key=${k} class=${d[0] === "narator" ? "nr" : "tk"}>${d[0] === "narator" ? null : html`<b>${namaTokoh(d[0])}</b>`}<span>${d[1]}</span></p>`)}</div>` : null}
    ${x.o && usai ? html`<${Soal} ...${p} cerita=${1} />` : null}`;
}
function Buka({ x, jadi, selesai }) {
  const [b, setB] = useState([]), ketuk = i => { if (b.includes(i)) return; bunyi("kata", b.length); getar(10); const n = [...b, i]; setB(n); if (n.length === x.i.length) selesai("Semuanya sudah kamu buka."); };
  return html`<h2 class="pt-t">${x.t}</h2><ol class="pt-buka">${x.i.map(([n, k], i) => html`<li key=${n}><button type="button" class=${b.includes(i) || jadi ? "on" : ""} aria-expanded=${b.includes(i)} onClick=${() => ketuk(i)}><i aria-hidden="true">${i + 1}</i><span><b>${n}</b>${b.includes(i) || jadi ? html`<small>${k}</small>` : null}</span>${b.includes(i) || jadi ? null : html`<${Icon} n="down" s=${20} w=${2.6} />`}</button></li>`)}</ol>`;
}
function Urut({ x, jadi, selesai, keliru }) {
  const [u] = useState(() => { for (let i = 0; i < 9; i++) { const a = acak(x.o, benih()); if (a[0] !== x.o[0]) return a; } return [...x.o].reverse(); }), [n, setN] = useState(0), [g, setG] = useState("");
  const ketuk = t => { if (jadi) return; if (t === x.o[n]) { bunyi("kata", n); getar(10); setG(""); setN(n + 1); if (n + 1 === x.o.length) selesai("Urutannya tepat."); } else { setG(t); setTimeout(() => setG(""), 420); keliru(); } };
  return html`<h2 class="pt-t">${x.t}</h2><ol class="pt-urut">${x.o.map((t, i) => html`<li key=${i} class=${i < n || jadi ? "ok" : i === n ? "kini" : ""}><i aria-hidden="true">${i + 1}</i>${i < n || jadi ? t : ""}</li>`)}</ol><div class="pt-kepi">${u.filter(t => !jadi && x.o.indexOf(t) >= n).map(t => html`<button type="button" key=${t} class=${"kl-op" + (g === t ? " goyang" : "")} onClick=${() => ketuk(t)}><span>${t}</span></button>`)}</div>`;
}
// kartu diseret ke keranjang kiri atau kanan; keranjangnya juga bisa diketuk
function Pilah({ x, jadi, selesai, keliru }) {
  const [u] = useState(() => acak(x.i, benih())), [n, setN] = useState(0), [ket, setKet] = useState(null), [isi, setIsi] = useState([0, 0]), [g, setG] = useState(0), el = useRef(null), t = useRef(null), sibuk = useRef(false), kini = u[n];
  usePaketGambar(); pasangHuruf();
  const geser = (dx, halus) => { const e = el.current; if (!e) return; e.style.transition = halus ? "transform .22s ease-out,opacity .22s" : "none"; e.style.transform = `translate(${dx}px,${Math.abs(dx) * 0.12}px) rotate(${dx * 0.05}deg)`; };
  const taruh = k => { if (sibuk.current || !kini || jadi) return; const benar = kini[1] === k;
    if (!benar) { geser(0, true); setG(g + 1); setKet([0, kini[2]]); keliru(); return; }
    sibuk.current = true; bunyi("kata", n); getar(12); geser(k ? 190 : -190, true); if (el.current) el.current.style.opacity = 0; setKet([1, kini[2]]); setIsi(k ? [isi[0], isi[1] + 1] : [isi[0] + 1, isi[1]]);
    setTimeout(() => { sibuk.current = false; if (n + 1 === u.length) selesai("Semua kartu sudah di tempatnya."); setN(n + 1); }, tenang() ? 60 : 230); };
  const turun = e => { if (sibuk.current) return; t.current = e.clientX; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (z) { } }, gerak = e => { if (t.current !== null) geser(e.clientX - t.current); }, lepas = e => { if (t.current === null) return; const dx = e.clientX - t.current; t.current = null; if (Math.abs(dx) > 64) taruh(dx > 0 ? 1 : 0); else geser(0, true); };
  const krj = (k, nm) => html`<button type="button" class=${"pt-krj k" + k} aria-label=${`Taruh ke ${nm}, sudah ${isi[k]} kartu`} onClick=${() => taruh(k)}><b>${nm}</b><svg viewBox="0 0 120 62" aria-hidden="true"><path d="M8 18H112L100 56Q99 60 94 60H26Q21 60 20 56z" fill="currentColor" /><path d="M16 32H104M20 45H100M40 20L46 58M60 20V58M80 20L74 58" stroke="#fff" stroke-opacity=".3" stroke-width="3" /><rect x="3" y="10" width="114" height="13" rx="6.500" fill="currentColor" /><rect x="3" y="10" width="114" height="13" rx="6.500" fill="#fff" opacity=".22" /></svg><em aria-hidden="true" key=${isi[k]}>${isi[k]}</em></button>`;
  return html`<div class="pt-pilah">${kini && !jadi ? html`<p class="pt-sisa">Kartu ${n + 1} dari ${u.length}</p><div class="pt-tumpuk"><span class="blk" aria-hidden="true"></span><div key=${n} ref=${el} class=${"pt-kartu" + (x.ar ? " ar" : x.gbr ? " gbr" : "")} onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${lepas} onPointerCancel=${() => { t.current = null; geser(0, true); }}><span key=${g} class=${g ? "goyang" : ""}>${x.gbr ? html`<${Gb} n=${kini[0]} alt=${kini[0]} />` : kini[0]}</span></div></div>` : html`<div class="pt-beres"><${Icon} n="check" s=${44} w=${3} /></div>`}
    <div class="pt-dua">${krj(0, x.a)}${krj(1, x.b)}</div>${ket ? html`<p class=${"pt-akibat" + (ket[0] ? " ok" : "")} role="status" key=${n + "-" + g}>${ket[1]}</p>` : null}</div>`;
}
function Peraga({ x, ...p }) {
  const [i, setI] = useState(0), [putar, setPutar] = useState(0), habis = i >= x.d.length - 1;
  useEffect(() => { if (habis) return; const w = setTimeout(() => { bunyi("ketuk"); setI(i + 1); }, 1500); return () => clearTimeout(w); }, [i, putar]);
  return html`<div class="pt-gbr pg-l"><${PeragaSholat} pose=${x.d[i]} label=${x.d[i]} /></div><div class="pt-ttk" aria-hidden="true">${x.d.map((_, k) => html`<i class=${k <= i ? "on" : ""}></i>`)}</div>
    ${habis || p.jadi ? html`<${Soal} x=${dariPilih(x)} ...${p} /><button type="button" class="kl-kedua" onClick=${() => { setI(0); setPutar(putar + 1); }}>Putar gerakannya lagi</button>` : html`<p class="pt-tunggu">Perhatikan gerakannya …</p>`}`;
}
function Wudhu({ jadi, selesai, keliru }) {
  const [n, setN] = useState(0), [k, setK] = useState(0), [ket, setKet] = useState(""), b = URUT_WUDHU[n];
  const ketuk = id => { if (!b || jadi) return; if (id !== b[0]) { const x = URUT_WUDHU.find(y => y[0] === id); setKet(URUT_WUDHU.findIndex(y => y[0] === id) < n ? `${x[1][0].toUpperCase() + x[1].slice(1)} sudah selesai.` : `Itu ${x[1]}, belum gilirannya.`); keliru(); return; }
    setKet(""); bunyi("kata", k); getar(10); if (k < 2) { setK(k + 1); return; } setK(0); setN(n + 1); bunyi("daun"); if (n + 1 === URUT_WUDHU.length) selesai("Wudhunya lengkap dan urut."); };
  return html`<div class="pt-wudhu"><div class="pt-minta" role="status">${b && !jadi ? html`<b>${b[1][0].toUpperCase() + b[1].slice(1)}</b><span><em class=${b[2] ? "wj" : ""}>${b[2] ? "Wajib" : "Sunnah"}</em>${[0, 1, 2].map(i => html`<svg key=${i} class=${i < k ? "on" : ""} width="20" height="24" viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14z" /></svg>`)}</span>` : html`<b>Alhamdulillah, wudhunya selesai</b>`}</div>
    <${TubuhWudhu} kini=${b && !jadi ? b[0] : ""} kena=${k && b ? b[0] : ""} sudah=${URUT_WUDHU.slice(0, jadi ? 9 : n).map(x => x[0])} onKetuk=${ketuk} />${ket ? html`<p class="pt-akibat" role="status">${ket}</p>` : null}</div>`;
}
function Sujud({ jadi, selesai, keliru }) {
  const [d, setD] = useState([]), [salah, setSalah] = useState(""), [ket, setKet] = useState("");
  const ketuk = (id, ok, n) => { if (jadi || d.includes(id)) return; if (!ok) { setSalah(id); setKet(`${n} tidak termasuk tujuh anggota sujud.`); keliru(); return; } setSalah(""); bunyi("kata", d.length); getar(10); const b = [...d, id]; setD(b); setKet(b.length < 7 ? n + "." : ""); if (b.length === 7) selesai("Tujuh anggota sujud: dahi, dua telapak tangan, dua lutut, dan jari-jari dua kaki."); };
  return html`<div class="pt-wudhu"><div class="pt-minta" role="status"><b>${jadi ? "Tujuh anggota sujud lengkap" : "Bagian mana yang menempel ketika sujud?"}</b><span class="ang">${jadi ? 7 : d.length} dari 7</span></div><${TubuhSujud} dapat=${jadi ? Object.keys(TITIK_SUJUD) : d} salah=${salah} onKetuk=${ketuk} />${ket && !jadi ? html`<p class=${"pt-akibat" + (salah ? "" : " ok")} role="status">${ket}</p>` : null}</div>`;
}
// matahari digeser; batas waktu menurut letak matahari dan bayangan (terbit 100, istiwa 450, bayangan sepanjang benda 625, terbenam 800)
export const WAKTU = [["Shubuh", 0, 100, "Shubuh mulai ketika fajar shadiq terbit sampai matahari terbit."], ["", 100, 456, ""], ["Zhuhur", 456, 625, "Zhuhur mulai ketika matahari tergelincir ke barat."], ["Ashar", 625, 800, "Ashar mulai ketika bayangan benda lebih panjang dari bendanya, sampai matahari terbenam."], ["Maghrib", 800, 880, "Maghrib mulai ketika matahari terbenam sampai mega merah hilang."], ["Isya", 880, 1001, "Isya mulai ketika mega merah hilang sampai fajar shadiq."]];
const TANYA = ["Zhuhur", "Ashar", "Maghrib", "Isya", "Shubuh"];
const LGT = [[0, [38, 52, 104], [240, 170, 120]], [100, [120, 170, 215], [255, 205, 140]], [230, [120, 200, 236], [205, 238, 248]], [640, [120, 200, 236], [215, 238, 240]], [770, [110, 130, 190], [250, 170, 90]], [810, [70, 60, 120], [225, 95, 75]], [880, [32, 40, 86], [70, 60, 110]], [1000, [16, 24, 58], [30, 42, 84]]];
const campur = p => { const i = Math.max(1, LGT.findIndex(x => x[0] >= p)), a = LGT[i - 1], b = LGT[i], f = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))), m = k => `rgb(${a[k].map((v, j) => Math.round(v + (b[k][j] - v) * f)).join()})`; return [m(1), m(2)]; };
function Matahari({ jadi, selesai, keliru }) {
  const [p, setP] = useState(250), [n, setN] = useState(0), [ket, setKet] = useState(null), kv = useRef(null), th = (p - 100) / 700 * Math.PI, siang = p > 100 && p < 800, x = 180 - 150 * Math.cos(th), y = 176 - 140 * Math.sin(th), bay = siang ? Math.max(-170, Math.min(170, 44 / Math.tan(th))) : 0, [a, b] = campur(p);
  const terang = p < 90 || p > 830, kabar = p < 100 ? "Cahaya fajar membentang di ufuk timur" : p < 430 ? "Matahari naik di sebelah timur" : p < 456 ? "Matahari tepat di atas kepala" : p < 625 ? "Matahari condong ke barat, bayangan masih pendek" : p < 800 ? "Bayangan lebih panjang dari tongkatnya" : p < 880 ? "Matahari terbenam, langit kemerahan" : "Langit gelap, mega merah sudah hilang";
  const jawab = () => { const w = WAKTU.find(x => p >= x[1] && p < x[2]); if (w[0] !== TANYA[n]) { setKet([0, w[0] ? `Ini waktu ${w[0]}. ${w[3]} Geser lagi.` : "Matahari sedang naik, belum masuk waktu sholat fardhu berikutnya. Geser lagi."]); keliru(); return; }
    bunyi("benar", n + 1); getar(12); setKet([1, w[3]]); if (n + 1 === TANYA.length) selesai("Kelima waktunya sudah kamu temukan."); setN(n + 1); };
  const seret = e => { const r = kv.current.getBoundingClientRect(), s = (e.clientX - r.left) / r.width * 360; setP(Math.round(s < 14 ? 40 : s > 346 ? 900 : 100 + 700 * Math.acos(Math.max(-1, Math.min(1, (180 - s) / 150))) / Math.PI)); };
  return html`<div class="pt-wudhu"><div class="pt-minta" role="status">${n < TANYA.length && !jadi ? html`<b>Cari waktu ${TANYA[n]}</b><span class="ang">${n + 1} dari 5</span>` : html`<b>Lima waktu sudah ditemukan</b>`}</div>
    <div class="pt-gbr lgt"><svg ref=${kv} class="ad" viewBox="0 0 360 230" role="img" aria-label=${kabar} style="touch-action:none" onPointerDown=${e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (z) { } seret(e); }} onPointerMove=${e => { if (e.buttons) seret(e); }}><defs><linearGradient id="pt-lgt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${a} /><stop offset="1" stop-color=${b} /></linearGradient></defs><rect width="360" height="230" fill="url(#pt-lgt)" />
      <g opacity=${p > 860 ? Math.min(1, (p - 860) / 60) : p < 60 ? (60 - p) / 60 : 0} fill="#FFE9A8">${[[40, 30], [96, 60], [150, 24], [214, 52], [272, 26], [320, 66], [180, 92], [60, 100]].map(([cx, cy], i) => html`<circle key=${i} cx=${cx} cy=${cy} r=${i % 2 ? 1.6 : 2.3} />`)}</g>
      <path d="M30 176A150 140 0 0 1 330 176" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-dasharray="3 8" stroke-linecap="round" />${p > 60 && p < 840 ? html`<circle cx=${x} cy=${y} r="25" fill="#FFE08A" opacity=".4" /><circle cx=${x} cy=${y} r="17" fill="#FFC531" />` : null}
      <path d="M0 176H360V230H0z" fill=${terang ? "#3F5B45" : "#8CBF72"} /><path d="M0 176H360" stroke="#fff" stroke-opacity=".3" stroke-width="2" /><text x="12" y="222" class="pt-arah">Timur</text><text x="348" y="222" text-anchor="end" class="pt-arah">Barat</text>
      ${siang ? html`<path d=${`M180 198L${180 + bay} 204`} stroke="#23402A" stroke-opacity=".6" stroke-width="8" stroke-linecap="round" />` : null}<path d="M180 199V155" stroke="#7A4A26" stroke-width="7" stroke-linecap="round" /></svg></div>
    <p class="pt-kabar">${kabar}</p><input class="pt-geser" data-tanpa-tarik type="range" min="0" max="1000" value=${p} aria-label="Geser matahari" aria-valuetext=${kabar} onInput=${e => setP(+e.currentTarget.value)} />
    ${n < TANYA.length && !jadi ? html`<button type="button" class="kl-lanjut" onClick=${jawab}>Ini waktu ${TANYA[n]}</button>` : null}${ket ? html`<p class=${"pt-akibat" + (ket[0] ? " ok" : "")} role="status">${ket[1]}</p>` : null}</div>`;
}
const Tulis = ({ x, jadi, selesai }) => { pasangHuruf(); return html`<div class="pt-tulis"><${IsiTulis} q=${{ a: x.a }} ok=${jadi} benar=${() => selesai(`Huruf ${x.n} sudah jadi.`)} /></div>`; };
function Tiru({ x }) { const { H } = useKuis(); pasangHuruf(); const a = H && (H.pendek[x.s] || [])[x.a - 1]; return html`<p class="kl-ar tengah pt-ayat" dir="rtl">${a || ""}</p><${LatihRekam} s=${x.s} a=${x.a} putar=${putarContoh} />`; }
const Tindak = ({ x }) => html`<div class="pt-tindak"><span aria-hidden="true"><svg viewBox="0 0 64 64" width="72" height="72"><circle cx="32" cy="32" r="30" fill="#FFE08A" /><path d="M20 33l9 9 17-20" stroke="#4A3408" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg></span><h2 class="pt-t">Sekarang di dunia nyata</h2><p>${x.t}</p>${x.b ? html`<button type="button" class="kl-kedua" onClick=${() => ke(x.b[1], x.b[2])}>${x.b[0]}</button>` : null}</div>`;
const MACAM = { ajar: Ajar, adegan: Cerita, buka: Buka, pilih: ({ x, ...p }) => html`<${Soal} x=${dariPilih(x)} ...${p} />`, urut: Urut, pilah: Pilah, peraga: Peraga, wudhu: Wudhu, sujud: Sujud, matahari: Matahari, tulis: Tulis, tiru: Tiru, tindak: Tindak };
const bebas = x => ["ajar", "tiru", "tindak"].includes(x.k) || (x.k === "adegan" && !x.o); // langkah yang boleh langsung dilanjutkan

// ---------- pemain ----------
let _s = null; // di luar layar: kembali dari sumber atau jadwal tidak mengulang dari awal
export function KuisLangkah({ j, id }) {
  useApp(); const m = muat(j, id), [, u] = useState(0), kunci = `${j}.${id}`; if (!_s || _s.kunci !== kunci) _s = { kunci, i: 0, salah: 0, kena: [], jadi: null, h: null, nonce: benih() }; const s = _s, x = m && m.l[s.i];
  const segar = () => u(n => n + 1);
  useEffect(() => { if (!m || s.h) return; const w = setTimeout(() => (x.k === "adegan" ? bicara(x.u) : bicaraUrut([x.u, x.x])), 350); return () => clearTimeout(w); }, [s.i, s.kunci, s.nonce, !!s.h]);
  useEffect(() => () => { hentiBicara(); hentiAyat(); }, []);
  if (!m) return null;
  const selesai = k => { if (s.jadi) return; s.jadi = { k }; bunyi("benar", 3); getar(16); hentiBicara(); if (x.k !== "buka") sorakBenar(1); segar(); };
  const keliru = () => { s.salah++; if (!s.kena.includes(s.i)) s.kena.push(s.i); bunyi("salah"); getar(24); hentiBicara(); if (s.salah % 2) semangat(); segar(); };
  const lanjut = () => { hentiBicara(); hentiAyat(); if (s.i < m.l.length - 1) { bunyi("ketuk"); s.i++; s.jadi = null; } else { const b = s.salah === 0 ? 3 : s.salah <= 2 ? 2 : 1, lama = bintangPt(j, id), poin = lama ? 5 : (m.l.length > 2 ? 20 : 10) + b * 5, d = data(); pt()[kunci] = Math.max(lama, b); d.ptAkhir = L.today(); catatMisi("g"); const naik = catatMain(poin), misi = klaimMisi(); s.h = { b, poin, naik, misi, baru: !lama }; } segar(); window.scrollTo(0, 0); };
  if (s.h) return html`<${Hasil} j=${j} m=${m} h=${s.h} ulang=${() => { _s = null; segar(); window.scrollTo(0, 0); }} />`;
  const I = MACAM[x.k], akhir = s.i === m.l.length - 1;
  return html`<div class="kl qz pt" style=${`--kw:${m.w}`}><${Panggung} judul=${m.judul} ruas=${m.l.length > 1 ? m.l.map((_, i) => (i < s.i ? (s.kena.includes(i) ? "no" : "ok") : i === s.i ? "kini" : "")) : null} label=${`Langkah ${s.i + 1} dari ${m.l.length}`}><${Pemandu}>${x.u}</${Pemandu}></${Panggung}>
    <div class="wrap qz-isi pt-isi" key=${s.i + "-" + s.nonce}><${I} x=${x} jadi=${!!s.jadi} selesai=${selesai} keliru=${keliru} /></div>
    ${s.jadi ? html`<div class="kl-kaki ok" role="status"><div><div class="kl-kaki-j"><b>${s.kena.includes(s.i) ? "Akhirnya tepat" : "Tepat sekali"}</b></div>${s.jadi.k ? html`<p>${s.jadi.k}</p>` : null}<button type="button" class="kl-lanjut" onClick=${lanjut}>${akhir ? "Selesai" : "Lanjut"}</button></div></div><div class="pt-ganjal" aria-hidden="true"></div>`
      : bebas(x) ? html`<div class="pt-bawah"><button type="button" class="kl-lanjut" onClick=${lanjut}>${x.k === "tindak" ? "Siap, saya kerjakan" : akhir ? "Selesai" : "Lanjut"}</button></div>` : null}</div>`;
}
const tantang = async m => { const t = `Aku baru menyelesaikan "${m.judul}" di Games Islami MuawanahQu. Coba kamu juga: https://login.muawanahqu.com`; try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e && e.name === "AbortError") return; } window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener"); };
function Hasil({ j, m, h, ulang }) {
  const tg = sesudahTangga(j, m.id), n = j === "peta" ? PETA[PETA.findIndex(p => p.id === m.id) + 1] || perhentian() : null, l = j === "cerita" ? CERITA : j === "sim" ? Object.keys(SIMULASI).map(x => muat("sim", x)) : PILAH, lain = j === "peta" ? n : l.find(x => !bintangPt(j, x.id)) || l[(l.findIndex(x => x.id === m.id) + 1) % l.length];
  useEffect(() => { if (j === "peta") { const w = setTimeout(() => bicara("Alhamdulillah, perhentian ini selesai!"), 900); return () => clearTimeout(w); } }, []);
  return html`<div class="kl kl-m kl-hs kbn qz pt" style=${`--kw:${m.w}`}><${Rayakan} h=${h} tingkat=${h.naik} /><${Panggung} judul=${m.judul} kelas="hasil"><section class="kl-piala"><span class="pt-hadiah" aria-hidden="true"><${Gb} n=${m.gb} /></span><${Bintang3} b=${h.b} /><h2>${h.b === 3 ? "Tanpa keliru, MasyaAllah" : "Alhamdulillah, selesai"}</h2><p>${j === "peta" ? `${selesaiPeta()} dari ${PETA.length} perhentian sudah kamu lewati.` : h.b === 3 ? "Kamu sudah menguasainya." : "Ulangi kapan saja untuk tiga bintang."}</p><p class="pt-poin"><${Angka} n=${h.poin} awal="+" /> poin</p></section></${Panggung}>
    <div class="wrap qz-isi">${h.naik ? html`<p class="kl-naik">Naik tingkat: <b>${h.naik}</b></p>` : null}${h.misi ? html`<p class="kl-naik misi">Guci madu penuh: <b>+${HADIAH_MISI} poin</b></p>` : null}
      <div class="pt-aksi">${tg ? html`<button type="button" class="kl-lanjut tg-lanjut" onClick=${() => { _s = null; nav.back(); setTimeout(() => mainTangga(tg), 60); }}><${Icon} n="up" s=${18} w=${2.6} />Anak tangga ${tg.no}: ${tg.nama}</button>` : null}${lain ? html`<button type="button" class=${tg ? "kl-kedua" : "kl-lanjut"} onClick=${() => { _s = null; bunyi("pilih"); nav.replace("kuisLangkah", { j, id: lain.id }); window.scrollTo(0, 0); }}>${j === "peta" ? "Perhentian berikutnya" : "Berikutnya"}: ${lain.n}</button>` : null}<button type="button" class="kl-kedua" onClick=${() => tantang(m)}>Ajak teman mencoba</button><button type="button" class="kl-kedua" onClick=${ulang}>Ulangi</button></div>
      <${BarisJuara} />${m.tk ? html`<${Terkait} id=${m.tk} maks=${2} />` : null}
      ${m.umum ? null : html`<section class="pt-sumber"><h2>Pelajari dari sumbernya</h2>${m.s.map(x => html`<button type="button" key=${x.t} onClick=${() => ke(x.buka[0], x.buka[1])}><span>${x.t}</span><${Icon} n="right" s=${18} w=${2.4} /></button>`)}<p class="qz-ingat">${PENGINGAT.singkat}</p></section>`}</div></div>`;
}

// ---------- peta perjalanan ----------
const LIKU = [50, 74, 80, 60, 32, 20, 36]; // letak mendatar tiap perhentian (persen), berulang
const letak = i => LIKU[i % LIKU.length], TG = 118;
export function KuisPeta() {
  useApp(); usePaketGambar(); const kini = perhentian(), n = selesaiPeta(), el = useRef(null);
  useEffect(() => { const e = el.current; if (e && n > 2) window.scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - innerHeight * 0.45)); }, []);
  const jalan = PETA.map((_, i) => [letak(i), i * TG + 48]), d = jalan.slice(1).reduce((a, [x, y], i) => { const [u, v] = jalan[i]; return a + `C${u} ${v + TG * 0.55} ${x} ${y - TG * 0.55} ${x} ${y}`; }, `M${jalan[0][0]} ${jalan[0][1]}`);
  return html`<div class="kl kbn qz pt pt-peta" style="--kw:#1E7564"><${Panggung} judul="Petualangan" kanan=${null}><${Pemandu}>${!n ? "Pilih petualanganmu." : kini ? "Ayo kita lanjutkan perjalanannya." : "MasyaAllah, semua perhentian sudah kamu lewati. Ulangi yang kamu suka."}</${Pemandu}></${Panggung}>
    <div class="wrap qz-isi"><div class="pt-lintas" style=${`height:${PETA.length * TG + 30}px`}><svg viewBox=${`0 0 100 ${PETA.length * TG + 30}`} preserveAspectRatio="none" aria-hidden="true"><path class="a" d=${d} vector-effect="non-scaling-stroke" /><path class="b" d=${d} vector-effect="non-scaling-stroke" /></svg>
      ${PETA.map((_, i) => (i % 3 === 1 ? html`<span key=${"p" + i} class="pt-phn" aria-hidden="true" style=${`top:${i * TG + 4}px;${letak(i) > 50 ? "left:2%" : "right:2%"}`}><${Pohon} t=${["fiqih", "quran", "tajwid", "adab", "asma"][(i / 3 | 0) % 5]} bt=${i < n ? [3, 3, 3, 3, 3] : [1, 1, 1, 0, 0]} /></span>` : null))}
      <ol>${PETA.map((p, i) => { const b = bintangPt("peta", p.id), k = kini && kini.id === p.id; return html`<li key=${p.id} ref=${k ? el : null} class=${b ? "ok" : k ? "kini" : ""} style=${`--kw:${p.w};top:${i * TG}px;left:${letak(i)}%`}><button type="button" aria-label=${`Perhentian ${i + 1}, ${p.n}${b ? `, ${b} bintang` : k ? ", berikutnya" : ""}`} onClick=${() => mainkan("peta", p.id)}><span class="bl"><${Gb} n=${p.gb} />${b ? html`<i><${Icon} n="check" s=${15} w=${3.4} /></i>` : null}</span>${k ? html`<span class="pt-lb" aria-hidden="true"><${Lebah} s=${32} /></span>` : null}<b>${p.n}</b></button></li>`; })}</ol></div></div></div>`;
}

// ---------- daftar cerita dan pilah ----------
export const DaftarCerita = () => html`<div class="pt-cerita">${CERITA.map(c => { const b = bintangPt("cerita", c.id); return html`<button type="button" key=${c.id} style=${`--kw:${c.w}`} onClick=${() => mainkan("cerita", c.id)}><span class="gb"><${Adegan} g=${c.kaver} /></span><span class="nm"><b>${c.n}</b><small>${c.ket}</small>${b ? html`<${Bintang} n=${b} s=${17} />` : null}</span></button>`; })}</div>`;
export function KuisCerita() {
  useApp(); return html`<div class="kl qz pt" style="--kw:#7A3B62"><${Panggung} judul="Cerita Pilihan"><${Pemandu}>Kamu yang menentukan jalan ceritanya.</${Pemandu}></${Panggung}><div class="wrap qz-isi"><${DaftarCerita} /></div></div>`;
}
export function KuisPilah() {
  useApp(); usePaketGambar(); return html`<div class="kl qz pt" style="--kw:#C2571A"><${Panggung} judul="Pilah Kartu"><${Pemandu}>Seret tiap kartu ke keranjang yang benar.</${Pemandu}></${Panggung}><div class="wrap qz-isi"><div class="pt-rak">${PILAH.map(c => { const b = bintangPt("pilah", c.id); return html`<button type="button" key=${c.id} style=${`--kw:${c.w}`} onClick=${() => mainkan("pilah", c.id)}><span class="gb" aria-hidden="true"><${Gb} n=${c.gb} /></span><b>${c.n}</b>${b ? html`<${Bintang} n=${b} s=${15} />` : html`<small>${c.i.length} kartu</small>`}</button>`; })}</div></div></div>`;
}

// ---------- bagian untuk Beranda ----------
export function PintuPetualang() {
  usePaketGambar(); const p = perhentian() || PETA[0], n = selesaiPeta(), g = (p.l.find(x => x.g) || PETA[0].l[0]).g;
  return html`<section class="pt-hero" style=${`--kw:${p.w}`}><button type="button" class="gb" aria-label=${`Main ${p.n}`} onClick=${() => mainkan("peta", p.id)}><${Adegan} g=${g} /></button><div class="is"><h2>${p.n}</h2><p>${!n ? `Assalamu'alaikum, ${namaPemain()}. Mulai perjalananmu dari sini.` : n < PETA.length ? `Perhentian ${n + 1} dari ${PETA.length} di Petualangan` : "Semua perhentian sudah selesai. Ulangi yang mana saja."}</p><div class="tb"><button type="button" class="kl-lanjut" onClick=${() => mainkan("peta", p.id)}><${Icon} n="play" s=${19} />${n ? "Lanjutkan" : "Mulai"}</button><button type="button" class="kl-kedua" onClick=${() => ke("kuisPeta", {})}>Lihat peta</button></div></div></section>`;
}
/** ragam kegiatan: [nama, keterangan, gambar, warna, ketuk] */
export function RagamMain({ lain = [] }) {
  usePaketGambar();
  const l = [["Cerita Pilihan", "Tentukan akhirnya", html`<${Adegan} g=${CERITA[0].kaver} />`, "#7A3B62", () => ke("kuisCerita", {})], ["Praktik ibadah", "Tonton, tirukan", html`<span class="or"><${PeragaSholat} pose="ruku" label="" /></span>`, "#0E6B5D", () => ke("kuisPraktik", {})], ["Pilah Kartu", "Seret ke keranjang", html`<span class="tiga"><i></i><i></i><i><${Icon} n="check" s=${24} w=${3} /></i></span>`, "#C2571A", () => ke("kuisPilah", {})], ["Simulasi wudhu", "Basuh satu per satu", html`<${Gb} n="air" />`, "#1C7FA6", () => mainkan("sim", "wudhu")], ...lain];
  return html`<${Kotak} l=${l} />`;
}
export function RagamSimulasi() { usePaketGambar(); return html`<${Kotak} l=${Object.entries(SIMULASI).map(([id, [n, w, gb]]) => [n, "", html`<${Gb} n=${gb} />`, w, () => mainkan("sim", id)])} />`; }
export function Kotak({ l }) {
  return html`<div class="pt-ragam">${l.map(([n, k, g, w, f]) => html`<button type="button" key=${n} style=${`--kw:${w}`} onClick=${f}><span class="gb" aria-hidden="true">${g}</span><b>${n}</b>${k ? html`<small>${k}</small>` : null}</button>`)}</div>`;
}

// ---------- tantangan 7 hari ----------
const POIN_HARI = 10, POIN_TUJUH = 50;
export function Tantangan7({ segar }) {
  const [, u] = useState(0), d = data(), k = L.today(), x = d.tt && TANTANGAN.find(t => t.id === d.tt.id), lama = d.ttOk || []; usePaketGambar();
  const ubah = f => { f(); simpan(); u(n => n + 1); if (segar) segar(); };
  const mulai = t => { bunyi("pilih"); bicara("Tantangan dimulai hari ini. Semangat!"); ubah(() => { d.tt = { id: t.id, h: [] }; }); };
  if (!x) return html`<section class="pt-tt"><h2>Tantangan 7 hari</h2><p>Pilih satu, lalu kerjakan sekali sehari. Boleh terlewat sehari, hitungannya tidak hilang.</p><div class="pl">${TANTANGAN.map(t => html`<button type="button" key=${t.id} style=${`--kw:${t.w}`} onClick=${() => mulai(t)}><span class="gb" aria-hidden="true"><${Gb} n=${t.gb} /></span><b>${t.n}</b><small>${lama.includes(t.id) ? "Pernah selesai" : t.ket}</small></button>`)}</div></section>`;
  const h = d.tt.h, sudah = h.includes(k), tamat = h.length >= 7;
  const tandai = () => { if (sudah || tamat) return; bunyi("benar", h.length + 1); getar(14); const n = h.length + 1; if (n < 7) bicara("Satu hari lagi selesai. Teruskan!", false, 0.3); ubah(() => { h.push(k); if (n === 7) d.ttOk = [...new Set([...lama, x.id])]; catatMain(POIN_HARI + (n === 7 ? POIN_TUJUH : 0)); }); if (n === 7) { bunyi("lulus", 3, 0.4); toast(`MasyaAllah, tujuh hari selesai. +${POIN_TUJUH} poin`, "info"); } };
  return html`<section class="pt-tt jalan" style=${`--kw:${x.w}`}><div class="hd"><span class="gb" aria-hidden="true"><${Gb} n=${x.gb} /></span><div><h2>${x.n}</h2><p>${tamat ? "Tujuh hari selesai. Semoga menjadi kebiasaan." : x.ket}</p></div></div>
    <ol aria-label=${`${h.length} dari 7 hari`}>${[1, 2, 3, 4, 5, 6, 7].map(i => html`<li key=${i} class=${i <= h.length ? "ok" : i === h.length + 1 && !sudah ? "kini" : ""}>${i <= h.length ? html`<${Icon} n="check" s=${18} w=${3.2} />` : i}</li>`)}</ol>
    ${tamat ? html`<button type="button" class="kl-lanjut" onClick=${() => ubah(() => { d.tt = null; })}>Pilih tantangan baru</button>` : html`<button type="button" class="kl-lanjut" disabled=${sudah} onClick=${tandai}>${sudah ? "Hari ini sudah, sampai besok" : "Hari ini sudah saya kerjakan"}</button>`}
    <div class="bw">${x.buka && !tamat ? html`<button type="button" class="kl-tautan" onClick=${() => ke(x.buka[1], x.buka[2])}>${x.buka[0]}</button>` : null}<button type="button" class="kl-tautan" onClick=${() => ke(x.s.buka[0], x.s.buka[1])}>Baca haditsnya</button>${tamat ? null : html`<button type="button" class="kl-tautan" onClick=${() => ubah(() => { d.tt = null; })}>Ganti</button>`}</div></section>`;
}
/** 1 bila tantangan yang sedang berjalan belum ditandai hari ini */
export const sisaTantangan = () => { const t = data().tt; return t && t.h.length < 7 && !t.h.includes(L.today()) ? 1 : 0; };
