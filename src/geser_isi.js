// v24.8 Geser isi (permintaan pemilik 30 Des 2026, web dan aplikasi HP sama):
// 1. Tab yang mengganti isi layar (Ayat/Doa/Kalam, Laporan/Pemakaian Dana, tab di kepala layar, Panduan Tajwid, …) bisa digeser kiri-kanan.
//    Sesudah dilepas isinya selalu berhenti tepat di tempatnya: semua geseran memakai transform yang dihapus, bukan gulir browser.
// 2. Geser dari tepi kiri = kembali satu langkah, pendamping tombol kembali di kiri bawah. Layarnya sendiri tidak ikut bergeser dan tidak disalin
//    (salinan layar dulu membuat layar bertumpuk di iPhone, v6.45 dan v6.49), cukup tanda panah yang mengikuti jari.
// Tidak digeser: tab bawah utama, pilihan di dalam formulir dan lembar, dan bagian yang memang bergeser mendatar sendiri.
// Tab baru: role="tablist" atau <Seg> di dalam SubHeader ikut sendiri; <Seg geser> untuk tab di tubuh layar; data-diam = jangan digeser.
import { nav, adaPopup } from "./ui.js";
import { lacakSentuh } from "./transisi.js";
import { perluKembaliBawah } from "./kembali_bawah.js";

// hi = Ayat, Doa, Kalam: di CSS memakai touch-action: pan-y, jadi browser HP tidak pernah mengambil geseran mendatarnya (v28.3; dulu di Chrome Android
// geseran yang agak miring, dari dekat tepi, atau saat halaman belum berhenti bergulir tidak dihitung)
const TEPI = 24, KURVA = "cubic-bezier(.2,.7,.3,1)";
const TAB = '[role=tablist]:not([data-diam]),.sub-h .seg:not([data-diam]),[data-geser]';
const TOLAK = "input,textarea,select,canvas,video,iframe,table,[contenteditable],[data-tanpa-tarik],[data-diam],.bnav,.hg";
const LEMBAR = ".sheet-bg,.fm,.ig-ks-bg,.qr-modal,.foto-lb,.pad-lb,.dm-aksi-bg,.pd-bg,.se-wrap,.story-ed,.sv-buka";
const tenang = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const mengetik = () => { const a = document.activeElement; return !!a && (/^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === "INPUT" && !/^(checkbox|radio|range|button)$/.test(a.type))); };
function gulirSendiri(el) { // ada bagian yang bergeser mendatar sendiri di bawah jari (deret chip, tabel, mushaf)
  for (let n = el; n && n.nodeType === 1 && n !== document.body; n = n.parentElement)
    if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
  return false;
}

// ---------- tab yang mengatur bagian yang disentuh ----------
const anakDari = (akar, el) => { while (el && el.parentElement !== akar) el = el.parentElement; return el; };
function wilayah(T) {
  const kepala = T.closest(".sub-h"), bawah = T.classList.contains("tja-nav"), pangkal = kepala || (T.dataset.geser === "induk" ? T.parentElement : T), A = pangkal.parentElement;
  if (!A) return null;
  const s = [...A.children], isi = bawah ? s.filter(x => x.classList.contains("tja-isi")) : s.slice(s.indexOf(pangkal) + 1);
  return { T, A, pangkal, isi };
}
const tombol = T => [...T.querySelectorAll("button:not(:disabled):not(.tanya)")];
const aktifKe = b => b.findIndex(x => x.classList.contains("on") || x.getAttribute("aria-selected") === "true" || x.getAttribute("aria-pressed") === "true");
function cariTab(el, y) {
  let pas = null, dalam = -1;
  document.querySelectorAll(TAB).forEach(T => {
    if (!T.offsetParent && getComputedStyle(T).position !== "fixed") return; const w = wilayah(T); if (!w) return;
    const kena = w.pangkal.contains(el) ? T.contains(el) && !T.classList.contains("tja-nav") : w.isi.some(x => x.contains(el)) || (el.contains(w.A) || el === w.A ? y > w.pangkal.getBoundingClientRect().bottom && el.contains(w.pangkal) && (el === w.A || w.pangkal !== T) : false);
    if (!kena) return; let d = 0; for (let n = w.A; n; n = n.parentElement) d++;
    if (d < dalam) return; const b = tombol(T), i = aktifKe(b); if (b.length < 2 || i < 0) return;
    dalam = d; pas = { ...w, b, i, n: b.length };
  });
  return pas;
}
// elemen melayang (position: fixed) ikut terbawa bila induknya digeser, jadi bagian itu dibiarkan diam
const melayang = el => { if (/fixed/.test(getComputedStyle(el).position)) return true; const l = el.getElementsByTagName("*"); if (l.length > 2500) return false; for (const x of l) if (getComputedStyle(x).position === "fixed") return true; return false; };
const bisaGerak = isi => isi.filter(x => x.offsetParent && !melayang(x));

// ---------- gambar geseran ----------
const taruh = (l, x) => l.forEach(e => { e.style.transform = x ? `translate3d(${x}px,0,0)` : ""; });
const luncur = (l, dari, ke, dur, opsi = {}) => l.map(e => { try { return e.animate([{ transform: `translate3d(${dari}px,0,0)`, ...(opsi.a || {}) }, { transform: `translate3d(${ke}px,0,0)`, ...(opsi.b || {}) }], { duration: dur, easing: KURVA }); } catch (x) { return null; } });
const klip = (A, on) => A.classList.toggle("gsr-klip", on);
function pindah(g, ke) {
  const { A, T } = g, arah = ke > g.i ? 1 : -1, W = A.clientWidth, tuju = g.b[ke], jauh = Math.min(120, W * .3), d = g.d;
  const ganti = () => { taruh(g.l, 0); tuju.click(); // yang diklik tombol tabnya sendiri, jadi isi, bunyi, dan simpanannya sama seperti mengetuk
    try { const p = tuju.parentElement; if (p.scrollWidth > p.clientWidth + 2) p.scrollTo({ left: tuju.offsetLeft - (p.clientWidth - tuju.offsetWidth) / 2, behavior: tenang() ? "auto" : "smooth" }); } catch (e) { }
    if (tenang()) return klip(A, false);
    requestAnimationFrame(() => { const w = T.isConnected ? wilayah(T) : null, l = w ? bisaGerak(w.isi) : [], an = luncur(l, arah * jauh, 0, 230, { a: { opacity: 0 }, b: { opacity: 1 } }).filter(Boolean);
      if (an[0]) an[0].onfinish = an[0].oncancel = () => klip(A, false); else klip(A, false); }); };
  if (tenang() || !g.l.length) return ganti();
  const an = luncur(g.l, d, -arah * Math.max(Math.abs(d) + 24, jauh), 90, { a: { opacity: 1 }, b: { opacity: 0 } })[0]; let beres = false; const sekali = () => { if (!beres) { beres = true; ganti(); } };
  if (an) { an.onfinish = sekali; setTimeout(sekali, 160); } else sekali();
}
function batal(g) { const d = g.d; taruh(g.l, 0); if (!d || tenang()) return klip(g.A, false);
  const an = luncur(g.l, d, 0, 220)[0]; if (an) an.onfinish = an.oncancel = () => klip(g.A, false); else klip(g.A, false); }

// ---------- rak kartu selebar layar (Ayat, Doa, Kalam) ----------
// Kartunya dijajarkan di .gsr-jalur dan diletakkan dengan persen lebar, jadi selalu pas walau layar diputar atau tingginya berubah.
export const letakRak = i => `transform:translate3d(${-i * 100}%,0,0)`;
function gerakRak(r, i, d) { r.style.transition = "none"; r.style.transform = `translate3d(calc(${-i * 100}% + ${d}px),0,0)`; }
function lepasRak(r, i) { r.style.transition = ""; r.style.transform = `translate3d(${-i * 100}%,0,0)`; }

// ---------- kembali dari tepi kiri ----------
function panah() { let p = document.querySelector(".gsr-panah"); if (!p) { p = document.createElement("i"); p.className = "gsr-panah"; p.setAttribute("aria-hidden", "true"); p.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'; document.body.appendChild(p); } return p; }
const BOLEH_TEPI = /^(quranAyat|asisten|tanyaKitab|kamusBahasa)$/; // tanpa tombol kiri bawah, tetapi aman digeser
const bisaKembali = () => !!nav.top && (perluKembaliBawah(nav.top.screen) || BOLEH_TEPI.test(nav.top.screen));
const JAUH_KEMBALI = 64;

export function pasangGeserIsi() {
  let g = null;
  function gerak(e) {
    if (!g) return; if (e.touches.length > 1) return hentikan();
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y, now = performance.now();
    if (!g.jalan) {
      if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
      if (Math.abs(dy) > Math.abs(dx) * (g.hi ? 1 : .7) || (g.tepi && dx < 0) || (e.cancelable === false && !g.hi)) return hentikan(); // menggulir atas-bawah
      if (!g.tepi) { const w = cariTab(g.el, g.y); if (!w) return hentikan(); Object.assign(g, w); g.rak = g.isi.map(x => x.matches(".gsr-rak") ? x : x.querySelector(".gsr-rak")).find(Boolean) || null; g.jalur = g.rak && g.rak.firstElementChild;
        if (!g.rak) { g.l = tenang() ? [] : bisaGerak(g.isi); klip(g.A, true); } }
      else g.p = panah();
      g.jalan = true; g.x += Math.sign(dx) * 9;
    }
    if (e.cancelable) e.preventDefault();
    let d = t.clientX - g.x; g.jejak.push([now, d]); while (g.jejak.length > 2 && now - g.jejak[0][0] > 90) g.jejak.shift();
    if (g.tepi) d = Math.max(0, d); else { const ke = g.i + (d < 0 ? 1 : -1); if (ke < 0 || ke >= g.n) d = Math.sign(d) * Math.min(26, Math.abs(d) * .2); } // tab pertama dan terakhir: memantul kecil, tidak berputar
    g.d = d; if (!g.raf) { const s = g; s.raf = requestAnimationFrame(() => { s.raf = 0; if (g === s) gambar(s); }); }
  }
  function gambar(s) {
    if (s.tepi) { const q = Math.min(1, s.d / JAUH_KEMBALI); s.p.style.transition = "none"; s.p.style.opacity = String(q); s.p.style.transform = `translate3d(${-52 + 64 * q}px,${s.y - 24}px,0) scale(${.7 + .3 * q})`; s.p.classList.toggle("jadi", q >= 1); }
    else if (s.rak) gerakRak(s.jalur, s.i, s.d); else taruh(s.l, s.d);
  }
  function tutup(s) { if (s.raf) cancelAnimationFrame(s.raf); if (s.henti) s.henti(); }
  const hilangPanah = s => { s.p.style.transition = ""; s.p.style.opacity = "0"; s.p.classList.remove("jadi"); };
  function hentikan() { const s = g; g = null; if (!s) return; tutup(s); if (!s.jalan) return; if (s.tepi) hilangPanah(s); else if (s.rak) lepasRak(s.jalur, s.i); else batal(s); }
  function lepas(e) {
    if (!g) return; if (!g.jalan || !e || e.type === "touchcancel") return hentikan(); // gestur sistem HP mengambil alih: tidak dihitung dua kali
    const s = g, a = s.jejak[0], b = s.jejak[s.jejak.length - 1], v = b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0; g = null; tutup(s);
    if (s.tepi) { hilangPanah(s); if (s.d >= JAUH_KEMBALI && v > -.2 && nav.depth === s.dalam && nav.top) nav.back(); return; }
    const ke = s.i + (s.d < 0 ? 1 : -1), jadi = ke >= 0 && ke < s.n && s.T.isConnected && (Math.abs(s.d) > s.A.clientWidth * .28 || (Math.abs(v) > .35 && Math.sign(v) === Math.sign(s.d) && Math.abs(s.d) > 18));
    if (s.rak) { lepasRak(s.jalur, jadi ? ke : s.i); if (jadi) s.b[ke].click(); return; }
    if (jadi) pindah(s, ke); else batal(s);
  }
  document.addEventListener("touchstart", e => {
    if (g) hentikan(); if (e.touches.length !== 1 || adaPopup() || !e.target.closest) return;
    const t = e.touches[0], tepi = t.clientX <= TEPI && bisaKembali(); hi = !tepi && !!e.target.closest(".hi-rak,.hi-tab"); if (!tepi && !hi && (t.clientX <= TEPI || t.clientX >= innerWidth - TEPI)) return;
    if (document.querySelector(LEMBAR) || mengetik() || (window.visualViewport && visualViewport.scale > 1.05)) return;
    if (!tepi && (e.target.closest(TOLAK) || gulirSendiri(e.target))) return; if (tepi && e.target.closest("canvas,[type=range]")) return;
    g = { x: t.clientX, y: t.clientY, d: 0, jejak: [[performance.now(), 0]], el: e.target, tepi, hi, dalam: nav.depth, jalan: false, raf: 0, l: [] };
    g.henti = lacakSentuh(e.target, { gerak, lepas });
  }, { passive: true });
  // klik yang terkirim sesudah menggeser tidak boleh membuka kartu di bawah jari: browser sudah membatalkannya karena touchmove dicegah
}
