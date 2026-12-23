// v8.99 Kebun Ilmu: gambar kebun untuk Kuis Islami. Tiap tema = satu tanaman yang disebut dalam Al-Qur'an; satu level lulus = satu dahan tumbuh,
// satu bintang = satu buah di dahan itu. Semua gambar SVG buatan sendiri; geraknya hanya transform/opacity (CSS .kbn-*).
import { html } from "./ui.js";
import * as L from "./logic.js";

// tanaman per tema + ayat yang menyebutnya
export const TANAMAN = {
  fiqih: { n: "zaitun", qs: [95, 1], ayat: "At-Tin: 1" }, quran: { n: "kurma", qs: [19, 25], ayat: "Maryam: 25" }, tajwid: { n: "anggur", qs: [16, 11], ayat: "An-Nahl: 11" },
  adab: { n: "delima", qs: [55, 68], ayat: "Ar-Rahman: 68" }, asma: { n: "tin", qs: [95, 1], ayat: "At-Tin: 1" }, doa: { n: "bidara", qs: [56, 28], ayat: "Al-Waqi'ah: 28" },
  rukun: { n: "zaitun", qs: [24, 35], ayat: "An-Nur: 35" }, sholatku: { n: "anggur", qs: [16, 67], ayat: "An-Nahl: 67" }, adabku: { n: "delima", qs: [6, 99], ayat: "Al-An'am: 99" }, hurufku: { n: "tin", qs: [95, 1], ayat: "At-Tin: 1" }, surahku: { n: "kurma", qs: [50, 10], ayat: "Qaf: 10" },
  hitungku: { n: "delima", qs: [6, 99], ayat: "Al-An'am: 99" }, hewanku: { n: "pisang", qs: [56, 29], ayat: "Al-Waqi'ah: 29" }, warnaku: { n: "anggur", qs: [16, 67], ayat: "An-Nahl: 67" }, inggris: { n: "kurma", qs: [19, 25], ayat: "Maryam: 25" }, tahukah: { n: "zaitun", qs: [24, 35], ayat: "An-Nur: 35" },
  pergaulan: { n: "pisang", qs: [56, 29], ayat: "Al-Waqi'ah: 29" }, harian: { n: "pisang", qs: [56, 29], ayat: "Al-Waqi'ah: 29" }, bekal: { n: "bidara", qs: [56, 28], ayat: "Al-Waqi'ah: 28" },
};
const BESAR = [0, 0.66, 0.76, 0.85, 0.93, 1]; // besar pohon menurut jumlah level lulus
// letak dahan 1–5 (yang pertama di depan-tengah)
const DAHAN = [[60, 60], [35, 66], [85, 66], [43, 38], [77, 38]], BUAH = [[-10, 5], [9, 9], [2, -8]];
const RUPA = {
  zaitun: { b: "#84705A", b2: "#6B5946", d: ["#5C8C68", "#84B184", "#C6DEB2"], rx: 23, ry: 20 },
  delima: { b: "#7D5338", b2: "#64402A", d: ["#23754A", "#3F9A5F", "#86CB86"], rx: 23, ry: 22 },
  tin: { b: "#988571", b2: "#7D6B59", d: ["#2F7A45", "#549F55", "#9ACB78"], rx: 24, ry: 21 },
  bidara: { b: "#7F6242", b2: "#674E33", d: ["#5F8A2F", "#82AE45", "#BDD977"], rx: 27, ry: 17 },
};
function Buah({ n, x, y }) {
  if (n === "delima") return html`<g><circle cx=${x} cy=${y} r="5.6" fill="#D93A35" /><path d=${`M${x - 2.6} ${y + 4.6}l-.8 3.4 2-1.2 1.4 1.8 1.4-1.8 2 1.2-.8-3.4z`} fill="#B3261F" /><circle cx=${x - 1.8} cy=${y - 1.9} r="1.5" fill="#FF9C8F" /></g>`;
  if (n === "tin") return html`<g><path d=${`M${x} ${y - 7}c1.6 2.6 6 4.4 6 8.4a6 5.4 0 0 1-12 0c0-4 4.4-5.8 6-8.4z`} fill="#6D3C86" /><path d=${`M${x - 2.8} ${y + 1}q.2-2.4 2-3.8`} stroke="#B98BCB" stroke-width="1.5" fill="none" stroke-linecap="round" /></g>`;
  if (n === "bidara") return html`<g><circle cx=${x} cy=${y} r="4.7" fill="#F0B429" /><circle cx=${x - 1.4} cy=${y - 1.5} r="1.3" fill="#FFE59A" /></g>`;
  return html`<g><ellipse cx=${x} cy=${y} rx="4.3" ry="5.6" fill="#4B2F5E" /><ellipse cx=${x - 1.3} cy=${y - 1.8} rx="1.1" ry="1.7" fill="#A88BB8" /></g>`;
}
const Dahan = ({ i, isi, bt, children, buah }) => html`<g class="kbn-dahan" style=${`transform:scale(${isi})`}>${children}${[0, 1, 2].map(k => html`<g key=${k} class=${"kbn-buah" + (k < bt ? " on" : "")} style=${`--k:${k}`}>${buah(k)}</g>`)}</g>`;
function Rindang({ n, isi, bt }) {
  const r = RUPA[n], [g, m, t] = r.d;
  return html`<path d=${n === "zaitun" ? "M52 123c5-12-3-20 1-33 2-8 2-14 3-24h8c1 10-1 16 2 25 4 13-3 20 4 32z" : n === "tin" ? "M50 123c5-9 4-20 4-31l1-30h9l1 30c0 11 1 22 6 31z" : "M53 123c3-12 3-22 3-33V62h8v28c0 11 0 21 4 33z"} fill=${r.b} />
    <path d="M60 122c-1-14 1-24 0-40" stroke=${r.b2} stroke-width="2" fill="none" stroke-linecap="round" opacity=".6" />
    ${[1, 2, 3, 4].map(i => (isi[i] > 0 ? html`<path d=${`M60 ${i < 3 ? 88 : 74}Q${(60 + DAHAN[i][0]) / 2} ${i < 3 ? 80 : 58} ${DAHAN[i][0]} ${DAHAN[i][1]}`} stroke=${r.b} stroke-width="5" fill="none" stroke-linecap="round" />` : null))}
    ${[3, 4, 1, 2, 0].map(i => { const [x, y] = DAHAN[i], { rx, ry } = r; return html`<${Dahan} key=${i} i=${i} isi=${isi[i]} bt=${bt[i] || 0} buah=${k => html`<${Buah} n=${n} x=${x + BUAH[k][0]} y=${y + BUAH[k][1]} />`}>
      <path d=${`M${x - rx} ${y + 4}a${rx * 0.5} ${ry * 0.62} 0 0 1 ${rx * 0.36} ${-ry * 0.86}a${rx * 0.66} ${ry * 0.7} 0 0 1 ${rx * 1.28} 0a${rx * 0.5} ${ry * 0.62} 0 0 1 ${rx * 0.36} ${ry * 0.86}a${rx * 0.5} ${ry * 0.56} 0 0 1 ${-rx * 0.6} ${ry * 0.5}a${rx * 0.6} ${ry * 0.5} 0 0 1 ${-rx * 0.8} 0a${rx * 0.5} ${ry * 0.56} 0 0 1 ${-rx * 0.6} ${-ry * 0.5}z`} fill=${g} />
      <ellipse cx=${x - 2.5} cy=${y - 3.5} rx=${rx * 0.76} ry=${ry * 0.72} fill=${m} />
      ${(n === "tin" ? [[-9, -9], [4, -12], [12, -2]] : [[-10, -8], [-2, -13], [8, -9], [-14, 0], [13, 0]]).map(([a, b]) => n === "tin" ? html`<path d=${`M${x + a} ${y + b + 4}q-5-1-5-5 3 0 4 1-1-4 1-6 2 2 1 6 1-1 4-1 0 4-5 5z`} fill=${t} />` : html`<ellipse cx=${x + a} cy=${y + b} rx="3.4" ry="1.7" transform=${`rotate(${a * 4} ${x + a} ${y + b})`} fill=${t} />`)}</${Dahan}>`; })}`;
}
// pelepah: ujung + titik lengkung; digambar sebagai daun runcing dengan tulang tengah
const PELEPAH = [[[24, 36, 34, 18], [96, 36, 86, 18]], [[12, 62, 22, 28], [108, 62, 98, 28]], [[34, 16, 46, 18], [86, 16, 74, 18]], [[22, 82, 26, 46], [98, 82, 94, 46]], [[52, 6, 56, 22], [70, 7, 65, 22]]];
const TANDAN = [[60, 60], [48, 58], [72, 58], [53, 66], [67, 66]];
function Kurma({ isi, bt }) {
  const X = 60, Y = 46;
  return html`<path d="M52 123c4-22 5-46 5-77h7c0 31 1 55 6 77z" fill="#A57C4F" />${[54, 65, 76, 87, 98, 109].map((y, i) => html`<path d=${`M${57 - i * 0.7} ${y}q4 4 ${7 + i * 1.5} 0`} stroke="#7E5B36" stroke-width="2" fill="none" stroke-linecap="round" />`)}
    ${[4, 2, 0, 1, 3].map(i => html`<g key=${"p" + i} class="kbn-pelepah" style=${`transform:scale(${isi[i]})`}>${PELEPAH[i].map(([ex, ey, cx, cy]) => html`<path d=${`M${X} ${Y}Q${cx} ${cy - 7} ${ex} ${ey}Q${cx + (X - cx) * 0.24} ${cy + 13} ${X} ${Y}z`} fill=${i % 2 ? "#2B8352" : "#3E9E60"} /><path d=${`M${X} ${Y}Q${cx + (X - cx) * 0.1} ${cy + 1} ${ex} ${ey}`} stroke="#9AD49B" stroke-width="1.4" fill="none" stroke-linecap="round" />`)}</g>`)}
    <circle cx=${X} cy=${Y} r="6" fill="#7E5B36" />
    ${TANDAN.map(([x, y], i) => html`<${Dahan} key=${i} i=${i} isi=${isi[i]} bt=${bt[i] || 0} buah=${k => { const a = x + [-3.4, 3.4, 0][k], b = y + [2, 3, 8][k]; return html`<ellipse cx=${a} cy=${b} rx="3.1" ry="4.3" fill=${["#B4521B", "#C9691F", "#9C4315"][k]} /><ellipse cx=${a - 0.9} cy=${b - 1.3} rx=".8" ry="1.3" fill="#F5B777" />`; }}>${bt[i] ? html`<path d=${`M${X} ${Y}Q${x} ${Y + 4} ${x} ${y + 2}`} stroke="#E0A33A" stroke-width="1.8" fill="none" />` : null}</${Dahan}>`)}`;
}
const RAMBAT = [[22, 40], [41, 35], [60, 40], [79, 35], [98, 40]];
function Anggur({ isi, bt }) {
  return html`<path d="M14 123V44M106 123V44" stroke="#9A6F45" stroke-width="6" stroke-linecap="round" /><path d="M6 44H114" stroke="#B0824F" stroke-width="6" stroke-linecap="round" /><path d="M17 58 30 46M103 58 90 46" stroke="#9A6F45" stroke-width="4" stroke-linecap="round" />
    <path d="M27 123c-6-14 7-24 0-38s5-22 2-42" stroke="#6B4A2E" stroke-width="4.5" fill="none" stroke-linecap="round" /><path d="M25 96q9-1 10-9-9-1-10 9zM28 72q-9-2-9-10 9 1 9 10z" fill="#5FA04E" />
    ${RAMBAT.map(([x, y], i) => html`<${Dahan} key=${i} i=${i} isi=${isi[i]} bt=${bt[i] || 0} buah=${k => [[[-6, 21], [0, 20], [6, 21]], [[-3, 27], [3, 27], [0, 33]], [[-9, 27], [9, 27], [0, 26]]][k].map(([a, b]) => html`<circle cx=${x + a} cy=${y + b} r="3.9" fill=${["#7A3E96", "#8D4DAA", "#6A3386"][k]} /><circle cx=${x + a - 1.2} cy=${y + b - 1.3} r="1" fill="#D2A8E0" />`)}>
      <path d=${`M${x - 14} ${y + 2}q-1-11 7-12 1-8 8-7 8-1 8 7 8 1 6 12 1 8-7 8-3 5-8 3-6 2-8-3-6 0-6-8z`} fill="#3D8A47" /><path d=${`M${x - 8} ${y - 1}q1-9 8-10 7 1 8 10-3 7-8 7-6 0-8-7z`} fill="#62AC57" /><path d=${`M${x} ${y + 5}V${y - 7}M${x} ${y}l-5-4M${x} ${y}l5-4`} stroke="#B4DC8C" stroke-width="1.4" fill="none" stroke-linecap="round" /></${Dahan}>`)}`;
}
// pisang: tiap dahan = sehelai daun lebar, buahnya menggantung di tandan tengah
const DAUN_PSG = [[60, 8], [22, 24], [98, 24], [12, 54], [108, 54]], TANDAN_PSG = [[60, 62], [50, 60], [70, 60], [54, 71], [66, 71]];
function Pisang({ isi, bt }) {
  return html`<path d="M50 123c3-20 4-50 5-76h11c1 26 1 56 5 76z" fill="#9DBB62" /><path d="M57 122c1-24 2-48 3-74M65 122c0-22-1-46-2-70" stroke="#7C9A48" stroke-width="2" fill="none" />
    ${[3, 4, 0, 1, 2].map(i => { const [x, y] = DAUN_PSG[i], kx = i ? (x < 60 ? 24 : 96) : 60, dx = i ? 0 : 13; return html`<g key=${"d" + i} class="kbn-pelepah" style=${`transform:scale(${isi[i]})`}><path d=${i ? `M60 48Q${kx} ${y - 14} ${x} ${y + 4}Q${kx} ${y + 22} 60 48z` : `M60 48Q${60 - dx - 6} 26 60 ${y}Q${60 + dx + 6} 26 60 48z`} fill=${i % 2 ? "#3A9A50" : "#57B25C"} /><path d=${i ? `M60 48Q${kx} ${y + 2} ${x} ${y + 4}` : `M60 48V${y + 3}`} stroke="#BFE39A" stroke-width="1.6" fill="none" stroke-linecap="round" /></g>`; })}
    <circle cx="60" cy="48" r="6" fill="#7C9A48" />
    ${TANDAN_PSG.map(([x, y], i) => html`<${Dahan} key=${i} i=${i} isi=${isi[i]} bt=${bt[i] || 0} buah=${k => { const a = x + [-4, 4, 0][k], b = y + [0, 0, 4][k]; return html`<path d=${`M${a - 1.5} ${b - 5}q-4 6 1 11 3 1 4-1-3-5 0-10z`} fill=${["#F3C435", "#E9B21C", "#F8D65A"][k]} stroke="#B98A12" stroke-width=".7" />`; }} />`)}`;
}
const Tunas = ({ n }) => html`<g class="kbn-tunas"><path d="M60 120V101" stroke="#5F9A4B" stroke-width="3.6" stroke-linecap="round" /><path d="M60 104C48 104 43 97 43 89c10 0 17 5 17 15z" fill="#5FAE58" /><path d="M60 101c0-11 7-16 17-16 0 9-6 16-17 16z" fill="#86C96B" /></g>`;

/** bt = bintang per level [5]; isi = [indeks level, 0–1] dahan yang sedang tumbuh (saat bermain) */
export function Pohon({ t, bt, isi, kelas = "", label }) {
  const n = (TANAMAN[t] || { n: "bidara" }).n, d = [0, 1, 2, 3, 4].map(i => (bt[i] > 0 ? 1 : 0)); if (isi) d[isi[0]] = Math.max(d[isi[0]], isi[1]);
  const jml = d.reduce((a, x) => a + (x > 0 ? 1 : 0), 0), anggur = n === "anggur";
  return html`<svg class=${"kbn-pohon " + kelas} viewBox="0 0 120 130" role=${label ? "img" : null} aria-label=${label || null} aria-hidden=${label ? null : "true"}>
    <ellipse cx="60" cy="124" rx=${anggur && jml ? 56 : 14 + 22 * BESAR[jml]} ry="4.5" fill="#123B2A" opacity=".2" /><path d=${`M${anggur && jml ? 12 : 42} 125q4-8 18-8t18 8z`} fill="#8A6242" />
    ${jml ? html`<g class="kbn-tumbuh" style=${`transform:scale(${anggur ? 0.86 + 0.14 * BESAR[jml] : BESAR[jml]})`}><g class="kbn-ayun">${n === "kurma" ? html`<${Kurma} isi=${d} bt=${bt} />` : n === "pisang" ? html`<${Pisang} isi=${d} bt=${bt} />` : anggur ? html`<${Anggur} isi=${d} bt=${bt} />` : html`<${Rindang} n=${n} isi=${d} bt=${bt} />`}</g></g>` : html`<${Tunas} />`}</svg>`;
}
export const waktuLangit = () => { const j = L.sekarangWib().getHours(); return j < 5 || j >= 19 ? "malam" : j < 8 ? "pagi" : j < 16 ? "siang" : "sore"; };
const Awan = ({ k }) => html`<svg class=${"kbn-awan a" + k} viewBox="0 0 90 34" aria-hidden="true"><path d="M14 32a11 11 0 0 1 1-22 17 17 0 0 1 32-3 13 13 0 0 1 21 7 9.5 9.5 0 0 1 7 18z" fill="currentColor" /></svg>`;
/** langit + isi di atasnya; bukit digambar oleh Bukit */
export const Langit = ({ kelas = "", children }) => { const w = waktuLangit(); return html`<div class=${`kbn-langit w-${w} ${kelas}`}><span class="kbn-surya" aria-hidden="true"></span>${w === "malam" ? html`<span class="kbn-bintang" aria-hidden="true"></span>` : null}<${Awan} k=${1} /><${Awan} k=${2} />${children}</div>`; };
export const Bukit = ({ k = 1 }) => html`<svg class=${"kbn-bukit b" + k} viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d=${k === 1 ? "M0 34C70 4 130 6 200 24s130 20 200-6V60H0z" : "M0 14C60 34 130 36 200 18S330 0 400 26V60H0z"} /></svg>`;
export const Daun = () => html`<span class="kbn-daun" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => html`<i style=${`--a:${i * 45 + 12}deg;--j:${34 + (i % 3) * 13}px;--n:${i % 4}`}></i>`)}</span>`;
export const Tetes = ({ s = 20 }) => html`<svg class="kbn-ttk" width=${s} height=${s * 1.2} viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1.5C13 7 18 10.6 18 15.6a8 7.4 0 0 1-16 0C2 10.6 7 7 10 1.5z" /></svg>`;

// v9.2 lebah kebun (An-Nahl: 68–69), tanpa wajah. mood: "" melayang, "ok" berputar gembira, "no" merunduk
export const Lebah = ({ mood = "", kelas = "", s = 34 }) => html`<span class=${`lbk ${mood} ${kelas}`} aria-hidden="true"><svg width=${s} height=${s} viewBox="0 0 40 40"><g class="lbk-sy"><path d="M20 18C13 15 9 5 15 4s8 7 5 14z" fill="#E8F5FF" stroke="#9CC4DC" stroke-width="1.2" /><path d="M22 18c0-8 6-15 11-12s-2 11-11 12z" fill="#E8F5FF" stroke="#9CC4DC" stroke-width="1.2" /></g><ellipse cx="20" cy="25" rx="13" ry="8.6" fill="#F6B92C" /><path d="M15 17.400c-2 4-2 11 0 15.200h4.600c-1.8-4-1.8-12 0-16.200zM24 16.900c-1.8 4-1.8 12 0 16.200l4.4-1.800c-1.6-4-1.6-8.6 0-12.600z" fill="#4A3110" /><path d="M7.4 23 3.5 25l3.9 2z" fill="#4A3110" /><path d="M32 20q1-6 5-6M32.6 22q3-4 6-3" stroke="#4A3110" stroke-width="1.7" fill="none" stroke-linecap="round" /></svg></span>`;
export const Kupu = ({ k = 1 }) => html`<span class=${"kpk k" + k} aria-hidden="true"><svg width="22" height="20" viewBox="0 0 22 20"><g class="kpk-sy"><path d="M11 10C8 2 1 1 1 6s5 6 10 4zM11 10c-6-1-8 2-6 6s6 0 6-6z" /><path d="M11 10c3-8 10-9 10-4s-5 6-10 4zM11 10c6-1 8 2 6 6s-6 0-6-6z" /></g><path d="M11 5v11" stroke="#3A2A1C" stroke-width="1.8" stroke-linecap="round" /></svg></span>`;
/** kelopak bunga berguguran sekali di seluruh layar (hasil 3 bintang) */
export const Kelopak = () => html`<div class="klp" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => html`<i style=${`left:${(i * 37 + 5) % 100}%;--d:${((i * 53) % 90) / 100}s;--l:${2.4 + ((i * 29) % 14) / 10}s;--g:${((i * 41) % 120) - 60}px;--p:${(i * 67) % 360}deg`}></i>`)}</div>`;
