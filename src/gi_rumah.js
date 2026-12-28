// v18.5 Beranda Games Islami yang lega (permintaan pengguna 25 Des 2026: "jangan berjubel menumpuk"): pilihan mode, satu ajakan, lalu enam pintu. Isi tiap pintu ada di gi_ruang.js.
// Mode dipilih lewat gambar saat pertama kali, tanpa penjelasan umur.
import { useEffect } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import { segarkanTampilan } from "./store.js";
import { bunyi, bicara } from "./kuis_suara.js";
import { usePaketGambar, Gb } from "./kuis_rupa.js";
import { GambarGol } from "./kuis_papan.js";
import { GOL, idGol, setGol, sudahPilih } from "./kuis_gol.js";
import { bintangGi, levelGi, mainMode, bukaGi, GambarGi } from "./gi_main.js";

const pilihMode = g => { setGol(g.id); bunyi("pilih"); bicara(g.n + "."); window.scrollTo(0, 0); segarkanTampilan(); };
/** pilihan mode: satu baris tipis di atas Beranda dan rak kuis */
export const ModePilih = () => { const kini = sudahPilih() ? idGol() : ""; return html`<div class="gi-mode" role="group" aria-label="Pilih mode">${GOL.map(g => html`<button type="button" key=${g.id} class=${kini === g.id ? "on" : ""} style=${`--wm:${g.w}`} aria-pressed=${kini === g.id} onClick=${() => { if (kini !== g.id) pilihMode(g); }}>${g.n}</button>`)}</div>`; };
/** pertama kali dibuka: empat gambar besar */
export function PilihAwal() {
  useEffect(() => { const w = setTimeout(() => bicara("Siapa yang mau main hari ini?"), 700); return () => clearTimeout(w); }, []);
  return html`<div class="gi-awal"><h1>Siapa yang mau main hari ini?</h1><p>Bisa diganti kapan saja.</p><div class="rk">${GOL.map((g, i) => html`<button type="button" key=${g.id} style=${`--wm:${g.w};--k:${i}`} onClick=${() => pilihMode(g)}><${GambarGol} g=${g.id} s=${120} />${g.n}</button>`)}</div></div>`;
}
const jumlah = (g, m) => Object.values(bintangGi(g, m)).reduce((a, x) => a + x, 0);
// ---------- enam pintu ----------
/** id, nama, warna, gambar [utama, kiri, kanan] */
const PINTU = {
  tonton: ["Film dan cerita", "#3E3A8F", ["bulan", "kupu", "unta"]], karya: ["Gambar dan tulis", "#D9468A", ["pelangi", "pensil", "kucing"]], main: ["Permainan", "#E2703A", ["bola", "balon", "roket"]],
  quran: ["Al-Qur'an dan ibadah", "#0E6B5D", ["masjid", "buku", "air"]], kuis: ["Kuis", "#2766B5", ["lampu", "bumi", "gajah"]], cetak: ["Lembar kerja", "#9A6A0B", ["buku", "bunga", "pensil"]],
};
const URUT = { balita: ["karya", "main", "tonton", "quran", "cetak"], anak: ["karya", "main", "tonton", "quran", "kuis", "cetak"], remaja: ["kuis", "quran", "tonton", "main", "karya", "cetak"], dewasa: ["kuis", "quran", "tonton", "main", "karya", "cetak"] };
export const pintu = r => PINTU[r];
export function Pintu({ m }) {
  usePaketGambar(); return html`<div class="gi-pintu">${URUT[m].map(r => { const [n, w, [a, b, c]] = PINTU[r]; return html`<button type="button" key=${r} class=${"p-" + r} style=${`--kw:${w}`} onClick=${() => { bunyi("pilih"); bicara(n + "."); nav.go("kuisRuang", { r }); }}><span class="gb" aria-hidden="true"><${Gb} n=${b} kelas="k" /><${Gb} n=${c} kelas="n" /><${Gb} n=${a} kelas="u" /></span><b>${n}</b></button>`; })}</div>`;
}
/** satu permainan di dalam ruang */
export const Ubin = ({ x, m }) => { const b = jumlah(x.id, m); return html`<button type="button" style=${`--kw:${x.w}`} aria-label=${`${x.n}${b ? `, ${b} dari 15 bintang` : ""}`} onClick=${() => bukaGi(x.id, m)}><span class="kt"><${GambarGi} g=${x.id} /></span><b>${x.n}</b>${b ? html`<i class="bt" aria-hidden="true"><u style=${`transform:scaleX(${b / 15})`}></u></i>` : null}</button>`; };
/** permainan pilihan hari ini: didahulukan yang belum pernah dimainkan */
export function MainHariIni({ m }) {
  usePaketGambar();   const l = mainMode(m), hari = Math.floor((Date.now() + 25200000) / 864e5), sisa = l.filter(x => !jumlah(x.id, m)), a = sisa.length ? sisa : l, x = a[hari % a.length];
  return html`<button type="button" class="qz-lanjut gi-kini" style=${`--kw:${x.w}`} onClick=${() => bukaGi(x.id, m)}><span><small>Ayo main</small><b>${x.n}</b><em>Level ${levelGi(x.id, m)}</em><i><${Icon} n="play" s=${19} />Mulai</i></span><${GambarGi} g=${x.id} /></button>`;
}
