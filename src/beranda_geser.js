// v5.77 Kepala Beranda bergeser: foto pondok, poster, hadits/motto (diatur Admin lewat menu "Tampilan Beranda").
// Data: mk_slide/<id> { urut, tipe: foto|poster|video|polos, kecil, judul, ket, foto (JPEG ≤600 KB | MP4 ≤ ±650 KB | "bawaan:gedung" | ""), mode: pas|potong, mulai, akhir, aktif, oleh, ts }.
// Tanpa data di database → memakai SLIDE_BAWAAN (foto pondok + hadits). Dipakai sama oleh akun staf dan wali.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, useApp } from "./ui.js";
import { all } from "./store.js";
import * as L from "./logic.js";
import { HERO_GEDUNG } from "./hero_aset.js";
import { pasangHuruf } from "./quran.js";

export const SLIDE_BAWAAN = [
  { id: "bawaan1", urut: 1, tipe: "foto", kecil: "Kampung Qur'an Al Muawanah", arab: "", judul: "Mencetak Generasi Qur'ani yang Kokoh Imannya, Mulia Akhlaknya, Terampil dan Mandiri", ket: "", link: "", tombol: "", foto: "bawaan:gedung", mode: "potong", mulai: "", akhir: "", aktif: true },
  { id: "bawaan2", urut: 2, tipe: "polos", kecil: "", arab: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ", judul: "Sebaik-baik kalian adalah yang belajar Al-Qur'an dan mengajarkannya", ket: "HR. Bukhari", link: "", tombol: "", foto: "", mode: "potong", mulai: "", akhir: "", aktif: true },
];
export const MAKS_SLIDE = 5;
export const linkAman = u => /^https:\/\/[^\s]+$/i.test(String(u || "").trim());
export const fotoSlide = f => (f === "bawaan:gedung" ? HERO_GEDUNG : f || "");

// status tayang satu slide pada tanggal T: "aktif" | "nonaktif" | "terjadwal" | "berakhir"
export function statusSlide(s, T = L.today()) {
  if (!s.aktif) return "nonaktif";
  if (s.mulai && T < s.mulai) return "terjadwal";
  if (s.akhir && T > s.akhir) return "berakhir";
  return "aktif";
}
// v8.0 (keputusan pengguna): geseran hadits bawaan tidak ditampilkan lagi, juga bila Admin dulu menyalinnya lewat "Mulai atur sendiri" (data tidak dihapus)
export const hadisBawaan = s => s.id === "bawaan2" || (s.tipe === "polos" && s.judul === SLIDE_BAWAAN[1].judul);
export const slideDb = () => all("slide").slice().sort((a, b) => (a.urut || 0) - (b.urut || 0) || (a.ts || 0) - (b.ts || 0));
export function slideTayang() {
  const db = slideDb();
  if (!db.length) return [SLIDE_BAWAAN[0]]; // v8.0: tanpa geseran hadits (sudah ada di Penyemangat & "Hari ini")
  const l = db.filter(s => statusSlide(s) === "aktif" && !hadisBawaan(s)).slice(0, MAKS_SLIDE);
  return l.length ? l : [SLIDE_BAWAAN[0]]; // semua dimatikan/habis masa → tetap foto pondok (kepala tidak kosong)
}
const ukuranJudul = (t, arab) => { const n = String(t || "").length; return arab ? (n <= 60 ? 15.5 : 14) : n <= 45 ? 19 : n <= 85 ? 17 : 15.5; };
const ukuranArab = t => { const n = String(t || "").length; return n <= 40 ? 25 : n <= 80 ? 21 : 18; };

// v5.84 video pendek tanpa suara (MP4 ≤ ±650 KB, disimpan di dokumen slide): berputar hanya saat terlihat; bila hemat gerak, berhenti di bingkai pertama.
export function Pemutar({ src, cls }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current; if (!v) return; v.muted = true; v.defaultMuted = true;
    const diam = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const main = () => { if (diam || document.hidden) return; const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    let lihat = true; const io = typeof IntersectionObserver === "function" ? new IntersectionObserver(e => { lihat = e[0].isIntersecting; lihat ? main() : v.pause(); }, { threshold: .5 }) : null;
    if (io) io.observe(v); else main();
    const vis = () => { document.hidden ? v.pause() : lihat && main(); }; document.addEventListener("visibilitychange", vis);
    return () => { io && io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [src]);
  return html`<video ref=${ref} class=${cls} src=${src} muted loop playsinline preload="auto" disablePictureInPicture aria-hidden="true"></video>`;
}

// satu slide (dipakai Beranda dan pratinjau Admin)
export function SlideView({ s }) {
  const video = s.tipe === "video", foto = fotoSlide(s.foto), ada = !!(s.kecil || s.arab || s.judul || s.ket), link = linkAman(s.link) ? s.link.trim() : "";
  if (s.arab) pasangHuruf();
  const pas = (s.tipe === "poster" || video) && s.mode === "pas"; // poster/video utuh: tampil penuh di atas kartu sholat (tidak tertutup), sisi kiri-kanan memudar ke hijau
  const kls = "hg-s hg-" + (video ? "poster" : s.tipe) + (pas ? " pas" : "") + (ada ? " ada" : "");
  const buka = () => { if (link) window.open(link, "_blank", "noopener"); };
  return html`<div class=${kls + (link ? " hg-link" : "")} role=${link ? "link" : null} aria-label=${link ? (s.judul || "Buka tautan") : null} onClick=${link ? buka : null} style=${foto && !pas && !video ? `background-image:url(${foto})` : ""}>
    ${video && foto ? html`<${Pemutar} src=${foto} cls=${pas ? "hg-pas hg-vid" : "hg-vf"} />` : null}
    ${pas && !video && foto ? html`<i class="hg-pas" style=${`background-image:url(${foto})`}></i>` : null}
    ${s.tipe === "polos" ? html`<i class="hg-ring a"></i><i class="hg-ring b"></i>` : null}
    <div class="hg-ov"></div>
    ${ada ? html`<div class="hg-tx">${s.kecil ? html`<small>${s.kecil}</small>` : null}${s.arab ? html`<p class="hg-ar" dir="rtl" lang="ar" style=${`font-size:${ukuranArab(s.arab)}px`}>${s.arab}</p>` : null}${s.judul ? html`<b style=${`font-size:${ukuranJudul(s.judul, !!s.arab)}px`}>${String(s.judul).replace(/Al-/g, "Al\u2011")}</b>` : null}${s.ket ? html`<em>${s.ket}</em>` : null}</div>` : null}
  </div>`;
}

export function HeroGeser() {
  useApp();
  const l = slideTayang(), kunci = l.map(s => s.id + (s.ts || "")).join("|");
  const ref = useRef(null), [i, setI] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = () => setI(Math.min(l.length - 1, Math.max(0, Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))));
    el.addEventListener("scroll", f, { passive: true }); f();
    return () => el.removeEventListener("scroll", f);
  }, [kunci]);
  useEffect(() => { // geser otomatis tiap beberapa detik; berhenti sejenak bila disentuh; tidak jalan bila hemat gerak / tab tersembunyi
    const el = ref.current; if (!el || l.length < 2 || (matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    let jeda = 0; const tahan = () => { jeda = Date.now() + 12000; };
    const t = setInterval(() => {
      if (document.hidden || Date.now() < jeda || document.body.classList.contains("sv-buka")) return;
      const n = (Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) + 1) % l.length;
      el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
    }, 6500);
    el.addEventListener("touchstart", tahan, { passive: true }); el.addEventListener("pointerdown", tahan, { passive: true });
    return () => { clearInterval(t); el.removeEventListener("touchstart", tahan); el.removeEventListener("pointerdown", tahan); };
  }, [kunci]);
  const ke = n => { const el = ref.current; if (el) el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" }); };
  return html`<div class="hg" aria-roledescription="carousel"><div class="hg-track" ref=${ref}>${l.map(s => html`<${SlideView} key=${s.id} s=${s} />`)}</div></div>
    ${l.length > 1 ? html`<div class="hg-dots" role="tablist" data-diam>${l.map((s, n) => html`<button type="button" role="tab" aria-selected=${n === i} aria-label=${"Geseran " + (n + 1)} class=${n === i ? "a" : ""} onClick=${() => ke(n)}></button>`)}</div>` : null}`;
}
