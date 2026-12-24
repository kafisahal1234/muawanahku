// Cubit dua jari di halaman kitab → ukuran huruf berubah (bukan memperbesar layar), jadi teks tetap pas selebar HP
// dan tidak perlu digeser kiri-kanan. Cubitan sedikit saja sudah terasa (perbandingan jarak jari dipangkatkan).
// Mode perbesar layar (ketuk 3 kali, zoom.js) tetap seperti biasa.
export const PEKA = 1.8;

export function pasangCubitHuruf(el, { ambil, coba, selesai, gulir }) {
  let c = null, raf = 0, tunda = null;
  const jarak = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
  const terap = () => {
    raf = 0; if (!c || tunda == null) return; const u = tunda; tunda = null; if (u === c.u) return; c.u = u;
    coba(u);
    // baris yang berada di antara dua jari tetap di tempatnya
    if (c.jangkar && c.jangkar.isConnected) { const r = c.jangkar.getBoundingClientRect(), g = gulir(); if (g) g.scrollTop += r.top + r.height * c.f - c.y; }
  };
  const mulai = e => {
    if (e.touches.length !== 2 || document.documentElement.classList.contains("zoom-bebas")) return;
    const t = e.touches, x = (t[0].clientX + t[1].clientX) / 2, y = (t[0].clientY + t[1].clientY) / 2;
    const kena = document.elementFromPoint(x, y), jangkar = kena && el.contains(kena) ? kena : null, r = jangkar && jangkar.getBoundingClientRect(), u = ambil();
    c = { d: jarak(t), u, awal: u, y, jangkar, f: r && r.height ? (y - r.top) / r.height : 0 };
  };
  const gerak = e => {
    if (!c || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    tunda = Math.round(c.awal * Math.pow(jarak(e.touches) / c.d, PEKA));
    if (!raf) raf = requestAnimationFrame(terap);
  };
  const akhir = e => {
    if (!c || e.touches.length >= 2) return;
    cancelAnimationFrame(raf); terap(); const { u, awal } = c; c = null; if (u !== awal) selesai(u);
  };
  el.addEventListener("touchstart", mulai, { passive: true });
  el.addEventListener("touchmove", gerak, { passive: false });
  el.addEventListener("touchend", akhir, { passive: true });
  el.addEventListener("touchcancel", akhir, { passive: true });
  return () => { cancelAnimationFrame(raf); el.removeEventListener("touchstart", mulai); el.removeEventListener("touchmove", gerak); el.removeEventListener("touchend", akhir); el.removeEventListener("touchcancel", akhir); };
}
