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
export function buatLapis(p, z) {
  const L = document.createElement("div"); L.className = "gk-lapis"; L.style.zIndex = String(z);
  // peredup = elemen terpisah di atas lapisan (bukan anak lapisan: lapisan menggulir, peredup harus menutupi layar)
  const r = document.createElement("i"); r.className = "gk-redup"; r.style.zIndex = String(z);
  L.appendChild(p.el); document.body.appendChild(L); document.body.appendChild(r);
  L.scrollTop = p.y || 0; L._redup = r; return L;
}
export function buangLapis(L) { if (!L || L === true) return; try { L.remove(); if (L._redup) L._redup.remove(); } catch (e) { } }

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
    selesaikan(); const scr = scrAktif(); if (!scr) return;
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
export function tandaiGeser(L) { _geser = L || true; }
export const adaGeser = () => !!_geser;
export function mundur(pPergi, y) {
  selesaikan();
  requestAnimationFrame(() => {
    const el = gulirEl(); try { el.scrollTop = y || 0; } catch (e) { }
    if (_geser) { const L = _geser; _geser = null; const sb = scrAktif(); if (sb) sb.classList.add("gk-masuk"); requestAnimationFrame(() => { try { el.scrollTop = y || 0; } catch (e) { } requestAnimationFrame(() => buangLapis(L)); }); return; }
    selesaikan(); const scr = scrAktif(); if (!pPergi || !scr) return;
    const W = window.innerWidth, L = buatLapis(pPergi, 60);
    L._redup.remove(); L._redup = null; L.classList.add("gk-pergi");
    scr.classList.add("gk-bawah", "gk-masuk");
    const tir = document.createElement("i"); tir.className = "gk-redup gk-redup-scr"; document.body.appendChild(tir);
    const dur = 300;
    const a1 = animasi(L, { transform: "translate3d(0,0,0)" }, { transform: `translate3d(${W}px,0,0)` }, dur);
    const a2 = animasi(scr, { transform: `translate3d(${-W * GESER_BAWAH}px,0,0)` }, { transform: "translate3d(0,0,0)" }, dur);
    const a3 = animasi(tir, { opacity: REDUP }, { opacity: 0 }, dur, "linear");
    kunciKetuk(true);
    let beres = false; const bersih = () => { if (beres) return; beres = true; if (_jalan === bersih) _jalan = null; kunciKetuk(false); buangLapis(L); tir.remove(); [a1, a2, a3].forEach(a => a && a.cancel()); scr.classList.remove("gk-bawah"); };
    _jalan = bersih; tunggu([a1, a2, a3], dur).then(bersih);
  });
}
