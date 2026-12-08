// v6.28–6.29 Geser dari tepi kiri layar ke kanan = kembali (seperti iPhone). Tombol kembali di kepala tetap ada.
// v6.29: layar sebelumnya terlihat di belakang (potret dari transisi.js), bergeser masuk mengikuti jari & meredup;
// dilepas cukup jauh/cepat → meluncur sampai pas dengan kecepatan jari; kurang → memantul kembali.
// - Hanya di layar bertumpuk, tidak saat popup terbuka, tidak di layar yang punya geser samping sendiri.
// - Safari di browser biasa (bukan aplikasi terpasang) sudah punya geser kembali sendiri → tidak dipasang.
// - Listener touchmove non-pasif hanya dipasang selama gestur berlangsung (lihat tarik.js, zoom.js).
import { nav, adaPopup, potretBawah } from "./ui.js";
import * as TR from "./transisi.js";
const TEPI = 26;
const KECUALI = new Set(["quranHalaman", "tandaTangan", "story", "storyBaru", "albumBaru"]);
const POPUP = ".sheet-bg,.ig-ks-bg,.qr-modal,.foto-lb,.pad-lb,.dm-aksi-bg,.pd-bg,.se-wrap,.story-ed,.sv-buka";
export function pasangGeserKembali() {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let mandiri = false; try { mandiri = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { }
  if (ios && !mandiri) return;
  let g = null;
  const lepasDengar = () => { if (g && g.henti) g.henti(); };
  // potret layar sebelumnya di belakang (dibuat saat jari menyentuh tepi; bila menyentuh tombol, baru saat mulai menggeser)
  const siapkanBawah = s => { if (s.L !== undefined) return; const p = potretBawah(), W = s.W; let L = null;
    if (p) { L = TR.buatLapis(p, 1); L.style.visibility = "hidden"; L._redup.style.visibility = "hidden"; L.style.transform = `translate3d(${-W * TR.GESER_BAWAH}px,0,0)`; L._redup.style.opacity = "0.16"; }
    s.L = L; };
  const pulihkan = s => { if (s.henti) s.henti(); if (s.raf) cancelAnimationFrame(s.raf); s.el.classList.remove("gk-atas", "gk-seret"); s.el.style.transition = ""; s.el.style.transform = ""; TR.buangLapis(s.L); if (s.tir) s.tir.remove(); };
  const posisi = (s, dx) => { const W = s.W, p = Math.min(1, dx / W);
    s.el.classList.add("gk-atas", "gk-seret"); // kelas bisa terhapus bila layar digambar ulang selama menggeser
    s.el.style.transform = `translate3d(${dx}px,0,0)`;
    if (s.L) { s.L.style.transform = `translate3d(${-W * TR.GESER_BAWAH * (1 - p)}px,0,0)`; s.L._redup.style.opacity = String(0.16 * (1 - p)); } };
  function gerak(e) {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y, now = performance.now();
    if (!g.jalan) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (dx <= 0 || Math.abs(dy) > Math.abs(dx) * 0.8) { lepasDengar(); pulihkan(g); g = null; return; }
      g.jalan = true; g.x0 = t.clientX - Math.min(dx, 8); siapkanBawah(g); g.el.classList.add("gk-atas", "gk-seret"); g.el.style.transition = "none";
      if (g.L) { g.L.style.visibility = ""; g.L._redup.style.visibility = ""; }
    }
    const d = Math.max(0, t.clientX - g.x0);
    g.v = (d - g.d) / Math.max(1, now - g.t); g.d = d; g.t = now; // kecepatan px/ms (dihaluskan sedikit)
    // v6.31: posisi digambar sekali per bingkai (HP 120 Hz bisa mengirim beberapa sentuhan per bingkai)
    if (!g.raf) { const s = g; s.raf = requestAnimationFrame(() => { s.raf = 0; if (g === s) posisi(s, s.d); }); }
    if (e.cancelable) e.preventDefault();
  }
  function lepas() {
    if (!g) return; const s = g; lepasDengar(); g = null; if (!s.jalan) { pulihkan(s); return; }
    if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; } posisi(s, s.d);
    const W = s.W, v = s.v || 0, jadi = (s.d > Math.min(120, W * 0.32) || (v > 0.45 && s.d > 30)) && v > -0.2 && nav.depth === s.depth && nav.top;
    if (jadi) {
      // lanjutkan kecepatan jari: sisa jarak / kecepatan, dibatasi 140–320 ms
      const sisa = W - s.d, dur = Math.max(140, Math.min(320, sisa / Math.max(v, 1.1))), kurva = `cubic-bezier(.25,${Math.min(1, Math.max(.3, v * dur / Math.max(1, sisa) * .25)).toFixed(2)},.35,1)`;
      s.el.style.transition = `transform ${dur}ms ${kurva}`; s.el.style.transform = `translate3d(${W}px,0,0)`;
      if (s.L) { s.L.style.transition = `transform ${dur}ms ${kurva}`; s.L.style.transform = "translate3d(0,0,0)"; s.L._redup.style.transition = `opacity ${dur}ms linear`; s.L._redup.style.opacity = "0"; }
      try { navigator.vibrate && navigator.vibrate(6); } catch (e) { }
      setTimeout(() => {
        if (s.L) s.L.style.zIndex = "61"; TR.tandaiGeser(s.L); // potret menutupi layar sampai layar asli siap di posisi gulirnya
        nav.back(); setTimeout(() => { if (s.el.isConnected) { s.el.classList.remove("gk-atas", "gk-seret"); s.el.style.transform = ""; s.el.style.transition = ""; } }, 500);
      }, dur);
    } else {
      // memantul kembali (sedikit lewat lalu pas)
      s.el.style.transition = "transform .34s cubic-bezier(.3,1.25,.5,1)"; s.el.style.transform = "translate3d(0,0,0)";
      if (s.L) { s.L.style.transition = "transform .34s cubic-bezier(.3,1.25,.5,1)"; s.L.style.transform = `translate3d(${-W * TR.GESER_BAWAH}px,0,0)`; s.L._redup.style.transition = "opacity .3s linear"; s.L._redup.style.opacity = "0.16"; }
      setTimeout(() => pulihkan(s), 360);
    }
  }
  document.addEventListener("touchstart", e => {
    if (g && e.touches.length === 1) { const s = g; lepasDengar(); g = null; pulihkan(s); } // gestur lama yang tersangkut
    if (g || e.touches.length !== 1 || !nav.top || adaPopup() || !TR.bolehGerak()) return;
    const t = e.touches[0]; if (t.clientX > TEPI || KECUALI.has(nav.top.screen) || document.querySelector(POPUP)) return;
    if (e.target.closest && e.target.closest("input,textarea,select,canvas,[data-tanpa-tarik]")) return;
    const el = document.querySelector(".app > .scr"); if (!el) return;
    TR.sapu(); // sisa lapisan lama dibersihkan dulu
    g = { x: t.clientX, y: t.clientY, x0: t.clientX, d: 0, v: 0, t: performance.now(), el, L: undefined, W: window.innerWidth, depth: nav.depth, jalan: false, raf: 0 };
    // siapkan layar sebelumnya di belakang sejak jari menyentuh (belum terlihat sampai benar-benar menggeser);
    // menyentuh tombol (mis. tombol kembali di kepala) → disiapkan nanti saja agar ketukan tombol tidak tertunda
    if (!(e.target.closest && e.target.closest("button,a,[role=button]"))) siapkanBawah(g);
    g.henti = TR.lacakSentuh(e.target, { gerak, lepas });
  }, { passive: true });
}
