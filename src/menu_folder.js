// v24.7 "Lainnya" di Beranda dibuka melayang seperti folder di layar utama iPhone (contoh pemilik 30 Des 2026); Beranda tetap dua baris.
// Tutup: ketuk tempat kosong, geser ke bawah, Esc, atau tombol kembali HP. Kembali dari menu yang dibuka di sini = folder terbuka lagi (satu langkah).
import { render } from "preact";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { html, nav, Icon, Tile, useTahanKembali } from "./ui.js";

let ulangi = false;
/** true sekali saja: Beranda tampil lagi karena kembali dari menu yang dibuka lewat folder */
export const folderDibukaLagi = () => { const y = ulangi && nav.dir === "back" && !nav.rumah; ulangi = false; return y; };
// digambar langsung di badan halaman: kartu Menu di Beranda memotong isi yang keluar dari kotaknya
export function FolderMenu(p) {
  useLayoutEffect(() => { const d = document.body.appendChild(document.createElement("div")); render(html`<${Folder} ...${p} />`, d); return () => { render(null, d); d.remove(); }; }, []);
  return null;
}
function Folder({ lain, tutup, langsung }) {
  const latar = useRef(null), sudah = useRef(false), jari = useRef(null);
  const keluar = () => { if (sudah.current) return; sudah.current = true; const el = latar.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return tutup(); el.classList.add("pergi"); setTimeout(tutup, 170); };
  useTahanKembali(keluar);
  useEffect(() => { const esc = e => { if (e.key === "Escape") keluar(); }; addEventListener("keydown", esc); if (latar.current) latar.current.focus({ preventScroll: true }); return () => removeEventListener("keydown", esc); }, []);
  const buka = f => () => { ulangi = true; tutup(); f(); };
  const mulai = e => { const t = e.touches; jari.current = t.length === 1 && latar.current.scrollTop <= 1 ? { x: t[0].clientX, y: t[0].clientY } : null; };
  const lepas = e => { const a = jari.current, t = e.changedTouches[0]; jari.current = null; if (a && t.clientY - a.y > 70 && Math.abs(t.clientX - a.x) < 60) keluar(); };
  return html`<div class=${"fm" + (langsung ? " diam" : "")} ref=${latar} role="dialog" aria-modal="true" aria-label="Menu lainnya" tabindex="-1" data-tanpa-tarik onClick=${e => { if (!e.target.closest("button")) keluar(); }} onTouchStart=${mulai} onTouchEnd=${lepas}>
    <div class="fm-isi"><header><h2>Lainnya</h2><button type="button" class="fm-atur" onClick=${buka(() => nav.go("semuaMenu", { atur: true }))}><${Icon} n="sliders" s=${16} w=${2.2} />Atur</button></header>
      <div class="fm-kisi">${lain.map(t => html`<${Tile} key=${t.label} icon=${t.icon} label=${t.label} color=${t.color} badge=${t.badge} onClick=${buka(t.go)} />`)}</div></div></div>`;
}
