// v18.5 Beranda Games Islami yang lega (permintaan pengguna 25 Des 2026: "jangan berjubel menumpuk"): pilihan mode, satu ajakan, lalu lima pintu. Isi tiap pintu ada di gi_ruang.js.
// Mode dipilih lewat gambar saat pertama kali, tanpa penjelasan umur.
import { useEffect } from "preact/hooks";
import { html, nav } from "./ui.js";
import { segarkanTampilan } from "./store.js";
import { bunyi, bicara } from "./kuis_suara.js";
import { usePaketGambar, Gb } from "./kuis_rupa.js";
import { GambarGol } from "./kuis_papan.js";
import { GOL, idGol, setGol, sudahPilih } from "./kuis_gol.js";
import { bintangGi, bukaGi, GambarGi } from "./gi_main.js";

const pilihMode = g => { setGol(g.id); bunyi("pilih"); bicara(g.n + "."); window.scrollTo(0, 0); segarkanTampilan(); };
/** pilihan mode: satu baris tipis di atas Beranda dan rak kuis */
export const ModePilih = () => { const kini = sudahPilih() ? idGol() : ""; return html`<div class="gi-mode" role="group" aria-label="Pilih mode">${GOL.map(g => html`<button type="button" key=${g.id} class=${kini === g.id ? "on" : ""} style=${`--wm:${g.w}`} aria-pressed=${kini === g.id} onClick=${() => { if (kini !== g.id) pilihMode(g); }}>${g.n}</button>`)}</div>`; };
/** pertama kali dibuka: tiga gambar besar */
export function PilihAwal() {
  useEffect(() => { const w = setTimeout(() => bicara("Siapa yang mau main hari ini?"), 700); return () => clearTimeout(w); }, []);
  return html`<div class="gi-awal"><h1>Siapa yang mau main hari ini?</h1><p>Bisa diganti kapan saja.</p><div class="rk">${GOL.map((g, i) => html`<button type="button" key=${g.id} style=${`--wm:${g.w};--k:${i}`} onClick=${() => pilihMode(g)}><${GambarGol} g=${g.id} s=${120} />${g.n}</button>`)}</div></div>`;
}
const jumlah = (g, m) => Object.values(bintangGi(g, m)).reduce((a, x) => a + x, 0);
// ---------- lima pintu ----------
/** id, nama, warna, gambar [utama, kiri, kanan] */
const PINTU = {
  tonton: ["Film dan cerita", "#3E3A8F", ["bulan", "kupu", "unta"]], karya: ["Gambar dan tulis", "#D9468A", ["pelangi", "pensil", "kucing"]], main: ["Asah otak", "#E2703A", ["bola", "balon", "roket"]],
  quran: ["Al-Qur'an dan ibadah", "#0E6B5D", ["masjid", "buku", "air"]], kuis: ["Kuis", "#2766B5", ["lampu", "bumi", "gajah"]],
};
const URUT = { anak: ["karya", "main", "tonton", "quran", "kuis"], remaja: ["kuis", "quran", "tonton", "main", "karya"], dewasa: ["kuis", "quran", "tonton", "main", "karya"] };
export const pintu = r => PINTU[r];
export function Pintu({ m }) {
  usePaketGambar(); return html`<div class="gi-pintu">${URUT[m].map(r => { const [n, w, [a, b, c]] = PINTU[r]; return html`<button type="button" key=${r} class=${"p-" + r} style=${`--kw:${w}`} onClick=${() => { bunyi("pilih"); bicara(n + "."); nav.go("kuisRuang", { r }); }}><span class="gb" aria-hidden="true"><${Gb} n=${b} kelas="k" /><${Gb} n=${c} kelas="n" /><${Gb} n=${a} kelas="u" /></span><b>${n}</b></button>`; })}</div>`;
}
/** satu permainan di dalam ruang */
export const Ubin = ({ x, m }) => { const b = jumlah(x.id, m); return html`<button type="button" style=${`--kw:${x.w}`} aria-label=${`${x.n}${b ? `, ${b} dari 15 bintang` : ""}`} onClick=${() => bukaGi(x.id, m)}><span class="kt"><${GambarGi} g=${x.id} /></span><b>${x.n}</b>${b ? html`<i class="bt" aria-hidden="true"><u style=${`transform:scaleX(${b / 15})`}></u></i>` : null}</button>`; };
