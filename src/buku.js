// Pembaca "buku" generik (v6.78, lanjut v6.79 — keputusan pengguna 14-15 Des 2026): dibaca seperti
// buku sungguhan, halaman digeser satu-satu, isi tetap hasil susunan sendiri (bukan salinan PDF
// sumber). Dipakai Tajwid & Buku Iqra. v6.79: setiap halaman kini berupa FUNGSI `(go) => vnode`
// (bukan vnode langsung) agar isi halaman bisa memasang tombol "Rujuk" yang melompat ke halaman lain
// yang berhubungan (mis. dari huruf → sifatnya → bait Nazham yang membahasnya), dengan tombol
// "Kembali" untuk pulang ke halaman asal (riwayat lompatan, bukan sekadar Prev/Next).
import { useEffect, useRef, useState } from "preact/hooks";
import { html, Icon, SubHeader, Sheet } from "./ui.js";

export function BukuReader({ judul, sub, toc, halaman, awal }) {
  const batas = halaman.length - 1;
  const [i, setI] = useState(Math.min(Math.max(awal || 0, 0), batas));
  const [buka, setBuka] = useState(false);
  const [histori, setHistori] = useState([]); // riwayat lompatan (Rujuk/Daftar Isi), untuk tombol Kembali
  const sorot = useRef(null); // id elemen yang perlu di-scroll+sorot setelah halaman berganti
  const pos = useRef(null);
  const ke = n => setI(Math.min(Math.max(n, 0), batas)); // pindah biasa (geser/Prev/Next) — tanpa riwayat
  const go = (n, anchor) => { setHistori(h => [...h, i]); sorot.current = anchor || null; ke(n); }; // lompat Rujuk/Daftar Isi
  const kembali = () => setHistori(h => {
    if (!h.length) return h;
    sorot.current = null;
    setI(h[h.length - 1]);
    return h.slice(0, -1);
  });
  useEffect(() => {
    if (!sorot.current) return;
    const id = sorot.current; sorot.current = null;
    const t = setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      el.classList.add("bk-sorot");
      setTimeout(() => el.classList.remove("bk-sorot"), 1700);
    }, 60);
    return () => clearTimeout(t);
  }, [i]);
  const mulai = e => { pos.current = (e.touches ? e.touches[0] : e).clientX; };
  const selesai = e => {
    if (pos.current == null) return;
    const akhir = (e.changedTouches ? e.changedTouches[0] : e).clientX, dx = akhir - pos.current;
    pos.current = null;
    if (Math.abs(dx) > 55) ke(i + (dx < 0 ? 1 : -1));
  };
  const balikBtn = histori.length ? html`<button type="button" class="bk-toc-btn bk-balik-btn" aria-label="Kembali ke halaman asal" onClick=${kembali}><${Icon} n="left" s=${18} c="#fff" /></button>` : null;
  const tocBtn = toc ? html`<button type="button" class="bk-toc-btn" aria-label="Daftar isi" onClick=${() => setBuka(true)}><${Icon} n="list" s=${20} c="#fff" /></button>` : null;
  const halIsi = typeof halaman[i] === "function" ? halaman[i](go) : halaman[i];
  return html`<div class="bk">
    <${SubHeader} title=${judul} sub=${sub} right=${[balikBtn, tocBtn].filter(Boolean)} />
    <div class="bk-hal" onPointerDown=${mulai} onPointerUp=${selesai}>
      <div class="bk-kertas" key=${i}>${halIsi}</div>
    </div>
    <nav class="bk-nav" aria-label="Pindah halaman">
      <button type="button" disabled=${i === 0} onClick=${() => ke(i - 1)} aria-label="Halaman sebelumnya"><${Icon} n="left" s=${18} /></button>
      <span>Halaman ${i + 1} dari ${halaman.length}</span>
      <button type="button" disabled=${i === batas} onClick=${() => ke(i + 1)} aria-label="Halaman berikutnya"><${Icon} n="right" s=${18} /></button>
    </nav>
    ${toc ? html`<${Sheet} open=${buka} title="Daftar Isi" onClose=${() => setBuka(false)}>
      <div class="bk-toc">${toc.map(t => t.bab
        ? html`<p class="bk-toc-bab">${t.bab}</p>`
        : html`<button type="button" class=${"bk-toc-item" + (t.h === i ? " on" : "")} onClick=${() => { go(t.h); setBuka(false); }}>${t.label}</button>`)}</div>
    </${Sheet}>` : null}
  </div>`;
}

// Tombol pil kecil di dalam isi halaman, melompat ke halaman lain yang berhubungan (mis. "Bait 20-21",
// "Lihat Glosarium Sifat Huruf"). `anchor` opsional: id elemen di halaman tujuan untuk di-scroll+sorot.
export function Rujuk({ go, ke, anchor, label, icon }) {
  return html`<button type="button" class="bk-rujuk" onClick=${() => go(ke, anchor)}>${label}<${Icon} n=${icon || "right"} s=${13} /></button>`;
}
