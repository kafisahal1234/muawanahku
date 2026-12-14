// Pembaca "buku" generik (v6.78, keputusan pengguna 14 Des 2026: bukan dipotong-potong jadi kartu
// kecil per layar — dibaca seperti buku sungguhan, halaman digeser satu-satu, isi tetap hasil
// susunan sendiri, bukan salinan PDF sumber). Dipakai Tajwid & Buku Iqra.
import { useState, useRef } from "preact/hooks";
import { html, nav, Icon, SubHeader, Sheet } from "./ui.js";

export function BukuReader({ judul, sub, toc, halaman, awal }) {
  const batas = halaman.length - 1;
  const [i, setI] = useState(Math.min(Math.max(awal || 0, 0), batas));
  const [buka, setBuka] = useState(false);
  const pos = useRef(null);
  const ke = n => setI(Math.min(Math.max(n, 0), batas));
  const mulai = e => { pos.current = (e.touches ? e.touches[0] : e).clientX; };
  const selesai = e => {
    if (pos.current == null) return;
    const akhir = (e.changedTouches ? e.changedTouches[0] : e).clientX, dx = akhir - pos.current;
    pos.current = null;
    if (Math.abs(dx) > 55) ke(i + (dx < 0 ? 1 : -1));
  };
  const kanan = toc ? html`<button type="button" class="bk-toc-btn" aria-label="Daftar isi" onClick=${() => setBuka(true)}><${Icon} n="list" s=${20} c="#fff" /></button>` : null;
  return html`<div class="bk">
    <${SubHeader} title=${judul} sub=${sub} right=${kanan} />
    <div class="bk-hal" onPointerDown=${mulai} onPointerUp=${selesai}>
      <div class="bk-kertas" key=${i}>${halaman[i]}</div>
    </div>
    <nav class="bk-nav" aria-label="Pindah halaman">
      <button type="button" disabled=${i === 0} onClick=${() => ke(i - 1)} aria-label="Halaman sebelumnya"><${Icon} n="left" s=${18} /></button>
      <span>Halaman ${i + 1} dari ${halaman.length}</span>
      <button type="button" disabled=${i === batas} onClick=${() => ke(i + 1)} aria-label="Halaman berikutnya"><${Icon} n="right" s=${18} /></button>
    </nav>
    ${toc ? html`<${Sheet} open=${buka} title="Daftar Isi" onClose=${() => setBuka(false)}>
      <div class="bk-toc">${toc.map(t => t.bab
        ? html`<p class="bk-toc-bab">${t.bab}</p>`
        : html`<button type="button" class=${"bk-toc-item" + (t.h === i ? " on" : "")} onClick=${() => { ke(t.h); setBuka(false); }}>${t.label}</button>`)}</div>
    </${Sheet}>` : null}
  </div>`;
}
