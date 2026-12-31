// v25.10 tab bawah mengecil selama layar digulir dan kembali ke ukuran semula begitu berhenti (permintaan pemilik 31 Des 2026).
// Bilah yang menumpang di atasnya (tugas berikutnya, Lanjutkan Membaca) ikut supaya jaraknya tetap. Gayanya di akhir polish.css, hanya `transform`.
const MULAI = 10, DIAM = 200; // px gulir sebelum mengecil; ms tanpa gulir = berhenti
const tenang = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
export function pasangNavKecil() {
  const maks = () => document.documentElement.scrollHeight - innerHeight, letak = () => Math.max(0, Math.min(scrollY, maks())); // pantulan di ujung layar tidak dihitung
  let jari = false, y0 = null, kecil = false, t = 0;
  const atur = k => { kecil = k; const n = document.querySelector(".bnav"); if (n) [n, ...document.querySelectorAll(".bb-dok,.qr-lanjut")].forEach(e => e.classList.toggle("nav-kecil", k)); };
  const berhenti = () => { t = 0; y0 = null; if (kecil) atur(false); };
  // hanya gulir oleh orang: pindah tab dan perapian layar juga memicu "scroll"
  const orang = () => { jari = true; }, bukan = () => { jari = false; };
  addEventListener("touchmove", orang, { passive: true, capture: true }); addEventListener("wheel", orang, { passive: true, capture: true }); addEventListener("click", bukan, true);
  addEventListener("scroll", () => {
    if (!jari) return; const y = letak(); if (y0 === null) y0 = y;
    clearTimeout(t); t = setTimeout(berhenti, DIAM);
    if (!kecil && Math.abs(y - y0) >= MULAI && !tenang()) atur(true);
  }, { passive: true });
}
