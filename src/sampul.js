// Sampul kitab Maktabah, digambar aplikasi (bukan foto cetakan penerbit). Satu warna untuk satu bidang ilmu, dengan bintang
// yang jumlah sudutnya berbeda tiap bidang. Hiasannya satu gambar SVG per bidang yang dipakai bersama oleh semua kitab di bidang itu.
import { html } from "./ui.js";
import { fanById, PENGARANG, KITAB } from "./maktabah_data.js";
import { hapusHarakat } from "./maktabah_isi.js";

const EMAS = "#EBCB84", SUDUT = { aqidah: 9, fiqih: 8, tajwid: 10, ushul: 6, hadits: 12, tafsir: 16, tasawuf: 7, lughah: 5, sirah: 14, adab: 11 };
const titik = (n, r, x, y, awal = -Math.PI / 2) => Array.from({ length: n }, (_, i) => { const a = awal + i * 2 * Math.PI / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
const garis = l => l.map(p => p.map(v => v.toFixed(1)).join(" ")).join("L");
// bintang bersudut n: tiap titik dihubungkan ke titik ke-langkah berikutnya, jadi anyamannya menutup rapi untuk n berapa pun
const anyam = (n, langkah, r, x, y) => { const t = titik(n, r, x, y); return t.map((p, i) => "M" + garis([p, t[(i + langkah) % n]])).join(""); };
const kelopak = (n, r1, r2, x, y) => { const a = titik(n, r1, x, y), b = titik(n, r2, x, y, -Math.PI / 2 + Math.PI / n); return "M" + garis(a.flatMap((p, i) => [p, b[i]])) + "Z"; };
const _hias = {};
// 300 × 410; punggung kitab di kanan (kitab Arab dibuka dari kanan)
function hiasan(fan) {
  if (_hias[fan]) return _hias[fan];
  const n = SUDUT[fan] || 8, x = 139, y = 92, l = n < 7 ? 2 : Math.floor(n * .36);
  const sudut = [[18, 18, 1, 1], [260, 18, -1, 1], [18, 392, 1, -1], [260, 392, -1, -1]].map(([a, b, sx, sy]) => `<g transform="translate(${a} ${b}) scale(${sx} ${sy})"><path d="M0 34C14 32 16 26 16 16C26 16 32 14 34 0" /><path d="M5 5L14 14M0 22C8 21 10 17 10 10C17 10 21 8 22 0" /></g>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 410" preserveAspectRatio="none"><defs>
<pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M18 4L22 14L32 18L22 22L18 32L14 22L4 18L14 14ZM0 0L4 18L0 36M36 0L32 18L36 36M0 0L18 4L36 0M0 36L18 32L36 36" fill="none" stroke="#fff" stroke-opacity=".075"/></pattern>
<linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs>
<rect width="300" height="410" fill="url(#p)"/><rect width="300" height="410" fill="url(#g)"/>
<path d="M278 0H300V410H278Z" fill="#000" fill-opacity=".26"/><path d="M277.5 0V410" stroke="#fff" stroke-opacity=".22"/>
<g fill="none" stroke="${EMAS}"><path d="M12 12H266V398H12Z" stroke-width="2.6"/><path d="M18 18H260V392H18Z" stroke-width=".9"/><g stroke-width="1.2">${sudut}</g>
<path d="${kelopak(n * 2, 61, 53, x, y)}" stroke-width="1.1"/><circle cx="${x}" cy="${y}" r="49" stroke-width="2.2" fill="#000" fill-opacity=".16"/>
<path d="${anyam(n, l, 46, x, y)}" stroke-width="1.7"/><circle cx="${x}" cy="${y}" r="5" fill="${EMAS}"/></g>
<g fill="${EMAS}">${titik(n, 57, x, y, -Math.PI / 2 + Math.PI / n).map(([a, b]) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="1.5"/>`).join("")}</g></svg>`;
  return (_hias[fan] = `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\n/g, ""))}")`);
}
// kitab sebidang sewarna; terang-gelapnya bergantian sedikit supaya yang berdampingan tidak menyatu
const _warna = {};
export function warnaKitab(m) {
  if (_warna[m.k]) return _warna[m.k];
  const i = KITAB.filter(x => x.fan === m.fan).findIndex(x => x.k === m.k) % 3;
  return (_warna[m.k] = i ? `color-mix(in srgb,${fanById(m.fan).w} ${i === 1 ? "82%,#000" : "93%,#fff"})` : fanById(m.fan).w);
}
// judul panjang memakai huruf lebih kecil supaya tetap di dalam bingkai
const ukuran = t => { const p = Math.max(...t.split(" ").map(k => k.length)), n = t.length; return n > 26 || p > 11 ? "s" : n > 15 || p > 8 ? "m" : "l"; };
export function Sampul({ m, besar }) {
  const ar = hapusHarakat(m.ar);
  return html`<span class=${"mk-sampul" + (besar ? " besar" : "") + (m.status === "segera" ? " segera" : "")} style=${`--w:${warnaKitab(m)};--hias:${hiasan(m.fan)}`} aria-hidden="true">
    <span class=${"sp-ar " + ukuran(ar)} dir="rtl" lang="ar">${ar}</span>
    <span class="sp-kaki"><b class="sp-lat">${m.judul}</b>${m.kenal ? html`<span class="sp-kenal">${m.kenal}</span>` : null}<span class="sp-pg">${((PENGARANG[m.pg] || {}).nama || "").replace(/-/g, "\u2011")}</span><span class="sp-fan">${fanById(m.fan).j}</span></span></span>`;
}
