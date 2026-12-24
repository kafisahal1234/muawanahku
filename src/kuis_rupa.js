// v9.50 Gambar di dalam kuis: gambar benda dan hewan (paket "kuis"), warna, dan bangun. Dipakai soal berhias gambar dan Main bergambar.
import { useState, useEffect } from "preact/hooks";
import { html, useSinyal } from "./ui.js";
import { paket, muatPaket } from "./paket.js";
import { useHarian } from "./hariini.js";

const gambar = n => { const P = paket("kuis"); return P && P.gambar[n]; };
/** alamat gambar untuk dipakai di dalam SVG lain */
export const alamatGambar = n => (gambar(n) ? "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${gambar(n)}</svg>`) : "");
export const Gb = ({ n, alt = "", kelas = "" }) => (gambar(n) ? html`<img class=${"qb-g " + kelas} alt=${alt} draggable=${false} src=${alamatGambar(n)} />` : null);

/** data harian + soal dan gambar kuis; H kosong sampai keduanya siap */
export function useKuis() {
  const { H, err } = useHarian(), [P, setP] = useState(() => paket("kuis")), [e2, setE2] = useState(""), sinyal = useSinyal();
  useEffect(() => { if (P) return; let hidup = true; setE2(""); muatPaket("kuis").then(v => hidup && setP(v)).catch(e => hidup && setE2(e.message || "Belum bisa dimuat.")); return () => { hidup = false; }; }, [sinyal]);
  if (H && P && !H.kuis) Object.assign(H, P);
  return { H: H && P ? H : null, err: err || e2 };
}

/** memuat gambar saja (hiasan Beranda kuis), lalu menggambar ulang */
export function usePaketGambar() { const [, u] = useState(0); useEffect(() => { if (paket("kuis")) return; let hidup = true; muatPaket("kuis").then(() => hidup && u(1)).catch(() => { }); return () => { hidup = false; }; }, []); }

export const WARNA = { merah: "#E5342B", kuning: "#F8C81C", biru: "#2467D8", hijau: "#2E9E46", jingga: "#F5841F", ungu: "#7E3FB5", "merah muda": "#F48FB8", cokelat: "#7A4B2A", hitam: "#1E1E1E", putih: "#FFFFFF", "abu-abu": "#9AA0A6" };
const segi = (n, r = 46, p = -90) => Array.from({ length: n }, (_, i) => { const a = (p + i * 360 / n) * Math.PI / 180; return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
const bintang = Array.from({ length: 10 }, (_, i) => { const a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 20 : 47; return `${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
const BANGUN = {
  lingkaran: html`<circle cx="50" cy="50" r="44" />`, segitiga: html`<polygon points="50,7 95,90 5,90" />`, persegi: html`<rect x="9" y="9" width="82" height="82" />`, "persegi panjang": html`<rect x="3" y="24" width="94" height="52" />`,
  oval: html`<ellipse cx="50" cy="50" rx="47" ry="30" />`, bintang: html`<polygon points=${bintang} />`, "belah ketupat": html`<polygon points="50,3 88,50 50,97 12,50" />`, "segi lima": html`<polygon points=${segi(5)} />`, "segi enam": html`<polygon points=${segi(6, 46, 0)} />`,
  hati: html`<path d="M50 91C18 66 5 50 5 32 5 18 16 8 28 8c10 0 18 6 22 14C54 14 62 8 72 8c12 0 23 10 23 24 0 18-13 34-45 59z" />`, tetes: html`<path d="M50 4c18 24 32 40 32 59a32 32 0 0 1-64 0C18 44 32 28 50 4z" />`,
};
/** satu bangun berwarna */
export const Bangun = ({ b = "lingkaran", w = "biru", s, kelas = "" }) => html`<svg class=${"rp-b " + kelas} viewBox="-3 -3 106 106" width=${s} height=${s} aria-hidden="true" fill=${WARNA[w] || w} stroke=${w === "putih" ? "#B9C2CA" : "none"} stroke-width="3" stroke-linejoin="round">${BANGUN[b]}</svg>`;
/** isi gambar sebuah pilihan atau soal: {gb: nama} | {bg: [bangun, warna]} | {hit: [nama, jumlah]} */
export const Rupa = ({ o }) => (o.gb ? html`<${Gb} n=${o.gb} />` : o.bg ? html`<${Bangun} b=${o.bg[0]} w=${o.bg[1]} />` : o.hit ? html`<span class="rp-hit" data-n=${o.hit[1]}>${Array.from({ length: o.hit[1] }, (_, i) => html`<${Gb} key=${i} n=${o.hit[0]} />`)}</span>`
  : o.campur ? html`<span class="rp-camp"><${Bangun} b="tetes" w=${o.campur[0]} /><b>+</b><${Bangun} b="tetes" w=${o.campur[1]} /><b>=</b><i>?</i></span>` : o.pola ? html`<span class="rp-pola">${o.pola.map((x, i) => html`<${Bangun} key=${i} b=${x[0]} w=${x[1]} />`)}<i>?</i></span>` : null);
export const adaRupa = o => !!(o.gb || o.bg || o.hit || o.campur || o.pola);
