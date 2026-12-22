// Gambar pratinjau tautan kabar (1200×630): poster yang sama dengan di aplikasi, utuh di tengah, di atas poster yang diburamkan.
// Seluruh poster ada di kotak tengah 630×630 karena WhatsApp kadang memotong gambar menjadi persegi.
import { render } from "preact";
import { html } from "../../src/ui.js";
import * as P from "../../src/paket_poster.js";
import { PosterSvg } from "../../src/poster.js";
window.__siap = !!P;
window.gambarKabar = async x => {
  const g = document.getElementById("g"); render(null, g);
  const isi = x.gbr ? html`<img src=${x.gbr} style="width:100%;height:100%;object-fit:contain" />` : html`<${PosterSvg} x=${x} />`;
  const latar = x.gbr ? html`<img src=${x.gbr} style="width:100%;height:100%;object-fit:cover" />` : html`<${PosterSvg} x=${{ ...x, id: x.id + "L" }} />`;
  render(html`<div class="lt">${latar}</div><div class="ps">${isi}</div>`, g);
  if (!x.gbr && g.querySelector("[data-poster-muat]")) throw new Error("paket poster belum siap");
  await document.fonts.ready; await Promise.all([...document.fonts].map(f => f.load().catch(() => 0)));
  const src = [...g.querySelectorAll("image")].map(i => i.getAttribute("href")).concat([...g.querySelectorAll("img")].map(i => i.src));
  await Promise.all([...new Set(src)].filter(Boolean).map(s => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = () => no(new Error("gambar gagal dimuat")); i.src = s; })));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
};
