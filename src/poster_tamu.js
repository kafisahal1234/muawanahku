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
import { SlidePsb, SlideGelombang, SlideJadwal, spandukKini, psbTayang, statusPsb, PSB } from "./psb_tamu.js";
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
export const slideLama = s => s.foto === "bawaan:gedung" || hadisBawaan(s); // isi awal lama, sudah digantikan poster gedung bawaan: tidak pernah tampil
// v26.6: satu susunan untuk halaman tamu DAN layar pengaturan, supaya keduanya selalu sama.
// tampil = yang dilihat tamu, berurutan; lewat = tersimpan tetapi tidak dilihat tamu (sebab: "status" | "psb" | "penuh")
export function susunPoster(semua) {
  const lewat = [], isi = semua.filter(s => !slideLama(s)).sort((a, b) => (a.urut || 0) - (b.urut || 0)), buang = (s, sebab) => { lewat.push({ s, sebab }); return false; };
  const psb = s => (s.tipe === "poster" || s.tipe === "video" || s.tipe === "foto") && tentangPsb(s);
  let adm = isi.filter(s => statusSlide({ aktif: true, ...s }) === "aktif" || buang(s, "status"));
  if (psbTayang()) adm = adm.filter(s => !psb(s) || (s.ts || 0) > PSB.dibuat || buang(s, "psb"));
  adm = adm.filter((s, n) => n < MAKS_SLIDE || buang(s, "penuh"));
  // urutan (v27.8): spanduk gelombang yang dibuka (menggantikan slide PSB umum) → gedung + motto pondok → PSB → jadwal PSB → poster Admin lainnya
  if (!psbTayang()) return { tampil: [{ id: "kenali", bawaan: "kenali" }, ...adm], lewat };
  const psbAdm = adm.filter(psb), glb = !!spandukKini();
  return { tampil: [...(glb ? [{ id: "gelombang", bawaan: "gelombang" }] : []), { id: "kenali", bawaan: "kenali" }, ...(psbAdm.length ? psbAdm : glb ? [] : [{ id: "psb", bawaan: "psb" }]), { id: "jadwal", bawaan: "jadwal" }, ...adm.filter(s => !psbAdm.includes(s))], lewat };
}
export const daftarPoster = lokal => susunPoster(slideTamu(lokal)).tampil;

// v8.80 foto resolusi penuh dari hosting; salinan kecil di bundel tampil dulu supaya tidak pernah kosong. Tidak ada tulisan di atas foto.
export const FOTO_GEDUNG = "tamu/gedung.webp?v=1";
export const FotoGedung = ({ alt = "", cls = "" }) => html`<img class=${"pt-gd " + cls} style=${`background-image:url(${HERO_GEDUNG})`} src=${FOTO_GEDUNG} alt=${alt} />`;
// foto gedung dengan langit ditinggikan (aset_tamu/gedung-tinggi.webp) supaya atap tidak terkena buram iPhone & motto punya tempat kosong
// motto pondok (kalimat dari pengguna). v8.88: judul satu baris, tiga sifatnya kecil tepat di bawah judul; tidak menutupi gedung
const MOTTO = { kepala: ["Mencetak", "Generasi", "Qur'ani"], sifat: [["yang Kokoh Imannya,", "Mulia Akhlaknya,"], ["Terampil dan Mandiri"]] };
const Kenali = () => html`<span class="pt-ken" role="img" aria-label="Gedung Kampung Qur'an Al Muawanah. Mencetak Generasi Qur'ani yang Kokoh Imannya, Mulia Akhlaknya, Terampil dan Mandiri"><img class="pt-gd" style=${`background-image:url(${HERO_GEDUNG})`} src="tamu/gedung-tinggi.webp?v=1" alt="" />
  <b aria-hidden="true">${MOTTO.kepala.map((k, m) => html`<i key=${k} style=${`--n:${m}`}>${k}</i> `)}<em>${MOTTO.sifat.map((r, j) => html`<span key=${j}>${r.map((k, m) => html`<i key=${k} style=${`--n:${4 + j * 2 + m * 1.6}`}>${k}</i> `)}</span>`)}</em></b></span>`;

// satu poster (dipakai Beranda tamu & pratinjau Admin)
export function PosterTamu({ s, foto, diam }) {
  if (s.bawaan) {
    if (s.bawaan !== "kenali") return html`<a class="pt-s psb-s" href=${tautanPsb()} target="_blank" rel="noopener" aria-label=${`Penerimaan santri baru ${PSB.tahun}, tingkat ${PSB.tingkat}. ${statusPsb().teks}. Buka website pendaftaran`}>${s.bawaan === "gelombang" ? html`<${SlideGelombang} />` : s.bawaan === "psb" ? html`<${SlidePsb} />` : html`<${SlideJadwal} foto=${html`<${FotoGedung} />`} />`}</a>`;
    if (SITUS.aktif) return html`<a class="pt-s" href=${SITUS.url} target="_blank" rel="noopener"><${Kenali} /></a>`;
    return html`<button type="button" class="pt-s" onClick=${() => keCari("")}><${Kenali} /></button>`;
  }
  const teks = !!(s.kecil || s.arab || s.judul || s.ket), link = linkAman(s.link) ? s.link.trim() : tentangPsb(s) ? tautanPsb() : "", src = fotoSlide(foto), pas = s.mode === "pas" && s.tipe !== "foto";
  const isi = html`${s.tipe === "video" ? (src ? html`<${Pemutar} src=${src} cls=${"pt-m" + (pas ? " pas" : "")} />` : null) : src ? html`<img class=${"pt-m" + (pas ? " pas" : "")} src=${src} alt=${teks ? "" : "Poster pondok"} />${pas ? html`<img class="pt-kabur" src=${src} alt="" />` : null}` : s.tipe === "polos" ? null : html`<span class="pt-muat"></span>`}
    ${teks ? html`<span class=${"pt-teks" + (s.tipe === "polos" ? " tengah" : "")}>${s.kecil ? html`<small>${s.kecil}</small>` : null}${s.arab ? html`<em dir="rtl">${s.arab}</em>` : null}${s.judul ? html`<b>${s.judul}</b>` : null}${s.ket ? html`<small>${s.ket}</small>` : null}</span>` : null}`;
  const kls = "pt-s" + (s.tipe === "polos" ? " polos" : "");
  return link && !diam ? html`<a class=${kls} href=${link} target="_blank" rel="noopener" aria-label=${s.judul || "Buka poster"}>${isi}</a>` : html`<div class=${kls}>${isi}</div>`;
}

// v8.85 (keputusan pengguna): poster berganti SENDIRI tanpa digeser, dan isinya muncul pelan berurutan (v8.87). Slide ditumpuk lalu memudar bergantian
// (bukan jalur gulir: di iPhone sentuhan pertama dulu dianggap "ditunjuk" terus sehingga pergantian otomatis berhenti selamanya).
// Berhenti hanya selama jari menempel, 4 detik setelah mouse digerakkan di atasnya, fokus papan ketik, poster tidak terlihat, atau animasi sambutan.
const LAMA = s => (s && s.tipe === "video" ? 12000 : 8000);
export function PosterGeser({ lokal, fotoDari }) {
  const l = daftarPoster(lokal), n = l.length, kunci = l.map(s => s.id + (s.ts || "")).join("|"), ref = useRef(null), [st, setSt] = useState({ i: 0, lalu: -1, k: 0 }), i = Math.min(st.i, n - 1), lama = LAMA(l[i]);
  const ke = m => setSt(x => { const b = (m(x.i) + n) % n; return { i: b, lalu: b === x.i ? -1 : x.i, k: x.k + 1 }; });
  useEffect(() => { if (st.lalu < 0) return; const t = setTimeout(() => setSt(x => ({ ...x, lalu: -1 })), 1150); return () => clearTimeout(t); }, [st.k]);
  useEffect(() => {
    const el = ref.current; if (!el || n < 2) return;
    let jalan = 0, jam = Date.now(), tekan = false, tunjuk = 0, x0 = 0, y0 = 0;
    const t = setInterval(() => {
      const henti = document.hidden || el.getBoundingClientRect().bottom < 60 || tekan || Date.now() < tunjuk || !!el.querySelector(":focus-visible") || !!document.querySelector(".sp3");
      const kini = Date.now(), d = Math.min(1000, kini - jam); jam = kini; el.classList.toggle("henti", henti); if (henti) return;
      jalan += d; if (jalan >= lama) { jalan = 0; ke(x => x + 1); }
    }, 200);
    const ev = [["touchstart", e => { tekan = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }], ["touchend", e => { tekan = false; const c = e.changedTouches[0], dx = c.clientX - x0; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(c.clientY - y0) * 1.4) ke(x => x + (dx < 0 ? 1 : -1)); }], ["touchcancel", () => { tekan = false; }],
      ["mousemove", () => { if (matchMedia("(hover:hover) and (pointer:fine)").matches) tunjuk = Date.now() + 4000; }]];
    ev.forEach(([a, g]) => el.addEventListener(a, g, { passive: true }));
    return () => { clearInterval(t); ev.forEach(([a, g]) => el.removeEventListener(a, g)); };
  }, [kunci, st.k]);
  return html`<section class="pt" ref=${ref} aria-roledescription="carousel" aria-label="Poster pondok"><div class="pt-jalur">${l.map((s, m) => html`<div class=${"pt-k" + (m === i ? " a" : m === st.lalu ? " k" : "")} key=${s.id} aria-hidden=${m === i ? null : "true"} inert=${m !== i}><${PosterTamu} s=${s} foto=${s.tipe === "video" && m !== i && m !== st.lalu ? "" : s.foto || (s.fotoRef ? (fotoDari(s.fotoRef) || {}).foto : "")} /></div>`)}</div>
    ${n > 1 ? html`<div class="pt-titik">${l.map((s, m) => html`<button type="button" aria-label=${`Poster ${m + 1} dari ${n}`} aria-current=${m === i ? "true" : null} class=${m === i ? "a" : ""} onClick=${() => ke(() => m)}><i>${m === i ? html`<u key=${st.k} style=${`animation-duration:${lama}ms`}></u>` : null}</i></button>`)}</div>` : null}</section>`;
}
