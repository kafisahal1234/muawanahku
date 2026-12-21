// v8.33 Dari Video Islami / Artikel Islami ke menu Fiqih (rujukan balik): judul yang cocok dengan kata kunci masalah → kartu kecil.
// Modul terpisah agar video.js & artikel.js tidak saling impor dengan fiqih.js.
import { html, nav, Icon } from "./ui.js";
import { cocokJudul } from "./fiqih_peta.js";
export function FiqihDariJudul({ judul }) {
  if (!judul || !nav.user || nav.user.kind === "tamu") return null;
  const l = cocokJudul(judul).slice(0, 2);
  if (!l.length) return null;
  return html`<div class="fq-dari">${l.map(m => html`<button type="button" onClick=${() => nav.go("fiqihMasalah", { id: m.id })}>
    <span class="fq-dari-ic"><${Icon} n="book" s=${18} /></span><span class="bt-tx"><small>Pelajari di menu Fiqih · kitab asli</small><b>${m.t}</b></span><${Icon} n="right" s=${17} /></button>`)}</div>`;
}
