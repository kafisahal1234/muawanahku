// v5.77 Kepala Beranda bergeser: foto pondok, poster, hadits/motto (diatur Admin lewat menu "Tampilan Beranda").
// Data: mk_slide/<id> { urut, tipe: foto|poster|polos, kecil, judul, ket, foto (JPEG ≤600 KB | "bawaan:gedung" | ""), mode: pas|potong, mulai, akhir, aktif, oleh, ts }.
// Tanpa data di database → memakai SLIDE_BAWAAN (foto pondok + hadits). Dipakai sama oleh akun staf dan wali.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, useApp } from "./ui.js";
import { all } from "./store.js";
import * as L from "./logic.js";
import { HERO_GEDUNG } from "./hero_aset.js";
import { pasangHuruf } from "./quran.js";

export const SLIDE_BAWAAN = [
  { id: "bawaan1", urut: 1, tipe: "foto", kecil: "Kampung Qur'an Al Muawanah", arab: "", judul: "Mencetak Generasi Qur'ani yang Berilmu dan Berakhlak", ket: "", link: "", tombol: "", foto: "bawaan:gedung", mode: "potong", mulai: "", akhir: "", aktif: true },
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
export const slideDb = () => all("slide").slice().sort((a, b) => (a.urut || 0) - (b.urut || 0) || (a.ts || 0) - (b.ts || 0));
export function slideTayang() {
  const db = slideDb();
  if (!db.length) return SLIDE_BAWAAN;
  const l = db.filter(s => statusSlide(s) === "aktif").slice(0, MAKS_SLIDE);
  return l.length ? l : [SLIDE_BAWAAN[0]]; // semua dimatikan/habis masa → tetap foto pondok (kepala tidak kosong)
}
const ukuranJudul = (t, arab) => { const n = String(t || "").length; return arab ? (n <= 60 ? 15.5 : 14) : n <= 45 ? 19 : n <= 85 ? 17 : 15.5; };
const ukuranArab = t => { const n = String(t || "").length; return n <= 40 ? 25 : n <= 80 ? 21 : 18; };

// satu slide (dipakai Beranda dan pratinjau Admin)
export function SlideView({ s }) {
  const foto = fotoSlide(s.foto), ada = !!(s.kecil || s.arab || s.judul || s.ket), link = linkAman(s.link) ? s.link.trim() : "";
  if (s.arab) pasangHuruf();
  const kls = "hg-s hg-" + s.tipe + (s.tipe === "poster" && s.mode === "pas" ? " pas" : "") + (ada ? " ada" : "");
  const buka = e => { e.stopPropagation(); window.open(link, "_blank", "noopener"); };
  const tombol = cls => link ? html`<button type="button" class=${cls} onClick=${buka}>${(s.tombol || "").trim() || "Selengkapnya"}<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : null;
  const pas = s.tipe === "poster" && s.mode === "pas"; // poster utuh: selalu tampil penuh di atas kartu sholat (tidak tertutup), sisi kiri-kanan diisi hijau
  return html`<div class=${kls} style=${foto && !pas ? `background-image:url(${foto})` : ""}>
    ${pas && foto ? html`<i class="hg-pas" style=${`background-image:url(${foto})`}></i>` : null}
    ${s.tipe === "polos" ? html`<i class="hg-ring a"></i><i class="hg-ring b"></i>` : null}
    <div class="hg-ov"></div>
    ${ada ? html`<div class="hg-tx">${s.kecil ? html`<small>${s.kecil}</small>` : null}${s.arab ? html`<p class="hg-ar" dir="rtl" lang="ar" style=${`font-size:${ukuranArab(s.arab)}px`}>${s.arab}</p>` : null}${s.judul ? html`<b style=${`font-size:${ukuranJudul(s.judul, !!s.arab)}px`}>${String(s.judul).replace(/Al-/g, "Al\u2011")}</b>` : null}${s.ket ? html`<em>${s.ket}</em>` : null}${tombol("hg-go")}</div>` : tombol("hg-go sendiri")}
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
    ${l.length > 1 ? html`<div class="hg-dots" role="tablist">${l.map((s, n) => html`<button type="button" role="tab" aria-selected=${n === i} aria-label=${"Geseran " + (n + 1)} class=${n === i ? "a" : ""} onClick=${() => ke(n)}></button>`)}</div>` : null}`;
}
