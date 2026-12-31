// Semua navigasi bawah mengecil selama layar digulir dan kembali ke ukuran semula begitu berhenti (permintaan pemilik 31 Des 2026):
// tab utama (v25.10), lalu navigasi di dalam menu (v26.1). Navigasi bawah yang baru: tambahkan di NAVIGASI dan gayanya di akhir polish.css (hanya `transform`).
const NAVIGASI = ".bnav,.tja-nav:not(.atas),.tjbk-nav,.lb-tab,.mk-bilah,.dz-dok"; // tab utama; Fiqih & Tajwid; subbab Tajwid; Games Islami; pembaca kitab; dzikir
const TUMPANG = ".bb-dok,.qr-lanjut,.lb-aksi,.jr-saya,.mk-ruj"; // menumpang di atas navigasi, ikut turun supaya jaraknya tetap
const MULAI = 10, DIAM = 200; // px gulir sebelum mengecil; ms tanpa gulir = berhenti
const tenang = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
export function pasangNavKecil() {
  const maks = () => document.documentElement.scrollHeight - innerHeight, letak = () => Math.max(0, Math.min(scrollY, maks())); // pantulan di ujung layar tidak dihitung
  let jari = false, y0 = null, kecil = false, t = 0;
  const atur = k => { kecil = k; if (!k || document.querySelector(NAVIGASI)) document.querySelectorAll(NAVIGASI + "," + TUMPANG).forEach(e => e.classList.toggle("nav-kecil", k)); };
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
