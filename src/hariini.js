// v7.8 Kartu "Hari ini" (keputusan pengguna 17 Des 2026): di Beranda semua akun (staf, wali, tamu) — ayat, doa/dzikir, dan kalam dari kitab,
// berganti tiap hari (sama untuk semua akun, menurut tanggal WIB). Tanpa notifikasi.
// Bahan TIDAK dikarang: ayat = teks & terjemah Mushaf Standar Indonesia Kemenag; doa = Kumpulan Doa aplikasi (lafaz + sumber hadits/Al-Qur'an);
// artikel = daftar Artikel Islami (lembaga Islam resmi). Bahan ayat & doa ada di paket "harian" (tools/harian/siapkan.py), dimuat saat dibutuhkan.
import { useState, useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka, useSinyal } from "./ui.js";
import { toast } from "./store.js";
import * as L from "./logic.js";
import { SURAH } from "./quran_meta.js";
import { paket, muatPaket } from "./paket.js";
import { pasangHuruf } from "./quran.js";
import { daftarArtikel, Sampul, SUMBER } from "./artikel.js";
import { daftarVideo, namaSumber as sumberVideo, GambarYT } from "./video.js";

// ---------- pilihan harian (deterministik: sama di semua HP) ----------
export const hariKe = (t = L.today()) => { const [y, m, d] = t.split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
import { rng, acak } from "./acak.js";
export { rng, acak };
// tiap putaran (n hari) urutannya diacak ulang → tidak berulang sebelum semua tampil
const pilih = (n, garam) => { const h = hariKe(), c = Math.floor(h / n); return acak([...Array(n).keys()], c * 7919 + garam)[h % n]; };
export const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export function useHarian() {
  const [H, setH] = useState(() => paket("harian")), [err, setErr] = useState("");
  const sinyal = useSinyal(); // v8.68: coba lagi sendiri saat sinyal kembali
  useEffect(() => { if (H) return; let hidup = true; setErr(""); muatPaket("harian").then(v => hidup && setH(v)).catch(e => hidup && setErr(e.message || "Belum bisa dimuat.")); return () => { hidup = false; }; }, [sinyal]);
  return { H, err };
}
export const namaSurah = s => (SURAH[s - 1] || ["Surah"])[0];
export const labelAyat = x => `QS. ${namaSurah(x[0])}: ${x[1]}${x[2] > x[1] ? "–" + x[2] : ""}`;
export const ayatHariIni = H => H.ayat[pilih(H.ayat.length, 11)];
export const doaHariIni = H => H.doa[pilih(H.doa.length, 29)];
// v9.96 kartu: bacaan dari seluruh menu Dzikir & Doa, dan kalam (kalimat mutiara) dari kitab
export const bacaanHariIni = H => H.bacaan[pilih(H.bacaan.length, 29)];
export const kalamHariIni = H => H.kalam[pilih(H.kalam.length, 47)];
// artikel pilihan: dari 40 terbaru, yang "nilai harinya" tertinggi → berganti tiap hari, tetap sepanjang hari
export function artikelHariIni() {
  const l = daftarArtikel().slice(0, 40); if (!l.length) return null; const h = hariKe();
  return l.reduce((b, a) => (hashStr(a.i + ":" + h) > hashStr(b.i + ":" + h) ? a : b), l[0]);
}

// v8.8 video pilihan hari ini: dari 40 terbaru Video Islami, cara pilih sama dengan artikel
export function videoHariIni() {
  const l = daftarVideo().slice(0, 40); if (!l.length) return null; const h = hariKe();
  return l.reduce((b, v) => (hashStr(v.i + ":v" + h) > hashStr(b.i + ":v" + h) ? v : b), l[0]);
}

async function bagikanTeks(judul, teks) {
  try { if (navigator.share) { await navigator.share({ title: judul, text: teks }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(teks); toast("Teks disalin"); } catch (e) { toast("Belum bisa dibagikan dari HP ini.", "err"); }
}
const TAB = [["ayat", "Ayat"], ["doa", "Doa"], ["kalam", "Kalam"]]; // v8.38: video & artikel cukup di kartu Kajian Islami
const tglPendek = () => { const d = L.parseYmd(L.today()); return L.hariIni() + ", " + d.getDate() + " " + L.BULAN[d.getMonth()]; };

function IsiAyat({ x }) {
  const teks = `${x[3]}\n\n"${x[4]}"\n(${labelAyat(x)})\n\nDibagikan dari MuawanahQu`;
  return html`<div class="hi-isi">
    <p class="hi-ar" dir="rtl">${x[3]}</p>
    <p class="hi-tr">${x[4]}</p>
    <p class="hi-sumber">${labelAyat(x)} · Terjemah Kemenag</p>
    <div class="hi-aksi"><button type="button" class="hi-b utama" onClick=${() => nav.go("quranAyat", { s: x[0], a: x[1] })}><${Icon} n="bookopen" s=${17} />Baca di Al-Qur'an</button>
      <button type="button" class="hi-b" aria-label="Bagikan ayat" onClick=${() => bagikanTeks(labelAyat(x), teks)}><${Icon} n="share" s=${17} /></button></div></div>`;
}
function IsiDoa({ x }) {
  const [k, s, i, judul, ar, lt, arti, sumber] = x, teks = `${judul}\n\n${ar}\n\n${lt}\n\nArtinya: "${arti}"\n(${sumber})\n\nDibagikan dari MuawanahQu`;
  return html`<div class="hi-isi">
    <p class="hi-judul">${judul}</p>
    <p class="hi-ar" dir="rtl">${ar}</p>
    <p class="hi-tr">${arti}</p>
    <p class="hi-sumber">${sumber}</p>
    <div class="hi-aksi"><button type="button" class="hi-b utama" onClick=${() => nav.go("dzikirBaca", { k, s: s || undefined, i })}><${Icon} n="bookopen" s=${17} />Buka bacaannya</button>
      <button type="button" class="hi-b" aria-label="Bagikan doa" onClick=${() => bagikanTeks(judul, teks)}><${Icon} n="share" s=${17} /></button></div></div>`;
}
function IsiKalam({ x }) {
  const [k, n, i, ar, arti, kitab, pg] = x, teks = `${ar}\n\n"${arti}"\n(${kitab}, ${pg})\n\nDibagikan dari MuawanahQu`;
  return html`<div class="hi-isi">
    <p class="hi-ar" dir="rtl">${ar}</p>
    <p class="hi-tr">${arti}</p>
    <p class="hi-sumber">${kitab} · ${pg}. Terjemah disusun dengan bantuan AI.</p>
    <div class="hi-aksi"><button type="button" class="hi-b utama" onClick=${() => nav.go("maktabahBaca", { k, n, b: i, tr: 1, pas: { ar, tr: arti } })}><${Icon} n="bookopen" s=${17} />Baca di kitabnya</button>
      <button type="button" class="hi-b" aria-label="Bagikan kalam" onClick=${() => bagikanTeks(`Kalam dari ${kitab}`, teks)}><${Icon} n="share" s=${17} /></button></div></div>`;
}
function IsiArtikel({ a }) {
  if (!a) return html`<div class="hi-isi"><p class="hi-kosong">Artikel pilihan belum bisa dimuat. Periksa internet lalu buka lagi.</p></div>`;
  return html`<div class="hi-isi"><button type="button" class="hi-art" onClick=${() => nav.go("artikelBaca", { i: a.i })}>
    <${Sampul} a=${a} bentuk="lebar" label=${false} />
    <span class="hi-art-t"><small>${(SUMBER[a.s] || [a.s || ""])[0]}</small><b>${a.j}</b><span class="hi-art-l">Baca artikel<${Icon} n="right" s=${15} /></span></span></button></div>`;
}

function IsiVideo({ v }) {
  if (!v) return html`<div class="hi-isi"><p class="hi-kosong">Video pilihan belum bisa dimuat. Periksa internet lalu buka lagi.</p></div>`;
  return html`<div class="hi-isi"><button type="button" class="hi-art hi-vd" onClick=${() => nav.go("videoTonton", { i: v.i })}>
    <span class="vd-img hi-vd-img"><${GambarYT} i=${v.i} besar /><i class="vd-play hi-vd-play"><${Icon} n="play" s=${22} w=${2.6} /></i></span>
    <span class="hi-art-t"><small>${sumberVideo(v)}</small><b>${v.j}</b><span class="hi-art-l">Tonton video<${Icon} n="right" s=${15} /></span></span></button></div>`;
}

// geser (Beranda HP, 27 Des 2026): ayat, doa, dan kalam masing-masing selebar penuh, bisa digeser; tab dan geseran saling mengikuti.
// Tinggi rak = tinggi isi yang sedang tampil (permintaan pengguna: "tampilannya full, nggak panjang terus bawahnya kosong").
const tenang = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function pasTinggi(r, i, gerak, halus) {
  const el = r && r.children[i]; if (!el) return;
  if (gerak.current) gerak.current();
  const h = el.offsetHeight, d = h - r.offsetHeight, adik = [];
  const beres = () => { gerak.current = null; r.style.height = h + "px"; an.forEach(x => x.cancel()); }; let an = [];
  if (!halus || Math.abs(d) < 2 || !r.animate || tenang()) return beres();
  // yang digerakkan hanya bagian di bawahnya (transform): naik menutup kartu yang lebih pendek, atau turun membuka kartu yang lebih panjang
  for (let e = r.closest(".hi").nextElementSibling; e; e = e.nextElementSibling) adik.push(e);
  if (!adik.length) return beres();
  if (d > 0) r.style.height = h + "px";
  an = adik.map(e => e.animate([{ transform: `translateY(${d > 0 ? -d : 0}px)` }, { transform: `translateY(${d > 0 ? 0 : d}px)` }], { duration: 240, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" }));
  gerak.current = beres; an[0].onfinish = () => { if (gerak.current === beres) beres(); };
  // kartu panjang digulir jauh lalu pindah ke kartu pendek: bawa kembali ke awal bagian ini, jangan sampai kartunya terlewat
  if (r.getBoundingClientRect().top + h < 180) window.scrollBy({ top: r.closest(".hi").getBoundingClientRect().top - 80, behavior: "smooth" });
}
export function KartuHariIni({ geser } = {}) {
  useApp(); pasangHuruf();
  const { H, err } = useHarian(), [tab, setTab] = useState("ayat"), a = artikelHariIni(), rak = useRef(null), diam = useRef(0), gerak = useRef(null), kini = useRef(0), siap = !!(geser && H);
  kini.current = TAB.findIndex(x => x[0] === tab);
  useLayoutEffect(() => { if (siap) pasTinggi(rak.current, kini.current, gerak, !!rak.current.style.height); }, [siap, tab]);
  // huruf Arab selesai dimuat, ukuran teks HP, atau layar diputar: tinggi disesuaikan lagi
  useEffect(() => { const r = rak.current; if (!siap || !r || !window.ResizeObserver) return;
    const o = new ResizeObserver(() => { if (!gerak.current) pasTinggi(r, kini.current, gerak, false); }); [...r.children].forEach(x => o.observe(x));
    return () => { o.disconnect(); clearTimeout(diam.current); if (gerak.current) gerak.current(); }; }, [siap]);
  const ke = (k, i) => { setTab(k); const r = rak.current; if (!r) return; clearTimeout(diam.current); diam.current = setTimeout(() => { diam.current = 0; }, 700);
    r.scrollTo({ left: i * r.clientWidth, behavior: tenang() ? "auto" : "smooth" }); };
  const digeser = () => { const r = rak.current; if (!r || diam.current) return;
    const i = Math.max(0, Math.min(2, Math.round(r.scrollLeft / r.clientWidth))); if (TAB[i][0] !== tab) setTab(TAB[i][0]); };
  return html`<section class=${"hi" + (geser ? " hi-geser" : "")} aria-label="Hari ini">
    <div class="hi-h"><h3>Hari ini</h3><span>${tglPendek()}</span></div>
    <div class="hi-tab" role="tablist">${TAB.map(([k, t], i) => html`<button type="button" role="tab" aria-selected=${tab === k} class=${tab === k ? "on" : ""} onClick=${() => ke(k, i)}>${t}</button>`)}</div>
    ${geser && H ? html`<div class="hi-rak" ref=${rak} onScroll=${digeser}><${IsiAyat} x=${ayatHariIni(H)} /><${IsiDoa} x=${bacaanHariIni(H)} /><${IsiKalam} x=${kalamHariIni(H)} /></div>`
      : tab === "artikel" ? html`<${IsiArtikel} a=${a} />` : tab === "video" ? html`<${IsiVideo} v=${videoHariIni()} />`
      : !H ? (err ? html`<div class="hi-isi"><p class="hi-kosong">${err}</p></div>` : html`<div class="hi-isi"><${Kerangka} n=${3} /></div>`)
      : tab === "ayat" ? html`<${IsiAyat} x=${ayatHariIni(H)} />` : tab === "kalam" ? html`<${IsiKalam} x=${kalamHariIni(H)} />` : html`<${IsiDoa} x=${bacaanHariIni(H)} />`}
  </section>`;
}
