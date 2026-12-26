// Santri di atas kotak masuk: mengintip lalu muncul dan melambai, memegang tepi kotak, melirik saat username diketik,
// menutup mata saat kata sandi diisi, mengintip saat kata sandi ditampilkan, sedih bila gagal, tertawa bila berhasil atau diketuk.
// Selama didiamkan ekspresinya berganti sendiri (AKSI); begitu ada yang diketik, ikut ketikan lagi.
// Hiasan saja; cara masuk tidak berubah. Gambarnya dari pemilik, dipotong menjadi lapisan oleh tools/santri_masuk/.
// Letak memakai koordinat gambar asli (lebar 1162); tepi kotak di y = 860, kepala diperbesar lewat CSS.
import { html } from "htm/preact";
import { useEffect, useRef, useState } from "preact/hooks";
const L = 1162, T = 860, D = "tamu/santri/", V = "?v=3", NAMA = ["badan", "leher", "kepala", "kedip", "senang", "sedih", "mata", "iris", "pegang", "tutup", "sapa"];
// [gerak, lama ms]; cilukba = menutup mata lalu mengintip lalu tertawa
const AKSI = [[["geli", 1500]], [["tutup", 1300], ["intip", 1100], ["geli", 1300]], [["lambai", 2100]], [["sedih", 2600]], [["kantuk", 3600]]], JEDA = 2600;
const tenang = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const letak = (x0, y0, x1, y1) => `left:${x0 / L * 100}%;top:${y0 / T * 100}%;width:${(x1 - x0) / L * 100}%;height:${(y1 - y0) / T * 100}%`;
let siap = false, muat = null, tampil = 0;
// sudah tampil beberapa saat → boleh tertawa sebentar sebelum pindah; yang masuk cepat (sandi terisi otomatis) langsung lewat tanpa jeda
export const santriSiap = () => tampil > 0 && Date.now() - tampil > 2500;
const muatGambar = () => muat || (muat = Promise.all(NAMA.map(n => new Promise((ok, no) => { const g = new Image(); g.onload = ok; g.onerror = no; g.src = D + n + ".webp" + V; }))).then(() => { siap = true; }, e => { muat = null; throw e; }));
// bukaan kedua mata (clip-path, bukan mask: mask-image diblokir bila aplikasi dibuka dari berkas)
const BUKA = "clip-path:polygon(39.6% 71.3%,38.0% 73.8%,34.1% 74.5%,30.0% 75.2%,25.5% 75.9%,21.3% 74.8%,17.4% 72.0%,14.1% 68.1%,11.5% 63.1%,9.7% 58.9%,8.8% 55.4%,9.4% 49.7%,11.5% 41.9%,13.7% 35.5%,16.1% 30.6%,18.8% 27.0%,21.8% 24.9%,25.0% 24.5%,28.6% 26.0%,31.6% 30.6%,34.0% 38.4%,36.1% 47.9%,37.9% 59.2%,39.1% 67.0%,39.6% 71.3%,60.5% 65.2%,62.3% 56.7%,64.1% 48.9%,65.9% 41.8%,67.8% 35.8%,69.9% 30.9%,72.3% 27.7%,75.0% 26.3%,77.7% 27.7%,80.3% 31.9%,82.9% 37.2%,85.3% 43.6%,87.4% 50.3%,89.1% 57.4%,89.0% 63.1%,86.9% 67.3%,84.4% 71.2%,81.4% 74.8%,78.1% 76.9%,74.5% 77.6%,70.5% 77.2%,66.0% 75.8%,62.7% 73.7%,60.7% 70.9%,60.5% 65.2%);";
const U = n => `url(${D}${n}.webp${V})`, IRIS = `background-image:${U("iris")};`, MATA = `background-image:${U("mata")};`;
const G = ({ n, k, c }) => html`<img class=${c || ""} src=${D + n + ".webp" + V} style=${letak(...k)} alt="" draggable=${false} />`;
export function SantriMasuk({ gerak = "diam", huruf = 0 }) {
  const [ada, setAda] = useState(siap), [main, setMain] = useState("datang"), jam = useRef(0), [ketuk, setKetuk] = useState(false), jamKetuk = useRef(0); // main = gerak sendiri selama belum ada yang diketik
  const urut = useRef([]);
  const lanjut = () => { if (tenang()) return; jam.current = setTimeout(() => { if (!urut.current.length) urut.current = AKSI.map((a, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); putar(AKSI[urut.current.shift()]); }, JEDA); };
  const putar = langkah => { clearTimeout(jam.current); const [m, ...sisa] = langkah; setMain(m[0]); jam.current = setTimeout(() => { if (sisa.length) putar(sisa); else { setMain(""); lanjut(); } }, m[1]); };
  useEffect(() => { let hidup = true; muatGambar().then(() => hidup && setAda(true), () => { }); return () => { hidup = false; clearTimeout(jam.current); clearTimeout(jamKetuk.current); }; }, []);
  useEffect(() => { if (ada) { tampil = Date.now(); putar([["datang", 3600]]); } return () => { tampil = 0; }; }, [ada]);
  if (!ada) return null;   // gambar gagal dimuat: halaman masuk tetap seperti biasa
  const k = ketuk && gerak !== "senang" ? "geli" : gerak === "diam" ? main || "diam" : gerak;
  const lx = k === "baca" ? Math.min(1, huruf / 16) * 2 - 1 : 0, ly = ["baca", "intip"].includes(k) ? 1 : 0;
  return html`<div class=${"sm " + k} aria-hidden="true" style=${`--lx:${lx.toFixed(2)};--ly:${ly}`}>
    <div class="sm-tubuh"><div class="sm-muncul"><div class="sm-napas">
      <${G} n="leher" k=${[470, 440, 690, 635]} />
      <div class="sm-besar"><div class="sm-kepala" onClick=${() => { setKetuk(true); clearTimeout(jamKetuk.current); jamKetuk.current = setTimeout(() => setKetuk(false), 1100); }}><${G} n="kepala" k=${[400, 25, 760, 505]} c="sm-wajah" />
        <div class="sm-mata" style=${MATA + BUKA + letak(472, 278, 700, 326)}><i style=${IRIS + "left:16.4%"}></i><i style=${IRIS + "left:65.9%"}></i></div>
        <${G} n="kedip" k=${[462, 262, 710, 338]} c="sm-kedip" /><${G} n="sedih" k=${[456, 216, 712, 482]} c="sm-sedih" /><${G} n="senang" k=${[456, 216, 712, 482]} c="sm-senang" /><b class="sm-air"></b><b class="sm-air dua"></b></div></div>
      <${G} n="badan" k=${[0, 470, 1162, 1130]} /></div></div>
      <${G} n="tutup" k=${[-38, 78, 735, 1109]} c="sm-tgn smki" /><${G} n="tutup" k=${[429, 78, 1202, 1109]} c="sm-tgn smka" /><${G} n="sapa" k=${[735, 225, 1407, 1121]} c="sm-sapa" /></div>
    <${G} n="pegang" k=${[112, 789, 354, 954]} c="sm-jari smki" /><${G} n="pegang" k=${[808, 789, 1050, 954]} c="sm-jari smka" /></div>`;
}
