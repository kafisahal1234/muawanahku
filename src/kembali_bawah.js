// v24.7 tombol kembali di kiri bawah, dalam jangkauan ibu jari di HP dan tablet (permintaan pemilik 30 Des 2026). Selalu satu langkah (nav.back).
// Bersembunyi saat menggulir ke bawah, saat mengetik, dan bila tempatnya sudah dipakai tombol lain. Tombol kembali di kepala layar tetap ada.
import { useEffect, useRef } from "preact/hooks";
import { html, nav, Icon, adaPopup } from "./ui.js";

// layar yang punya kemudi sendiri di bawah atau memakai layar penuh
const TANPA = /^(quranHalaman|quranAyat|kuis\w*|arena\w*|petualang\w*|gi[A-Z]\w*|asisten|tanyaKitab|story\w*|albumBaru|masuk|kamusBahasa)$/;
export function KembaliBawah({ layar }) {
  const el = useRef(null);
  useEffect(() => {
    const b = el.current; if (!b) return; let y0 = scrollY, turun = false, t = 0;
    const isian = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|range|button)$/.test(a.type || ""); };
    // ada tombol atau bilah lain yang menempel di tempat yang sama?
    const terpakai = () => { const r = b.getBoundingClientRect(); return [[r.left + 6, r.top + 6], [r.right - 6, r.bottom - 6], [r.right - 6, r.top + 6]].some(([x, y]) => document.elementsFromPoint(x, y).some(e => { if (b.contains(e)) return false;
      for (let p = e; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p).position; if (s === "fixed" || (s === "sticky" && p.getBoundingClientRect().top > innerHeight / 2)) return true; } return false; })); };
    const atur = () => b.classList.toggle("sembunyi", turun || isian() || adaPopup() || terpakai());
    const nanti = ms => { clearTimeout(t); t = setTimeout(atur, ms); };
    const gulir = () => { const y = scrollY, d = y - y0; if (Math.abs(d) < 8) return; y0 = y; const n = d > 0 && y > 40; if (n !== turun) { turun = n; if (n) b.classList.add("sembunyi"); else atur(); } };
    const ubah = () => nanti(320); atur(); nanti(700);
    addEventListener("scroll", gulir, { passive: true }); addEventListener("click", ubah, true); addEventListener("focusin", ubah); addEventListener("focusout", ubah); addEventListener("resize", ubah);
    return () => { clearTimeout(t); removeEventListener("scroll", gulir); removeEventListener("click", ubah, true); removeEventListener("focusin", ubah); removeEventListener("focusout", ubah); removeEventListener("resize", ubah); };
  }, []);
  return html`<button type="button" ref=${el} class="kbw sembunyi" aria-label="Kembali ke layar sebelumnya" onClick=${() => nav.back()}><${Icon} n="left" s=${25} w=${2.3} /></button>`;
}
export const perluKembaliBawah = l => !!l && !TANPA.test(l);
