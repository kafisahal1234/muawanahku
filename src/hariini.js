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
import { pasangHurufKitab } from "./huruf_kitab.js";

// ---------- pilihan harian (deterministik: sama di semua HP) ----------
export const hariKe = (t = L.today()) => { const [y, m, d] = t.split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
import { rng, acak } from "./acak.js";
import { letakRak } from "./geser_isi.js";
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
    <p class="hi-ar doa" dir="rtl" lang="ar">${ar}</p>
    <p class="hi-tr">${arti}</p>
    <p class="hi-sumber">${sumber}</p>
    <div class="hi-aksi"><button type="button" class="hi-b utama" onClick=${() => nav.go("dzikirBaca", { k, s: s || undefined, i })}><${Icon} n="bookopen" s=${17} />Buka bacaannya</button>
      <button type="button" class="hi-b" aria-label="Bagikan doa" onClick=${() => bagikanTeks(judul, teks)}><${Icon} n="share" s=${17} /></button></div></div>`;
}
function IsiKalam({ x }) {
  const [k, n, i, ar, arti, kitab, pg] = x, teks = `${ar}\n\n"${arti}"\n(${kitab}, ${pg})\n\nDibagikan dari MuawanahQu`;
  return html`<div class="hi-isi">
    <p class="hi-ar doa" dir="rtl" lang="ar">${ar}</p>
    <p class="hi-tr">${arti}</p>
    <p class="hi-sumber">${kitab} · ${pg}. Terjemah disusun dengan bantuan AI.</p>
    <div class="hi-aksi"><button type="button" class="hi-b utama" onClick=${() => nav.go("maktabahBaca", { k, n, b: i, tr: 1, pas: { ar, tr: arti } })}><${Icon} n="bookopen" s=${17} />Baca di kitabnya</button>
      <button type="button" class="hi-b" aria-label="Bagikan kalam" onClick=${() => bagikanTeks(`Kalam dari ${kitab}`, teks)}><${Icon} n="share" s=${17} /></button></div></div>`;
}
// v24.8: ayat, doa, dan kalam masing-masing selebar penuh dan bisa digeser, juga di Beranda tamu. Letaknya transform (geser_isi.js), bukan gulir browser:
// dulu tinggi rak berubah saat gulirnya belum selesai, sehingga di iPhone kartu tengah kadang berhenti sedikit ke kiri.
// Tinggi rak = tinggi isi yang sedang tampil (permintaan pengguna: "tampilannya full, nggak panjang terus bawahnya kosong").
const tenang = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function pasTinggi(r, i, gerak, halus) {
  const el = r && r.firstElementChild.children[i]; if (!el) return;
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
  useApp(); pasangHurufKitab();
  const { H, err } = useHarian(), [tab, setTab] = useState("ayat"), rak = useRef(null), gerak = useRef(null), kini = useRef(0), siap = !!H, i = TAB.findIndex(x => x[0] === tab);
  kini.current = i;
  useLayoutEffect(() => { if (!siap) return; [...rak.current.firstElementChild.children].forEach((x, j) => { x.inert = j !== i; }); pasTinggi(rak.current, i, gerak, !!rak.current.style.height); }, [siap, tab]);
  // huruf Arab selesai dimuat, ukuran teks HP, atau layar diputar: tinggi disesuaikan lagi
  useEffect(() => { const r = rak.current; if (!siap || !r || !window.ResizeObserver) return;
    const o = new ResizeObserver(() => { if (!gerak.current) pasTinggi(r, kini.current, gerak, false); }); [...r.firstElementChild.children].forEach(x => o.observe(x));
    return () => { o.disconnect(); if (gerak.current) gerak.current(); }; }, [siap]);
  return html`<section class=${"hi" + (geser ? " hi-geser" : "")} aria-label="Hari ini">
    <div class="hi-h"><h3>Hari ini</h3><span>${tglPendek()}</span></div>
    <div class="hi-tab" role="tablist">${TAB.map(([k, t]) => html`<button type="button" role="tab" aria-selected=${tab === k} class=${tab === k ? "on" : ""} onClick=${() => setTab(k)}>${t}</button>`)}</div>
    ${H ? html`<div class="hi-rak gsr-rak" ref=${rak}><div class="gsr-jalur" style=${letakRak(i)}><${IsiAyat} x=${ayatHariIni(H)} /><${IsiDoa} x=${bacaanHariIni(H)} /><${IsiKalam} x=${kalamHariIni(H)} /></div></div>`
      : html`<div class="hi-isi">${err ? html`<p class="hi-kosong">${err}</p>` : html`<${Kerangka} n=${3} />`}</div>`}
  </section>`;
}
