// v6.29 Geser dari tepi kiri layar ke kanan = kembali (seperti iPhone). Tombol kembali di kepala tetap ada.
// - Hanya di layar bertumpuk (bukan Beranda/tab), tidak saat popup terbuka, tidak di layar yang punya geser samping sendiri.
// - Safari di browser biasa (bukan aplikasi terpasang) sudah punya geser kembali sendiri → tidak dipasang agar tidak kembali dua kali.
// - Listener touchmove non-pasif hanya dipasang selama gestur berlangsung (lihat tarik.js, zoom.js).
import { nav, adaPopup } from "./ui.js";
const TEPI = 26;
const KECUALI = new Set(["quranHalaman", "pesanObrolan", "tandaTangan", "story", "storyBaru", "albumBaru"]);
const POPUP = ".sheet-bg,.ig-ks-bg,.qr-modal,.foto-lb,.pad-lb,.dm-aksi-bg,.pd-bg,.se-wrap,.story-ed,.sv-buka";
export function pasangGeserKembali() {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let mandiri = false; try { mandiri = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { }
  if (ios && !mandiri) return;
  let g = null;
  const bersih = el => { if (!el) return; el.classList.remove("gk-seret"); el.style.transition = ""; el.style.transform = ""; };
  const selesai = () => { document.removeEventListener("touchmove", gerak); document.removeEventListener("touchend", lepas); document.removeEventListener("touchcancel", lepas); g = null; };
  function gerak(e) {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.jalan) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (dx <= 0 || Math.abs(dy) > Math.abs(dx) * 0.8) { selesai(); return; }
      g.jalan = true; g.el.classList.add("gk-seret"); g.el.style.transition = "none"; }
    g.dx = Math.max(0, dx); g.el.style.transform = `translate3d(${g.dx}px,0,0)`;
    if (e.cancelable) e.preventDefault();
  }
  function lepas() {
    if (!g) return; const s = g; selesai(); if (!s.jalan) return;
    const lebar = window.innerWidth, v = s.dx / Math.max(1, Date.now() - s.t);
    if ((s.dx > Math.min(110, lebar * 0.3) || (v > 0.45 && s.dx > 40)) && nav.depth === s.depth && nav.top) {
      s.el.style.transition = "transform .17s cubic-bezier(.4,0,1,1)"; s.el.style.transform = `translate3d(${lebar}px,0,0)`;
      try { navigator.vibrate && navigator.vibrate(8); } catch (e) { }
      setTimeout(() => { nav.back(); setTimeout(() => bersih(s.el), 400); }, 160);
    } else { s.el.style.transition = "transform .22s cubic-bezier(.2,.9,.3,1)"; s.el.style.transform = "translate3d(0,0,0)"; setTimeout(() => bersih(s.el), 240); }
  }
  document.addEventListener("touchstart", e => {
    if (g || e.touches.length !== 1 || !nav.top || adaPopup()) return;
    const t = e.touches[0]; if (t.clientX > TEPI || KECUALI.has(nav.top.screen) || document.querySelector(POPUP)) return;
    if (e.target.closest && e.target.closest("input,textarea,select,canvas,[data-tanpa-tarik]")) return;
    const el = document.querySelector(".app > .scr"); if (!el) return;
    g = { x: t.clientX, y: t.clientY, dx: 0, t: Date.now(), el, depth: nav.depth, jalan: false };
    document.addEventListener("touchmove", gerak, { passive: false }); document.addEventListener("touchend", lepas); document.addEventListener("touchcancel", lepas);
  }, { passive: true });
}
