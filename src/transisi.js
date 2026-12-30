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
    c.querySelectorAll("video").forEach(v => { const i = document.createElement("i"); i.className = v.className; i.style.cssText = v.style.cssText; v.replaceWith(i); }); // v6.45: video tidak ikut disalin (berat, iPhone memuatnya ulang)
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
  L.scrollTop = p.y || 0; L._redup = r; L._t = r._t = performance.now(); milik.add(L); milik.add(r); return L;
}
export function buangLapis(L) { if (!L || L === true) return; try { milik.delete(L); L.remove(); if (L._redup) { milik.delete(L._redup); L._redup.remove(); } } catch (e) { } }
export const daftarkan = el => { el._t = performance.now(); milik.add(el); return el; };
export const lepaskan = el => { if (el) { milik.delete(el); try { el.remove(); } catch (e) { } } };
// v6.34 penyapu: lapisan yatim (gestur yang sentuhannya hilang di iPhone, transisi yang terputus) dibersihkan.
// Dulu lapisan seperti itu tertinggal di layar → tampak "3 layar" bertumpuk & meredup.
let _gestur = 0; export const gesturMulai = () => { _gestur++; }; export const gesturSelesai = () => { _gestur = Math.max(0, _gestur - 1); };
export function sapu(semua) {
  const sibuk = !semua && (_jalan || _geser || _gestur > 0);
  // v6.45: lapisan apa pun yang umurnya lewat batas dibuang walau "sibuk" (transisi < 0,5 dtk; gestur jari maks. 6 dtk)
  const kini = performance.now(), batas = _gestur > 0 ? 6000 : 900;
  document.querySelectorAll(".gk-lapis,.gk-redup").forEach(el => { if (!sibuk || !milik.has(el) || !el._t || kini - el._t > batas) { milik.delete(el); el.remove(); } });
  if (sibuk && _jalan && _jalanT && kini - _jalanT > 900) { const f = _jalan; _jalan = null; try { f(); } catch (e) { } }
  if (!sibuk) {
    document.documentElement.classList.remove("tr-jalan");
    const sc = document.querySelector(".app > .scr");
    if (sc && (sc.style.transform || sc.classList.contains("gk-seret") || sc.classList.contains("gk-atas") || sc.classList.contains("gk-bawah") || sc.classList.contains("gt-seret"))) {
      sc.getAnimations && sc.getAnimations().forEach(a => { try { a.cancel(); } catch (e) { } });
      sc.classList.remove("gk-atas", "gk-seret", "gk-bawah", "gt-seret"); document.documentElement.classList.remove("gt-jalan"); sc.style.transform = ""; sc.style.transition = ""; }
  }
}
try { setInterval(() => { if (!document.hidden) sapu(); }, 500); document.addEventListener("visibilitychange", () => { if (!document.hidden) sapu(); }); } catch (e) { }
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

let _jalanT = 0; let _jalan = null; // animasi yang sedang berjalan → diselesaikan bila ada perpindahan baru
function selesaikan() { if (_jalan) { const f = _jalan; _jalan = null; f(); } }
const kunciKetuk = on => document.documentElement.classList.toggle("tr-jalan", !!on);

function animasi(el, dari, ke, dur, easing = KURVA) {
  try { return el.animate([dari, ke], { duration: dur, easing, fill: "forwards" }); } catch (e) { return null; }
}
const tunggu = (anims, dur) => new Promise(res => { let s = false; const ok = () => { if (!s) { s = true; res(); } };
  anims.filter(Boolean).forEach(a => a.finished.then(ok, ok)); setTimeout(ok, dur + 120); });

// MAJU: dipanggil tepat setelah layar baru dipasang (sebelum digambar)
// v6.45 (laporan pengguna: layar bertumpuk, meredup, "jadi 3" di iPhone): perpindahan layar TIDAK lagi memakai salinan
// layar lama di belakang. Layar baru cukup meluncur pendek dari kanan sambil muncul (hanya transform/opacity layar asli).
// Potret tetap disimpan hanya untuk geser kembali dari tepi kiri.
// v8.70 (laporan pengguna: "jangan goyang"): layar yang punya kepala, tab, atau kotak tulis menetap sendiri (Fiqih & Kitab, Tanya,
// Maktabah, Tajwid) TIDAK digeser. Transform pada .scr membuat elemen position:fixed di dalamnya ikut menempel ke dasar halaman
// lalu melompat balik. Di sana kepala & tab diam, hanya isinya yang muncul (opacity).
const DIAM = ":scope > .tja, :scope > .mk, :scope > .lg3, :scope > .kl", MELAYANG = ".kl-h,.kl-kaki,.tja-top,.mk-top,.tja-nav,.chat-dock,.mk-bilah,.mk-ab,.sheet-bg";
function munculDiam(akar) {
  const dur = 170, l = [...akar.children].filter(e => !e.matches(MELAYANG)).map(e => animasi(e, { opacity: 0 }, { opacity: 1 }, dur, "ease-out"));
  let beres = false; const bersih = () => { if (beres) return; beres = true; if (_jalan === bersih) _jalan = null; l.forEach(a => { try { a && a.cancel(); } catch (e) { } }); };
  _jalan = bersih; _jalanT = performance.now(); tunggu(l, dur).then(bersih);
}
function luncur(scr, dari) {
  scr.classList.add("gk-masuk");
  const akar = scr.querySelector(DIAM); if (akar) return munculDiam(akar);
  const dur = 240, a = animasi(scr, { transform: `translate3d(${dari}px,0,0)`, opacity: 0.4 }, { transform: "translate3d(0,0,0)", opacity: 1 }, dur);
  let beres = false; const bersih = () => { if (beres) return; beres = true; if (_jalan === bersih) _jalan = null; try { a && a.cancel(); } catch (e) { } scr.style.transform = ""; };
  _jalan = bersih; _jalanT = performance.now(); tunggu([a], dur).then(bersih);
}
export function maju(pLama) {
  selesaikan(); if (!pLama) return;
  requestAnimationFrame(() => { selesaikan(); sapu(); const scr = scrAktif(); if (scr) luncur(scr, Math.round(window.innerWidth * 0.3)); });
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
    luncur(scr, -Math.round(window.innerWidth * GESER_BAWAH));
  });
}

// v6.34 GESER ANTAR-TAB (seperti Instagram): layar tab lama (potret) bergeser keluar, tab baru masuk dari sisi seberang.
// dx = posisi jari saat dilepas, arah = 1 (tab di kanan / berikutnya) atau -1 (tab di kiri), v = kecepatan jari (px/ms)
// ===== v6.35 Geser antar-tab seperti Instagram =====
// Tiap tab yang ditinggalkan disimpan potretnya (posisi paling atas, karena tab selalu dibuka dari atas).
// Saat menggeser, potret tab sebelah ikut masuk dari sisi layar (bukan layar kosong), keduanya bergerak
// bersama jari. Setelah dilepas, keduanya meluncur sampai selesai DULU, baru tab baru digambar di balik
// potret (tidak ada penggambaran berat di tengah animasi → tidak tersendat/berkedip).
const _tab = new Map();
const kunciTab = () => window.innerWidth + "x" + window.innerHeight + "|" + (document.documentElement.dataset.tema || "");
const TETAP = /^(sticky|fixed)$/;
function pangkas(a, c, top0, batas, H, d) { // buang isi salinan yang jauh di bawah layar (salinan ringan)
  const ka = a.children, kc = c.children; if (ka.length !== kc.length) return;
  for (let i = ka.length - 1; i >= 0; i--) {
    const r = ka[i].getBoundingClientRect(); if (!r.height && !r.width) continue;
    if (r.top - top0 > batas) {
      if (r.top > -10 && r.top < H && TETAP.test(getComputedStyle(ka[i]).position)) continue; // kepala lengket/tombol melayang tetap
      kc[i].remove();
    } else if (d < 9 && r.bottom - top0 > batas && ka[i].children.length) pangkas(ka[i], kc[i], top0, batas, H, d + 1);
  }
}
export function simpanTab(key) {
  if (!key || !bolehGerak()) return;
  const app = document.querySelector(".app"), scr = app && app.querySelector(":scope > .scr"); if (!scr) return;
  try {
    const H = window.innerHeight, bungkus = document.createElement("div"); bungkus.className = app.className.replace(/\bsub\b/, "");
    const c = scr.cloneNode(true); c.className = "scr"; c.removeAttribute("style");
    c.querySelectorAll("video").forEach(v => { v.removeAttribute("autoplay"); v.preload = "none"; try { v.pause(); } catch (e) { } });
    const asli = scr.querySelectorAll("input,textarea,select"), sal = c.querySelectorAll("input,textarea,select");
    asli.forEach((el, i) => { const s = sal[i]; if (!s) return; if (el.type === "checkbox" || el.type === "radio") s.checked = el.checked; else s.value = el.value; });
    pangkas(scr, c, scr.getBoundingClientRect().top, H * 1.2, H, 0);
    bungkus.appendChild(c); _tab.set(key, { el: bungkus, k: kunciTab() });
    if (_tab.size > 6) _tab.delete(_tab.keys().next().value);
  } catch (e) { }
}
export const lupakanTab = () => _tab.clear();
// lapisan pratinjau tab tujuan: potret tersimpan, atau kerangka abu-abu bila tab itu belum pernah dibuka
export function lapisTab(key, judul) {
  const L = document.createElement("div"); L.className = "gk-lapis gt-lapis"; L.style.zIndex = "1";
  const e = _tab.get(key);
  if (e && e.k === kunciTab()) { L.appendChild(e.el); L._potret = true; }
  else {
    const kab = /kabar/i.test(key || "");
    const satu = kab ? `<div class="kr-post"><div class="kr-h"><i class="kr-av"></i><span><i class="kr-l w40"></i><i class="kr-l w25"></i></span></div><i class="kr-foto"></i><i class="kr-l w70"></i></div>`
      : `<div class="kr-baris"><i class="kr-av"></i><span><i class="kr-l w60"></i><i class="kr-l w35"></i></span></div>`;
    L.innerHTML = `<div class="app"><div class="scr gt-kosong"><div class="gt-k-top"><b></b></div><div class="wrap"><div class="kr">${Array.from({ length: kab ? 2 : 7 }, () => `<div class="kr-i">${satu}</div>`).join("")}</div></div></div></div>`;
    if (judul) L.querySelector(".gt-k-top b").textContent = judul;
  }
  document.body.appendChild(L); milik.add(L); L.scrollTop = 0; return L;
}
const KURVA_TAB = "cubic-bezier(.25,.9,.3,1)";
const kenaTab = (i) => { const bs = document.querySelectorAll(".app > .bnav button"); if (!bs[i]) return; bs.forEach((b, j) => b.classList.toggle("on", j === i)); };
// dilepas & jadi pindah: s = {el, lap, d, v, arah, iKe}, ganti = () => nav.setTab(...)
export function geserTabJadi(s, ganti, simpanLama) {
  selesaikan(); const W = window.innerWidth, el = s.el, L = s.lap;
  const sisa = Math.max(1, W - Math.abs(s.d)), kec = Math.max(Math.abs(s.v || 0), 0.9);
  const dur = Math.round(Math.max(170, Math.min(260, (3.4 * sisa) / kec)));
  kunciKetuk(true); kenaTab(s.iKe);
  const a1 = animasi(el, { transform: `translate3d(${s.d}px,0,0)` }, { transform: `translate3d(${-s.arah * W}px,0,0)` }, dur, KURVA_TAB);
  const a2 = L ? animasi(L, { transform: `translate3d(${s.d + s.arah * W}px,0,0)` }, { transform: "translate3d(0,0,0)" }, dur, KURVA_TAB) : null;
  let beres = false;
  const bersih = () => { if (beres) return; beres = true; if (_jalan === bersih) _jalan = null; kunciKetuk(false);
    document.documentElement.classList.remove("gt-jalan"); buangLapis(L); try { el.getAnimations().forEach(a => a.cancel()); } catch (e) { }
    el.classList.remove("gt-seret"); el.style.transform = ""; };
  _jalan = bersih;
  tunggu([a1, a2], dur).then(() => {
    if (beres) return;
    if (L) { L.style.transform = "translate3d(0,0,0)"; try { a2 && a2.cancel(); } catch (e) { } }
    try { simpanLama && simpanLama(); } catch (e) { }
    ganti(); // tab baru digambar di balik pratinjau
    let n = 0; const tunggu2 = () => {
      if (beres) return;
      if (document.querySelector(".app > .scr") === el && n++ < 40) return requestAnimationFrame(tunggu2);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (beres) return; kunciKetuk(false); document.documentElement.classList.remove("gt-jalan");
        if (!L) return bersih();
        const f = animasi(L, { opacity: 1 }, { opacity: 0 }, L._potret ? 80 : 140, "ease-out");
        tunggu([f], L._potret ? 80 : 140).then(bersih);
      }));
    };
    requestAnimationFrame(tunggu2);
  });
  setTimeout(bersih, dur + 1800); // pengaman
}
// dilepas tapi kurang jauh: keduanya memantul kembali
export function geserTabBatal(s) {
  const W = window.innerWidth, el = s.el, L = s.lap, dur = 230;
  const a1 = el.isConnected ? animasi(el, { transform: `translate3d(${s.d}px,0,0)` }, { transform: "translate3d(0,0,0)" }, dur, KURVA_TAB) : null;
  const a2 = L ? animasi(L, { transform: `translate3d(${s.d + s.arah * W}px,0,0)` }, { transform: `translate3d(${s.arah * W}px,0,0)` }, dur, KURVA_TAB) : null;
  let beres = false; const bersih = () => { if (beres) return; beres = true; if (_jalan === bersih) _jalan = null; buangLapis(L);
    document.documentElement.classList.remove("gt-jalan");
    try { el.getAnimations().forEach(a => a.cancel()); } catch (e) { } el.classList.remove("gt-seret"); el.style.transform = ""; };
  _jalan = bersih; tunggu([a1, a2], dur).then(bersih);
}
