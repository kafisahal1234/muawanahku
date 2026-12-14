// Buku Iqra (v6.78) — menu "Iqra dan kawan-kawan": SEKARANG dibaca seperti BUKU (geser halaman demi
// halaman lewat BukuReader, src/buku.js — keputusan pengguna 14 Des 2026, menggantikan rak buku +
// layar terpisah per jilid/metode v6.73-v6.77 yang dirasa masih "membingungkan"). Isinya SAMA: metode
// mengajar 5 tahap (+ pembuka/penutup majelis) dan peta konsep per Jilid 1-6 (apa yang dipelajari di
// tiap halaman + target hafalan surat pendek). BUKAN halaman latihan baca asli buku Iqra' cetakan
// (berhak cipta, karya KH As'ad Humam) — hanya metode mengajar & ringkasan konsep, disusun ulang
// sendiri (own words), untuk membantu guru mengajar dan wali memahami "anak sedang belajar apa".
// Lihat catatan hak cipta di src/tajwid_panduan.js — berlaku sama di sini: 8 PDF sumber awal TIDAK
// disalin apa adanya. Terpisah total dari menu Al-Qur'an. Data dari dist/iqra/iqra.json.
// Akses: semua akun + tamu (publik), seperti Al-Qur'an & Dzikir.
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, SubHeader, Card, Pill, Kerangka } from "./ui.js";
import { BukuReader } from "./buku.js";

let _d = null, _j = null;
const GAGAL = "Data Buku Iqra belum bisa dimuat. Periksa internet lalu buka lagi (setelah sekali terbuka, bisa dibaca tanpa internet).";
const muat = () => (_d ? Promise.resolve(_d) : (_j = _j || fetch("iqra/iqra.json?v=" + __ASETV__).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => (_d = d)).catch(() => { _j = null; throw new Error(GAGAL); })));
function useIqra() {
  const [, setV] = useState(0), [err, setErr] = useState("");
  useEffect(() => { let h = true; muat().then(() => h && setV(1)).catch(e => h && setErr(e.message)); return () => { h = false; }; }, []);
  return { d: _d, err };
}
const Tunggu = ({ err }) => (err ? html`<p class="qr-kosong" style="padding:40px 20px;text-align:center">${err}</p>` : html`<div style="padding:16px"><${Kerangka} n=${4} jenis="teks" /></div>`);

// ---------- halaman-halaman buku ----------
function pgSampul(d) {
  return html`<div class="iq"><div class="wrap">
    <${Card}><p class="tj-intro">Panduan metode mengajar Iqra' dan ringkasan "anak sedang belajar apa" di tiap jilid & halaman — untuk guru dan wali, <b>bukan</b> halaman latihan baca buku Iqra' itu sendiri. Geser ke kiri untuk mulai membaca, atau ketuk Daftar Isi untuk langsung ke jilid tertentu.</p></${Card}>
    <p class="tj-label">Isi buku</p>
    <ul class="bl-list">
      <li>Metode Mengajar — 5 tahap + doa pembuka & penutup majelis</li>
      <li>Peta konsep tiap Jilid 1–${d.jilid.length} + target hafalan surat pendek pendamping</li>
    </ul>
  </div></div>`;
}
function pgMetode(d) {
  const m = d.metode;
  return html`<div class="iq"><div class="wrap">
    <p class="tj-label">Metode Mengajar Iqra · 5 tahap, tiap kali pertemuan</p>
    <${Card} title=${m.pembuka.judul}><ol class="iq-langkah">${m.pembuka.langkah.map(x => html`<li>${x}</li>`)}</ol>
      ${m.pembuka.doa.map(dd => html`<p class="dz-ar" style="font-size:22px;margin:10px 0 2px">${dd.arab}</p><p class="small" style="margin:0 0 8px">${dd.arti}</p>`)}</${Card}>
    ${m.tahap.map(t => html`<${Card} title=${t.no + ". " + t.nama}><p class="small" style="margin:0 0 8px">${t.tujuan}</p><ol class="iq-langkah">${t.langkah.map(x => html`<li>${x}</li>`)}</ol></${Card}>`)}
    <${Card} title=${m.penutup.judul}><p class="dz-ar" style="font-size:20px;margin:0 0 2px">${m.penutup.doa.arab}</p><p class="small">${m.penutup.doa.arti}</p></${Card}>
  </div></div>`;
}
function pgJilid(j) {
  return html`<div class="iq"><div class="wrap">
    <p class="tj-label">Jilid ${j.no} · ${j.judul}</p>
    <${Card}><p>${j.ringkas}</p></${Card}>
    ${j.konsep.map(k => html`<div class="iq-konsep"><div class="iq-konsep-h"><b>${k.topik}</b><small>Hal. ${k.hal}</small></div><p class="iq-konsep-contoh">${k.contoh}</p><p class="iq-konsep-p">${k.penanaman}</p></div>`)}
    ${j.hafalan.length ? html`<${Card} title="Target hafalan pendamping"><div class="tj-chips2">${j.hafalan.map(s => html`<${Pill} t=${s} tone="green" />`)}</div></${Card}>` : null}
  </div></div>`;
}

// ---------- satu layar buku, dengan Daftar Isi ----------
export function IqraHub() {
  const { d, err } = useIqra();
  const buku = useMemo(() => {
    if (!d) return null;
    const hal = [], toc = [];
    hal.push(pgSampul(d)); toc.push({ label: "Pengantar", h: 0 });
    hal.push(pgMetode(d)); toc.push({ label: "Metode Mengajar", h: hal.length - 1 });
    toc.push({ bab: `${d.jilid.length} Jilid` });
    d.jilid.forEach(j => { hal.push(pgJilid(j)); toc.push({ label: "Jilid " + j.no + " — " + j.judul, h: hal.length - 1 }); });
    return { hal, toc };
  }, [d]);
  if (!buku) return html`<div class="iq"><${SubHeader} title="Buku Iqra" sub="Metode mengajar & peta konsep" /><${Tunggu} err=${err} /></div>`;
  return html`<${BukuReader} judul="Buku Iqra" sub="Metode mengajar & peta konsep" halaman=${buku.hal} toc=${buku.toc} />`;
}
