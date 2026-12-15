// Buku Iqra (v6.78, lanjut v6.79) — menu "Iqra dan kawan-kawan". v6.78: dibaca seperti BUKU (geser
// halaman lewat BukuReader, src/buku.js). v6.79 (keputusan pengguna 15 Des 2026, sama dengan Tajwid —
// lihat catatan di src/tajwid_panduan.js): ADA MENU DEPAN dulu (Metode Mengajar / Jilid 1-6) yang baru
// membuka tampilan buku per topik, dan antar-bagian saling terhubung lewat tombol Rujuk (mis. tiap
// Jilid punya tombol balik ke tahap Metode Mengajar yang dipakai mengajarkannya). Isinya SAMA: metode
// mengajar 5 tahap (+ pembuka/penutup majelis) dan peta konsep per Jilid 1-6 (apa yang dipelajari di
// tiap halaman + target hafalan surat pendek). BUKAN halaman latihan baca asli buku Iqra' cetakan
// (berhak cipta, karya KH As'ad Humam) — hanya metode mengajar & ringkasan konsep, disusun ulang
// sendiri (own words), untuk membantu guru mengajar dan wali memahami "anak sedang belajar apa".
// Lihat catatan hak cipta di src/tajwid_panduan.js — berlaku sama di sini: 8 PDF sumber awal TIDAK
// disalin apa adanya. Terpisah total dari menu Al-Qur'an. Data dari dist/iqra/iqra.json.
// Akses: semua akun + tamu (publik), seperti Al-Qur'an & Dzikir.
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, nav, SubHeader, Card, Pill, Tile, Kerangka } from "./ui.js";
import { RakPdf } from "./buku_pdf.js";
import { BukuReader, Rujuk } from "./buku.js";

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
function pgSampul(d, go, idx) {
  return html`<div class="iq"><div class="wrap">
    <${Card}><p class="tj-intro">Panduan metode mengajar Iqra' dan ringkasan "anak sedang belajar apa" di tiap jilid & halaman — untuk guru dan wali, <b>bukan</b> halaman latihan baca buku Iqra' itu sendiri.</p>
      <${Rujuk} go=${go} ke=${idx.metode} label="Mulai dari Metode Mengajar" /></${Card}>
    <p class="tj-label">Isi buku</p>
    <ul class="bl-list">
      <li>Metode Mengajar — 5 tahap + doa pembuka & penutup majelis</li>
      <li>Peta konsep tiap Jilid 1–${d.jilid.length} + target hafalan surat pendek pendamping</li>
    </ul>
  </div></div>`;
}
function pgMetode(d, go, idx) {
  const m = d.metode;
  return html`<div class="iq"><div class="wrap">
    <p class="tj-label">Metode Mengajar Iqra · 5 tahap, tiap kali pertemuan</p>
    <${Card} title=${m.pembuka.judul}><ol class="iq-langkah">${m.pembuka.langkah.map(x => html`<li>${x}</li>`)}</ol>
      ${m.pembuka.doa.map(dd => html`<p class="dz-ar" style="font-size:22px;margin:10px 0 2px">${dd.arab}</p><p class="small" style="margin:0 0 8px">${dd.arti}</p>`)}</${Card}>
    ${m.tahap.map(t => html`<${Card} title=${t.no + ". " + t.nama}><p class="small" style="margin:0 0 8px">${t.tujuan}</p><ol class="iq-langkah">${t.langkah.map(x => html`<li>${x}</li>`)}</ol></${Card}>`)}
    <${Card} title=${m.penutup.judul}><p class="dz-ar" style="font-size:20px;margin:0 0 2px">${m.penutup.doa.arab}</p><p class="small">${m.penutup.doa.arti}</p></${Card}>
    <${Rujuk} go=${go} ke=${idx.jilidAwal} label="Lihat peta konsep Jilid 1" />
  </div></div>`;
}
function pgJilid(j, go, idx) {
  return html`<div class="iq"><div class="wrap">
    <p class="tj-label">Jilid ${j.no} · ${j.judul}</p>
    <${Card}><p>${j.ringkas}</p></${Card}>
    ${j.konsep.map(k => html`<div class="iq-konsep"><div class="iq-konsep-h"><b>${k.topik}</b><small>Hal. ${k.hal}</small></div><p class="iq-konsep-contoh">${k.contoh}</p><p class="iq-konsep-p">${k.penanaman}</p></div>`)}
    ${j.hafalan.length ? html`<${Card} title="Target hafalan pendamping"><div class="tj-chips2">${j.hafalan.map(s => html`<${Pill} t=${s} tone="green" />`)}</div></${Card}>` : null}
    <${Rujuk} go=${go} ke=${idx.metode} label="Lihat Metode Mengajar" />
  </div></div>`;
}

// ---------- susunan satu buku penuh (dipakai bersama oleh Menu & Buku) ----------
function bangunBuku(d) {
  const hal = [], toc = [], idx = { jilid: {} };
  idx.sampul = 0; hal.push(go => pgSampul(d, go, idx)); toc.push({ label: "Pengantar", h: 0 });
  idx.metode = hal.length; hal.push(go => pgMetode(d, go, idx)); toc.push({ label: "Metode Mengajar", h: hal.length - 1 });
  toc.push({ bab: `${d.jilid.length} Jilid` });
  d.jilid.forEach(j => {
    idx.jilid[j.no] = hal.length;
    hal.push(go => pgJilid(j, go, idx));
    toc.push({ label: "Jilid " + j.no + " — " + j.judul, h: hal.length - 1 });
  });
  idx.jilidAwal = idx.jilid[d.jilid[0].no];
  return { hal, toc, idx };
}

// ---------- layar menu depan (topik) ----------
export function IqraMenu() {
  const { d, err } = useIqra();
  const buku = useMemo(() => (d ? bangunBuku(d) : null), [d]);
  if (!buku) return html`<div class="iq"><${SubHeader} title="Buku Iqra" sub="Metode mengajar & peta konsep" /><${Tunggu} err=${err} /></div>`;
  const { idx } = buku;
  const bk = n => nav.go("iqraBuku", { awal: n });
  return html`<div class="iq"><${SubHeader} title="Buku Iqra" sub="Metode mengajar & peta konsep" />
    <div class="wrap">
      <${RakPdf} menu="iqra" />
      <${Card}><p class="tj-intro">Panduan metode mengajar Iqra' dan peta konsep tiap jilid — untuk guru dan wali, bukan halaman latihan baca buku Iqra' itu sendiri.</p></${Card}>
      <p class="tj-label">Pilih topik</p>
      <div class="tiles">
        <${Tile} icon="iqra" label="Pengantar" color="teal" onClick=${() => bk(idx.sampul)} />
        <${Tile} icon="nilai" label="Metode Mengajar" color="coral" onClick=${() => bk(idx.metode)} />
        ${d.jilid.map((j, i) => html`<${Tile} icon="iqra" label=${"Jilid " + j.no} color=${["slate", "gold", "blue", "indigo", "green", "purple"][i % 6]} onClick=${() => bk(idx.jilid[j.no])} />`)}
      </div>
    </div>
  </div>`;
}

// ---------- layar buku (geser halaman + Daftar Isi), dibuka dari salah satu topik di Menu ----------
export function IqraBuku({ awal }) {
  const { d, err } = useIqra();
  const buku = useMemo(() => (d ? bangunBuku(d) : null), [d]);
  if (!buku) return html`<div class="iq"><${SubHeader} title="Buku Iqra" sub="Metode mengajar & peta konsep" /><${Tunggu} err=${err} /></div>`;
  return html`<${BukuReader} judul="Buku Iqra" sub="Metode mengajar & peta konsep" halaman=${buku.hal} toc=${buku.toc} awal=${awal} />`;
}
