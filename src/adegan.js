// v10.4 Gambar adegan untuk Petualangan dan Cerita Pilihan di Games Islami: tempat dan tokoh 3D, seluruhnya buatan sendiri.
// Kanvas 360 × 210, lantai y = 190. Isi: ["o", siapa, x, {pose, balik, s}], ["g", nama gambar, x, y, ukuran], ["meja", x], ["paku", x].
import { html } from "./ui.js";
import { alamatGambar, usePaketGambar } from "./kuis_rupa.js";

const KULIT = "#D09A72", KULIT2 = "#BC855E";
const garis = (d, w, c) => html`<path d=${d} stroke=${c} stroke-width=${w} fill="none" stroke-linecap="round" stroke-linejoin="round" />`;
// v12.2 tokoh dan tempat = gambar 3D buatan sendiri (tools/adegan, dirender ke aset_adegan/). Skala: 74 satuan kanvas = 1 meter, kaki di y.
export const alamatAdegan = n => `adegan/${n}.webp?v=${__ADEGANV__}`;
const M = 360 / 4.865, LB = 1.7 * M, TG = 2 * M, DS = 0.12 * M;
// pose yang ada tiap tokoh; yang tidak ada diganti yang paling dekat
const POSE = ["diam", "sapa", "duduk", "tunjuk", "ulur", "senang", "jalan", "marah", "doa", "sedih", "kaget"], SIAPA = ["adik", "teman", "santri", "musyrif", "guru", "ayah", "kakek", "kakak", "ibu", "putri", "ustadzah", "nenek"];
// saat berbicara tangannya ikut bergerak: gambar kedua yang bergantian muncul
const LAWAN = { diam: "ulur", sapa: "diam", ulur: "diam", tunjuk: "diam", senang: "sapa", kaget: "ulur" };
// v18.6 wajah yang hidup: selembar gambar berisi empat potongan (mulut a, o, tertutup, mata terpejam) digeser di atas wajah; letaknya dari __MUKA__ (build.py)
const LETAK = __MUKA__;
function Muka({ n, ps, bicara, jeda }) {
  const q = (LETAK[n] || {})[ps]; if (!q) return null; const w = q[2] * LB, h = q[3] * TG, kotak = { x: -LB / 2 + q[0] * LB, y: DS - TG + q[1] * TG, width: w, height: h, viewBox: "0 0 1 1", preserveAspectRatio: "none" }, gb = kls => html`<svg ...${kotak} class=${kls} style=${`--d:${-((Math.abs(jeda) * 37) % 41) / 10}s`}><image href=${alamatAdegan(`${n}_${ps}_m`)} x=${kls === "ad-kedip" ? -3 : 0} width="4" height="1" preserveAspectRatio="none" /></svg>`;
  return html`${bicara ? gb("ad-mulut") : null}${gb("ad-kedip")}`;
}
function Orang({ k, x, pose = "diam", balik, s = 1, y = 190, aktif }) {
  const n = SIAPA.includes(k) ? k : "adik", p = POSE.includes(pose) ? pose : "diam", l = aktif ? LAWAN[p] : null;
  const gbr = (ps, kls) => html`<g key=${ps} class=${kls}><image href=${alamatAdegan(`${n}_${ps}`)} x=${-LB / 2} y=${DS - TG} width=${LB} height=${TG} /><${Muka} n=${n} ps=${ps} bicara=${aktif} jeda=${x} /></g>`;
  return html`<g transform=${`translate(${x} ${y}) scale(${(balik ? -1 : 1) * s} ${s})`}><g class=${aktif ? "ad-aktif" : "ad-napas"}>${gbr(p, l ? "ad-p1" : null)}${l ? gbr(l, "ad-p2") : null}</g></g>`;
}
// ---------- tempat ----------
const TEMPAT = ["asrama", "asramaMalam", "halaqah", "jalan", "sekolah", "masjid", "malam", "kamar", "dapur", "makan", "pasar", "wudhu", "makkah", "gua", "padang", "madinah"];
const kali = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// yang hidup di atas tempatnya: air keran, bintang berkelip, burung lewat, debu cahaya
const Burung = () => html`<g class="ad-burung">${[[0, 0], [16, 9], [30, -4]].map(([x, y], i) => html`<path key=${i} class="sy" style=${`--i:${i}`} d=${`M${x} ${y}q4 -5 7 0q3 -5 7 0`} fill="none" stroke="#33465A" stroke-width="1.600" stroke-linecap="round" />`)}</g>`;
const Debu = ({ w = "#FFF6D0" }) => html`<g>${kali(9, i => html`<circle key=${i} class="ad-debu" style=${`--i:${i}`} cx=${(i * 71) % 340 + 10} cy=${60 + (i * 37) % 100} r=${0.9 + i % 3 * 0.5} fill=${w} />`)}</g>`;
const HIDUP = {
  jalan: Burung, padang: Burung, makkah: Burung, madinah: Burung, pasar: Burung, halaqah: Debu, masjid: Debu, kamar: Debu, asrama: Debu, sekolah: Debu,
  malam: () => html`<${Debu} w="#CFFF9A" />`, gua: () => html`<${Debu} w="#FFE2A8" />`,
  wudhu: () => html`${[57, 139, 221, 304].map((x, i) => html`<path key=${x} class="ad-air" style=${`--i:${i}`} d=${`M${x} 112v42`} stroke="#7FD3F7" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="9 5" />`)}`,
};
export const Meja = ({ x }) => html`<g transform=${`translate(${x} 190)`}><path d="M-46 -28L-52 0M46 -28L52 0" stroke="#7A4A26" stroke-width="7" stroke-linecap="round" /><rect x="-62" y="-37" width="124" height="11" rx="5" fill="#A8663A" /><ellipse cx="-28" cy="-39" rx="19" ry="5" fill="#fff" /><ellipse cx="-28" cy="-42" rx="13" ry="6" fill="#D9A45B" /><ellipse cx="26" cy="-39" rx="21" ry="5" fill="#fff" /><path d="M10 -41Q26 -60 42 -41z" fill="#B86A32" /><circle cx="24" cy="-49" r="3" fill="#5BA84C" /></g>`;
const Paku = ({ x }) => html`<g transform=${`translate(${x} 190)`}><path d="M-34 0L30 -6L34 4L-30 9z" fill="#B57740" /><path d="M-14 -2V-20M6 -4V-22M22 -5V-20" stroke="#5E6B73" stroke-width="3.500" stroke-linecap="round" /></g>`;
/** satu adegan utuh; ket = keterangan untuk pembaca layar */
const Uang = ({ x }) => html`<g transform=${`translate(${x} 186) rotate(-8)`}><rect x="-22" y="-11" width="44" height="22" rx="3" fill="#4F8FCB" stroke="#2E5E8C" stroke-width="1.500" /><circle cx="0" cy="0" r="6.500" fill="#BFD9EE" /><text x="-17" y="-2" font-size="7" font-weight="800" fill="#fff">50</text></g>`;
/** v11.2 adegan foto pondok sendiri (aset_tamu): bergerak pelan seperti kamera, keterangan tempat di sudut */
export const FotoAdegan = ({ g, kelas = "" }) => html`<div class=${"ad ad-foto " + kelas} role="img" aria-label=${g.ket || "Foto pondok"}><img src=${`tamu/${g.foto}.webp`} alt="" draggable=${false} />${g.ket ? html`<span class="ad-tempat">${g.ket}</span>` : null}</div>`;
export function Adegan({ g, ket = "", kelas = "", aktif = "" }) {
  if (g.foto) return html`<${FotoAdegan} g=${g} kelas=${kelas} />`;
  usePaketGambar(); const t = g.l === "asrama" && g.malam ? "asramaMalam" : TEMPAT.includes(g.l) ? g.l : "jalan", Hidup = HIDUP[t];
  return html`<svg class=${"ad " + kelas} viewBox="0 0 360 210" role=${ket ? "img" : null} aria-label=${ket || null} aria-hidden=${ket ? null : "true"} preserveAspectRatio="xMidYMax slice"><rect width="360" height="210" fill=${/alam|gua/.test(t) ? "#22335C" : "#CFE6EC"} /><image key=${t} class="ad-lt" href=${alamatAdegan(t)} width="360" height="210" />${Hidup ? html`<${Hidup} />` : null}
    ${(g.i || []).map((x, i) => (x[0] === "o" ? html`<${Orang} key=${i} k=${x[1]} x=${x[2]} ...${x[3] || {}} aktif=${aktif === x[1]} />` : x[0] === "g" ? (alamatGambar(x[1]) ? html`<image key=${i} href=${alamatGambar(x[1])} x=${x[2]} y=${x[3]} width=${x[4]} height=${x[4]} />` : null) : x[0] === "meja" ? html`<${Meja} key=${i} x=${x[1]} />` : x[0] === "uang" ? html`<${Uang} key=${i} x=${x[1]} />` : html`<${Paku} key=${i} x=${x[1]} />`))}</svg>`;
}
// ---------- simulasi wudhu: anak tampak depan, bagian tubuh diketuk ----------
export const URUT_WUDHU = [["telapak", "kedua telapak tangan", 0], ["mulut", "mulut dan hidung", 0], ["wajah", "seluruh wajah", 1], ["tkanan", "tangan kanan sampai siku", 1], ["tkiri", "tangan kiri sampai siku", 1], ["kepala", "sebagian kepala", 1], ["telinga", "kedua telinga", 0], ["kkanan", "kaki kanan sampai mata kaki", 1], ["kkiri", "kaki kiri sampai mata kaki", 1]];
// daerah ketuk tiap bagian: [cx, cy, rx, ry, putaran]
const DAERAH = { kepala: [[150, 40, 34, 15]], telinga: [[108, 78, 11, 15], [192, 78, 11, 15]], wajah: [[150, 78, 36, 30]], mulut: [[150, 93, 19, 11]], tkanan: [[89, 170, 15, 30, 24]], tkiri: [[211, 170, 15, 30, -24]], telapak: [[76, 210, 17, 17], [224, 210, 17, 17]], kkanan: [[122, 290, 21, 17]], kkiri: [[178, 290, 21, 17]] };
export function TubuhWudhu({ kini, kena, sudah = [], onKetuk }) {
  const basah = id => sudah.includes(id) || kena === id;
  return html`<svg class="ad-tubuh" viewBox="0 0 300 312" role="group" aria-label="Anak yang sedang berwudhu">
    <ellipse cx="150" cy="300" rx="84" ry="9" fill="rgba(20,30,40,.14)" />
    ${garis("M124 224V280", 27, "#2F4858")}${garis("M176 224V280", 27, "#2F4858")}${garis("M124 264V286", 19, KULIT)}${garis("M176 264V286", 19, KULIT)}<ellipse cx="120" cy="293" rx="20" ry="9" fill=${KULIT} /><ellipse cx="180" cy="293" rx="20" ry="9" fill=${KULIT} />
    ${garis("M108 136L88 168L77 204", 22, KULIT)}${garis("M192 136L212 168L223 204", 22, KULIT)}<circle cx="76" cy="210" r="14" fill=${KULIT} /><circle cx="224" cy="210" r="14" fill=${KULIT} />
    <path d="M108 122Q150 104 192 122L200 236Q150 246 100 236z" fill="#2E9C8A" />${garis("M110 134L99 152", 27, "#2E9C8A")}${garis("M190 134L201 152", 27, "#2E9C8A")}${garis("M150 116V164", 3, "rgba(0,0,0,.18)")}<rect x="138" y="104" width="24" height="16" rx="8" fill=${KULIT2} />
    <circle cx="109" cy="78" r="9" fill=${KULIT2} /><circle cx="191" cy="78" r="9" fill=${KULIT2} /><circle cx="150" cy="74" r="41" fill=${KULIT} /><path d="M109 66Q108 32 150 31T191 66Q182 50 150 49T109 66z" fill="#2A211C" />
    <text x="54" y="146" class="ad-kk">Kanan</text><text x="246" y="146" class="ad-kk">Kiri</text>
    ${Object.entries(DAERAH).map(([id, l]) => html`<g key=${id} role="button" tabindex="0" aria-label=${(URUT_WUDHU.find(x => x[0] === id) || [])[1]} class=${"ad-dr" + (basah(id) ? " basah" : "") + (kini === id ? " kini" : "")} onClick=${() => onKetuk(id)} onKeyDown=${e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onKetuk(id); } }}>${l.map(([x, y, rx, ry, pt = 0], i) => html`<g key=${i}><ellipse class="r" cx=${x} cy=${y} rx=${rx} ry=${ry} transform=${`rotate(${pt} ${x} ${y})`} />${basah(id) ? html`<path class="t" d=${`M${x + rx * 0.5} ${y - 8}c4 5 6 7.500 6 10.500a6 6 0 0 1-12 0c0-3 2-5.500 6-10.500z`} />` : null}</g>`)}</g>`)}
  </svg>`;
}
// ---------- tujuh anggota sujud, dilihat dari atas ----------
export const TITIK_SUJUD = { dahi: ["Dahi", 150, 62], tka: ["Telapak tangan kanan", 214, 82], tki: ["Telapak tangan kiri", 86, 82], lka: ["Lutut kanan", 182, 176], lki: ["Lutut kiri", 118, 176], kka: ["Jari kaki kanan", 176, 250], kki: ["Jari kaki kiri", 124, 250] };
const LAIN_SUJUD = { ska: ["Siku kanan", 230, 132], ski: ["Siku kiri", 70, 132], prt: ["Perut", 150, 142] };
export function TubuhSujud({ dapat, salah, onKetuk }) {
  const titik = (id, [n, x, y], ok) => html`<g key=${id} role="button" tabindex="0" aria-label=${n} class=${"ad-sj" + (dapat.includes(id) ? " ok" : "") + (salah === id ? " no" : "")} onClick=${() => onKetuk(id, ok, n)} onKeyDown=${e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onKetuk(id, ok, n); } }}><circle cx=${x} cy=${y} r="24" fill="transparent" /><circle class="b" cx=${x} cy=${y} r="14" />${dapat.includes(id) ? garis(`M${x - 6} ${y}l4.500 5 8-9`, 3.500, "#fff") : null}</g>`;
  return html`<svg class="ad-tubuh sj" viewBox="0 0 300 290" role="group" aria-label="Orang sujud dilihat dari atas"><rect x="52" y="8" width="196" height="276" rx="14" fill="#A93A42" /><rect x="62" y="18" width="176" height="256" rx="9" fill="none" stroke="#E9B75B" stroke-width="3" /><path d="M92 66Q96 32 150 26Q204 32 208 66" fill="none" stroke="#E9B75B" stroke-width="3" />
    ${garis("M124 178V244", 25, "#4B6B80")}${garis("M176 178V244", 25, "#4B6B80")}<ellipse cx="124" cy="251" rx="13" ry="16" fill=${KULIT} /><ellipse cx="176" cy="251" rx="13" ry="16" fill=${KULIT} />
    ${garis("M118 108L74 132L86 88", 20, "#DDEBE6")}${garis("M182 108L226 132L214 88", 20, "#DDEBE6")}<circle cx="86" cy="82" r="14" fill=${KULIT} /><circle cx="214" cy="82" r="14" fill=${KULIT} />
    <path d="M112 100Q150 78 188 100L194 200Q150 222 106 200z" fill="#F4F8F6" /><circle cx="150" cy="70" r="25" fill=${KULIT} /><path d="M125 74a25 25 0 0 1 50 0Q150 88 125 74z" fill="#1F2933" />
    ${Object.entries(TITIK_SUJUD).map(([k, v]) => titik(k, v, true))}${Object.entries(LAIN_SUJUD).map(([k, v]) => titik(k, v, false))}</svg>`;
}
/** kamera adegan: sesekali mendekat ke yang sedang berbicara supaya gambarnya tidak diam. ke = urutan kalimat pada gambar yang sama */
export function kamera(g, siapa, ke) {
  const o = ((g && g.i) || []).filter(x => x[0] === "o"), t = o.find(x => x[1] === siapa);
  if (!(ke > 0) || (g && g.foto)) return "";
  if (!t || ke % 3 === 2) return `scale:1.14;transform-origin:${ke % 2 ? 40 : 60}% 80%`;
  const s = (t[3] && t[3].pose) === "duduk" ? 1.62 : 1.48;
  return `scale:${s};transform-origin:${Math.round(Math.max(0, Math.min(1, (t[2] / 360 - 0.5 / s) / (1 - 1 / s))) * 100)}% 88%`;
}
