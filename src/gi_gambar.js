// v11.3 Games Islami, bagian seni: Mewarnai, Papan gambar, Hubungkan titik, Tulis ABC, Tulis hijaiyah, Gosok dan tebak.
// Hasil gambar tidak dikirim ke mana pun; disimpan hanya bila tombol Simpan ditekan.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, Icon } from "./ui.js";
import { toast } from "./store.js";
import { Gb, WARNA, alamatGambar } from "./kuis_rupa.js";
import { bunyi, bicara } from "./kuis_suara.js";
import { getar } from "./kuis_dasar.js";
import { IsiTulis, HURUF_AR, BAYANG } from "./kuis_balita.js";
import { TITIK, IDE, ABJAD } from "./gi_isi.js";

const urut = (n, f) => Array.from({ length: n }, (_, i) => f(i)), kd = (k, ...v) => v[Math.min(v.length, Math.max(1, k)) - 1];
const CAT = ["#E5493B", "#F59A2F", "#F8D24A", "#5DB84E", "#1F8F7A", "#4FB3DF", "#2F62C1", "#8A4FB8", "#F08DB5", "#8B5A33", "#2B3440", "#FFFFFF"];

async function simpanPng(blob) {
  const f = new File([blob], "gambarku.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast("Gambar disimpan");
}
const TombolSeni = ({ simpan, selesai, boleh, ok }) => html`<div class="gi-akhir"><button type="button" class="kl-kedua" onClick=${simpan}><${Icon} n="download" s=${19} w=${2.4} />Simpan gambar</button><button type="button" class="kl-lanjut" disabled=${!boleh || ok} onClick=${selesai}>Selesai</button></div>`;
const Palet = ({ w, setW, daftar = CAT }) => html`<div class="gi-palet" role="group" aria-label="Pilih warna">${daftar.map(c => html`<button type="button" key=${c} class=${w === c ? "on" : ""} style=${`--wb:${c}`} aria-label=${"Warna " + c} aria-pressed=${w === c} onClick=${() => { bunyi("ketuk"); setW(c); }}></button>`)}</div>`;

// ---------- Mewarnai ----------
const L = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
// tiap lembar: [nama, daerah yang bisa diwarnai, garis hiasan]
export const LEMBAR = [
  [["Ikan", ["M205 150L282 92Q262 150 282 208z", "M30 150Q80 70 160 84Q210 96 222 150Q210 204 160 216Q80 230 30 150z", "M120 88Q140 40 186 62Q176 82 178 92z", "M96 92Q76 150 96 208Q42 190 30 150Q42 110 96 92z", "M130 150Q160 124 176 150Q160 176 130 150z"], "M66 134a7 7 0 1 0 .1 0M44 168q12 8 22 2"],
    ["Balon", ["M96 24Q160 24 160 100Q156 160 96 172Q36 160 32 100Q32 24 96 24z", "M210 76Q262 76 262 138Q258 188 210 198Q162 188 158 138Q158 76 210 76z", "M86 172h20l8 14H78z", "M202 198h16l6 12h-28z", L(66, 66, 14)], "M96 186q-20 40 10 96M210 210q18 34 -14 74"],
    ["Matahari", [...urut(8, i => { const a = i * Math.PI / 4, p = (r, d) => `${(150 + r * Math.cos(a + d)).toFixed(1)} ${(150 + r * Math.sin(a + d)).toFixed(1)}`; return `M${p(88, -0.26)}L${p(136, 0)}L${p(88, 0.26)}z`; }), L(150, 150, 74)], "M122 138v10M178 138v10M118 172q32 28 64 0"]],
  [["Rumah", ["M150 26L276 128H24z", "M46 128h208v136H46z", "M124 180h52v84h-52z", "M64 152h42v40H64z", "M194 152h42v40h-42z", "M206 44h28v46l-28-22z", "M10 264h280v24H10z"], "M85 152v40M64 172h42M215 152v40M194 172h42M166 222h.1"],
    ["Mobil", ["M22 162Q24 138 60 134L92 90Q98 82 110 82h82q14 0 22 10l34 42Q280 138 280 166v34H22z", "M100 100h44v36H74z", "M156 100h34l28 36h-62z", L(84, 206, 30), L(218, 206, 30), L(84, 206, 12), L(218, 206, 12), "M10 236h280v20H10z"], "M22 176h18M264 160h16M150 136v64"],
    ["Kupu-kupu", ["M144 130Q110 30 40 46Q14 100 60 138Q100 158 144 146z", "M156 130Q190 30 260 46Q286 100 240 138Q200 158 156 146z", "M144 152Q80 150 56 200Q70 262 116 246Q142 216 144 168z", "M156 152Q220 150 244 200Q230 262 184 246Q158 216 156 168z", "M150 96q12 0 12 60t-12 90q-12-30-12-90t12-60z", L(82, 88, 18), L(218, 88, 18), L(98, 204, 15), L(202, 204, 15)], "M146 98Q132 56 112 52M154 98Q168 56 188 52"]],
  [["Masjid", ["M150 42Q152 66 178 84Q206 104 200 136H100Q94 104 122 84Q148 66 150 42z", "M58 136h184v128H58z", "M126 264v-54q0-26 24-40q24 14 24 40v54z", "M76 214v-30q0-14 14-24q14 10 14 24v30z", "M196 214v-30q0-14 14-24q14 10 14 24v30z", "M18 100h26v164H18z", "M256 100h26v164h-26z", "M31 58L48 100H14z", "M269 58L286 100h-34z", "M6 264h288v24H6z"], "M150 42V20M144 26a8 8 0 1 0 10-8M58 150h184"],
    ["Bunga", [...urut(6, i => { const a = i * 60; const r = (x, y) => { const t = a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return `${(150 + x * c - y * s).toFixed(1)} ${(110 + x * s + y * c).toFixed(1)}`; }; return `M${r(20, -12)}Q${r(62, -48)} ${r(90, 0)}Q${r(62, 48)} ${r(20, 12)}z`; }), L(150, 110, 25), "M143 196h14v88h-14z", "M144 256Q84 256 72 208Q128 206 144 256z", "M156 250Q212 246 226 198Q168 198 156 250z"], "M96 226q30 12 46 28M204 218q-28 14 -46 30"],
    ["Perahu", ["M30 200h240l-34 58H66z", "M146 34v154H54z", "M160 60l78 128h-78z", "M0 250q25-16 50 0t50 0 50 0 50 0 50 0 50 0v50H0z", L(248, 52, 28), "M146 34h14v166h-14z", "M108 214h84v14h-84z"], "M84 156h62M160 156h58"]],
];
/** mozaik bintang: makin tinggi tingkatnya makin banyak kepingnya */
export function mozaik(n, lapis) {
  const p = (r, a) => `${(150 + r * Math.cos(a)).toFixed(1)} ${(150 + r * Math.sin(a)).toFixed(1)}`, d = [], s = Math.PI * 2 / n, R = 138;
  for (let j = lapis; j >= 1; j--) { const a0 = j % 2 ? 0 : s / 2, r0 = R * (j - 1) / lapis + (j === 1 ? 0 : 0), r1 = R * j / lapis, rm = (r0 + r1) / 2; for (let i = 0; i < n; i++) { const a = a0 + i * s - Math.PI / 2;
    if (j === 1) d.push(`M150 150L${p(rm, a - s / 2)}L${p(r1, a)}L${p(rm, a + s / 2)}z`); else { d.push(`M${p(r0, a)}L${p(rm, a - s / 2)}L${p(r1, a)}L${p(rm, a + s / 2)}z`); d.push(`M${p(r1, a)}L${p(rm, a + s / 2)}L${p(r1, a + s)}A${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 0 ${p(r1, a)}z`); } } }
  return ["Mozaik bintang", d, ""];
}
function Warnai({ q, m, ok, benar }) {
  const [w, setW] = useState(CAT[0]), [isi, setIsi] = useState({}), [riwayat, setRiwayat] = useState([]), sv = useRef(null), n = q.g[1].length, jml = Object.keys(isi).length;
  const cat = i => { if (ok) return; setRiwayat([...riwayat.slice(-40), isi]); const b = { ...isi }; if (b[i] === w) delete b[i]; else b[i] = w; setIsi(b); bunyi("petik", 1 + i % 6); getar(8); };
  const simpan = async () => { try { const c = document.createElement("canvas"); c.width = c.height = 1000; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1000, 1000); const s = sv.current.cloneNode(true); s.setAttribute("width", 1000); s.setAttribute("height", 1000); s.setAttribute("xmlns", "http://www.w3.org/2000/svg"); s.querySelectorAll("path").forEach(p => { p.setAttribute("stroke", "#2B3440"); p.setAttribute("stroke-width", "3.5"); p.setAttribute("stroke-linejoin", "round"); }); const g = new Image(); await new Promise((y, t) => { g.onload = y; g.onerror = t; g.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s)); }); x.drawImage(g, 0, 0, 1000, 1000); c.toBlob(b => simpanPng(b)); } catch (e) { toast("Gambar belum bisa disimpan di perangkat ini"); } };
  return html`<div class="gi-kertas"><svg ref=${sv} viewBox="0 0 300 300" role="group" aria-label=${"Gambar " + q.g[0]}>${q.g[1].map((d, i) => html`<path key=${i} d=${d} fill=${isi[i] || "#fff"} role="button" tabindex="0" aria-label=${`Bagian ${i + 1} dari ${n}`} onClick=${() => cat(i)} onKeyDown=${e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cat(i); } }} />`)}<path d=${q.g[2] || "M0 0"} fill="none" pointer-events="none" stroke-linecap="round" /></svg>
      <button type="button" class="gi-urung" disabled=${!riwayat.length || ok} aria-label="Batalkan warna terakhir" onClick=${() => { bunyi("batal"); setIsi(riwayat[riwayat.length - 1]); setRiwayat(riwayat.slice(0, -1)); }}><${Icon} n="undo" s=${20} w=${2.4} /></button></div>
    <${Palet} w=${w} setW=${setW} /><${TombolSeni} simpan=${simpan} ok=${ok} boleh=${jml >= Math.min(n, m === "balita" ? 3 : Math.ceil(n * 0.6))} selesai=${() => benar("Wah, berwarna sekali! Aku suka!", 2600)} />`;
}

// ---------- Papan gambar ----------
const STIKER = ["bintang", "bulan", "matahari", "bunga", "kupu", "awan", "pohon", "ikan", "kucing", "mobil"];
function Papan({ q, ok, benar, m }) {
  const kv = useRef(null), st = useRef({ r: [], lalu: null }), [w, setW] = useState(CAT[6]), [alat, setAlat] = useState("kuas"), [tebal, setTebal] = useState(m === "balita" ? 26 : 14), [ada, setAda] = useState(0), [stiker, setStiker] = useState("bintang"), S = 720;
  useEffect(() => { const c = kv.current; c.width = c.height = S; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, S, S); st.current = { r: [], lalu: null }; }, []);
  const letak = e => { const r = kv.current.getBoundingClientRect(); return [(e.clientX - r.left) * S / r.width, (e.clientY - r.top) * S / r.height]; };
  // satu goresan ditiru menurut simetri papan: 1 biasa, 2 cermin, 6 dan 8 kaleidoskop
  const tiru = f => { const x = kv.current.getContext("2d"), n = q.s; if (n === 1) return f(x); if (n === 2) { f(x); x.save(); x.translate(S, 0); x.scale(-1, 1); f(x); x.restore(); return; } for (let i = 0; i < n; i++) { x.save(); x.translate(S / 2, S / 2); x.rotate(i * Math.PI * 2 / n); if (i % 2) x.scale(1, -1); x.translate(-S / 2, -S / 2); f(x); x.restore(); } };
  const gores = p => { const a = st.current.lalu || p; st.current.lalu = p; tiru(x => { x.strokeStyle = alat === "hapus" ? "#fff" : w; x.lineWidth = alat === "hapus" ? tebal * 2.4 : tebal; x.lineCap = "round"; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(p[0] + 0.01, p[1]); x.stroke(); }); };
  const simpanRiwayat = () => { const c = document.createElement("canvas"); c.width = c.height = S; c.getContext("2d").drawImage(kv.current, 0, 0); st.current.r = [...st.current.r.slice(-7), c]; };
  const turun = e => { if (ok) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } simpanRiwayat(); setAda(ada + 1); const p = letak(e); if (alat === "stiker") { const g = new Image(); g.onload = () => tiru(x => x.drawImage(g, p[0] - 60, p[1] - 60, 120, 120)); g.src = alamatGambar(stiker); bunyi("pilih"); getar(8); return; } st.current.lalu = null; gores(p); };
  const urung = () => { const r = st.current.r; if (!r.length) return; bunyi("batal"); kv.current.getContext("2d").drawImage(r[r.length - 1], 0, 0); st.current.r = r.slice(0, -1); setAda(Math.max(0, ada - 1)); };
  const T = ({ id, n, l }) => html`<button type="button" class=${alat === id ? "on" : ""} aria-pressed=${alat === id} onClick=${() => { bunyi("ketuk"); setAlat(id); }}>${n}<span>${l}</span></button>`;
  return html`<div class="gi-kertas"><canvas ref=${kv} role="img" aria-label="Papan gambar" onPointerDown=${turun} onPointerMove=${e => { if (st.current.lalu && (e.buttons || e.pointerType === "touch")) gores(letak(e)); }} onPointerUp=${() => { st.current.lalu = null; }} onPointerCancel=${() => { st.current.lalu = null; }}></canvas>${q.s > 1 && !ada ? html`<span class="gi-sim" data-s=${q.s} aria-hidden="true"></span>` : null}<button type="button" class="gi-urung" disabled=${!ada || ok} aria-label="Batalkan goresan terakhir" onClick=${urung}><${Icon} n="undo" s=${20} w=${2.4} /></button></div>
    <div class="gi-alat"><${T} id="kuas" n=${html`<${Icon} n="edit" s=${20} w=${2.4} />`} l="Kuas" />${q.st ? html`<${T} id="stiker" n=${html`<${Gb} n=${stiker} />`} l="Stiker" />` : null}<${T} id="hapus" n=${html`<i class="hps"></i>`} l="Hapus" /><span class="tb">${[8, 16, 30].map(t => html`<button type="button" key=${t} class=${Math.abs(tebal - t) < 5 ? "on" : ""} aria-label=${{ 8: "Kuas tipis", 16: "Kuas sedang", 30: "Kuas tebal" }[t]} onClick=${() => { bunyi("ketuk"); setTebal(t); }}><i style=${`width:${t * 0.7 + 4}px;height:${t * 0.7 + 4}px`}></i></button>`)}</span></div>
    ${alat === "stiker" ? html`<div class="gi-stiker">${STIKER.map(s => html`<button type="button" key=${s} class=${stiker === s ? "on" : ""} aria-label=${s} onClick=${() => { bunyi("ketuk"); setStiker(s); }}><${Gb} n=${s} /></button>`)}</div>` : html`<${Palet} w=${w} setW=${c => { setW(c); if (alat === "hapus") setAlat("kuas"); }} />`}
    <${TombolSeni} simpan=${() => kv.current.toBlob(b => simpanPng(b))} ok=${ok} boleh=${ada >= 3} selesai=${() => benar("MasyaAllah, bagus sekali gambarnya!", 2800)} />`;
}

// ---------- Hubungkan titik ----------
const ANGKA_T = ["Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh"];
function Titik({ q, ok, benar, coba }) {
  const [n, setN] = useState(0), kk = useRef(null), nr = useRef(0), t = q.t, habis = n >= t.length;
  const ambil = i => { if (ok || i !== nr.current) return false; nr.current++; setN(nr.current); getar(9); bunyi("kata", nr.current % 8); if (q.x === 1 && i < 10) bicara(ANGKA_T[i], false, 0.1); if (nr.current === t.length) setTimeout(() => benar(q.n + "!", 2500), q.x === 1 && t.length < 11 ? 650 : 200); return true; };
  const dekat = e => { const r = kk.current.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 108 - 4, y = (e.clientY - r.top) / r.height * 108 - 4; let b = -1, j = 9; t.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < j && (i >= nr.current || b < 0)) { j = d; b = i; } }); return b; };
  return html`<div class="gi-kertas titik" ref=${kk} onPointerDown=${e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } const i = dekat(e); if (i >= 0 && i > nr.current) coba("t" + i + "." + nr.current); else ambil(i); }} onPointerMove=${e => { if (e.buttons || e.pointerType === "touch") ambil(dekat(e)); }}>
    <svg viewBox="-4 -4 108 108" role="img" aria-label=${habis ? q.n : `${t.length} titik, titik berikutnya nomor ${(n + 1) * q.x}`}>${habis ? html`<path class="jadi" d=${"M" + t.map(p => p.join(" ")).join("L") + "z"} fill=${q.w} />` : null}<path d=${n ? "M" + t.slice(0, n).map(p => p.join(" ")).join("L") : "M0 0"} class="gr" />
      ${habis ? null : t.map((p, i) => { const dx = p[0] - 50, dy = p[1] - 50, d = Math.hypot(dx, dy) || 1, a = 6.4; return html`<g key=${i} class=${i < n ? "ok" : i === n ? "kini" : ""}><circle cx=${p[0]} cy=${p[1]} r=${i === n ? 3.6 : 2.4} /><text x=${Math.max(0, Math.min(100, p[0] - dx / d * a))} y=${Math.max(2, Math.min(99, p[1] - dy / d * a)) + 2} text-anchor="middle">${(i + 1) * q.x}</text></g>`; })}</svg></div>`;
}
export const pecah = (t, n) => { let l = t.map(p => [...p]); while (l.length < n) { let j = 0, m = 0; l.forEach((p, i) => { const b = l[(i + 1) % l.length], d = Math.hypot(b[0] - p[0], b[1] - p[1]); if (d > m) { m = d; j = i; } }); if (m < 13) break; const a = l[j], b = l[(j + 1) % l.length]; l.splice(j + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); } return l; };

// ---------- Gosok dan tebak ----------
function Gosok({ q, ok, salah, benar, coba }) {
  const kv = useRef(null), lalu = useRef(null), jatah = useRef(0), S = 320;
  useEffect(() => { const c = kv.current; c.width = c.height = S; const x = c.getContext("2d"); x.fillStyle = "#8FA9B8"; x.fillRect(0, 0, S, S); x.fillStyle = "#A6BCC9"; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc((i * 73) % S, (i * 127) % S, 9, 0, 7); x.fill(); } }, []);
  const gosok = e => { const r = kv.current.getBoundingClientRect(), p = [(e.clientX - r.left) * S / r.width, (e.clientY - r.top) * S / r.height], a = lalu.current || p, x = kv.current.getContext("2d"); x.globalCompositeOperation = "destination-out"; x.lineWidth = q.t; x.lineCap = "round"; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(p[0] + 0.01, p[1]); x.stroke(); lalu.current = p; jatah.current += Math.hypot(p[0] - a[0], p[1] - a[1]); if (jatah.current > 150) { jatah.current = 0; bunyi("geser"); } };
  return html`<div class=${"gi-gosok" + (ok ? " buka" : "")}><${Gb} n=${q.a} /><canvas ref=${kv} role="img" aria-label="Gosok dengan jari untuk melihat gambarnya" onPointerDown=${e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } lalu.current = null; gosok(e); }} onPointerMove=${e => { if (e.buttons || e.pointerType === "touch") gosok(e); }} onPointerUp=${() => { lalu.current = null; }}></canvas></div>
    <div class="qb-op g" data-n=${q.op.length}>${q.op.map(a => html`<button type="button" key=${a} class=${ok ? (a === q.a ? "benar" : "redup") : salah.includes(a) ? "kena" : ""} aria-label=${a} onClick=${() => (a === q.a ? benar() : coba(a))}><${Gb} n=${a} /></button>`)}</div>`;
}

const ABC = [["A", "I", "L", "T", "H", "O"], ["1", "2", "3", "4", "5", "7", "0"], ["B", "C", "D", "E", "F", "J", "K", "M", "N", "P", "U", "V"], ["6", "8", "9", "G", "Q", "R", "S", "W", "X", "Y", "Z"], ["a", "b", "d", "e", "g", "k", "m", "n", "r", "s", "t", "u"]], NAMA_ANGKA = ["Nol", ...ANGKA_T.slice(0, 9)];
const TULIS_L = [["ا", "ب", "ت", "ث", "ن"], ["د", "ذ", "ر", "ز", "و", "ل"], ["ج", "ح", "خ", "س", "ش", "ك"], ["ص", "ض", "ط", "ظ", "ف", "ق"], ["ع", "غ", "م", "ه", "ي"]];
export const SENI = {
  warnai: { Isi: Warnai, buat: (k, r, ak) => [{ g: k < 6 ? (k < 4 ? ak(LEMBAR[k - 1])[0] : mozaik(...kd(k - 3, [6, 3], [8, 3]))) : mozaik(...kd(k - 5, [8, 4], [10, 4], [12, 5], [16, 6])) }] },
  gambar: { Isi: Papan, tanya: q => q.a, ucap: q => [q.a], buat: (k, r, ak, m, l) => [{ a: ak(IDE[m])[0], s: [1, 1, 2, 6, 8][l - 1], st: l >= 2 || m === "balita" }] },
  titik: { Isi: Titik, buat: (k, r, ak) => { const a = k <= 1 ? [0, 2] : k === 2 ? [0, 4] : k === 3 ? [2, 6] : k < 6 ? [4, 8] : [5, 10]; return ak(TITIK.slice(...a)).slice(0, 2).map(([n, t], i) => ({ n, t: pecah(t, kd(k, 0, 0, 8, 12, 16, 20, 24)), x: k >= 7 ? 5 : k >= 6 ? 2 : 1, w: ["#F6B92C", "#4FB3DF", "#F08DB5", "#5DB84E"][Math.floor(r() * 4)] })); } },
  abc: { Isi: IsiTulis, buat: (k, r, ak, m, l) => ak(ABC[l - 1]).slice(0, m === "balita" ? 3 : 5).map(a => ({ a, lt: 1, kata: /\d/.test(a) ? NAMA_ANGKA[+a] : ABJAD[a.toUpperCase()] })) },
  tulis: { Isi: IsiTulis, buat: (k, r, ak, m, l) => ak(TULIS_L[l - 1].filter(a => HURUF_AR.includes(a) || a === "ا")).slice(0, m === "balita" ? 3 : 5).map(a => ({ a })) },
  gosok: { Isi: Gosok, buat: (k, r, ak) => ak(BAYANG).slice(0, 5).map(a => ({ a, t: kd(k, 80, 66, 54, 44, 34, 28, 24), op: ak([a, ...ak(BAYANG.filter(x => x !== a)).slice(0, kd(k, 1, 2, 2, 3, 3, 5, 5))]) })) },
};
