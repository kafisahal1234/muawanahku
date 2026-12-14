// Buku Iqra (v6.73) — menu "Iqra dan kawan-kawan": metode mengajar 5 tahap (+ pembuka/penutup majelis)
// dan peta konsep per Jilid 1-6 (apa yang dipelajari di tiap halaman + target hafalan surat pendek).
// BUKAN halaman latihan baca asli buku Iqra' cetakan (berhak cipta) — hanya metode mengajar & ringkasan
// konsep, untuk membantu guru mengajar dan wali memahami "anak sedang belajar apa". Terpisah total dari
// menu Al-Qur'an. Data dari dist/iqra/iqra.json (disiapkan tools/iqra/siapkan.py).
// Akses: semua akun + tamu (publik), seperti Al-Qur'an & Dzikir.
import { useEffect, useState } from "preact/hooks";
import { html, nav, Icon, SubHeader, Card, Pill, Kerangka } from "./ui.js";

let _d = null, _j = null;
const GAGAL = "Data Buku Iqra belum bisa dimuat. Periksa internet lalu buka lagi (setelah sekali terbuka, bisa dibaca tanpa internet).";
const muat = () => (_d ? Promise.resolve(_d) : (_j = _j || fetch("iqra/iqra.json?v=" + __ASETV__).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => (_d = d)).catch(() => { _j = null; throw new Error(GAGAL); })));
function useIqra() {
  const [, setV] = useState(0), [err, setErr] = useState("");
  useEffect(() => { let h = true; muat().then(() => h && setV(1)).catch(e => h && setErr(e.message)); return () => { h = false; }; }, []);
  return { d: _d, err };
}
const Tunggu = ({ err }) => (err ? html`<p class="qr-kosong" style="padding:40px 20px;text-align:center">${err}</p>` : html`<div style="padding:16px"><${Kerangka} n=${4} jenis="teks" /></div>`);

// ---------- hub: rak Jilid 1-6 + pintasan Metode ----------
export function IqraHub() {
  const { d, err } = useIqra();
  if (!d) return html`<div class="iq"><${SubHeader} title="Buku Iqra" sub="Metode mengajar & peta konsep" /><${Tunggu} err=${err} /></div>`;
  return html`<div class="iq">
    <${SubHeader} title="Buku Iqra" sub="Metode mengajar & peta konsep" />
    <div class="wrap">
      <${Card}><p class="tj-intro">Panduan metode mengajar Iqra' dan ringkasan "anak sedang belajar apa" di tiap jilid & halaman — untuk guru dan wali, <b>bukan</b> halaman latihan baca buku Iqra' itu sendiri.</p></${Card}>
      <button type="button" class="iq-metode" onClick=${() => nav.go("iqraMetode")}><span class="iq-metode-ic"><${Icon} n="checksq" s=${22} c="#fff" /></span><span><b>Metode Mengajar</b><small>5 tahap + doa pembuka & penutup majelis</small></span><${Icon} n="right" s=${18} c="#9AB0A5" /></button>
      <p class="tj-label">Peta Konsep per Jilid</p>
      <div class="iq-shelf">
        <div class="iq-shelf-buku">${d.jilid.map((j, i) => html`<button type="button" class=${"iq-spine iq-spine-" + (i % 3)} onClick=${() => nav.go("iqraJilid", { no: j.no })}>
          <span class="iq-spine-no">${j.no}</span><span class="iq-spine-lb">Jilid<br/>${j.no}</span><small>${j.konsep.length} konsep</small></button>`)}</div>
        <div class="iq-shelf-papan"></div>
      </div>
    </div></div>`;
}

// ---------- detail satu jilid ----------
export function IqraJilid({ no }) {
  const { d, err } = useIqra();
  if (!d) return html`<div class="iq"><${SubHeader} title="Jilid" /><${Tunggu} err=${err} /></div>`;
  const i = d.jilid.findIndex(x => x.no === no), j = d.jilid[i]; if (!j) return null;
  const prev = d.jilid[i - 1], next = d.jilid[i + 1];
  return html`<div class="iq">
    <${SubHeader} title=${"Jilid " + j.no} sub=${j.judul} />
    <div class="wrap">
      <${Card}><p>${j.ringkas}</p></${Card}>
      ${j.konsep.map(k => html`<div class="iq-konsep"><div class="iq-konsep-h"><b>${k.topik}</b><small>Hal. ${k.hal}</small></div><p class="iq-konsep-contoh">${k.contoh}</p><p class="iq-konsep-p">${k.penanaman}</p></div>`)}
      ${j.hafalan.length ? html`<${Card} title="Target hafalan pendamping"><div class="tj-chips2">${j.hafalan.map(s => html`<${Pill} t=${s} tone="green" />`)}</div></${Card}>` : null}
      <nav class="dz-pager" aria-label="Pindah jilid">
        <button type="button" disabled=${!prev} onClick=${() => prev && nav.replace("iqraJilid", { no: prev.no })}><${Icon} n="left" s=${18} />${prev ? "Jilid " + prev.no : "Sebelumnya"}</button>
        <span>${j.no} / ${d.jilid.length}</span>
        <button type="button" disabled=${!next} onClick=${() => next && nav.replace("iqraJilid", { no: next.no })}>${next ? "Jilid " + next.no : "Berikutnya"}<${Icon} n="right" s=${18} /></button></nav>
    </div></div>`;
}

// ---------- metode mengajar 5 tahap ----------
export function IqraMetode() {
  const { d, err } = useIqra();
  if (!d) return html`<div class="iq"><${SubHeader} title="Metode Mengajar" /><${Tunggu} err=${err} /></div>`;
  const m = d.metode;
  return html`<div class="iq">
    <${SubHeader} title="Metode Mengajar Iqra" sub="5 tahap, tiap kali pertemuan" />
    <div class="wrap">
      <${Card} title=${m.pembuka.judul}><ol class="iq-langkah">${m.pembuka.langkah.map(x => html`<li>${x}</li>`)}</ol>
        ${m.pembuka.doa.map(dd => html`<p class="dz-ar" style="font-size:22px;margin:10px 0 2px">${dd.arab}</p><p class="small" style="margin:0 0 8px">${dd.arti}</p>`)}</${Card}>
      ${m.tahap.map(t => html`<${Card} title=${t.no + ". " + t.nama}><p class="small" style="margin:0 0 8px">${t.tujuan}</p><ol class="iq-langkah">${t.langkah.map(x => html`<li>${x}</li>`)}</ol></${Card}>`)}
      <${Card} title=${m.penutup.judul}><p class="dz-ar" style="font-size:20px;margin:0 0 2px">${m.penutup.doa.arab}</p><p class="small">${m.penutup.doa.arti}</p></${Card}>
    </div></div>`;
}
