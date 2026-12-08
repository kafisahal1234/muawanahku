// v6.34 Geser kiri/kanan untuk pindah tab bawah (seperti Instagram), keputusan pengguna.
// - Hanya di layar tab (Beranda, Cari, Kabar, …), bukan di layar bertumpuk (di sana geser tepi kiri = kembali).
// - Layar ikut jari; dilepas cukup jauh/cepat → tab sebelah meluncur masuk, kurang → memantul kembali.
// - Tidak aktif di atas daftar yang bisa digeser mendatar (story, geseran poster Beranda, pilihan bertab, tabel),
//   kolom isian, lembar/popup, tab bawah, dan di PC / "kurangi gerakan".
import { nav, adaPopup } from "./ui.js";
import * as TR from "./transisi.js";
let daftar = [];
export const aturDaftarTab = keys => { daftar = keys || []; };
const POPUP = ".sheet-bg,.ig-ks-bg,.qr-modal,.foto-lb,.pad-lb,.pd-bg,.se-wrap,.story-ed,.sv-buka";
const TOLAK = "input,textarea,select,canvas,video,[data-tanpa-tarik],.bnav,.seg,.chips,.hg-track,.sb-track,.al-geser,.ab9,.tbl-wrap,table";
function bisaGeserMendatar(el, akar) {
  for (let n = el; n && n !== akar && n.nodeType === 1; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 2) { const ox = getComputedStyle(n).overflowX; if (ox === "auto" || ox === "scroll") return true; }
  }
  return false;
}
export function pasangGeserTab() {
  let g = null;
  const pulih = (s, pantul) => { const el = s.el; if (!el) return;
    if (pantul && el.isConnected) { el.style.transition = "transform .3s cubic-bezier(.3,1.2,.5,1)"; el.style.transform = "translate3d(0,0,0)";
      setTimeout(() => { el.style.transition = ""; el.style.transform = ""; el.classList.remove("gk-seret"); }, 320); }
    else { el.style.transition = ""; el.style.transform = ""; el.classList.remove("gk-seret"); } };
  function gerak(e) {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y, now = performance.now();
    if (!g.jalan) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx) * 0.7) { const s = g; g = null; s.henti(); return; } // menggulir atas-bawah
      const i = daftar.indexOf(nav.tab); g.ke = daftar[i + (dx < 0 ? 1 : -1)] || null; g.arah = dx < 0 ? 1 : -1;
      if (i < 0) { const s = g; g = null; s.henti(); return; }
      g.jalan = true; g.x0 = t.clientX - Math.sign(dx) * 10; g.el.classList.add("gk-seret"); g.el.style.transition = "none";
    }
    let d = t.clientX - g.x0; if (!g.ke || Math.sign(d) !== -g.arah) d = d * 0.25; // tidak ada tab di sisi itu → tahan
    g.v = (d - g.d) / Math.max(1, now - g.t); g.d = d; g.t = now;
    if (!g.raf) { const s = g; s.raf = requestAnimationFrame(() => { s.raf = 0; if (g === s) s.el.style.transform = `translate3d(${s.d}px,0,0)`; }); }
    if (e.cancelable) e.preventDefault();
  }
  function lepas() {
    if (!g) return; const s = g; g = null; s.henti(); if (s.raf) cancelAnimationFrame(s.raf);
    if (!s.jalan) return;
    const W = window.innerWidth, jadi = s.ke && Math.sign(s.d) === -s.arah && (Math.abs(s.d) > W * 0.25 || (Math.abs(s.v) > 0.4 && Math.sign(s.v) === -s.arah && Math.abs(s.d) > 24));
    if (!jadi || nav.top || !s.el.isConnected) return pulih(s, true);
    s.el.style.transform = `translate3d(${s.d}px,0,0)`;
    const p = TR.potret(); pulih(s, false);
    try { navigator.vibrate && navigator.vibrate(5); } catch (e) { }
    nav.setTab(s.ke, "geser"); TR.geserTab(p, s.d, s.arah, s.v);
  }
  document.addEventListener("touchstart", e => {
    if (g || e.touches.length !== 1 || !nav.user || nav.top || adaPopup() || !TR.bolehGerak() || daftar.length < 2) return;
    const t = e.touches[0], W = window.innerWidth; if (t.clientX < 24 || t.clientX > W - 24) return; // tepi layar = gestur sistem HP
    if (document.querySelector(POPUP)) return;
    const el = document.querySelector(".app > .scr"); if (!el || !el.contains(e.target)) return;
    if (e.target.closest && e.target.closest(TOLAK)) return;
    if (bisaGeserMendatar(e.target, el)) return;
    g = { x: t.clientX, y: t.clientY, x0: t.clientX, d: 0, v: 0, t: performance.now(), el, jalan: false, raf: 0 };
    g.henti = TR.lacakSentuh(e.target, { gerak, lepas });
  }, { passive: true });
}
