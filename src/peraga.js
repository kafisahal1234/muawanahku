// Peraga praktik: gambar gerakan buatan sendiri (tanpa wajah). Tampak samping untuk sholat, tampak depan untuk wudhu dan tayammum.
import { html } from "./ui.js";
import { useState, useEffect, useRef } from "preact/hooks";
import { tenang } from "./kuis_dasar.js";

// sendi: kepala, bahu, pinggul, lutut, mata kaki, ujung kaki, siku, tangan (kanvas 200 × 200, lantai y = 186, menghadap kanan)
const P = (k, b, p, l, m, u, s, t) => [...k, ...b, ...p, ...l, ...m, ...u, ...s, ...t];
export const POSE = {
  berdiri: P([100, 34], [99, 60], [99, 112], [100, 148], [99, 180], [114, 183], [95, 89], [111, 94]),
  takbir: P([100, 34], [99, 60], [99, 112], [100, 148], [99, 180], [114, 183], [118, 79], [119, 52]),
  ruku: P([162, 92], [139, 100], [85, 106], [91, 144], [94, 180], [110, 183], [116, 122], [96, 143]),
  itidal: P([100, 34], [99, 60], [99, 112], [100, 148], [99, 180], [114, 183], [101, 89], [103, 116]),
  sujud: P([160, 170], [134, 154], [83, 137], [99, 178], [66, 179], [56, 183], [128, 170], [146, 182]),
  duduk: P([99, 86], [96, 109], [91, 158], [131, 175], [86, 179], [71, 183], [105, 138], [126, 163]),
};
// gerak halus dari satu pose ke pose berikutnya
function usePose(nama) {
  const [p, setP] = useState(POSE[nama]), kini = useRef(POSE[nama]);
  useEffect(() => {
    const dari = kini.current, ke = POSE[nama];
    if (tenang()) { kini.current = ke; setP(ke); return; }
    let id, awal = 0;
    const jalan = t => { if (!awal) awal = t; const x = Math.min(1, (t - awal) / 750), e = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; kini.current = dari.map((v, i) => v + (ke[i] - v) * e); setP(kini.current); if (x < 1) id = requestAnimationFrame(jalan); };
    id = requestAnimationFrame(jalan);
    return () => cancelAnimationFrame(id);
  }, [nama]);
  return p;
}
const garis = (d, w, c) => html`<path d=${d} stroke=${c} stroke-width=${w} fill="none" stroke-linecap="round" stroke-linejoin="round" />`;
export function PeragaSholat({ pose = "berdiri", label }) {
  const [kx, ky, bx, by, px, py, lx, ly, mx, my, ux, uy, sx, sy, tx, ty] = usePose(pose);
  return html`<svg class="pg" viewBox="0 0 200 200" role="img" aria-label=${label || "Gerakan " + pose}>
    <rect x="30" y="186" width="140" height="9" rx="4.500" fill="#B8323A" /><rect x="40" y="188.500" width="120" height="3" rx="1.500" fill="#F3BE52" />
    ${garis(`M${px} ${py}L${lx} ${ly}L${mx} ${my}`, 19, "#2F4858")}${garis(`M${mx} ${my}L${ux} ${uy}`, 9, "#C68A62")}
    ${garis(`M${bx} ${by}L${px} ${py}`, 29, "#EDF4F2")}
    <circle cx=${kx} cy=${ky} r="14" fill="#C68A62" />${garis(`M${kx - 13} ${ky - 6}Q${kx} ${ky - 25} ${kx + 13} ${ky - 6}`, 6, "#17222D")}
    ${garis(`M${bx} ${by}L${sx} ${sy}L${tx} ${ty}`, 12, "#BFDCD5")}<circle cx=${tx} cy=${ty} r="6.500" fill="#C68A62" />
  </svg>`;
}
// tampak depan: bagian yang sedang dikerjakan disorot
const TANGAN = { diam: [[66, 116], [62, 146], [134, 116], [138, 146]], wajah: [[58, 108], [84, 66], [142, 108], [116, 66]], siku: [[68, 108], [104, 122], [132, 108], [106, 138]], kepala: [[56, 74], [86, 27], [144, 74], [114, 27]], niat: [[68, 116], [97, 104], [132, 116], [138, 146]], tepuk: [[60, 118], [78, 150], [140, 118], [122, 150]] };
export function PeragaDepan({ sorot = "", debu, label }) {
  const gaya = sorot === "tepuk" || sorot === "niat" || sorot === "wajah" || sorot === "kepala" || sorot === "siku" ? sorot : "diam", [ls, lt, rs, rt] = TANGAN[gaya], warna = debu ? "#D9A45B" : "#35B4F0";
  const tetes = l => l.map(([x, y], i) => (debu ? html`<circle class="pg-tt" style=${`--i:${i}`} cx=${x} cy=${y} r="3.200" fill=${warna} />` : html`<path class="pg-tt" style=${`--i:${i}`} d=${`M${x} ${y - 6}c3 4 4.500 5.500 4.500 7.500a4.500 4.500 0 0 1-9 0c0-2 1.500-3.500 4.500-7.500z`} fill=${warna} />`));
  return html`<svg class="pg" viewBox="0 0 200 200" role="img" aria-label=${label || "Peraga bersuci"}>
    ${garis("M88 138L84 182", 20, "#2F4858")}${garis("M112 138L116 182", 20, "#2F4858")}${garis("M84 184L72 187", 10, "#C68A62")}${garis("M116 184L128 187", 10, "#C68A62")}
    <path d="M72 74q28-12 56 0l-6 72H78z" fill="#EDF4F2" stroke="#EDF4F2" stroke-width="8" stroke-linejoin="round" />
    <circle cx="100" cy="44" r="19" fill="#C68A62" />${garis("M82 34Q100 10 118 34", 8, "#17222D")}
    ${sorot === "wajah" || sorot === "semua" ? html`<circle class="pg-nyala" cx="100" cy="46" r="22" />` : null}
    ${sorot === "kepala" || sorot === "semua" ? html`<ellipse class="pg-nyala" cx="100" cy="27" rx="21" ry="12" />` : null}
    ${sorot === "kaki" || sorot === "semua" ? html`<g><ellipse class="pg-nyala" cx="79" cy="184" rx="17" ry="11" /><ellipse class="pg-nyala" cx="121" cy="184" rx="17" ry="11" /></g>` : null}
    ${sorot === "niat" ? html`<circle class="pg-nyala" cx="94" cy="100" r="15" />` : null}
    ${garis(`M74 78L${ls[0]} ${ls[1]}L${lt[0]} ${lt[1]}`, 13, "#BFDCD5")}${garis(`M126 78L${rs[0]} ${rs[1]}L${rt[0]} ${rt[1]}`, 13, "#BFDCD5")}
    <circle cx=${lt[0]} cy=${lt[1]} r="7" fill="#C68A62" /><circle cx=${rt[0]} cy=${rt[1]} r="7" fill="#C68A62" />
    ${sorot === "siku" || sorot === "semua" ? html`<g><ellipse class="pg-nyala" cx=${(ls[0] + lt[0]) / 2} cy=${(ls[1] + lt[1]) / 2} rx="25" ry="13" transform=${`rotate(${Math.atan2(lt[1] - ls[1], lt[0] - ls[0]) * 57.3} ${(ls[0] + lt[0]) / 2} ${(ls[1] + lt[1]) / 2})`} /></g>` : null}
    ${sorot === "wajah" ? tetes([[70, 46], [130, 46], [100, 82]]) : sorot === "siku" ? tetes([[58, 126], [144, 128], [100, 156]]) : sorot === "kepala" ? tetes([[68, 22], [132, 22]]) : sorot === "kaki" ? tetes([[58, 172], [142, 172], [100, 178]]) : sorot === "tepuk" ? tetes([[66, 164], [134, 164], [100, 170], [82, 172], [118, 172]]) : null}
    ${sorot === "tepuk" ? html`<rect x="46" y="176" width="108" height="10" rx="5" fill="#D9A45B" />` : null}
  </svg>`;
}
