// v8.76 (keputusan pengguna 22 Des 2026): poster geser di kepala Beranda TAMU (PSB, pengenalan pondok, poster buatan Admin).
// Sumber: mk_slide (diatur Admin di Data Master → Poster Beranda Tamu). Tamu tidak bisa membaca mk_slide, jadi salinannya ikut
// mk_publik/slide-tamu (waktu -1 supaya tidak pernah masuk linimasa Kabar) + gambar/video di mk_publikFoto. Rules tidak berubah.
// Belum ada poster dari Admin → poster bawaan PSB + Kenali pondok, digambar langsung di sini (tanpa berkas gambar).
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import { S, segarkanTampilan } from "./store.js";
import * as L from "./logic.js";
import { HERO_GEDUNG } from "./hero_aset.js";
import { bacaDoc, diStorage } from "./cloud.js";
import { SlidePsb, SlideJadwal, psbTayang, statusPsb, PSB } from "./psb_tamu.js";
import { slideDb, hadisBawaan, statusSlide, fotoSlide, linkAman, Pemutar, MAKS_SLIDE } from "./beranda_geser.js";

// Website pondok: ganti `aktif` menjadi true setelah situsnya terbit (22 Des 2026 domain masih halaman parkir Hostinger)
export const SITUS = { aktif: false, url: "https://muawanahqu.com", nama: "muawanahqu.com" };
export const ID_SLIDE = "slide-tamu";
const KOLOM = ["id", "urut", "tipe", "kecil", "arab", "judul", "ket", "link", "mode", "mulai", "akhir", "ts"];

// ---- salinan untuk tamu (disusun HP Admin/Mudir, dipanggil dari bangunPublik) ----
export function salinanSlide(foto, sidik) {
  const l = slideDb().filter(s => ["aktif", "terjadwal"].includes(statusSlide(s))).map(s => {
    const d = {}; KOLOM.forEach(k => { if (s[k] != null && s[k] !== "") d[k] = s[k]; });
    if (s.foto === "bawaan:gedung" || diStorage(s.foto)) d.foto = s.foto;
    else if (s.foto) { if (s.foto.length > 950000) return null; const k = "s" + sidik(s.foto); foto[k] = { foto: s.foto }; d.fotoRef = k; }
    return d;
  }).filter(Boolean);
  return l.length ? { id: ID_SLIDE, waktu: -1, tipe: "slide", l } : null;
}

// ---- membaca di HP tamu: simpanan HP dulu (langsung tampil), lalu yang terbaru ----
const KUNCI = "mq:slide-tamu";
let _l = null, _minta = 0;
const simpanan = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || "[]"); } catch (e) { return []; } };
function slideTamu(lokal) {
  if (!S.cloud) return lokal() || [];
  if (_l === null) _l = simpanan();
  if (Date.now() - _minta > 600000) {
    _minta = Date.now();
    bacaDoc("publik", ID_SLIDE).then(d => { _l = (d && d.l) || []; try { localStorage.setItem(KUNCI, JSON.stringify(_l)); } catch (e) { } segarkanTampilan(); }).catch(() => { _minta = Date.now() - 570000; });
  }
  return _l;
}
const keCari = b => { bagianPondok.ke = b; nav.setTab("info"); };
export const bagianPondok = { ke: "" };
const tentangPsb = s => /psb|ppdb|santri[\s_-]*baru|daftar/i.test([s.judul, s.kecil, s.ket, s.link].join(" "));

// v8.84 tujuan semua poster PSB: website pondok bila sudah terbit, sementara ini website PSB (tautan di bio IG)
export const tautanPsb = () => (SITUS.aktif ? SITUS.url : PSB.web);
// Poster PSB bergerak + jadwal di depan selama masa PSB, lalu foto gedung, lalu poster Admin. Tidak boleh ada poster PSB dobel:
// poster PSB Admin yang lebih baru dari slide bawaan menggantikannya, yang lebih lama tidak ditayangkan.
export function daftarPoster(lokal) {
  let adm = slideTamu(lokal).filter(s => statusSlide({ ...s, aktif: true }) === "aktif" && s.foto !== "bawaan:gedung" && !hadisBawaan(s)).sort((a, b) => (a.urut || 0) - (b.urut || 0));
  const poster = s => s.tipe === "poster" || s.tipe === "video" || s.tipe === "foto", ganti = adm.some(s => poster(s) && tentangPsb(s) && (s.ts || 0) > PSB.dibuat);
  if (psbTayang()) adm = adm.filter(s => !(poster(s) && tentangPsb(s)) || (s.ts || 0) > PSB.dibuat);
  adm = adm.slice(0, MAKS_SLIDE);
  // urutan (v8.84): gedung + motto pondok → PSB → jadwal PSB → poster Admin lainnya
  if (!psbTayang()) return [{ id: "kenali", bawaan: "kenali" }, ...adm];
  const psbAdm = adm.filter(s => poster(s) && tentangPsb(s));
  return [{ id: "kenali", bawaan: "kenali" }, ...(ganti ? psbAdm : [{ id: "psb", bawaan: "psb" }]), { id: "jadwal", bawaan: "jadwal" }, ...adm.filter(s => !psbAdm.includes(s))];
}

// v8.80 foto resolusi penuh dari hosting; salinan kecil di bundel tampil dulu supaya tidak pernah kosong. Tidak ada tulisan di atas foto.
export const FOTO_GEDUNG = "tamu/gedung.webp?v=1";
export const FotoGedung = ({ alt = "", cls = "" }) => html`<img class=${"pt-gd " + cls} style=${`background-image:url(${HERO_GEDUNG})`} src=${FOTO_GEDUNG} alt=${alt} />`;
// foto gedung dengan langit ditinggikan (aset_tamu/gedung-tinggi.webp) supaya atap tidak terkena buram iPhone & motto punya tempat kosong
const Kenali = () => html`<span class="pt-ken"><img class="pt-gd" style=${`background-image:url(${HERO_GEDUNG})`} src="tamu/gedung-tinggi.webp?v=1" alt="Gedung Kampung Qur'an Al Muawanah" /><b>Mencetak Generasi Qur'ani<br />yang Berilmu dan Berakhlak</b></span>`;

// satu poster (dipakai Beranda tamu & pratinjau Admin)
export function PosterTamu({ s, foto, diam }) {
  if (s.bawaan) {
    if (s.bawaan !== "kenali") return html`<a class="pt-s psb-s" href=${tautanPsb()} target="_blank" rel="noopener" aria-label=${`Penerimaan santri baru ${PSB.tahun}, tingkat ${PSB.tingkat}. ${statusPsb().teks}. Buka website pendaftaran`}>${s.bawaan === "psb" ? html`<${SlidePsb} />` : html`<${SlideJadwal} foto=${html`<${FotoGedung} />`} />`}</a>`;
    if (SITUS.aktif) return html`<a class="pt-s" href=${SITUS.url} target="_blank" rel="noopener"><${Kenali} /></a>`;
    return html`<button type="button" class="pt-s" onClick=${() => keCari("")}><${Kenali} /></button>`;
  }
  const teks = !!(s.kecil || s.arab || s.judul || s.ket), link = linkAman(s.link) ? s.link.trim() : tentangPsb(s) ? tautanPsb() : "", src = fotoSlide(foto), pas = s.mode === "pas" && s.tipe !== "foto";
  const isi = html`${s.tipe === "video" ? (src ? html`<${Pemutar} src=${src} cls=${"pt-m" + (pas ? " pas" : "")} />` : null) : src ? html`<img class=${"pt-m" + (pas ? " pas" : "")} src=${src} alt=${teks ? "" : "Poster pondok"} />${pas ? html`<img class="pt-kabur" src=${src} alt="" />` : null}` : s.tipe === "polos" ? null : html`<span class="pt-muat"></span>`}
    ${teks ? html`<span class=${"pt-teks" + (s.tipe === "polos" ? " tengah" : "")}>${s.kecil ? html`<small>${s.kecil}</small>` : null}${s.arab ? html`<em dir="rtl">${s.arab}</em>` : null}${s.judul ? html`<b>${s.judul}</b>` : null}${s.ket ? html`<small>${s.ket}</small>` : null}</span>` : null}`;
  const kls = "pt-s" + (s.tipe === "polos" ? " polos" : "");
  return link && !diam ? html`<a class=${kls} href=${link} target="_blank" rel="noopener" aria-label=${s.judul || "Buka poster"}>${isi}</a>` : html`<div class=${kls}>${isi}</div>`;
}

export function PosterGeser({ lokal, fotoDari }) {
  const l = daftarPoster(lokal), kunci = l.map(s => s.id + (s.ts || "")).join("|"), ref = useRef(null), [i, setI] = useState(0);
  const lebar = el => Math.max(1, el.clientWidth), ke = n => { const el = ref.current; if (el) el.scrollTo({ left: n * lebar(el), behavior: "smooth" }); };
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const kini = () => Math.min(l.length - 1, Math.max(0, Math.round(el.scrollLeft / lebar(el)))), f = () => setI(kini()); f();
    el.addEventListener("scroll", f, { passive: true });
    // berganti sendiri tiap 7 detik; berhenti saat disentuh, ditunjuk, difokus, di latar belakang, atau hemat gerak
    let jeda = 0, tahan = false; const sentuh = () => { jeda = Date.now() + 15000; }, on = () => { tahan = true; }, off = () => { tahan = false; };
    const hemat = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = l.length < 2 || hemat ? 0 : setInterval(() => { if (!document.hidden && !tahan && Date.now() > jeda && el.getBoundingClientRect().bottom > 0) ke((kini() + 1) % l.length); }, 7000);
    const p = el.parentElement, ev = [["touchstart", sentuh], ["pointerdown", sentuh], ["mouseenter", on], ["mouseleave", off], ["focusin", on], ["focusout", off]];
    ev.forEach(([n, g]) => p.addEventListener(n, g, { passive: true }));
    return () => { el.removeEventListener("scroll", f); clearInterval(t); ev.forEach(([n, g]) => p.removeEventListener(n, g)); };
  }, [kunci]);
  return html`<section class="pt" aria-roledescription="carousel" aria-label="Poster pondok"><div class="pt-jalur" ref=${ref}>${l.map((s, n) => html`<div class="pt-k" key=${s.id} aria-hidden=${n === i ? null : "true"} inert=${n !== i}><${PosterTamu} s=${s} foto=${s.foto || (s.fotoRef ? (fotoDari(s.fotoRef) || {}).foto : "")} /></div>`)}</div>
    ${l.length > 1 ? html`<div class="pt-titik">${l.map((s, n) => html`<button type="button" aria-label=${`Poster ${n + 1} dari ${l.length}`} aria-current=${n === i ? "true" : null} class=${n === i ? "a" : ""} onClick=${() => ke(n)}><i></i></button>`)}</div>` : null}</section>`;
}
