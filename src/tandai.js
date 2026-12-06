// v5.90 Momen Ananda: ustadz menandai santri di story / posting album → wali santri itu melihatnya di Beranda (+ notifikasi HP).
// Data: field `santri` (daftar id, maks. 10) di mk_story & mk_album. Tidak ada koleksi baru.
import { useState } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import { all } from "./store.js";
import * as L from "./logic.js";
import { me, FotoAv, fotoSantri } from "./common.js";

export const MAKS_TANDAI = 10;
const HARI_MOMEN = 30;

// santri asuhan akun ini (asrama + halaqah) didahulukan
function asuhan() {
  const m = me(); if (!m) return new Set();
  const a = L.asramaOf(m.id);
  return new Set(L.santriList().filter(s => (a && s.asrama === a.id) || ((L.guruHalaqah(s) || {}).id === m.id)).map(s => s.id));
}

// daftar pilih santri (dipakai di editor story — gelap — dan posting album — terang)
export function PilihSantri({ pilih, onUbah, gelap }) {
  const [q, setQ] = useState("");
  const sa = asuhan(), semua = L.santriList();
  const cocok = s => !q.trim() || (s.nama + " " + (s.panggilan || "") + " " + s.kelas).toLowerCase().includes(q.trim().toLowerCase());
  const urut = [...semua.filter(s => pilih.includes(s.id)), ...semua.filter(s => !pilih.includes(s.id) && sa.has(s.id)), ...semua.filter(s => !pilih.includes(s.id) && !sa.has(s.id))].filter(cocok);
  const ubah = id => { if (pilih.includes(id)) onUbah(pilih.filter(x => x !== id)); else if (pilih.length < MAKS_TANDAI) onUbah([...pilih, id]); };
  return html`<div class=${"tdn" + (gelap ? " gelap" : "")}>
    <label class="tdn-cari"><${Icon} n="search" s=${17} /><input type="search" placeholder="Cari nama santri" value=${q} onInput=${e => setQ(e.target.value)} /></label>
    <p class="tdn-info">${pilih.length ? `${pilih.length} santri ditandai · wali mereka mendapat kabar` : `Pilih santri yang ada di foto (maks. ${MAKS_TANDAI}). Walinya akan mendapat kabar.`}</p>
    <div class="tdn-daftar">${urut.slice(0, 80).map(s => { const on = pilih.includes(s.id); return html`<button type="button" key=${s.id} class=${"tdn-row" + (on ? " on" : "")} aria-pressed=${on} onClick=${() => ubah(s.id)}>
      <${FotoAv} src=${fotoSantri(s.id)} nama=${s.nama} size=${38} /><span><b>${s.nama}</b><small>Kelas ${s.kelas}${sa.has(s.id) ? " · asuhan Anda" : ""}</small></span>
      <i class="tdn-cek">${on ? html`<${Icon} n="check" s=${15} w=${3} />` : null}</i></button>`; })}
      ${urut.length > 80 ? html`<p class="tdn-info">Ketik nama untuk mencari santri lainnya.</p>` : null}</div>
  </div>`;
}

// tombol kecil "Tandai santri" + ringkasan nama
export const ringkasTandai = ids => { const n = ids.map(id => (L.santriById(id) || {}).panggilan || ((L.santriById(id) || {}).nama || "").split(" ")[0]).filter(Boolean); return n.length > 2 ? `${n.slice(0, 2).join(", ")} +${n.length - 2}` : n.join(", "); };

// momen yang menandai ananda: story aktif + posting album 30 hari terakhir
export function momenAnanda(sid) {
  const kini = L.kini(), batas = kini - HARI_MOMEN * 864e5, fotoAl = {};
  all("albumFoto").forEach(f => { if (!fotoAl[f.album] || f.i < fotoAl[f.album].i) fotoAl[f.album] = f; });
  const st = all("story").filter(x => Array.isArray(x.santri) && x.santri.includes(sid) && x.untuk === "semua" && (x.exp || 0) > kini)
    .map(x => ({ id: "st-" + x.id, jenis: "story", foto: x.foto, ts: x.ts, buka: () => nav.go("story", { oleh: x.oleh }) }));
  const al = all("album").filter(x => Array.isArray(x.santri) && x.santri.includes(sid) && (x.ts || 0) >= batas)
    .map(x => ({ id: "al-" + x.id, jenis: "album", foto: (fotoAl[x.id] || {}).foto, n: x.n, ts: x.ts, buka: () => nav.go("kabarPost", { id: "album-" + x.id }) }));
  return [...st, ...al].sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

// Beranda wali
export function MomenAnanda({ s }) {
  const l = momenAnanda(s.id); if (!l.length) return null;
  const nama = s.panggilan || s.nama.split(" ")[0];
  const waktu = ts => { const d = Math.floor((L.kini() - ts) / 864e5); return d < 1 ? "Hari ini" : d === 1 ? "Kemarin" : `${d} hari lalu`; };
  return html`<section class="mmn" aria-label=${"Momen " + nama}>
    <div class="mmn-h"><b>Momen ${nama}</b><small>Foto kegiatan yang menandai ananda</small></div>
    <div class="mmn-geser">${l.map(x => html`<button type="button" key=${x.id} class=${"mmn-k " + x.jenis} onClick=${x.buka} aria-label=${(x.jenis === "story" ? "Story" : "Foto kegiatan") + ", " + waktu(x.ts)}>
      ${x.foto ? html`<img src=${x.foto} alt="" loading="lazy" />` : html`<span class="mmn-kosong"><${Icon} n="camera" s=${26} /></span>`}
      <span class="mmn-lb">${x.jenis === "story" ? html`<i class="mmn-st">Story</i>` : x.n > 1 ? html`<i>${x.n} foto</i>` : null}<small>${waktu(x.ts)}</small></span></button>`)}</div>
  </section>`;
}
