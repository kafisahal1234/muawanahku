// v11.3 Games Islami, bagian seni: Mewarnai, Hubungkan titik, Tulis ABC, Tulis hijaiyah, Gosok dan tebak.
// v18.4: papan gambar, belajar menggambar, dan kaligrafi di gi_studio.js; komik dan cerita di gi_tulis.js. Hasilnya masuk Karyaku di perangkat ini (gi_karya.js), tidak dikirim ke mana pun.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, Icon } from "./ui.js";
import { Gb, alamatGambar } from "./kuis_rupa.js";
import { bunyi, bicara } from "./kuis_suara.js";
import { getar } from "./kuis_dasar.js";
import { IsiTulis, HURUF_AR, BAYANG } from "./kuis_balita.js";
import { TITIK, IDE, ABJAD, KATA } from "./gi_isi.js";
import { CAT, Palet, Papan, TombolPentas } from "./gi_studio.js";
import { Komik, Cerita, buatKomik, buatCeritaku } from "./gi_tulis.js";
import { PEMANDANGAN, LANGKAH, KALIGRAFI } from "./gi_rupa_gambar.js";
import { simpanKarya } from "./gi_karya.js";

const urut = (n, f) => Array.from({ length: n }, (_, i) => f(i)), kd = (k, ...v) => v[Math.min(v.length, Math.max(1, k)) - 1];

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
const MOTIF = [["polos", "Polos"], ["gradasi", "Gradasi"], ["titik", "Titik"], ["garis", "Garis"], ["bintang", "Bintang"], ["sisik", "Sisik"]];
const muda = (w, p) => { const n = parseInt(w.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], putih = c[0] + c[1] + c[2] > 620; return "#" + c.map(v => Math.round(putih ? v * (1 - p * 0.45) : v + (255 - v) * p).toString(16).padStart(2, "0")).join(""); };
/** satu motif sebagai pola SVG */
const Pola = ({ w, mt }) => { const id = `${mt}-${w.slice(1)}`, a = muda(w, 0.55); if (mt === "gradasi") return html`<linearGradient id=${id} x1="0" y1="0" x2="0.300" y2="1"><stop offset="0" stop-color=${muda(w, 0.7)} /><stop offset="1" stop-color=${w} /></linearGradient>`;
  return html`<pattern id=${id} width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill=${w} />${mt === "titik" ? html`<circle cx="4" cy="4" r="2.600" fill=${a} /><circle cx="12" cy="12" r="2.600" fill=${a} />` : mt === "garis" ? html`<path d="M-4 4L4 -4M0 16L16 0M12 20L20 12" stroke=${a} stroke-width="4" />` : mt === "bintang" ? html`<path d="M8 2.500l1.600 3.700 4 .4-3 2.700.9 4L8 11.200l-3.500 2.100.9-4-3-2.700 4-.4z" fill=${a} />` : html`<path d="M0 0a8 8 0 0 0 16 0M-8 8a8 8 0 0 0 16 0a8 8 0 0 0 16 0" fill="none" stroke=${a} stroke-width="2.200" />`}</pattern>`; };
function Warnai({ q, m, ok, benar, maju }) {
  const [w, setW] = useState(CAT[0]), [mt, setMt] = useState("polos"), [isi, setIsi] = useState({}), [riwayat, setRiwayat] = useState([]), [karya, setKarya] = useState(null), sv = useRef(null), n = q.g[1].length, jml = Object.keys(isi).length, bg = q.g[3], tarik = useRef(null);
  const warna = i => { const v = isi[i]; return !v ? "#fff" : v[1] === "polos" ? v[0] : `url(#${v[1]}-${v[0].slice(1)})`; }, pola = [...new Set(Object.values(isi).filter(v => v[1] !== "polos").map(v => v.join("|")))].map(x => x.split("|"));
  const cat = i => { if (ok || karya) return; const v = isi[i]; if (tarik.current === null) setRiwayat([...riwayat.slice(-40), isi]); if (tarik.current !== null && v && v[0] === w && v[1] === mt) return; const b = { ...isi }; if (v && v[0] === w && v[1] === mt) delete b[i]; else b[i] = [w, mt]; setIsi(b); bunyi("petik", 1 + i % 6); getar(8); };
  const daerah = e => { const el = document.elementFromPoint(e.clientX, e.clientY); const i = el && el.getAttribute && el.getAttribute("data-i"); return i === null || i === undefined || i === false ? -1 : +i; };
  const selesai = async () => { bunyi("pilih"); try { const c = document.createElement("canvas"); c.width = c.height = 1000; const x = c.getContext("2d"), s = sv.current.cloneNode(true); s.setAttribute("width", 1000); s.setAttribute("height", 1000); s.setAttribute("xmlns", "http://www.w3.org/2000/svg"); s.querySelectorAll("path[data-i],path.hias").forEach(p => { p.setAttribute("stroke", "#2B3440"); p.setAttribute("stroke-width", "3"); p.setAttribute("stroke-linejoin", "round"); }); x.fillStyle = "#fff"; x.fillRect(0, 0, 1000, 1000);
      const g = new Image(); await new Promise((y, t) => { g.onload = y; g.onerror = t; g.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s)); }); x.drawImage(g, 0, 0, 1000, 1000); setKarya(await simpanKarya(c, q.g[0], "warna")); } catch (e) { setKarya({ gagal: 1 }); } benar("Wah, berwarna sekali! Aku suka!"); };
  const Bagian = (a, b) => q.g[1].slice(a, b).map((d, j) => { const i = a + j; return html`<path key=${i} data-i=${i} d=${d} fill=${warna(i)} role="button" tabindex="0" aria-label=${`Bagian ${i + 1} dari ${n}`} onKeyDown=${e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cat(i); } }} />`; });
  return html`<div class=${"gi-kertas warna" + (karya ? " hidup" : "")} onPointerDown=${e => { const i = daerah(e); if (i < 0) return; try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (x) { } cat(i); tarik.current = i; }} onPointerMove=${e => { if (tarik.current === null || !(e.buttons || e.pointerType === "touch")) return; const i = daerah(e); if (i >= 0 && i !== tarik.current) { tarik.current = i; cat(i); } }} onPointerUp=${() => { tarik.current = null; }} onPointerCancel=${() => { tarik.current = null; }}><svg ref=${sv} viewBox="0 0 300 300" role="group" aria-label=${"Gambar " + q.g[0]}><defs>${pola.map(([c, p]) => html`<${Pola} key=${p + c} w=${c} mt=${p} />`)}</defs>${bg ? bg.map(([k, a, b, x, y, g], i) => html`<g key=${i} class=${k ? "hd-" + k : ""} style=${`--i:${i};transform-origin:${x || 0}px ${y || 0}px`}>${Bagian(a, b)}${g ? html`<path class="hias" d=${g} fill="none" stroke-linecap="round" />` : null}</g>`) : html`<g class="hd-utuh">${Bagian(0, n)}<path class="hias" d=${q.g[2] || "M0 0"} fill="none" stroke-linecap="round" /></g>`}${bg && q.g[2] ? html`<path class="hias" d=${q.g[2]} fill="none" stroke-linecap="round" />` : null}</svg>
      ${karya ? null : html`<button type="button" class="gi-urung" disabled=${!riwayat.length || ok} aria-label="Batalkan warna terakhir" onPointerDown=${e => e.stopPropagation()} onClick=${() => { bunyi("batal"); setIsi(riwayat[riwayat.length - 1]); setRiwayat(riwayat.slice(0, -1)); }}><${Icon} n="undo" s=${20} w=${2.4} /></button>`}</div>
    ${karya ? (karya.gagal ? html`<div class="gi-akhir satu"><button type="button" class="kl-lanjut" onClick=${maju}>Lanjut</button></div>` : html`<${TombolPentas} k=${karya} maju=${maju} />`) : html`<${Palet} w=${w} setW=${setW} />
    <div class="gs-motif" role="group" aria-label="Pilih motif">${MOTIF.map(([id, l]) => html`<button type="button" key=${id} class=${mt === id ? "on" : ""} aria-label=${"Motif " + l} aria-pressed=${mt === id} onClick=${() => { bunyi("ketuk"); setMt(id); }}><svg viewBox="0 0 32 32" aria-hidden="true"><defs><${Pola} w=${w === "#FFFFFF" ? "#DCE3E8" : w} mt=${id === "polos" ? "gradasi" : id} /></defs><circle cx="16" cy="16" r="15" fill=${id === "polos" ? w : `url(#${id}-${(w === "#FFFFFF" ? "#DCE3E8" : w).slice(1)})`} /></svg></button>`)}</div>
    <div class="gi-akhir satu"><button type="button" class="kl-lanjut" disabled=${jml < Math.min(n, m === "balita" ? 3 : Math.ceil(n * 0.5)) || ok} onClick=${selesai}>Hidupkan gambarku</button></div>`}`;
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
  useEffect(() => { const c = kv.current; c.width = c.height = S; const x = c.getContext("2d"); const gd = x.createLinearGradient(0, 0, S, S); ["#F2836B", "#F6B94A", "#7CC36A", "#4DB2C9", "#8C78D8"].forEach((w, i) => gd.addColorStop(i / 4, w)); x.fillStyle = gd; x.fillRect(0, 0, S, S); x.fillStyle = "rgba(255,255,255,.32)"; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc((i * 73) % S, (i * 127) % S, 9, 0, 7); x.fill(); } }, []);
  const gosok = e => { const r = kv.current.getBoundingClientRect(), p = [(e.clientX - r.left) * S / r.width, (e.clientY - r.top) * S / r.height], a = lalu.current || p, x = kv.current.getContext("2d"); x.globalCompositeOperation = "destination-out"; x.lineWidth = q.t; x.lineCap = "round"; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(p[0] + 0.01, p[1]); x.stroke(); lalu.current = p; jatah.current += Math.hypot(p[0] - a[0], p[1] - a[1]); if (jatah.current > 150) { jatah.current = 0; bunyi("geser"); } };
  return html`<div class=${"gi-gosok" + (ok ? " buka" : "")}><${Gb} n=${q.a} /><canvas ref=${kv} role="img" aria-label="Gosok dengan jari untuk melihat gambarnya" onPointerDown=${e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } lalu.current = null; gosok(e); }} onPointerMove=${e => { if (e.buttons || e.pointerType === "touch") gosok(e); }} onPointerUp=${() => { lalu.current = null; }}></canvas></div>
    <div class="qb-op g" data-n=${q.op.length}>${q.op.map(a => html`<button type="button" key=${a} class=${ok ? (a === q.a ? "benar" : "redup") : salah.includes(a) ? "kena" : ""} aria-label=${a} onClick=${() => (a === q.a ? benar() : coba(a))}><${Gb} n=${a} /></button>`)}</div>`;
}

const ABC = [["A", "I", "L", "T", "H", "O"], ["1", "2", "3", "4", "5", "7", "0"], ["B", "C", "D", "E", "F", "J", "K", "M", "N", "P", "U", "V"], ["6", "8", "9", "G", "Q", "R", "S", "W", "X", "Y", "Z"], ["a", "b", "d", "e", "g", "k", "m", "n", "r", "s", "t", "u"]], NAMA_ANGKA = ["Nol", ...ANGKA_T.slice(0, 9)];
const TULIS_L = [["ا", "ب", "ت", "ث", "ن"], ["د", "ذ", "ر", "ز", "و", "ل"], ["ج", "ح", "خ", "س", "ش", "ك"], ["ص", "ض", "ط", "ظ", "ف", "ق"], ["ع", "غ", "م", "ه", "ي"]];
// huruf yang sudah ditulis dikumpulkan; setelah huruf terakhir menjadi satu lembar di Karyaku
let _tulisan = [];
function Menulis(p) {
  const { q } = p, jadi = kv => { if (!q.i) _tulisan = []; const c = document.createElement("canvas"); c.width = kv.width; c.height = kv.height; c.getContext("2d").drawImage(kv, 0, 0); _tulisan.push([c, q.gb]); if (q.i === q.n - 1) lembarTulis(_tulisan, q.lt).catch(() => { }); };
  return html`<${IsiTulis} ...${p} jadi=${jadi} />`;
}
async function lembarTulis(l, lt) {
  const kata = l[0][0].width > l[0][0].height, kol = kata ? 1 : l.length > 3 ? 2 : 1, brs = Math.ceil(l.length / kol), W = 900, sw = (W - 60) / kol, sh = kata ? 260 : Math.min(sw, 330), c = document.createElement("canvas"); c.width = W; c.height = 60 + brs * sh; const x = c.getContext("2d"); x.fillStyle = "#FFFDF6"; x.fillRect(0, 0, W, c.height); x.strokeStyle = "#CFE3EE"; x.lineWidth = 2; for (let y = 60; y < c.height; y += 52) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  for (let i = 0; i < l.length; i++) { const [k, g] = l[i], a = 30 + (i % kol) * sw, b = 30 + Math.floor(i / kol) * sh, gt = g && alamatGambar(g), lg = gt ? sw * 0.34 : 0, s = Math.min((sw - lg - 20) / k.width, (sh - 20) / k.height), tw = k.width * s + (gt ? lg * 0.8 : 0), ax = a + (sw - tw) / 2; x.drawImage(k, ax, b + (sh - k.height * s) / 2, k.width * s, k.height * s);
    if (gt) { const im = new Image(); await new Promise(y => { im.onload = im.onerror = y; im.src = gt.replace("%3Csvg%20", "%3Csvg%20width%3D%22300%22%20height%3D%22300%22%20"); }); const u = Math.min(lg * 0.75, sh * 0.6); try { x.drawImage(im, ax + k.width * s + 8, b + (sh - u) / 2, u, u); } catch (e) { } } }
  await simpanKarya(c, kata ? "Kata yang kutulis" : lt ? "Aku bisa menulis" : "Tulisan hijaiyahku", "tulis");
}
// gambar yang baru saja muncul tidak keluar lagi pada giliran berikutnya
const _lalu = {}, giliran = (kunci, l, nama) => { const s = l.filter(x => !(_lalu[kunci] || []).includes(nama(x))), a = s.length ? s : l, x = a[Math.floor(Math.random() * a.length)]; _lalu[kunci] = [nama(x), ...(_lalu[kunci] || [])].slice(0, Math.min(3, l.length - 1)); return x; };
export const SENI = {
  warnai: { Isi: Warnai, jeda: 1, buat: (k, r, ak) => [{ g: k < 3 ? giliran("lembar" + k, LEMBAR[k], x => x[0]) : k < 6 || r() < 0.5 ? giliran("pandang", PEMANDANGAN, x => x[0]) : mozaik(...kd(k - 5, [8, 4], [10, 4], [12, 5], [16, 6])) }] },
  gambar: { Isi: Papan, jeda: 1, tanya: q => q.a, ucap: q => [q.a], buat: (k, r, ak, m, l) => [{ a: giliran("ide" + m, IDE[m], x => x), s: [1, 1, 2, 6, 8][l - 1] }] },
  langkah: { Isi: Papan, jeda: 1, tanya: q => "Belajar menggambar " + q.nm.toLowerCase(), ucap: () => ["Ikuti garisnya, satu per satu!"], buat: (k, r, ak, m, l) => [giliran("langkah" + l, LANGKAH.filter(x => x[1] === l), x => x[0])].map(x => ({ nm: x[0], lk: x[2] })) },
  kaligrafi: { Isi: Papan, jeda: 1, tanya: q => q.pena.arti, ucap: () => ["Ikuti hurufnya pelan-pelan dengan pena."], buat: (k, r, ak, m, l) => [giliran("kaligrafi" + l, KALIGRAFI[l - 1], x => x[0])].map(([t, arti]) => ({ pena: { t, arti } })) },
  komik: { Isi: Komik, jeda: 1, tanya: q => q.a, ucap: () => ["Ayo bikin komikmu sendiri!"], buat: buatKomik },
  cerita: { Isi: Cerita, jeda: 1, ucap: () => ["Lihat gambarnya, lalu tulis ceritamu!"], buat: buatCeritaku },
  titik: { Isi: Titik, buat: (k, r, ak) => { const a = k <= 1 ? [0, 2] : k === 2 ? [0, 4] : k === 3 ? [2, 6] : k < 6 ? [4, 8] : [5, 10]; return ak(TITIK.slice(...a)).slice(0, 2).map(([n, t], i) => ({ n, t: pecah(t, kd(k, 0, 0, 8, 12, 16, 20, 24)), x: k >= 7 ? 5 : k >= 6 ? 2 : 1, w: ["#F6B92C", "#4FB3DF", "#F08DB5", "#5DB84E"][Math.floor(r() * 4)] })); } },
  abc: { Isi: Menulis, buat: (k, r, ak, m, l) => { const kata = m === "anak" && l >= 4 ? KATA.filter(x => (l === 4 ? x[1].length < 5 : x[1].length === 5)) : null; return (kata ? ak(kata).slice(0, 3).map(([gb, a]) => ({ a, lt: 1, gb, kata: a[0] + a.slice(1).toLowerCase() + "!" })) : ak(ABC[l - 1]).slice(0, m === "balita" ? 3 : 5).map(a => { const t = /\d/.test(a) ? "" : ABJAD[a.toUpperCase()]; return { a, lt: 1, kata: t || NAMA_ANGKA[+a], gb: t ? t.replace(/.* |\.$/g, "") : null }; })).map((q, i, s) => ({ ...q, i, n: s.length })); } },
  tulis: { Isi: Menulis, buat: (k, r, ak, m, l) => ak(TULIS_L[l - 1].filter(a => HURUF_AR.includes(a) || a === "ا")).slice(0, m === "balita" ? 3 : 5).map((a, i, s) => ({ a, i, n: s.length })) },
  gosok: { Isi: Gosok, buat: (k, r, ak) => ak(BAYANG).slice(0, 5).map(a => ({ a, t: kd(k, 80, 66, 54, 44, 34, 28, 24), op: ak([a, ...ak(BAYANG.filter(x => x !== a)).slice(0, kd(k, 1, 2, 2, 3, 3, 5, 5))]) })) },
};
