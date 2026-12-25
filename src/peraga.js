// Peraga praktik ibadah: gambar 3D buatan sendiri (tools/adegan/orang.py, PERAGA). Tampak samping untuk sholat, tampak depan untuk wudhu dan tayammum.
// v18.6 menggantikan gambar garis tanpa wajah; tiap gerakan berganti dengan pudar halus.
import { html } from "./ui.js";
import { useState, useEffect } from "preact/hooks";
import { alamatAdegan } from "./adegan.js";

const SHOLAT = ["berdiri", "takbir", "ruku", "itidal", "sujud", "duduk"], SUCI = ["diam", "niat", "wajah", "siku", "kepala", "kaki", "tepuk"];
/** gambar lama tetap di bawah sampai gambar baru muncul, supaya tidak berkedip */
function Gerak({ n }) {
  const [l, setL] = useState([n]);
  useEffect(() => { if (l[l.length - 1] === n) return; setL([l[l.length - 1], n]); const t = setTimeout(() => setL([n]), 420); return () => clearTimeout(t); }, [n]);
  return l.map((x, i) => html`<image key=${x} class=${l.length > 1 ? (i ? "pg-baru" : "pg-lama") : ""} href=${alamatAdegan("peraga_" + x)} x="0" y="0" width="170" height="200" />`);
}
const Bingkai = ({ kotak, label, children }) => html`<svg class="pg" viewBox=${kotak} role="img" aria-label=${label} preserveAspectRatio="xMidYMax meet">${children}</svg>`;
export function PeragaSholat({ pose = "berdiri", label }) {
  const p = SHOLAT.includes(pose) ? pose : "berdiri";
  return html`<${Bingkai} kotak="4 12 166 186" label=${label || "Gerakan " + p}><path d="M22 194L34 182H146L166 194z" fill="#B8323A" /><path d="M36 191L42 185H138L149 191z" fill="none" stroke="#F3BE52" stroke-width="1.600" /><${Gerak} n=${p} /></${Bingkai}>`;
}
// titik basuhan tiap langkah (kanvas 170 × 200)
const TETES = { wajah: [[60, 62], [110, 60], [85, 90]], siku: [[56, 108], [114, 108], [85, 118]], kepala: [[62, 36], [108, 36], [85, 30]], kaki: [[60, 180], [110, 180], [85, 184]], tepuk: [[64, 184], [106, 184], [85, 188], [74, 180], [97, 180]] };
export function PeragaDepan({ sorot = "", debu, label }) {
  const p = SUCI.includes(sorot) ? sorot : "diam", w = debu ? "#D9A45B" : "#35B4F0", t = sorot === "semua" ? [...TETES.wajah, ...TETES.siku, ...TETES.kaki] : TETES[p] || [];
  return html`<${Bingkai} kotak="10 14 150 184" label=${label || "Peraga bersuci"}><${Gerak} n=${p} />
    ${t.map(([x, y], i) => (debu ? html`<circle key=${p + i} class="pg-tt" style=${`--i:${i}`} cx=${x} cy=${y} r="3" fill=${w} />` : html`<path key=${p + i} class="pg-tt" style=${`--i:${i}`} d=${`M${x} ${y - 6}c3 4 4.500 5.500 4.500 7.500a4.500 4.500 0 0 1-9 0c0-2 1.500-3.500 4.500-7.500z`} fill=${w} stroke="#fff" stroke-width=".8" />`))}</${Bingkai}>`;
}
