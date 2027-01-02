import { BANTUAN_LAYAR, LAYAR_CARA } from "./bantuan_layar.js";
import { pakaiAkun, baruDisini, simpanPetunjuk } from "./petunjuk_data.js";
import { h, createContext } from "preact";
import { keAtas, gulirEl } from "./gulir.js";
import * as TR from "./transisi.js";
import { createPortal } from "preact/compat";
import { useState, useEffect, useRef, useContext } from "preact/hooks";
import htm from "htm";
import { S, subscribe, onToast, ambilUrung, urungkan } from "./store.js";
import { LOGO } from "./data.js";
import { APP_LOGO } from "./logo_app.js";
import { Ikon, adaIkon, WARNA } from "./ikon.js";
export const html = htm.bind(h);

// ---------------- navigasi (tombol/gesture kembali Android & iOS ikut bekerja) ----------------
const N = { stack: [], tab: "home", user: null, ver: 0, dir: "tab", splash: false };
const nsubs = new Set();
let live = 0, ignore = 0, antriDorong = 0, jagaAbai = 0;
// v6.50 (keputusan pengguna: tidak boleh ada geser-kembali): iPhone/iPad tidak punya tombol kembali fisik — riwayat browser
// TIDAK diisi, sehingga geser tepi Safari/iOS tidak memundurkan layar aplikasi. Android tetap memakai riwayat (tombol kembali HP).
const IOS = (() => { try { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); } catch (e) { return false; } })();
// v6.29: popup yang terbuka (lembar bawah, dialog) didaftarkan di sini → tombol/gesture kembali HP menutup popup dulu, bukan layarnya.
// Tiap popup menambah satu entri riwayat; ditutup lewat tombol/tarik → entri itu dikonsumsi diam-diam (history.back + abaikan).
const tahan = [];
function abaikanSatu() { ignore++; clearTimeout(jagaAbai); jagaAbai = setTimeout(() => { if (ignore) { ignore = 0; lepasAntri(); } }, 700); }
function lepasAntri() { while (antriDorong > 0) { antriDorong--; try { history.pushState({ mk: 1 }, ""); live++; } catch (e) { } } }
// entri riwayat layar baru; ditunda bila masih ada "kembali" yang sedang berjalan (urutan riwayat tetap benar)
function dorong() { if (IOS) return; if (ignore > 0) { antriDorong++; return; } try { history.pushState({ mk: N.stack.length }, ""); live++; } catch (e) { } }
export function useTahanKembali(tutup) {
  const ref = useRef(tutup); ref.current = tutup;
  useEffect(() => {
    const h = { tutup: () => ref.current && ref.current(), entri: false, dariKembali: false };
    tahan.push(h); if (!IOS) try { history.pushState({ mk: N.stack.length, mkPopup: 1 }, ""); h.entri = true; } catch (e) { }
    return () => { const i = tahan.indexOf(h); if (i >= 0) tahan.splice(i, 1); if (h.entri && !h.dariKembali) { abaikanSatu(); try { history.back(); } catch (e) { ignore = Math.max(0, ignore - 1); } } };
  }, []);
}
export const adaPopup = () => tahan.length > 0;
// posisi gulir diatur aplikasi sendiri (simpanTempat); browser tidak ikut mengembalikan posisi lama saat lembar ditutup (dulu halaman yang dipilih dari daftar isi meleset)
try { history.scrollRestoration = "manual"; } catch (e) { }
// v6.29 transisi: simpan potret & posisi gulir layar yang ditinggalkan; kembali = posisi gulir semula
let kembaliKode = false;
const SAFARI_BIASA = (() => { try { const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && !(matchMedia("(display-mode: standalone)").matches || navigator.standalone === true); } catch (e) { return false; } })();
function simpanTempat(p) {
  const y = p ? p.y : (gulirEl().scrollTop || 0), t = N.stack[N.stack.length - 1];
  if (t) { t.potret = p; t.y = y; } else { N.akarPotret = p; N.akarY = y; }
  N.stack.slice(0, -2).forEach(e => { e.potret = null; }); // simpan potret 3 layar terakhir saja
}
function popLayar(dariKode) {
  const tujuan = N.stack.length > 1 ? N.stack[N.stack.length - 2] : null, y = (tujuan ? tujuan.y : N.akarY) || 0;
  // kembali dari luar aplikasi (gestur Safari biasa) sudah dianimasikan browser → tanpa animasi kedua
  const pPergi = TR.adaGeser() || (!dariKode && SAFARI_BIASA) || !TR.bolehGerak() ? null : true; // v6.45 tanpa salinan layar
  pindah("back", () => { N.dir = "back"; N.stack.pop(); nemit(); TR.mundur(pPergi, y); });
}
export function TahanKembali({ onBack }) { useTahanKembali(onBack); return null; }
function nemit() { N.ver++; nsubs.forEach(f => f(N.ver)); }
// Transisi antar layar: View Transitions API (Chrome/Edge, Safari 18+) — layar baru menggeser masuk, tombol kembali menggeser keluar.
// Browser lama tetap memakai animasi CSS sederhana (.scr.dir-*). Mengikuti pengaturan "kurangi gerakan" perangkat.
// v5.30: View Transitions dimatikan — memotret seluruh layar itu berat di HP dan membuat kepala/tombol kembali kadang berkedip hilang.
// Pindah layar sekarang langsung + pudar singkat (.scr, hanya opacity, tanpa transform) agar ringan dan elemen menempel tetap di tempat.
const VT = false;
try { if (VT) document.documentElement.classList.add("vt"); } catch (e) { }
function pindah(dir, ubah) {
  if (!VT || !N.user || N.splash) { ubah(); return; }
  const el = document.documentElement;
  try {
    el.dataset.nav = dir;
    const t = document.startViewTransition(() => new Promise(res => { ubah(); setTimeout(res, 0); }));
    const beres = () => { if (el.dataset.nav === dir) delete el.dataset.nav; };
    t.ready.catch(() => { }); t.updateCallbackDone.catch(() => { }); t.finished.then(beres, beres);
  } catch (e) { ubah(); }
}
// popup yang masih terbuka saat layar berganti lewat kode: entrinya ikut dilompati (tidak dikonsumsi satu-satu)
function lepasPopup() { const n = tahan.filter(h => h.entri).length; tahan.forEach(h => { h.entri = false; }); tahan.length = 0; return n; }
function unwind() { N.akarPotret = null; N.akarY = 0; const n = live + lepasPopup(); if (n > 0) { try { abaikanSatu(); history.go(-n); } catch (e) { ignore = Math.max(0, ignore - 1); } } live = 0; }
try {
  window.addEventListener("popstate", () => {
    if (ignore > 0) { ignore--; if (!ignore) { clearTimeout(jagaAbai); lepasAntri(); } return; }
    if (tahan.length) { const h = tahan.pop(); h.dariKembali = true; h.tutup(); return; } // v6.29: tutup popup dulu
    if (live > 0) live--;
    const k = kembaliKode; kembaliKode = false;
    if (N.stack.length) popLayar(k);
    else if (N.user && N.tab !== "home") pindah("tab", () => { N.dir = "back"; N.tab = "home"; nemit(); });
  });
} catch (e) { }
let penjaga = null; export const pasangPenjaga = f => { penjaga = f; }; // v9.25: dipanggil sebelum layar dibuka; true = tahan (tamu mengisi nama dulu)
export const nav = {
  get user() { return N.user; }, get tab() { return N.tab; }, get dir() { return N.dir; }, get rumah() { return !!N.rumah; }, get splash() { return N.splash; }, get kembali() { return N.kembali; }, endSplash() { N.splash = false; nemit(); }, get top() { return N.stack[N.stack.length - 1]; }, get depth() { return N.stack.length; }, get stack() { return N.stack; },
  setUser(u, opt = {}) { try { pakaiAkun(u, !!opt.kembali || !!(u && localStorage.getItem("mq:panduan:" + (u.kind === "wali" ? "wali" : "staff")))); } catch (e) { } unwind(); TR.lupakanTab(); N.user = u; N.stack = []; N.tab = "home"; N.dir = "tab"; N.splash = !!(u && opt.splash); N.kembali = !!opt.kembali; try { if (u) { localStorage.setItem("mk_user", JSON.stringify(u)); if (u.kind !== "tamu") localStorage.setItem("mq:pernah-akun", "1"); } else { localStorage.removeItem("mk_user"); localStorage.removeItem("mk_kerangka_v1"); sessionStorage.removeItem("mk_user"); } } catch (e) { } nemit(); },
  go(screen, params = {}) { if (penjaga && penjaga(screen, params)) return; N.rumah = false; pindah("fwd", () => { N.dir = "fwd"; const p = TR.bolehGerak() ? true : null; simpanTempat(null); /* v6.50: tanpa salinan layar (berat) — geser kembali sudah dihapus */ N.stack.push({ screen, params }); dorong(); nemit(); keAtas(); TR.maju(p); }); },
  replace(screen, params = {}) { pindah("fwd", () => { N.dir = "fwd"; N.stack[N.stack.length - 1] = { screen, params }; nemit(); keAtas(); }); },
  back() { const p = lepasPopup(); if (live > 0) { try { kembaliKode = true; history.go(-(p + 1)); return; } catch (e) { kembaliKode = false; } } else if (p) { try { abaikanSatu(); history.go(-p); } catch (e) { } } if (N.stack.length) popLayar(true); },
  home() { N.rumah = true; pindah("back", () => { unwind(); N.dir = "back"; N.stack = []; N.tab = "home"; nemit(); keAtas(); }); },
  setTab(t, dir) { if (t === N.tab && !N.stack.length) { keAtas(true); return; } pindah("tab", () => { unwind(); N.dir = dir || "tab"; N.stack = []; N.tab = t; nemit(); keAtas(); }); },
};
// v8.24: status sinyal (online/offline) untuk layar yang butuh internet (video, artikel dari situs)
export function useSinyal() {
  const [on, setOn] = useState(typeof navigator === "undefined" || navigator.onLine !== false);
  useEffect(() => { const a = () => setOn(true), b = () => setOn(false); addEventListener("online", a); addEventListener("offline", b); return () => { removeEventListener("online", a); removeEventListener("offline", b); }; }, []);
  return on;
}
export function useApp() {
  const [, set] = useState(0);
  useEffect(() => { const a = subscribe(v => set(x => x + 1)); const b = (f => (nsubs.add(f), () => nsubs.delete(f)))(() => set(x => x + 1)); return () => { a(); b(); }; }, []);
}

// ---------------- ikon ----------------
const P = {
  sidik: "M12 10a2 2 0 0 0-2 2c0 1-.1 2.5-.3 4M14 13.1c0 2.4 0 6.4-1 8.9M17.3 21c.1-.6.4-2.3.5-3M2 12a10 10 0 0 1 18-6M2 16h.01M21.8 16c.2-2 .1-5.4 0-6M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .3-2M8.7 22c.2-.7.4-1.3.5-2M9 6.8a6 6 0 0 1 9 5.2v2",
  wajah: "M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8.5 14.5s1.3 1.5 3.5 1.5 3.5-1.5 3.5-1.5M8.5 9v1M15.5 9v1M12 9v3.2h-.8",
  tangan: "M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15",
  penghapus: "M7 21l-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21M22 21H7M5 11l9 9", urung: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1", stop: "M7 7h10v10H7z", play: "M8 5l11 7-11 7z", pause: "M7 5h2.5v14H7zM14.5 5H17v14h-2.5z", image: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 8.5h.01",
  clip: "M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9",
  share: "M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13", newchat: "M12 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7M17 3l4 4-9 9H8v-4z",
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  calendar: "M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  search: "M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4",
  clock: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16M8 7h7",
  bookopen: "M2 5h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z",
  check: "M5 12.5 10 17l9-10",
  checksq: "M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11",
  edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  clipboard: "M9 4h6v3H9zM8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M9 12h6M9 16h4",
  file: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 13h6M9 17h6",
  award: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14 7 22l5-3 5 3-1.5-8",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  bellOff: "M6.3 7.2A6 6 0 0 0 6 9c0 6-2.5 7.5-2.5 7.5h13M9 3.8A6 6 0 0 1 18 9c0 2.5.4 4.2 1 5.4M10 20a2 2 0 0 0 4 0M3.5 3l17 18",
  bell: "M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0",
  logout: "M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4",
  plus: "M12 5v14M5 12h14", minus: "M5 12h14",
  left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", down: "M5 9l7 7 7-7",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.5v.5",
  alert: "M12 3 2 20h20zM12 10v4M12 17v.5",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.6 9h16.8M3.6 15h16.8M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9s1.2-6.5 3.6-9z",
  sun: "M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4",
  upload: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4",
  megaphone: "M3 10v4h3l7 5V5L6 10zM17 8a5 5 0 0 1 0 8",
  settings: "M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.7H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10.3 3V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  layers: "M12 3 2 8l10 5 10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5",
  trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
  jempol: "M7 10v11M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8a2 2 0 0 1-1.9 1.4H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z", jempolTurun: "M17 14V3M9 18.1 10 14H4.2a2 2 0 0 1-1.9-2.6l2.3-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.8a2 2 0 0 0-1.8 1.1L12 22a3.1 3.1 0 0 1-3-3.9z",
  heart: "M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z",
  x: "M6 6l12 12M18 6 6 18",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  cal2: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M12 14h2M16 14h0M8 17h2",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  eyeoff: "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2",
  download: "M12 4v12M7 11l5 5 5-5M4 20h16",
  wifioff: "M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.7M14 10.3A10 10 0 0 1 19 13M2 9.5a15 15 0 0 1 4.5-2.8M11 6a15 15 0 0 1 11 3.5M12 20h.01",
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  volumeX: "M4 9v6h4l5 4V5L8 9H4zM17 9.5l5 5M22 9.5l-5 5",
  volume: "M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12",
  repeat: "M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3",
  home2: "M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6",
  door: "M4 21h16M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M14 12h.5",
  pen: "M12 20h9M16.5 3.5a2 2 0 0 1 3 3L7 19l-4 1 1-4z",
  flag: "M5 21V4M5 4h11.5l-2.2 4.2 2.2 4.3H5",
  stabilo: "M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4",
  sliders: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  briefcase: "M4 8h16v12H4zM9 8V5h6v3M4 13h16",
  target: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 11a1 1 0 1 1 0 2 1 1 0 0 1 0-2z",
  printer: "M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  send: "M4 12l16-8-6 16-2.5-6.5zM11.5 13.5L20 4",
  chat: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 10.5h.01M12 10.5h.01M16 10.5h.01",
  right: "M9 6l6 6-6 6",
  chev: "M9 6l6 6-6 6",
  gift: "M4 11h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3 7h18v4H3zM12 7v14M12 7c-1.5-3-5-3.5-5-1.5S10 7 12 7zM12 7c1.5-3 5-3.5 5-1.5S14 7 12 7z",
  koran: "M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h4v9a2 2 0 0 1-2 2M7.5 9h6M7.5 12.5h6M7.5 16h6",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  undo: "M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
  reply: "M9 17l-5-5 5-5M4 12h11a5 5 0 0 1 5 5v2",
  smile: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8M9 9.5h.01M15 9.5h.01",
  alignL: "M4 6h16M4 10h10M4 14h16M4 18h10",
  alignC: "M4 6h16M7 10h10M4 14h16M7 18h10",
  alignR: "M4 6h16M10 10h10M4 14h16M10 18h10",
  doa: "M8 21v-6l-3-5 2-6 3 4v3M16 21v-6l3-5-2-6-3 4v3M10 13h4",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  stiker: "M15 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h7l8-8V9a6 6 0 0 0-6-6zM13 21v-4a4 4 0 0 1 4-4h4M8.5 13.5c.9 1.1 2 1.6 3.3 1.6M8.5 9h.01M13.5 9h.01",
  sparkle: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8zM5 2l.6 1.4L7 4l-1.4.6L5 6l-.6-1.4L3 4l1.4-.6z",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  quran: "M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5zM12 6v13.5M15.5 9.5l1 1 1-1",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  buka: "M12 6.5C10 4.8 7 4.5 3 4.8v14c4-.3 7 0 9 1.7 2-1.7 5-2 9-1.7v-14c-4-.3-7 0-9 1.7zM12 6.5v14",
  kabar: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM17.2 6.8h.01",
  send: "M21 3 3 10.5l7 2.5 2.5 7zM10 13l11-10",
  bookmark2: "M6 3h12v18l-6-5-6 5z",
  igGrid: "M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18",
  camera: "M4 7h4l2-3h4l2 3h4v13H4zM12 10a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",
};
export function Icon({ n, s = 22, w = 2, c = "currentColor" }) {
  return html`<svg width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke=${c} stroke-width=${w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class=${"ic ic-" + n}><path d=${P[n] || P.grid} /></svg>`;
}
export const TILE = { emerald: ["#22B573", "#0B7A45"], blue: ["#4B8DF0", "#1D58C4"], orange: ["#F7883A", "#C9500D"], coral: ["#F06A55", "#C23324"], gold: ["#F2BE4E", "#C3860D"], teal: ["#22AEB2", "#0A7479"],
  indigo: ["#7C7CF0", "#4646C2"], purple: ["#A07AF7", "#6A3BD9"], pink: ["#F06BA3", "#C22D6C"], slate: ["#7B8F86", "#435650"], green: ["#16A063", "#0B5D3B"] };

// ---------------- komponen ----------------
export const Logo = ({ s = 44 }) => html`<span class="logo applogo" style=${`width:${s}px;height:${s}px`}><img src=${APP_LOGO} alt="Logo MuawanahQu" /></span>`;
export function Tile({ icon, label, color = "emerald", badge, onClick, cls }) {
  const w = WARNA[color] || WARNA.emerald;
  return html`<button class=${"tile" + (cls ? " " + cls : "")} onClick=${onClick}><span class="tile-ic" style=${`background:${w[2]}`}>${adaIkon(icon) ? html`<${Ikon} n=${icon} warna=${color} s=${34} />` : html`<${Icon} n=${icon} s=${28} c=${w[1]} w=${2.2} />`}${badge ? html`<b class="badge">${badge > 99 ? "99+" : badge}</b>` : null}</span><span class="tile-lb">${label}</span></button>`;
}
// v6.26: tombol "Centang semua" di kepala kartu (Mutaba'ah: Ibadah & Adab; Ceklis Musyrif per kelompok)
export function CentangSemua({ n, dari, semua, onClick, disabled }) {
  return html`<span class="cs-wrap"><small>${n}/${dari}</small>${disabled ? null : html`<button type="button" class=${"cs-btn" + (semua ? " on" : "")} aria-pressed=${!!semua} onClick=${onClick}>${semua ? "Hapus centang" : "Centang semua"}</button>`}</span>`;
}
export function Card({ title, right, children, cls = "" }) {
  return html`<section class=${"card " + cls}>${title ? html`<div class="card-h"><h3>${title}</h3>${right || null}</div>` : null}${children}</section>`;
}
// v9.55 halaman gabungan bertab (s_gabung_admin.js): judul halaman, deret tab, dan kunci bantuan layar yang sedang tampil
export const Gabungan = createContext(null);
export function SubHeader({ title, sub, right, children }) {
  const g = useContext(Gabungan), layar = g ? g.layar : nav.top && nav.top.screen;
  const b = nav.top ? BANTUAN_LAYAR[layar] : null, [tanya, setTanya] = useState(false), [baru, setBaru] = useState(() => !!b && baruDisini(layar));
  useEffect(() => { if (baru && nav.top) simpanPetunjuk(layar); }, []); // v8.97 petunjuk pengguna baru: sekali per menu
  return html`<header class=${"sub-h" + (nav.top ? "" : " akar")}><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>${g ? g.t : title}</h1>${sub ? html`<p>${sub}</p>` : null}</div>${right || null}${b ? html`<button type="button" class="sub-tanya" aria-label="Bantuan layar ini" onClick=${() => setTanya(true)}>?</button>` : null}</div>${g ? g.seg : null}${children || null}</header>
    ${baru ? html`<aside class="ptj" aria-label=${"Petunjuk " + b[0]}><p>${b[1][0]}</p><div class="ptj-aksi">${b[1].length > 1 ? html`<button type="button" onClick=${() => setTanya(true)}>Selengkapnya</button>` : null}<button type="button" class="ya" onClick=${() => setBaru(false)}>Mengerti</button></div></aside>` : null}
    ${b ? html`<${Sheet} open=${tanya} title=${b[0]} onClose=${() => setTanya(false)}><ul class="bl-list">${b[1].map(t => html`<li>${t}</li>`)}</ul>${LAYAR_CARA.has(layar) ? html`<button type="button" class="rcn-more" onClick=${() => { setTanya(false); nav.go("caraNilai"); }}>Cara nilai dihitung<${Icon} n="right" s=${16} /></button>` : null}<p class="small" style="margin:10px 2px 0">Masih bingung? Buka Akun → Bantuan untuk menghubungi Tim IT.</p></${Sheet}>` : null}`;
}
// Angka yang "menghitung naik" saat pertama tampil (mengikuti pengaturan kurangi gerakan)
const KURANGI = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return true; } })();
// const angkaKe = (p, e) => { const dec = (p.split(",")[1] || "").length, n = Number(p.replace(",", ".")) * e, t = dec ? n.toFixed(dec).replace(".", ",") : String(Math.round(n)); return p.length > 1 && p[0] === "0" && !dec ? t.padStart(p.length, "0") : t; };
// Angka ditampilkan langsung (animasi hitung dimatikan: membuat tata letak bergetar di HP)
export function Angka({ v }) { return html`${String(v ?? "")}`; }
export function Stat({ label, value, sub, tone, go }) { const T = go ? "button" : "div"; return html`<${T} type=${go ? "button" : undefined} onClick=${go || undefined} class=${"stat " + (tone || "") + (go ? " bisa" : "")}><span>${label}${go ? html`<${Icon} n="info" s=${13} />` : null}</span><b>${typeof value === "string" || typeof value === "number" ? html`<${Angka} v=${value} />` : value}</b>${sub ? html`<small>${sub}</small>` : null}</${T}>`; }
export function Avatar({ name, tone }) {
  const t = (name || "?").replace(/^(Ust\.|Ustdzh\.)\s*/, "").replace(/^(M\.?|Muhammad|Muhamad)\s+/i, "").split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  return html`<span class=${"av " + (tone || "")}>${t}</span>`;
}
export function Row({ name, sub, right, onClick, tone, icon }) {
  const inner = html`${icon ? html`<span class="row-ic">${icon}</span>` : html`<${Avatar} name=${name} tone=${tone} />`}<span class="row-t"><b>${name}</b>${sub ? html`<small>${sub}</small>` : null}</span>${right != null ? html`<span class="row-r">${right}</span>` : null}`;
  return onClick ? html`<button class="row" onClick=${onClick}>${inner}<${Icon} n="right" s=${18} c="#9AB0A5" /></button>` : html`<div class="row">${inner}</div>`;
}
export const Pill = ({ t, tone = "green" }) => html`<span class=${"pill " + tone}>${t}</span>`;
export function Btn({ children, onClick, kind = "primary", disabled, full = true, type = "button", icon }) {
  return html`<button type=${type} class=${`btn ${kind} ${full ? "full" : ""}`} disabled=${disabled} onClick=${onClick}>${icon ? html`<${Icon} n=${icon} s=${19} />` : null}${children}</button>`;
}
// v5.48 absen sekali ketuk: semua otomatis Hadir; baris yang diubah ditandai agar mudah dicek
export const AbsenPetunjuk = ({ telat }) => html`<p class="absen-pet"><${Icon} n="check" s=${16} /><span>Semua sudah <b>Hadir</b>. Ketuk nama santri yang tidak hadir (atau geser ke kiri)${telat ? ". Pilih T bila terlambat, S sakit, atau I izin; izin cukup lisan" : ", pilih S / I bila sakit atau izin"}.</span></p>`;
export const labelSimpanAbsen = (st, awal = "Simpan absen") => { const v = Object.values(st), h = v.filter(x => x === "H").length, l = v.filter(x => x === "T").length, t = v.length - h - l; return `${awal} · ${h} hadir${l ? `, ${l} terlambat` : ""}${t ? `, ${t} tidak` : ""}`; };
// v6.9 absen ramah jempol: ketuk nama = Hadir ⇄ Alpa, geser kanan = Hadir, geser kiri = Alpa, tombol status 44px
export const inisial = n => String(n || "?").trim().split(/\s+/).filter(x => /^\p{L}/u.test(x)).slice(0, 2).map(x => x[0]).join("").toUpperCase() || "?";
// kunci (v25.3): status dari surat izin Kesantrian, tidak bisa diubah di sini
export function AbsenItem({ s, sub, value, onChange, opts = ["H", "S", "I", "A"], kunci }) {
  const isi = useRef(null), g = useRef(null), [geser, setGeser] = useState(0);
  const tidak = opts.includes("A") ? "A" : opts[opts.length - 1], hadir = opts[0];
  const pilih = v => { if (v === value) return; try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } onChange(v); };
  const turun = e => { if (e.button > 0 || kunci) return; g.current = { x: e.clientX, y: e.clientY, dx: 0, aktif: false, id: e.pointerId }; };
  const gerak = e => { const d = g.current; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.aktif) { if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.3) { if (Math.abs(dy) > 14) g.current = null; return; } d.aktif = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } }
    d.dx = Math.max(-110, Math.min(110, dx)); setGeser(d.dx); };
  const naik = () => { const d = g.current; g.current = null; if (!d || !d.aktif) return; if (d.dx > 70) pilih(hadir); else if (d.dx < -70) pilih(tidak); setGeser(0); isi.current && (isi.current.dataset.lepas = "1"); };
  const st = STATUS[value] || STATUS.H;
  if (kunci) return html`<div class=${"absen-row ab9 kunci v-" + value}><div class="ab9-isi"><span class="ab9-nm"><span class="ab9-av" aria-hidden="true">${inisial(s.nama)}</span><span class="nm"><b>${s.nama}</b><small><em>${kunci}</em></small></span></span><span class="ab9-k"><${Icon} n="lock" s=${15} />Terisi sendiri</span></div></div>`;
  return html`<div class=${"absen-row ab9 " + (opts.length > 4 ? "o5 " : "") + (value && value !== "H" ? "ubah " : "") + "v-" + (value || "H")} onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${naik} onPointerCancel=${naik}>
    <span class=${"ab9-bg kanan" + (geser > 70 ? " siap" : "")} aria-hidden="true">${STATUS[hadir][0]}</span><span class=${"ab9-bg kiri" + (geser < -70 ? " siap" : "")} aria-hidden="true">${STATUS[tidak][0]}</span>
    <div class="ab9-isi" ref=${isi} style=${geser ? `transform:translateX(${geser}px);transition:none` : ""}>
      <button type="button" class="ab9-nm" aria-label=${`${s.nama}, ${st[0]}. Ketuk untuk ${value === hadir ? STATUS[tidak][0] : STATUS[hadir][0]}`} onClick=${() => { if (Math.abs(geser) > 4) return; pilih(value === hadir ? tidak : hadir); }}>
        <span class="ab9-av" aria-hidden="true">${inisial(s.nama)}</span><span class="nm"><b>${s.nama}</b><small><em>${st[0]}</em>${sub ? " · " + sub : ""}</small></span></button>
      <${StatusPick} name=${s.nama} opts=${opts} value=${value} onChange=${pilih} /></div></div>`;
}
// Geser baris ke kiri untuk membuangnya. Hanya untuk hal yang tersimpan di HP ini (notifikasi, jawaban tersimpan),
// JANGAN dipakai untuk data santri. Ketukan biasa tetap membuka barisnya.
export function GeserBuang({ onBuang, t = "Hapus", children }) {
  const isi = useRef(null), g = useRef(null), baru = useRef(false);
  const letak = (x, halus) => { const el = isi.current; if (el) { el.style.transition = halus ? "transform .2s ease-out" : "none"; el.style.transform = x ? `translateX(${x}px)` : ""; } };
  const turun = e => { if (e.button > 0) return; baru.current = false; g.current = { x: e.clientX, y: e.clientY, dx: 0, id: e.pointerId }; };
  const gerak = e => { const d = g.current; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.aktif) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { g.current = null; return; } if (dx > -12 || Math.abs(dx) < Math.abs(dy) * 1.3) return; d.aktif = true; baru.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } }
    d.dx = Math.min(0, dx); letak(d.dx); };
  const naik = e => { const d = g.current; g.current = null; if (!d || !d.aktif) return; const lebar = isi.current ? isi.current.offsetWidth : 300;
    if (e.type === "pointerup" && d.dx < -Math.min(130, lebar * .35)) { letak(-lebar, true); setTimeout(onBuang, KURANGI ? 0 : 190); } else letak(0, true); };
  return html`<div class="gbg" onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${naik} onPointerCancel=${naik} onClickCapture=${e => { if (baru.current) { baru.current = false; e.preventDefault(); e.stopPropagation(); } }}>
    <span class="gbg-l" aria-hidden="true"><${Icon} n="trash" s=${19} />${t}</span><div class="gbg-i" ref=${isi}>${children}</div></div>`;
}
export function Counts({ st, opts = ["H", "S", "I", "A"] }) {
  const tone = { H: "green", S: "blue", I: "gold", A: "red", M: "purple", T: "purple" };
  return html`<div class="minis">${opts.map(k => html`<${Pill} t=${STATUS[k][0] + " " + Object.values(st).filter(v => v === k).length} tone=${tone[k]} />`)}</div>`;
}
export const Hint = ({ children }) => html`<p class="hint">${children}</p>`;
// v6.96 (keputusan pengguna, MENGGANTIKAN v6.74): layar isian yang dikunci saat "Semua libur" (Kalender) — SEMUA isian tertutup termasuk ziyadah
export function LiburTutup({ title, sub, lb }) {
  return html`<${SubHeader} title=${title} sub=${sub} /><div class="wrap"><${Card}><div class="libur-tutup"><${Icon} n="calendar" s=${30} c="#9AB0A5" />
    <b>${lb && lb.nama ? lb.nama : "Libur"}</b><p>Semua kegiatan libur, jadi isian ini ditutup sampai kegiatan berjalan lagi.</p></div></${Card}></div>`;
}
export function Empty({ t, icon = "clipboard" }) { if (!S.ready) return html`<${Kerangka} n=${2} />`; return html`<div class="empty"><${Icon} n=${icon} s=${30} c="#9AB0A5" /><p>${t}</p></div>`; }
// v6.9 kerangka memuat: bentuk isi yang akan tampil, berkilau pelan (hanya transform), sebelum data siap
export function Kerangka({ n = 3, jenis = "baris" }) {
  const isi = jenis === "post" ? html`<div class="kr-post"><div class="kr-h"><i class="kr-av"></i><span><i class="kr-l w40"></i><i class="kr-l w25"></i></span></div><i class="kr-foto"></i><i class="kr-l w70"></i><i class="kr-l w45"></i></div>`
    : jenis === "teks" ? html`<div class="kr-teks"><i class="kr-l w90"></i><i class="kr-l w100"></i><i class="kr-l w80"></i><i class="kr-l w60"></i></div>`
    : html`<div class="kr-baris"><i class="kr-av"></i><span><i class="kr-l w60"></i><i class="kr-l w35"></i></span></div>`;
  return html`<div class=${"kr kr-" + jenis} role="status" aria-label="Memuat">${Array.from({ length: n }, (_, i) => html`<div class="kr-i" key=${i} style=${`--d:${i * 90}ms`}>${isi}</div>`)}</div>`;
}
export function Bar({ v, tone = "green" }) { return html`<span class="bar"><i class=${tone} style=${`width:${Math.max(0, Math.min(100, v || 0))}%`}></i></span>`; }
export function Field({ label, hint, children }) { return html`<label class="field"><span>${label}</span>${children}${hint ? html`<small>${hint}</small>` : null}</label>`; }
// Kotak kata sandi dengan tombol mata (tampilkan/sembunyikan)
export function PassInput({ value, onInput, autocomplete = "current-password", placeholder, label = "kata sandi", onLihat }) {
  const [show, setShow] = useState(false);
  return html`<div class="pass-in"><input class="in" type=${show ? "text" : "password"} autocomplete=${autocomplete} autocapitalize="none" spellcheck="false" value=${value} placeholder=${placeholder || ""} aria-label=${label} onInput=${onInput} />
    <button type="button" class="pass-eye" aria-label=${show ? "Sembunyikan " + label : "Tampilkan " + label} aria-pressed=${show} onClick=${() => { setShow(!show); onLihat && onLihat(!show); }}><${Icon} n=${show ? "eyeoff" : "eye"} s=${20} /></button></div>`;
}
// v8.32 bagian Beranda yang jauh di bawah baru digambar saat digulir mendekat (Beranda terbuka lebih cepat)
export function Tunda({ tinggi = 240, children }) {
  const r = useRef(null), [ok, setOk] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (ok || !r.current) return;
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { setOk(true); io.disconnect(); } }, { rootMargin: "700px 0px" });
    io.observe(r.current); return () => io.disconnect();
  }, [ok]);
  return ok ? children : html`<div ref=${r} class="tunda" style=${`min-height:${tinggi}px`} aria-hidden="true"></div>`;
}
// geser: tab di tubuh layar yang isinya boleh digeser kiri-kanan; diam: tab di kepala layar yang isinya formulir, jangan digeser (geser_isi.js)
export function Seg({ items, value, onChange, small, geser, diam }) {
  return html`<div class=${"seg " + (small ? "small" : "")} data-geser=${geser || null} data-diam=${diam ? "" : null}>${items.map(([k, lab]) => html`<button type="button" aria-pressed=${k === value} class=${k === value ? "on" : ""} onClick=${() => onChange(k)}>${lab}</button>`)}</div>`;
}
export function Stepper({ value, onChange, min = 0, max = 999, step = 1, label }) {
  const v = value === "" ? "" : Number(value);
  const set = x => onChange(Math.max(min, Math.min(max, x)));
  return html`<div class="stepper">
    <button aria-label=${"Kurangi " + (label || "")} onClick=${() => set((Number(v) || 0) - step)}><${Icon} n="minus" /></button>
    <input type="number" inputmode="numeric" min=${min} max=${max} value=${v} aria-label=${label}
      onInput=${e => { const t = e.target.value; if (t === "") onChange(""); else { const n = Math.floor(Number(t)); if (!isNaN(n)) onChange(Math.max(min, Math.min(max, n))); } }}
      onFocus=${e => e.target.select()} />
    <button aria-label=${"Tambah " + (label || "")} onClick=${() => set((Number(v) || 0) + step)}><${Icon} n="plus" /></button>
  </div>`;
}
export const STATUS = { H: ["Hadir", "st-h"], S: ["Sakit", "st-s"], I: ["Izin", "st-i"], A: ["Alpa", "st-a"], M: ["Masbuq", "st-m"], T: ["Terlambat", "st-m"] };
export function StatusPick({ value, opts = ["H", "S", "I", "A"], onChange, name, locked }) {
  return html`<div class="stpick">${opts.map(k => html`<button aria-label=${STATUS[k][0] + " untuk " + name} aria-pressed=${value === k} disabled=${locked && value !== k}
    class=${value === k ? "on " + STATUS[k][1] : ""} onClick=${() => onChange(k)}>${k}</button>`)}</div>`;
}
export function Sheet({ open, onClose, title, children }) {
  if (!open) return null;
  return html`<${LembarBawah} onClose=${onClose} title=${title}>${children}</${LembarBawah}>`;
}
// v6.29 lembar bawah: tarik ke bawah untuk menutup (dari pegangan/judul, atau dari isi saat isi di posisi paling atas),
// ketuk latar, tombol X, Esc, atau tombol kembali HP. Elemen isian (kolom, slider, kanvas tanda tangan) tidak memicu tarik.
const TANPA_TARIK = "input,textarea,select,canvas,[contenteditable],[data-tanpa-tarik],.seg,.chips";
function LembarBawah({ onClose, title, children }) {
  const lembar = useRef(null), latar = useRef(null), isi = useRef(null), seret = useRef(null), sudah = useRef(false);
  // tutup: lanjutkan kecepatan jari (v px/ms) — ditarik pelan turun pelan, dikibas cepat turun cepat
  const tutup = (v = 0) => { if (sudah.current) return; sudah.current = true; const el = lembar.current, a = document.activeElement;
    if (a && a.blur && el && el.contains(a)) a.blur();
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) { onClose(); return; }
    const kini = new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 || 0, sisa = Math.max(40, el.offsetHeight + 24 - kini);
    const dur = Math.round(Math.max(160, Math.min(320, v > 0.2 ? sisa / v : 300))), awal = v > 0.2 ? Math.min(1, Math.max(.2, v * dur / sisa * .3)).toFixed(2) : ".05";
    el.style.animation = "none"; el.style.transition = `transform ${dur}ms cubic-bezier(.3,${awal},.4,1)`; el.style.transform = `translate3d(0,${el.offsetHeight + 24}px,0)`;
    if (latar.current) { latar.current.style.transition = `opacity ${dur}ms linear`; latar.current.style.opacity = "0"; }
    setTimeout(onClose, dur - 10); };
  useTahanKembali(() => tutup());
  useEffect(() => { const esc = e => { if (e.key === "Escape") tutup(); }; addEventListener("keydown", esc); return () => removeEventListener("keydown", esc); }, []);
  const mulai = e => { if (e.touches.length !== 1) return; const t = e.target, b = isi.current, dariIsi = b && b.contains(t);
    if (dariIsi && t.closest && t.closest(TANPA_TARIK)) return;
    seret.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0, v: 0, t: performance.now(), dariIsi }; };
  const gerak = e => { const s = seret.current; if (!s) return; const tc = e.touches[0], dx = tc.clientX - s.x, dy = tc.clientY - s.y, now = performance.now();
    if (!s.jalan) {
      // dari isi yang sedang digulir: biarkan menggulir; begitu sampai paling atas dan jari terus turun → lembar ikut turun
      if (s.dariIsi && isi.current.scrollTop > 0) { s.y = tc.clientY; s.x = tc.clientX; return; }
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      if (Math.abs(dx) > Math.abs(dy) || (s.dariIsi && dy < 0)) { seret.current = null; return; } // geser samping / gulir isi ke atas: biarkan
      s.jalan = true; s.y = tc.clientY - Math.sign(dy) * Math.min(Math.abs(dy), 6);
    }
    const raw = tc.clientY - s.y;
    // turun = ikut jari pas; naik = terasa kenyal (melar sedikit)
    const d = raw >= 0 ? raw : -Math.min(42, Math.pow(-raw, 0.7) * 1.6), el = lembar.current;
    s.v = s.v * 0.4 + ((d - s.d) / Math.max(1, now - s.t)) * 0.6; s.d = d; s.t = now;
    el.style.animation = "none"; el.style.transition = "none"; el.style.transform = `translate3d(0,${d}px,0)`;
    if (latar.current) { latar.current.style.transition = "none"; latar.current.style.opacity = String(Math.max(.1, 1 - Math.max(0, d) / Math.max(320, el.offsetHeight * 1.1))); }
    if (e.cancelable) e.preventDefault(); };
  const lepas = () => { const s = seret.current; seret.current = null; if (!s || !s.jalan) return; const el = lembar.current;
    if ((s.d > Math.min(140, el.offsetHeight * .28) && s.v > -0.15) || (s.v > 0.45 && s.d > 20)) return tutup(Math.max(0, s.v));
    // kurang jauh: memantul halus kembali ke tempatnya
    el.style.transition = "transform .42s cubic-bezier(.25,1.3,.45,1)"; el.style.transform = "translate3d(0,0,0)";
    if (latar.current) { latar.current.style.transition = "opacity .25s"; latar.current.style.opacity = ""; } };
  return createPortal(html`<div class="sheet-bg" ref=${latar} onClick=${e => { if (e.target.classList.contains("sheet-bg")) tutup(); }}><div class="sheet" ref=${lembar} role="dialog" aria-modal="true" aria-label=${title}
      onTouchStart=${mulai} onTouchMove=${gerak} onTouchEnd=${lepas} onTouchCancel=${lepas}>
    <div class="sheet-h"><h3>${title}</h3><button type="button" class="icon-btn" aria-label="Tutup" onClick=${() => tutup()}><${Icon} n="x" /></button></div><div class="sheet-b" ref=${isi}>${children}</div></div></div>`, document.body);
}
export function Confirm({ open, title, text, yes = "Ya", onYes, onNo, danger }) {
  if (!open) return null;
  return html`<${Dialog} title=${title} text=${text} yes=${yes} onYes=${onYes} onNo=${onNo} danger=${danger} />`;
}
function Dialog({ title, text, yes, onYes, onNo, danger }) {
  useTahanKembali(onNo);
  return createPortal(html`<div class="sheet-bg center" onClick=${e => { if (e.target.classList.contains("sheet-bg")) onNo(); }}><div class="dialog" role="alertdialog" aria-labelledby="dlg-t">
    ${danger ? html`<span class="dlg-ic"><${Icon} n="alert" s=${26} c="#B3261E" /></span>` : null}<h3 id="dlg-t">${title}</h3><p>${text}</p>
    <div class="dlg-stack"><${Btn} kind=${danger ? "danger" : "primary"} onClick=${onYes}>${yes}</${Btn}><${Btn} kind="text" onClick=${onNo}>Batal</${Btn}></div></div></div>`, document.body);
}
export function ToastHost() {
  const [t, setT] = useState(null); const tm = useRef(0);
  useEffect(() => onToast((msg, kind, batal) => { const u = batal ? { batal } : kind === "ok" ? ambilUrung() : null; setT({ msg, kind, u, id: Date.now() }); clearTimeout(tm.current); tm.current = setTimeout(() => setT(null), u ? 6500 : 2600); }), []);
  return t ? html`${t.kind === "ok" ? html`<div class="ok-burst" key=${t.id} aria-hidden="true"><span><${Icon} n="check" s=${40} w=${3} c="#fff" /></span></div>` : null}
    <div class=${"toast " + t.kind} key=${"t" + t.id} role="status"><span class="t-ic"><${Icon} n=${t.kind === "err" ? "alert" : t.kind === "info" ? (/sinyal|internet/i.test(t.msg) ? "wifioff" : "info") : "check"} s=${16} w=${2.6} /></span>${t.u ? html`<span class="t-msg">${t.msg}</span><button type="button" class="t-urung" onClick=${() => { clearTimeout(tm.current); setT(null); if (t.u.batal) t.u.batal(); else urungkan(t.u); }}>Urungkan</button>` : t.msg}</div>` : null;
}
export function SearchBox({ value, onInput, ph = "Cari nama santri" }) {
  return html`<div class="search"><${Icon} n="search" s=${18} c="#7A8F85" /><input value=${value} placeholder=${ph} onInput=${e => onInput(e.target.value)} /></div>`;
}
export function Section({ t, right }) { return html`<div class="sec"><h4>${t}</h4>${right || null}</div>`; }
