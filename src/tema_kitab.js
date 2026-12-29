// v8.55 Tampilan terang / gelap khusus menu Fiqih & Kitab (Maktabah, pembaca kitab, Safinah/Jazariyah).
// Pilihan disimpan di HP (mq:kitab.tema): "terang" / "gelap" / kosong = ikut aplikasi. Tombol jelas (ikon + tulisan) di kepala layar.
// Selama ada layar Fiqih/Kitab terbuka, tema aplikasi ditimpa; saat semua ditutup, tema aplikasi dikembalikan.
import { useState, useEffect } from "preact/hooks";
import { html, Icon } from "./ui.js";

const K = "mq:kitab.tema";
const baca = () => { try { return localStorage.getItem(K) || ""; } catch (e) { return ""; } };
let _n = 0, _asli;
const akar = () => document.documentElement;
function terapkan(t) { const r = akar(); if (t) r.dataset.tema = t; else if (_asli == null) delete r.dataset.tema; else r.dataset.tema = _asli; }
export const temaKitab = baca;
// tema yang sedang berlaku di layar kitab
export const efektif = () => baca() || (_n ? _asli : akar().dataset.tema) || "terang";
export function setTemaKitab(t) {
  try { t ? localStorage.setItem(K, t) : localStorage.removeItem(K); } catch (e) { }
  if (_n) terapkan(t);
  window.dispatchEvent(new Event("mq-kitab-tema"));
}
export function useTemaKitab() {
  const [t, setT] = useState(baca);
  useEffect(() => {
    if (_n++ === 0) _asli = akar().dataset.tema;
    const f = () => setT(baca());
    window.addEventListener("mq-kitab-tema", f);
    return () => { window.removeEventListener("mq-kitab-tema", f); if (--_n === 0) { const r = akar(); if (_asli == null) delete r.dataset.tema; else r.dataset.tema = _asli; } };
  }, []);
  useEffect(() => { terapkan(t); }, [t]);
  return t;
}
// tombol di kepala layar: menunjukkan tampilan yang akan dipilih (ikon + tulisan, tidak tersembunyi)
export function TombolTema({ kelas = "" }) {
  const [, segar] = useState(0); // ikut berganti walau induknya tidak digambar ulang
  useEffect(() => { const f = () => segar(n => n + 1); window.addEventListener("mq-kitab-tema", f); f(); return () => window.removeEventListener("mq-kitab-tema", f); }, []);
  const g = efektif() === "gelap";
  return html`<button type="button" class=${"tk-btn " + kelas} aria-label=${g ? "Ganti ke tampilan terang" : "Ganti ke tampilan gelap"} onClick=${() => setTemaKitab(g ? "terang" : "gelap")}>
    <${Icon} n=${g ? "sun" : "moon"} s=${16} w=${2.1} /><span>${g ? "Terang" : "Gelap"}</span></button>`;
}
// pilihan lengkap (di lembar pengaturan baca)
export function PilihTema() {
  const t = baca();
  return html`<div class="mk-pil2 tiga">${[["terang", "Terang", "sun"], ["gelap", "Gelap", "moon"], ["", "Ikuti aplikasi", "layers"]].map(([v, j, ic]) => html`<button type="button" class=${t === v ? "on" : ""} onClick=${() => setTemaKitab(v)}><${Icon} n=${ic} s=${18} /><b>${j}</b></button>`)}</div>`;
}
