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
  const JUDUL = { home: "Beranda", cari: "Cari", kabarTab: "Kabar", akun: "Akun", hafalan: "Hafalan", ananda: "Ananda", riwayat: "Riwayat", jadwal: "Jadwal", pantauan: "Pantauan", tim: "Tim", info: "Info" };
  function gambar(s) { s.raf = 0; if (g !== s || !s.jalan) return;
    s.el.style.transform = `translate3d(${s.d}px,0,0)`;
    if (s.lap) s.lap.style.transform = `translate3d(${s.d + s.arah * s.W}px,0,0)`; }
  function gerak(e) {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y, now = performance.now();
    if (!g.jalan) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 0.75) { const s = g; g = null; s.henti(); return; } // menggulir atas-bawah
      const i = daftar.indexOf(nav.tab); if (i < 0) { const s = g; g = null; s.henti(); return; }
      g.arah = dx < 0 ? 1 : -1; g.iKe = i + g.arah; g.ke = daftar[g.iKe] || null;
      g.jalan = true; g.x0 = t.clientX - Math.sign(dx) * 8; g.W = window.innerWidth;
      document.documentElement.classList.add("gt-jalan"); g.el.classList.add("gt-seret"); g.el.style.transition = "none";
      if (g.ke) { g.lap = TR.lapisTab(g.ke, JUDUL[g.ke]); g.lap.style.transform = `translate3d(${g.arah * g.W}px,0,0)`; }
    }
    let d = t.clientX - g.x0;
    if (!g.ke) d = d * 0.22; // tidak ada tab di sisi itu → tertahan
    else if (Math.sign(d) === g.arah) d = d * 0.22; // berbalik melewati titik awal
    g.d = d; g.jejak.push([now, d]); while (g.jejak.length > 2 && now - g.jejak[0][0] > 90) g.jejak.shift();
    if (!g.raf) { const s = g; s.raf = requestAnimationFrame(() => gambar(s)); }
    if (e.cancelable) e.preventDefault();
  }
  function lepas() {
    if (!g) return; const s = g; g = null; s.henti(); if (s.raf) cancelAnimationFrame(s.raf);
    if (!s.jalan) return;
    const j = s.jejak, a = j[0], b = j[j.length - 1]; s.v = a && b && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
    const W = s.W, maju = Math.sign(s.d) === -s.arah;
    const jadi = s.ke && maju && (Math.abs(s.d) > W * 0.3 || (Math.abs(s.v) > 0.35 && Math.sign(s.v) === -s.arah && Math.abs(s.d) > 20));
    s.el.style.transform = `translate3d(${s.d}px,0,0)`;
    if (!jadi || nav.top || !s.el.isConnected) return TR.geserTabBatal(s);
    try { navigator.vibrate && navigator.vibrate(4); } catch (e) { }
    const dari = nav.tab;
    TR.geserTabJadi(s, () => nav.setTab(s.ke, "geser"), () => TR.simpanTab(dari));
  }
  document.addEventListener("touchstart", e => {
    if (g || e.touches.length !== 1 || !nav.user || nav.top || adaPopup() || !TR.bolehGerak() || daftar.length < 2) return;
    if (document.documentElement.classList.contains("tr-jalan")) return;
    const t = e.touches[0], W = window.innerWidth; if (t.clientX < 24 || t.clientX > W - 24) return; // tepi layar = gestur sistem HP
    if (document.querySelector(POPUP)) return;
    const el = document.querySelector(".app > .scr"); if (!el || !el.contains(e.target)) return;
    if (e.target.closest && e.target.closest(TOLAK)) return;
    if (bisaGeserMendatar(e.target, el)) return;
    g = { x: t.clientX, y: t.clientY, x0: t.clientX, d: 0, v: 0, jejak: [], el, jalan: false, raf: 0, lap: null };
    g.henti = TR.lacakSentuh(e.target, { gerak, lepas });
  }, { passive: true });
}
