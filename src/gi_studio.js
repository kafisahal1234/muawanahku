// v18.4 Studio gambar Games Islami: papan gambar berkuas banyak, belajar menggambar langkah demi langkah, kaligrafi, dan panggung tempat gambar anak bergerak.
// Goresan dicatat supaya bisa diputar ulang. Hasilnya masuk Karyaku di perangkat ini (gi_karya.js).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, Icon } from "./ui.js";
import { Gb, alamatGambar } from "./kuis_rupa.js";
import { bunyi } from "./kuis_suara.js";
import { getar } from "./kuis_dasar.js";
import { alamatAdegan } from "./adegan.js";
import { simpanKarya, LembarKarya } from "./gi_karya.js";
import { KERTAS } from "./gi_rupa_gambar.js";

export const CAT = ["#E5493B", "#F59A2F", "#F8D24A", "#A7D129", "#3FA34D", "#1F8F7A", "#4FB3DF", "#2F62C1", "#8A4FB8", "#F08DB5", "#8B5A33", "#F0C9A0", "#8794A0", "#2B3440", "#FFFFFF"];
const NAMA_CAT = ["Merah", "Jingga", "Kuning", "Hijau muda", "Hijau", "Hijau laut", "Biru muda", "Biru", "Ungu", "Merah muda", "Cokelat", "Krem", "Abu-abu", "Hitam", "Putih"];
export const Palet = ({ w, setW, daftar = CAT }) => html`<div class="gi-palet" role="group" aria-label="Pilih warna">${daftar.map(c => html`<button type="button" key=${c} class=${w === c ? "on" : ""} style=${`--wb:${c}`} aria-label=${NAMA_CAT[CAT.indexOf(c)] || "Warna"} aria-pressed=${w === c} onClick=${() => { bunyi("ketuk"); setW(c); }}></button>`)}</div>`;
const S = 720, kanvas = (w = S, h = S) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const acakan = b => { let a = (b * 48271 + 11) % 2147483647 || 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const muat = src => new Promise((ok, no) => { const g = new Image(); g.onload = () => ok(g); g.onerror = no; g.src = src; });
const svgGbr = d => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="720" height="720">${d}</svg>`);
const alamatKertas = id => svgGbr((KERTAS.find(k => k[0] === id) || KERTAS[0])[2]);

// ---------- kuas ----------
export const KUAS = [["kuas", "Kuas"], ["krayon", "Krayon"], ["neon", "Neon"], ["pelangi", "Pelangi"], ["kilau", "Kilau"], ["semprot", "Semprot"], ["ember", "Ember"], ["stiker", "Stiker"], ["hapus", "Hapus"]];
/** satu ruas goresan dari a ke b. t = {j jenis, w warna, b tebal}, z = catatan goresan itu (jarak dan acakan) */
function ruas(x, t, a, b, z) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), garis = (w, tb) => { x.strokeStyle = w; x.lineWidth = tb; x.lineCap = "round"; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0] + 0.01, b[1]); x.stroke(); }, r = z.r;
  if (t.j === "hapus") { x.save(); x.globalCompositeOperation = "destination-out"; garis("#000", t.b * 2.4); x.restore(); }
  else if (t.j === "krayon") { const n = Math.max(1, Math.ceil(d / 3)); x.save(); x.fillStyle = t.w; for (let i = 0; i < n; i++) { const p = i / n, cx = a[0] + (b[0] - a[0]) * p, cy = a[1] + (b[1] - a[1]) * p; for (let k = 0; k < 7 + t.b * 0.55; k++) { const s = r() * 6.283, q = Math.sqrt(r()) * t.b * 0.62; x.globalAlpha = 0.25 + r() * 0.5; const u = 1.4 + r() * 2.4; x.fillRect(cx + q * Math.cos(s), cy + q * Math.sin(s), u, u); } } x.restore(); }
  else if (t.j === "neon") { x.save(); x.shadowColor = t.w; x.shadowBlur = t.b * 1.7; garis(t.w, t.b * 0.8); garis(t.w, t.b * 0.8); x.restore(); garis("rgba(255,255,255,.92)", Math.max(2, t.b * 0.3)); }
  else if (t.j === "pelangi") garis(`hsl(${(z.d * 0.7) % 360} 88% 56%)`, t.b);
  else if (t.j === "kilau") { garis(t.w, t.b); const n = Math.ceil(d / 14); for (let i = 0; i < n; i++) if (r() < 0.8) { const p = r(), cx = a[0] + (b[0] - a[0]) * p + (r() - 0.5) * t.b * 1.9, cy = a[1] + (b[1] - a[1]) * p + (r() - 0.5) * t.b * 1.9, u = 3 + r() * t.b * 0.34; x.fillStyle = ["#FFFFFF", "#FFF1A8", "#FFD95A"][Math.floor(r() * 3)]; x.beginPath(); for (let k = 0; k < 8; k++) { const s = k * Math.PI / 4, q = k % 2 ? u * 0.3 : u; x.lineTo(cx + q * Math.cos(s), cy + q * Math.sin(s)); } x.closePath(); x.fill(); } }
  else if (t.j === "semprot") { x.save(); x.fillStyle = t.w; const n = Math.ceil((d + 6) / 5); for (let i = 0; i < n * 9; i++) { const p = r(), s = r() * 6.283, q = r() * t.b * 1.7; x.globalAlpha = 0.35 + r() * 0.4; x.beginPath(); x.arc(a[0] + (b[0] - a[0]) * p + q * Math.cos(s), a[1] + (b[1] - a[1]) * p + q * Math.sin(s), 1.2 + r() * 1.8, 0, 7); x.fill(); } x.restore(); }
  else if (t.j === "pena") { const s = -Math.PI / 4, ux = Math.cos(s) * t.b / 2, uy = Math.sin(s) * t.b / 2; x.fillStyle = t.w; x.strokeStyle = t.w; x.lineWidth = 2; x.lineJoin = "round"; x.beginPath(); x.moveTo(a[0] - ux, a[1] - uy); x.lineTo(a[0] + ux, a[1] + uy); x.lineTo(b[0] + ux, b[1] + uy); x.lineTo(b[0] - ux, b[1] - uy); x.closePath(); x.fill(); x.stroke(); }
  else garis(t.w, t.b);
  z.d += d;
}
/** ember: mengisi daerah yang tertutup garis */
function siram(x, p, w) {
  const G = x.getImageData(0, 0, S, S), d = new Uint32Array(G.data.buffer), px = Math.floor(p[0]), py = Math.floor(p[1]); if (px < 0 || py < 0 || px >= S || py >= S) return;
  const h = parseInt(w.slice(1), 16), baru = (0xff000000 | ((h & 255) << 16) | (h & 0xff00) | (h >> 16)) >>> 0, a0 = d[py * S + px]; if (a0 === baru) return;
  const beda = v => { const k = i => Math.abs(((v >>> i) & 255) - ((a0 >>> i) & 255)), al = (v >>> 24), a1 = a0 >>> 24; return a1 < 40 ? al >= 150 : k(0) + k(8) + k(16) + k(24) > 90; }, lihat = new Uint8Array(S * S), t = [py * S + px]; lihat[t[0]] = 1;
  while (t.length) { const i = t.pop(), X = i % S; d[i] = baru; const c = j => { if (!lihat[j]) { lihat[j] = 1; if (!beda(d[j])) t.push(j); else if (a0 >>> 24 < 40) { const v = d[j] >>> 24; if (v < 255) d[j] = d[j]; } } }; if (X) c(i - 1); if (X < S - 1) c(i + 1); if (i >= S) c(i - S); if (i < S * (S - 1)) c(i + S); }
  // tepi garis yang tembus pandang ikut terisi supaya tidak ada celah putih
  for (let i = 0; i < S * S; i++) if (lihat[i] && d[i] !== baru) { const al = d[i] >>> 24; if (al < 255 && a0 >>> 24 < 40) { const f = al / 255, k = s => Math.round(((d[i] >>> s) & 255) * f + ((baru >>> s) & 255) * (1 - f)); d[i] = (0xff000000 | (k(16) << 16) | (k(8) << 8) | k(0)) >>> 0; } }
  x.putImageData(G, 0, 0);
}
const tiru = (x, n, f) => { if (n < 2) return f(x); if (n === 2) { f(x); x.save(); x.translate(S, 0); x.scale(-1, 1); f(x); x.restore(); return; } for (let i = 0; i < n; i++) { x.save(); x.translate(S / 2, S / 2); x.rotate(i * Math.PI * 2 / n); if (i % 2) x.scale(1, -1); x.translate(-S / 2, -S / 2); f(x); x.restore(); } };
const _stk = {}; const stiker = async n => _stk[n] || (_stk[n] = await muat(alamatGambar(n).replace("%3Csvg%20", "%3Csvg%20width%3D%22240%22%20height%3D%22240%22%20")));
/** menjalankan satu catatan goresan g = {j, w, b, s benih, n stiker, p titik} dari titik ke-i sampai ke-k */
const jalankan = (x, g, sim, i, k, z) => { if (g.j === "ember") { siram(x, g.p[0], g.w); return; } if (g.j === "stiker") { const im = _stk[g.n]; if (im) tiru(x, sim, y => y.drawImage(im, g.p[0][0] - g.b * 3, g.p[0][1] - g.b * 3, g.b * 6, g.b * 6)); return; } for (let j = i; j < k; j++) { const a = g.p[Math.max(0, j - 1)], b = g.p[j], d0 = z.d, s0 = z.s; tiru(x, sim, y => { z.d = d0; z.r = acakan(s0 + j); ruas(y, g, a, b, z); }); } };

// ---------- papan ----------
const STIKER = ["bintang", "bulan", "matahari", "bunga", "kupu", "awan", "pohon", "ikan", "kucing", "mobil", "burung", "apel", "rumah", "masjid", "pelangi", "roket"];
const IKON = { kuas: "edit", hapus: "trash" };
const LambangKuas = ({ j, w }) => (j === "stiker" ? html`<${Gb} n="bintang" />` : j === "hapus" ? html`<i class="hps"></i>` : html`<svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true">${j === "ember" ? html`<path d="M9 5h20l-3 16H12z" fill="#8FA3B3" /><path d="M9 5h20l-.8 5H9.800z" fill=${w} /><path d="M31 8q6 7 1 11q-5-3-1-11z" fill=${w} />` : j === "pelangi" ? html`${["#E5493B", "#F59A2F", "#4FB04A", "#2F8FD0"].map((c, i) => html`<path key=${c} d=${`M4 ${8 + i * 3.4}Q14 ${i * 3.4 - 2} 22 ${8 + i * 3.4}T37 ${6 + i * 3.4}`} fill="none" stroke=${c} stroke-width="3.400" />`)}` : j === "krayon" ? html`<path d="M4 16Q12 4 20 13T36 8" fill="none" stroke=${w} stroke-width="8" stroke-dasharray="1.500 1.100" />` : j === "semprot" ? html`${Array.from({ length: 26 }, (_, i) => html`<circle key=${i} cx=${20 + Math.cos(i * 2.4) * (2 + i * 0.55)} cy=${12 + Math.sin(i * 2.4) * (1 + i * 0.36)} r="1.300" fill=${w} />`)}` : html`<path d="M4 16Q12 4 20 13T36 8" fill="none" stroke=${w} stroke-width="7" stroke-linecap="round" opacity=${j === "neon" ? 0.45 : 1} />${j === "neon" ? html`<path d="M4 16Q12 4 20 13T36 8" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" />` : null}${j === "kilau" ? html`<path d="M12 3l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500zM29 9l1.200 3 3 1.200-3 1.200-1.200 3-1.200-3-3-1.200 3-1.200z" fill="#FFD95A" />` : null}`}</svg>`);
/** q = {a judul/ajakan, s simetri, lk langkah belajar, pena kaligrafi {t, arti}, kt kertas awal} */
export function Papan({ q, ok, benar, maju, m }) {
  const adik = m === "balita", kv = useRef(null), st = useRef({ r: [], g: [], kini: null }), [w, setW] = useState(q.pena ? "#F0C75E" : q.lk ? "#2B3440" : CAT[7]), [alat, setAlat] = useState(q.pena ? "pena" : "kuas"), [tebal, setTebal] = useState(q.pena ? 34 : adik ? 28 : 14), [ada, setAda] = useState(0), [stk, setStk] = useState("bintang"), [kt, setKt] = useState(q.kt || "putih"), [ls, setLs] = useState(0), [ls0, setLs0] = useState(0), [pentas, setPentas] = useState(null), sim = q.s || 1;
  const belajar = q.lk && ls < q.lk.length, alatnya = q.pena ? [] : KUAS.filter(([id]) => !(adik && id === "semprot")).filter(([id]) => !(belajar && !["kuas", "hapus"].includes(id)));
  useEffect(() => { const c = kv.current; c.width = c.height = S; stiker("bintang").catch(() => { }); STIKER.forEach(n => stiker(n).catch(() => { })); }, []);
  const letak = e => { const r = kv.current.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * S / r.width * 10) / 10, Math.round((e.clientY - r.top) * S / r.height * 10) / 10]; };
  const ctx = () => kv.current.getContext("2d", { willReadFrequently: true });
  const ingat = () => { const c = kanvas(); c.getContext("2d").drawImage(kv.current, 0, 0); st.current.r = [...st.current.r.slice(-9), c]; };
  const turun = e => { if (ok || pentas) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } ingat(); const p = letak(e), g = { j: alat, w, b: alat === "stiker" ? 24 + tebal : tebal, n: stk, s: Math.floor(Math.random() * 1e6), p: [p] }, z = { d: 0, s: g.s }; st.current.g.push(g); jalankan(ctx(), g, sim, 0, 1, z); if (alat === "ember" || alat === "stiker") { bunyi(alat === "ember" ? "petik" : "pilih", 2); getar(8); } else st.current.kini = { g, z }; setAda(a => a + 1); };
  const geser = e => { const k = st.current.kini; if (!k || !(e.buttons || e.pointerType === "touch")) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [e], a = k.g.p.length; (l.length ? l : [e]).forEach(v => { const p = letak(v), t = k.g.p[k.g.p.length - 1]; if (Math.hypot(p[0] - t[0], p[1] - t[1]) > 2) k.g.p.push(p); }); jalankan(ctx(), k.g, sim, a, k.g.p.length, k.z); };
  const lepas = () => { st.current.kini = null; };
  const urung = () => { const r = st.current.r; if (!r.length) return; bunyi("batal"); const x = ctx(); x.clearRect(0, 0, S, S); x.drawImage(r[r.length - 1], 0, 0); st.current.r = r.slice(0, -1); st.current.g.pop(); setAda(Math.max(0, ada - 1)); };
  const judul = q.pena ? "Kaligrafi: " + q.pena.arti : q.lk ? q.nm : (q.a || "Gambarku").replace(/^Gambar /, "").replace(/[.!].*$/, "").replace(/^./, c => c.toUpperCase());
  const selesai = async () => {
    bunyi("pilih"); const c = kanvas(), x = c.getContext("2d"); if (q.pena) latarEmas(x); else x.drawImage(await muat(alamatKertas(kt)), 0, 0, S, S); if (q.pena) pinggirEmas(x); x.drawImage(kv.current, 0, 0); if (q.pena) { x.fillStyle = "#E9D9AE"; x.font = "600 26px Montserrat, Inter, sans-serif"; x.textAlign = "center"; x.fillText(q.pena.arti, S / 2, S - 74); }
    const k = await simpanKarya(c, judul, q.pena ? "kaligrafi" : q.lk ? "belajar" : "gambar"); setPentas({ k, kv: kv.current, g: st.current.g, sim, diam: !!q.pena, src: c.toDataURL("image/jpeg", 0.9) }); benar(q.pena ? "MasyaAllah, bagus sekali gambarnya!" : "Wah, berwarna sekali! Aku suka!");
  };
  if (pentas) return html`<${Pentas} d=${pentas} maju=${maju} judul=${judul} />`;
  const lanjut = () => { bunyi("petik", ls % 6); setLs(ls + 1); setLs0(ada); if (ls + 1 >= q.lk.length) { setAlat("ember"); setW(CAT[2]); } };
  const T = ([id, l]) => html`<button type="button" key=${id} class=${alat === id ? "on" : ""} aria-pressed=${alat === id} onClick=${() => { bunyi("ketuk"); setAlat(id); }}><${LambangKuas} j=${id} w=${w === "#FFFFFF" ? "#C9D3DA" : w} /><span>${l}</span></button>`;
  return html`${q.lk ? html`<p class="gs-lk" aria-live="polite">${belajar ? html`<b>Langkah ${ls + 1} dari ${q.lk.length}</b>Tebalkan garis putus-putus` : html`<b>Sekarang warnai!</b>Ketuk bagian gambarnya dengan ember`}</p>` : null}
    <div class=${"gi-kertas gs" + (q.pena ? " emas" : "")} style=${q.pena ? null : `background-image:url("${alamatKertas(kt)}")`}>
      ${q.lk && belajar ? html`<svg class="tuntun" viewBox="0 0 300 300" aria-hidden="true">${q.lk.slice(0, ls + 1).map((l, i) => l.map((d, j) => html`<path key=${i + "." + j} class=${i === ls ? "kini" : ""} pathLength=${i === ls ? 1 : null} d=${d} />`))}</svg>` : null}${q.pena ? html`<${Contoh} p=${q.pena} />` : null}
      <canvas ref=${kv} role="img" aria-label=${q.lk ? "Papan belajar menggambar " + q.nm : "Papan gambar"} onPointerDown=${turun} onPointerMove=${geser} onPointerUp=${lepas} onPointerCancel=${lepas}></canvas>${sim > 1 && !ada ? html`<span class="gi-sim" data-s=${sim} aria-hidden="true"></span>` : null}<button type="button" class="gi-urung" disabled=${!st.current.r.length || ok} aria-label="Batalkan goresan terakhir" onClick=${urung}><${Icon} n="undo" s=${20} w=${2.4} /></button></div>
    ${belajar ? html`<div class="gi-akhir satu"><button type="button" class="kl-lanjut" disabled=${ada <= ls0} onClick=${lanjut}>${ls + 1 < q.lk.length ? "Langkah berikutnya" : "Mulai mewarnai"}<${Icon} n="right" s=${20} w=${2.6} /></button></div>` : html`
    ${q.pena ? null : html`<div class="gs-alat" role="group" aria-label="Pilih alat">${alatnya.map(T)}</div>`}
    ${alat === "stiker" ? html`<div class="gi-stiker">${STIKER.map(s => html`<button type="button" key=${s} class=${stk === s ? "on" : ""} aria-label=${s} onClick=${() => { bunyi("ketuk"); setStk(s); }}><${Gb} n=${s} /></button>`)}</div>` : alat === "pelangi" || alat === "hapus" ? null : html`<${Palet} w=${w} daftar=${q.pena ? ["#F0C75E", "#FFFFFF", "#8FE0C9", "#FF9E80", "#9EC5FF", "#E7A6FF"] : CAT} setW=${setW} />`}
    <div class="gs-baris">${alat === "ember" ? null : html`<span class="tb" role="group" aria-label="Pilih ukuran">${(q.pena ? [22, 34, 48] : [7, 14, 28, 48]).map(t => html`<button type="button" key=${t} class=${Math.abs(tebal - t) < 3 ? "on" : ""} aria-label=${"Ukuran " + t} onClick=${() => { bunyi("ketuk"); setTebal(t); }}><i style=${`width:${t * 0.5 + 5}px;height:${t * 0.5 + 5}px`}></i></button>`)}</span>`}
      ${q.pena || q.lk ? null : html`<span class="kt" role="group" aria-label="Pilih kertas">${KERTAS.map(([id, n]) => html`<button type="button" key=${id} class=${kt === id ? "on" : ""} aria-label=${n} aria-pressed=${kt === id} style=${`background-image:url("${alamatKertas(id)}")`} onClick=${() => { bunyi("ketuk"); setKt(id); }}></button>`)}</span>`}</div>
    <div class="gi-akhir satu"><button type="button" class="kl-lanjut" disabled=${ada - ls0 < (q.lk ? 1 : 3) || ok} onClick=${selesai}>${q.pena ? "Selesai" : "Hidupkan gambarku"}</button></div>`}`;
}
// ---------- kaligrafi ----------
const latarEmas = x => { const g = x.createRadialGradient(S / 2, S / 2, 60, S / 2, S / 2, 520); g.addColorStop(0, "#1E4D45"); g.addColorStop(1, "#0C2925"); x.fillStyle = g; x.fillRect(0, 0, S, S); };
function pinggirEmas(x) { x.save(); x.strokeStyle = "#D9B04C"; x.lineWidth = 5; x.strokeRect(24, 24, S - 48, S - 48); x.lineWidth = 1.6; x.strokeRect(36, 36, S - 72, S - 72); [[36, 36], [S - 36, 36], [36, S - 36], [S - 36, S - 36]].forEach(([a, b]) => { x.save(); x.translate(a, b); for (const [r, w] of [[34, "#0E302B"], [28, "#D9B04C"], [17, "#0E302B"], [9, "#D9B04C"]]) { x.fillStyle = w; x.beginPath(); for (let i = 0; i < 16; i++) { const s = i * Math.PI / 8, q = i % 2 ? r * 0.76 : r; x.lineTo(q * Math.cos(s), q * Math.sin(s)); } x.closePath(); x.fill(); } x.restore(); }); x.restore(); }
function Contoh({ p }) {
  const c = useRef(null); useEffect(() => { let hidup = true; const k = c.current; k.width = k.height = S; const g = () => { if (!hidup) return; const x = k.getContext("2d"); latarEmas(x); pinggirEmas(x); x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "alphabetic"; const baris = p.t.split(" ").length > 2 ? [p.t.split(" ")[0], p.t.split(" ").slice(1).join(" ")] : [p.t]; let u = baris.length > 1 ? 190 : 330; const lb = () => { x.font = `${u}px LPMQ, Amiri, serif`; return Math.max(...baris.map(t => x.measureText(t).width)); }; while (lb() > S - 170) u -= 6;
    baris.forEach((t, i) => { const q = x.measureText(t), y = S / (baris.length + 1) * (i + 1) - 20 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2; x.fillStyle = "rgba(255,255,255,.2)"; x.fillText(t, S / 2, y); x.strokeStyle = "rgba(240,215,150,.85)"; x.lineWidth = 2; x.setLineDash([7, 7]); x.strokeText(t, S / 2, y); x.setLineDash([]); }); x.fillStyle = "rgba(233,217,174,.8)"; x.font = "600 26px Montserrat, Inter, sans-serif"; x.fillText(p.arti, S / 2, S - 74); };
    if (document.fonts && document.fonts.load) document.fonts.load("80px LPMQ", p.t).then(g, g); else g(); return () => { hidup = false; }; }, [p.t]); return html`<canvas class="contoh" ref=${c} aria-hidden="true"></canvas>`;
}

// ---------- panggung: goresan diputar ulang, lalu gambarnya bergerak ----------
const TEMPAT = [["jalan", "Halaman"], ["padang", "Padang"], ["malam", "Malam"], ["pasar", "Pasar"], ["kamar", "Kamar"]], GERAK = [["lompat", "Lompat"], ["terbang", "Terbang"], ["goyang", "Goyang"], ["jalan", "Jalan"], ["putar", "Putar"]];
/** potong pas sekeliling goresan */
function potong(c) { const n = 180, k = kanvas(n, n), x = k.getContext("2d"); x.drawImage(c, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data; let a = n, b = n, p = 0, q = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (d[(j * n + i) * 4 + 3] > 20) { if (i < a) a = i; if (i > p) p = i; if (j < b) b = j; if (j > q) q = j; } if (p <= a) return [0, 0, S, S]; const f = S / n, g = v => Math.max(0, Math.min(S, v)); a = g((a - 1) * f); b = g((b - 1) * f); return [a, b, g((p + 2) * f) - a, g((q + 2) * f) - b]; }
export const TombolPentas = ({ k, maju }) => { const [buka, setBuka] = useState(false); return html`<div class="gi-akhir"><button type="button" class="kl-kedua" onClick=${() => { bunyi("pilih"); setBuka([k]); }}><${Icon} n="download" s=${19} w=${2.4} />Simpan PDF</button><button type="button" class="kl-lanjut" onClick=${maju}>Lanjut</button></div>${buka ? html`<${LembarKarya} l=${buka} tutup=${() => setBuka(false)} />` : null}`; };
function Pentas({ d, maju, judul }) {
  const c = useRef(null), kt = useRef(potong(d.kv)).current, [tp, setTp] = useState("jalan"), [gr, setGr] = useState("lompat"), [hidup, setHidup] = useState(false), [a, b, w, h] = kt, sk = Math.min(1, 1.2 * h / w);
  useEffect(() => { if (d.diam) return; const k = c.current; k.width = Math.round(w); k.height = Math.round(h); const x = k.getContext("2d", { willReadFrequently: true }), L = kanvas(), y = L.getContext("2d", { willReadFrequently: true }), n = d.g.reduce((t, g) => t + g.p.length + 6, 0), tenang = matchMedia("(prefers-reduced-motion:reduce)").matches, lama = tenang ? 1 : Math.min(4200, 900 + n * 5), t0 = performance.now(); let i = 0, j = 0, z = null, hb = 0, rf = 0;
    const langkah = t => { const mau = Math.ceil(n * Math.min(1, (t - t0) / lama)); while (hb < mau && i < d.g.length) { const g = d.g[i]; if (!j) z = { d: 0, s: g.s }; if (j < g.p.length) { const u = Math.min(g.p.length, j + Math.max(1, mau - hb)); jalankan(y, g, d.sim, j, u, z); hb += u - j; j = u; } else { i++; j = 0; hb += 6; } } x.clearRect(0, 0, k.width, k.height); x.drawImage(L, -a, -b); if (i < d.g.length) rf = requestAnimationFrame(langkah); else { x.clearRect(0, 0, k.width, k.height); x.drawImage(d.kv, -a, -b); setHidup(true); bunyi("lulus", 2); } };
    rf = requestAnimationFrame(langkah); return () => cancelAnimationFrame(rf); }, []);
  if (d.diam) return html`<div class="gi-kertas gs-jadi"><img src=${d.src} alt=${judul} /></div><${TombolPentas} k=${d.k} maju=${maju} />`;
  const Pil = ({ l, v, set, label }) => html`<div class="gs-pil" role="group" aria-label=${label}>${l.map(([id, n]) => html`<button type="button" key=${id} class=${v === id ? "on" : ""} aria-pressed=${v === id} onClick=${() => { bunyi("ketuk"); set(id); }}>${n}</button>`)}</div>`;
  return html`<div class=${"gs-pentas" + (hidup ? " hidup g-" + gr : "")}><img class="lt" src=${alamatAdegan(tp)} alt="" /><div class="tk" style=${`aspect-ratio:${w}/${h};${h / w > 0.95 ? "height:74%" : `width:${Math.round(58 * Math.max(0.7, sk))}%`}`}><i class="by" aria-hidden="true"></i><canvas ref=${c} role="img" aria-label=${"Gambar " + judul + " bergerak"}></canvas></div></div>
    <${Pil} l=${GERAK} v=${gr} set=${setGr} label="Pilih gerak" /><${Pil} l=${TEMPAT} v=${tp} set=${setTp} label="Pilih tempat" /><${TombolPentas} k=${d.k} maju=${maju} />`;
}
