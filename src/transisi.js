// v6.29 Transisi layar seperti iPhone (keputusan pengguna): layar baru meluncur masuk dari kanan, layar lama bergeser
// sedikit ke kiri & meredup di belakangnya; kembali = kebalikannya. Geser dari tepi kiri memperlihatkan layar sebelumnya.
// Caranya ringan: layar yang ditinggalkan disalin sebagai "potret" (salinan DOM statis, tanpa menjalankan ulang komponen)
// lalu hanya transform/opacity yang dianimasikan. HP & tablet saja; PC dan "kurangi gerakan" = tanpa animasi.
import { gulirEl } from "./gulir.js";

const LEBAR_PC = "(min-width:1024px) and (hover:hover) and (pointer:fine)";
export const GESER_BAWAH = 0.28; // layar bawah bergeser 28% lebar
export const KURVA = "cubic-bezier(.22,.82,.24,1)";
const REDUP = 0.16;
export const bolehGerak = () => { try { return !matchMedia(LEBAR_PC).matches && !matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
// v6.31: selama transisi meluncur aktif (HP/tablet), layar yang masuk lewat maju/kembali TIDAK memakai animasi muncul CSS
// (pudar .scr, kotak menu, kartu) — dulu animasi itu dimatikan lewat style lalu dinyalakan lagi di akhir transisi sehingga
// diputar ulang dari awal = layar berkedip memudar setelah meluncur. Kini cukup satu kelas di <html>.
function kelasGerak() { try { document.documentElement.classList.toggle("gk-on", bolehGerak()); } catch (e) { } }
try { kelasGerak(); matchMedia(LEBAR_PC).addEventListener("change", kelasGerak); matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", kelasGerak); } catch (e) { }
const scrAktif = () => document.querySelector(".app > .scr");

// salinan statis layar sekarang (+ tab bawah bila ada) beserta posisi gulirnya
export function potret() {
  if (!bolehGerak()) return null;
  const app = document.querySelector(".app"), scr = app && app.querySelector(":scope > .scr"); if (!scr) return null;
  try {
    const bungkus = document.createElement("div"); bungkus.className = app.className;
    const c = scr.cloneNode(true); c.classList.remove("dir-fwd", "dir-back", "dir-tab", "gk-atas"); c.removeAttribute("style");
    // nilai isian yang sudah diketik tidak ikut tersalin oleh cloneNode
    const asli = scr.querySelectorAll("input,textarea,select"), sal = c.querySelectorAll("input,textarea,select");
    asli.forEach((el, i) => { const s = sal[i]; if (!s) return; if (el.type === "checkbox" || el.type === "radio") s.checked = el.checked; else s.value = el.value; });
    c.querySelectorAll("video").forEach(v => { v.removeAttribute("autoplay"); v.preload = "none"; try { v.pause(); } catch (e) { } });
    bungkus.appendChild(c);
    const bn = app.querySelector(":scope > .bnav"); if (bn) bungkus.appendChild(bn.cloneNode(true));
    return { el: bungkus, y: gulirEl().scrollTop || 0 };
  } catch (e) { return null; }
}

// lapisan tetap berisi potret, bisa digulir ke posisinya semula (agar kepala lengket tetap di tempat)
const milik = new Set(); // lapisan/peredup yang sedang dipakai transisi atau gestur
export function buatLapis(p, z) {
  const L = document.createElement("div"); L.className = "gk-lapis"; L.style.zIndex = String(z);
  // peredup = elemen terpisah di atas lapisan (bukan anak lapisan: lapisan menggulir, peredup harus menutupi layar)
  const r = document.createElement("i"); r.className = "gk-redup"; r.style.zIndex = String(z);
  L.appendChild(p.el); document.body.appendChild(L); document.body.appendChild(r);
  L.scrollTop = p.y || 0; L._redup = r; milik.add(L); milik.add(r); return L;
}
export function buangLapis(L) { if (!L || L === true) return; try { milik.delete(L); L.remove(); if (L._redup) { milik.delete(L._redup); L._redup.remove(); } } catch (e) { } }
export const daftarkan = el => { milik.add(el); return el; };
export const lepaskan = el => { if (el) { milik.delete(el); try { el.remove(); } catch (e) { } } };
// v6.34 penyapu: lapisan yatim (gestur yang sentuhannya hilang di iPhone, transisi yang terputus) dibersihkan.
// Dulu lapisan seperti itu tertinggal di layar → tampak "3 layar" bertumpuk & meredup.
let _gestur = 0; export const gesturMulai = () => { _gestur++; }; export const gesturSelesai = () => { _gestur = Math.max(0, _gestur - 1); };
export function sapu(semua) {
  const sibuk = !semua && (_jalan || _geser || _gestur > 0);
  document.querySelectorAll(".gk-lapis,.gk-redup").forEach(el => { if (!sibuk || !milik.has(el)) { milik.delete(el); el.remove(); } });
  if (!sibuk) {
    document.documentElement.classList.remove("tr-jalan");
    const sc = document.querySelector(".app > .scr");
    if (sc && (sc.style.transform || sc.classList.contains("gk-seret") || sc.classList.contains("gk-atas") || sc.classList.contains("gk-bawah"))) {
      sc.getAnimations && sc.getAnimations().forEach(a => { try { a.cancel(); } catch (e) { } });
      sc.classList.remove("gk-atas", "gk-seret", "gk-bawah"); sc.style.transform = ""; sc.style.transition = ""; }
  }
}
try { setInterval(() => { if (!document.hidden) sapu(); }, 1200); document.addEventListener("visibilitychange", () => { if (!document.hidden) sapu(); }); } catch (e) { }
// v6.34 pelacak sentuhan tahan-banting (iPhone): sentuhan didengar di elemen sasaran (tetap sampai walau elemen itu
// dilepas dari halaman saat digambar ulang) DAN di window; bila sentuhan "hilang" tanpa touchend, penjaga waktu menutupnya.
export function lacakSentuh(sasaran, { gerak, lepas }) {
  let hidup = true, akhir = performance.now(), jaga = 0; const opsi = { passive: false }, tempat = [sasaran, window].filter(Boolean);
  const onMove = e => { if (!hidup || e.__gk) return; e.__gk = 1; akhir = performance.now(); gerak(e); };
  const onEnd = e => { if (!hidup || e.__gk) return; e.__gk = 1; if (e.touches && e.touches.length) return; selesai(); lepas(e); };
  function selesai() { if (!hidup) return; hidup = false; clearInterval(jaga); gesturSelesai();
    tempat.forEach(t => { try { t.removeEventListener("touchmove", onMove, opsi); t.removeEventListener("touchend", onEnd); t.removeEventListener("touchcancel", onEnd); } catch (e) { } }); }
  tempat.forEach(t => { t.addEventListener("touchmove", onMove, opsi); t.addEventListener("touchend", onEnd); t.addEventListener("touchcancel", onEnd); });
  gesturMulai(); jaga = setInterval(() => { if (performance.now() - akhir > 1500) { selesai(); lepas(null); } }, 300);
  return selesai;
}

let _jalan = null; // animasi yang sedang berjalan → diselesaikan bila ada perpindahan baru
function selesaikan() { if (_jalan) { const f = _jalan; _jalan = null; f(); } }
const kunciKetuk = on => document.documentElement.classList.toggle("tr-jalan", !!on);

function animasi(el, dari, ke, dur, easing = KURVA) {
  try { return el.animate([dari, ke], { duration: dur, easing, fill: "forwards" }); } catch (e) { return null; }
}
const tunggu = (anims, dur) => new Promise(res => { let s = false; const ok = () => { if (!s) { s = true; res(); } };
  anims.filter(Boolean).forEach(a => a.finished.then(ok, ok)); setTimeout(ok, dur + 120); });

// MAJU: dipanggil tepat setelah layar baru dipasang (sebelum digambar)
export function maju(pLama) {
  selesaikan(); if (!pLama) return;
  requestAnimationFrame(() => {
    selesaikan(); sapu(); const scr = scrAktif(); if (!scr) return;
    const W = window.innerWidth, L = buatLapis(pLama, 1);
    scr.classList.add("gk-atas", "gk-masuk");
    const dur = 340;
    const a1 = animasi(scr, { transform: `translate3d(${W}px,0,0)` }, { transform: "translate3d(0,0,0)" }, dur);
    const a2 = animasi(L, { transform: "translate3d(0,0,0)" }, { transform: `translate3d(${-W * GESER_BAWAH}px,0,0)` }, dur);
    const a3 = animasi(L._redup, { opacity: 0 }, { opacity: REDUP }, dur, "linear");
    kunciKetuk(true);
    let beres = false; const bersih = () => { if (beres) return; beres = true; if (_jalan === bersih) _jalan = null; kunciKetuk(false); buangLapis(L); [a1, a2, a3].forEach(a => a && a.cancel()); scr.classList.remove("gk-atas"); };
    _jalan = bersih; tunggu([a1, a2, a3], dur).then(bersih);
  });
}

// MUNDUR: layar tujuan sudah dipasang; pPergi = potret layar yang ditinggalkan (meluncur keluar ke kanan)
// y = posisi gulir layar tujuan saat dulu ditinggalkan
let _geser = null; // lapisan dari gestur geser yang sudah selesai (menutupi sampai layar asli siap)
export function tandaiGeser(L) { _geser = L || true; const ini = _geser;
  // pengaman: bila "kembali" tidak terjadi (riwayat HP tidak mengirim kejadian), penutup dilepas sendiri
  setTimeout(() => { if (_geser === ini) { _geser = null; buangLapis(ini); } }, 1600); }
export const adaGeser = () => !!_geser;
export function mundur(pPergi, y) {
  selesaikan();
  requestAnimationFrame(() => {
    const el = gulirEl(); try { el.scrollTop = y || 0; } catch (e) { }
    if (_geser) { const L = _geser; _geser = null; const sb = scrAktif(); if (sb) sb.classList.add("gk-masuk"); requestAnimationFrame(() => { try { el.scrollTop = y || 0; } catch (e) { } requestAnimationFrame(() => buangLapis(L)); }); return; }
    selesaikan(); sapu(); const scr = scrAktif(); if (!pPergi || !scr) return;
    const W = window.innerWidth, L = buatLapis(pPergi, 60);
    L._redup.remove(); L._redup = null; L.classList.add("gk-pergi");
    scr.classList.add("gk-bawah", "gk-masuk");
    const tir = daftarkan(document.createElement("i")); tir.className = "gk-redup gk-redup-scr"; document.body.appendChild(tir);
    const dur = 300;
    const a1 = animasi(L, { transform: "translate3d(0,0,0)" }, { transform: `translate3d(${W}px,0,0)` }, dur);
    const a2 = animasi(scr, { transform: `translate3d(${-W * GESER_BAWAH}px,0,0)` }, { transform: "translate3d(0,0,0)" }, dur);
    const a3 = animasi(tir, { opacity: REDUP }, { opacity: 0 }, dur, "linear");
    kunciKetuk(true);
    let beres = false; const bersih = () => { if (beres) return; beres = true; if (_jalan === bersih) _jalan = null; kunciKetuk(false); buangLapis(L); lepaskan(tir); [a1, a2, a3].forEach(a => a && a.cancel()); scr.classList.remove("gk-bawah"); };
    _jalan = bersih; tunggu([a1, a2, a3], dur).then(bersih);
  });
}

// v6.34 GESER ANTAR-TAB (seperti Instagram): layar tab lama (potret) bergeser keluar, tab baru masuk dari sisi seberang.
// dx = posisi jari saat dilepas, arah = 1 (tab di kanan / berikutnya) atau -1 (tab di kiri), v = kecepatan jari (px/ms)
export function geserTab(pLama, dx, arah, v) {
  selesaikan();
  requestAnimationFrame(() => {
    selesaikan(); sapu(); const scr = scrAktif(); if (!scr || !pLama) return;
    const bn = pLama.el.querySelector(".bnav"); if (bn) bn.remove(); // tab bawah tetap di tempat, tidak ikut bergeser
    const W = window.innerWidth, L = buatLapis(pLama, 1); lepaskan(L._redup); L._redup = null;
    const sisa = Math.max(40, W - Math.abs(dx)), dur = Math.round(Math.max(170, Math.min(300, sisa / Math.max(Math.abs(v || 0), 1.2))));
    scr.classList.add("gk-atas");
    const a1 = animasi(L, { transform: `translate3d(${dx}px,0,0)` }, { transform: `translate3d(${-arah * W}px,0,0)` }, dur);
    const a2 = animasi(scr, { transform: `translate3d(${dx + arah * W}px,0,0)` }, { transform: "translate3d(0,0,0)" }, dur);
    kunciKetuk(true);
    let beres = false; const bersih = () => { if (beres) return; beres = true; if (_jalan === bersih) _jalan = null; kunciKetuk(false); buangLapis(L); [a1, a2].forEach(a => a && a.cancel()); scr.classList.remove("gk-atas"); };
    _jalan = bersih; tunggu([a1, a2], dur).then(bersih);
  });
}
