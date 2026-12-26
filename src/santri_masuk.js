// Santri di atas kotak masuk: memegang tepi kotak, melirik saat username diketik, menutup mata saat kata sandi diisi,
// mengintip saat kata sandi ditampilkan, sedih bila gagal, senang bila berhasil. Hiasan saja; cara masuk tidak berubah.
// Gambarnya dari pemilik, dipotong menjadi lapisan oleh tools/santri_masuk/. Letak memakai koordinat gambar asli (lebar 1162), tepi kotak di y = 860.
import { html } from "htm/preact";
import { useEffect, useState } from "preact/hooks";
const L = 1162, T = 860, D = "tamu/santri/", V = "?v=1", NAMA = ["badan", "kepala", "kedip", "senang", "sedih", "mata", "iris", "pegang", "tutup"];
const letak = (x0, y0, x1, y1) => `left:${x0 / L * 100}%;top:${y0 / T * 100}%;width:${(x1 - x0) / L * 100}%;height:${(y1 - y0) / T * 100}%`;
let siap = false, muat = null;
export const santriSiap = () => siap;
const muatGambar = () => muat || (muat = Promise.all(NAMA.map(n => new Promise((ok, no) => { const g = new Image(); g.onload = ok; g.onerror = no; g.src = D + n + ".webp" + V; }))).then(() => { siap = true; }, e => { muat = null; throw e; }));
const U = n => `url(${D}${n}.webp${V})`, IRIS = `background-image:${U("iris")};`, MATA = `background-image:${U("mata")};-webkit-mask-image:${U("mata")};mask-image:${U("mata")};`;
const G = ({ n, k, c }) => html`<img class=${c || ""} src=${D + n + ".webp" + V} style=${letak(...k)} alt="" draggable="false" />`;
export function SantriMasuk({ gerak = "diam", huruf = 0 }) {
  const [ada, setAda] = useState(siap);
  useEffect(() => { let hidup = true; muatGambar().then(() => hidup && setAda(true), () => { }); return () => { hidup = false; }; }, []);
  if (!ada) return null;   // gambar gagal dimuat: halaman masuk tetap seperti biasa
  const lx = gerak === "baca" ? Math.min(1, huruf / 16) * 2 - 1 : 0, ly = gerak === "baca" || gerak === "intip" || gerak === "sedih" ? 1 : 0;
  return html`<div class=${"sm " + gerak} aria-hidden="true" style=${`--lx:${lx.toFixed(2)};--ly:${ly}`}>
    <div class="sm-tubuh"><div class="sm-napas">
      <div class="sm-kepala"><${G} n="kepala" k=${[400, 25, 760, 635]} />
        <div class="sm-mata" style=${MATA + letak(486, 284, 686, 320)}><i style=${IRIS + "left:13.5%"}></i><i style=${IRIS + "left:71%"}></i></div>
        <${G} n="kedip" k=${[464, 268, 706, 330]} c="sm-kedip" /><${G} n="sedih" k=${[456, 226, 712, 452]} c="sm-sedih" /><${G} n="senang" k=${[456, 226, 712, 452]} c="sm-senang" /></div>
      <${G} n="badan" k=${[0, 470, 1162, 1130]} /></div>
      <${G} n="tutup" k=${[55, 145, 727, 1041]} c="sm-tgn smki" /><${G} n="tutup" k=${[444, 145, 1116, 1041]} c="sm-tgn smka" /></div>
    <${G} n="pegang" k=${[112, 789, 354, 954]} c="sm-jari smki" /><${G} n="pegang" k=${[808, 789, 1050, 954]} c="sm-jari smka" /></div>`;
}
