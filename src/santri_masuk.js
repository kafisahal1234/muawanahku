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
let siap = false, muat = null;
export const santriSiap = () => siap;
const muatGambar = () => muat || (muat = Promise.all(NAMA.map(n => new Promise((ok, no) => { const g = new Image(); g.onload = ok; g.onerror = no; g.src = D + n + ".webp" + V; }))).then(() => { siap = true; }, e => { muat = null; throw e; }));
const U = n => `url(${D}${n}.webp${V})`, IRIS = `background-image:${U("iris")};`, MATA = `background-image:${U("mata")};-webkit-mask-image:${U("mata")};mask-image:${U("mata")};`;
const G = ({ n, k, c }) => html`<img class=${c || ""} src=${D + n + ".webp" + V} style=${letak(...k)} alt="" draggable=${false} />`;
export function SantriMasuk({ gerak = "diam", huruf = 0 }) {
  const [ada, setAda] = useState(siap), [main, setMain] = useState("datang"), jam = useRef(0), [ketuk, setKetuk] = useState(false), jamKetuk = useRef(0); // main = gerak sendiri selama belum ada yang diketik
  const urut = useRef([]);
  const lanjut = () => { if (tenang()) return; jam.current = setTimeout(() => { if (!urut.current.length) urut.current = AKSI.map((a, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); putar(AKSI[urut.current.shift()]); }, JEDA); };
  const putar = langkah => { clearTimeout(jam.current); const [m, ...sisa] = langkah; setMain(m[0]); jam.current = setTimeout(() => { if (sisa.length) putar(sisa); else { setMain(""); lanjut(); } }, m[1]); };
  useEffect(() => { let hidup = true; muatGambar().then(() => hidup && setAda(true), () => { }); return () => { hidup = false; clearTimeout(jam.current); clearTimeout(jamKetuk.current); }; }, []);
  useEffect(() => { if (ada) putar([["datang", 3600]]); }, [ada]);
  if (!ada) return null;   // gambar gagal dimuat: halaman masuk tetap seperti biasa
  const k = ketuk && gerak !== "senang" ? "geli" : gerak === "diam" ? main || "diam" : gerak;
  const lx = k === "baca" ? Math.min(1, huruf / 16) * 2 - 1 : 0, ly = ["baca", "intip"].includes(k) ? 1 : 0;
  return html`<div class=${"sm " + k} aria-hidden="true" style=${`--lx:${lx.toFixed(2)};--ly:${ly}`}>
    <div class="sm-tubuh"><div class="sm-muncul"><div class="sm-napas">
      <${G} n="leher" k=${[470, 440, 690, 635]} />
      <div class="sm-besar"><div class="sm-kepala" onClick=${() => { setKetuk(true); clearTimeout(jamKetuk.current); jamKetuk.current = setTimeout(() => setKetuk(false), 1100); }}><${G} n="kepala" k=${[400, 25, 760, 505]} c="sm-wajah" />
        <div class="sm-mata" style=${MATA + letak(472, 278, 700, 326)}><i style=${IRIS + "left:16.4%"}></i><i style=${IRIS + "left:65.9%"}></i></div>
        <${G} n="kedip" k=${[462, 262, 710, 338]} c="sm-kedip" /><${G} n="sedih" k=${[456, 216, 712, 482]} c="sm-sedih" /><${G} n="senang" k=${[456, 216, 712, 482]} c="sm-senang" /><b class="sm-air"></b><b class="sm-air dua"></b></div></div>
      <${G} n="badan" k=${[0, 470, 1162, 1130]} /></div></div>
      <${G} n="tutup" k=${[-38, 78, 735, 1109]} c="sm-tgn smki" /><${G} n="tutup" k=${[429, 78, 1202, 1109]} c="sm-tgn smka" /><${G} n="sapa" k=${[735, 225, 1407, 1121]} c="sm-sapa" /></div>
    <${G} n="pegang" k=${[112, 789, 354, 954]} c="sm-jari smki" /><${G} n="pegang" k=${[808, 789, 1050, 954]} c="sm-jari smka" /></div>`;
}
