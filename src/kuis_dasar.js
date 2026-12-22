// v8.99 Kuis Islami: simpanan kemajuan (di HP) dan bagian tampilan yang dipakai level kuis (kuis_level.js) dan permainan (kuis_game.js).
// mq:kuis-main[:<akun>] {poin, b: {tema: {level: bintang}}, hari: {t, n}, lihat: {kunci: kali}, akhir: tema, g: {permainan: {tk, b, n}}}. Tamu memakai kunci tanpa akun.
import { useState, useEffect } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import * as L from "./logic.js";
import { pelaku } from "./kabar.js";

let _d = null, _k = "";
const kunci = () => "mq:kuis-main" + (pelaku() ? ":" + pelaku() : "");
export const data = () => { const k = kunci(); if (!_d || _k !== k) { _k = k; _d = null; try { _d = JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { } _d = { poin: 0, b: {}, hari: { t: "", n: 0 }, lihat: {}, akhir: "", g: {}, ...(_d || {}) }; } return _d; };
export const simpan = () => { try { localStorage.setItem(_k, JSON.stringify(_d)); } catch (e) { } };
export const beruntunHari = () => { const h = data().hari, k = L.today(); return h.t === k || h.t === L.addDays(k, -1) ? h.n : 0; };
const PANGKAT = [[0, "Pemula"], [150, "Rajin"], [400, "Terampil"], [900, "Mahir"], [1800, "Cemerlang"]];
export const pangkat = p => { const i = PANGKAT.reduce((a, x, j) => (p >= x[0] ? j : a), 0), n = PANGKAT[i + 1]; return { nama: PANGKAT[i][1], ke: n && n[1], sisa: n ? n[0] - p : 0, isi: n ? (p - PANGKAT[i][0]) / (n[0] - PANGKAT[i][0]) : 1 }; };
/** menambah poin + hari main; mengembalikan nama tingkat baru bila naik */
export function catatMain(poin) {
  const d = data(), k = L.today(), dulu = pangkat(d.poin).nama; d.poin += poin;
  if (d.hari.t !== k) d.hari = { t: k, n: d.hari.t === L.addDays(k, -1) ? d.hari.n + 1 : 1 };
  simpan(); const kini = pangkat(d.poin).nama; return kini !== dulu ? kini : "";
}
export const getar = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
export const tenang = () => { try { return matchMedia("(prefers-reduced-motion:reduce)").matches; } catch (e) { return false; } };
export const arabSaja = t => /^[\u0600-\u06FF\s]+$/.test(t);

export const Kepala = ({ judul, onBack, kanan }) => html`<header class="kl-h"><button type="button" class="kl-x" aria-label="Kembali" onClick=${onBack || (() => nav.back())}><${Icon} n="left" s=${24} /></button><h1>${judul}</h1>${kanan || null}</header>`;
export const Bintang = ({ n, s = 16 }) => html`<span class="kl-bt" role="img" aria-label=${n + " dari 3 bintang"}>${[1, 2, 3].map(i => html`<i class=${i <= n ? "on" : ""}><${Icon} n="star" s=${s} w=${2} /></i>`)}</span>`;
export const Bintang3 = ({ b }) => html`<div class="kl-bt3" role="img" aria-label=${b + " dari 3 bintang"}>${[1, 2, 3].map(i => html`<i class=${i <= b ? "on" : ""} style=${`--n:${i}`}><${Icon} n="star" s=${i === 2 ? 64 : 50} w=${1.4} /></i>`)}</div>`;
/** angka yang menghitung naik sekali saat tampil */
export function Angka({ n, awal = "", jeda = 500 }) {
  const [v, setV] = useState(tenang() ? n : 0);
  useEffect(() => { if (tenang()) { setV(n); return; } let id, t0 = 0; const jln = t => { if (!t0) t0 = t; const p = Math.min(1, (t - t0) / 700); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) id = requestAnimationFrame(jln); }; const w = setTimeout(() => { id = requestAnimationFrame(jln); }, jeda); return () => { clearTimeout(w); cancelAnimationFrame(id); }; }, [n]);
  return html`<span aria-hidden="true">${awal}${v.toLocaleString("id-ID")}</span><span class="kl-sr">${awal}${n.toLocaleString("id-ID")}</span>`;
}
const PUJI = ["Benar", "Tepat sekali", "Alhamdulillah, benar", "Bagus, benar", "Betul"];
export const puji = (i, run) => (run >= 3 ? `MasyaAllah, ${run} benar beruntun` : PUJI[i % PUJI.length]);
