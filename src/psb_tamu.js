// v8.81 (keputusan pengguna 22 Des 2026): dua poster PSB 2027/2028 milik pondok disusun ulang jadi slide mendatar yang bergerak di Beranda tamu.
// Santri & tulisan kuas dipotong dari poster aslinya (aset_tamu/santri.webp, kuas.webp) tanpa diubah. Huruf judul Anton (SIL OFL).
// Gelombang yang sedang dibuka & sisa hari dihitung sendiri dari tanggal. TAHUN DEPAN: cukup ganti isi PSB di psb_data.js.
import { useState } from "preact/hooks";
import { html, Icon, TahanKembali } from "./ui.js";
import * as L from "./logic.js";
import { PSB, statusGelombang } from "./psb_data.js";

export { PSB };
export const psbTayang = () => L.today() <= PSB.tayangSampai;
export const statusPsb = () => statusGelombang(L.today());
export const SlidePsb = () => html`<span class="psb"><i class="psb-atap"></i>
  <b class="psb-j"><span>Penerimaan</span><span>Santri Baru</span></b><img class="psb-kuas" src="tamu/kuas.webp?v=1" alt="" />
  <img class="psb-santri" src="tamu/santri.webp?v=1" alt="Dua santri membawa mushaf dan laptop" />
  <span class="psb-pita"><span class="em">Tingkat ${PSB.tingkat}</span><span class="tk">${PSB.tahun.replace("/", "–")}</span></span></span>`;
// v27.8: spanduk gelombang yang sedang dibuka, paling depan di Beranda tamu. Gelombang tanpa `spanduk` (PSB.gelombang) memakai SlidePsb
export const spandukKini = () => PSB.gelombang.find(g => g.n === statusPsb().kini && g.spanduk) || null;
export function SlideGelombang({ g = spandukKini() }) {
  return g ? html`<span class="psb glb"><img class="glb-gd" src="tamu/gedung.webp?v=1" alt="" /><img class="glb-st" src="tamu/santri.webp?v=1" alt="" />
    <b class="glb-j"><span>Gelombang ${g.n}</span><span>Sudah dibuka</span></b><span class="glb-t">${g.spanduk}</span><span class="glb-d">Daftar sekarang</span></span>` : null;
}
// v28.3: satu keterangan saja di bawah kotak gelombang, supaya tidak bertumpuk: "Sedang dibuka · ditutup 89 hari lagi"
export const ketJadwal = s => s.kini ? "Sedang dibuka · " + s.teks.replace(/^Gelombang \d+ (dibuka, )?/, "") : s.teks;
export function SlideJadwal({ foto }) {
  const s = statusPsb();
  return html`<span class="psb jdw"><i class="psb-atap"></i><span class="jdw-foto">${foto}</span>
    <b class="psb-j"><span>Jadwal PSB</span></b><span class="jdw-th">${PSB.tahun}</span>
    <span class="jdw-g">${PSB.gelombang.map(g => html`<span key=${g.n} style=${`--n:${g.n - 1}`} class=${g.n === s.kini ? "kini" : ""}><b>Gelombang ${g.n}</b><em>${g.t[0]}<br />${g.t[1]}</em></span>`)}</span>
    <span class="jdw-k">${ketJadwal(s)}</span></span>`;
}
// poster asli dari pondok, utuh; ketuk = layar penuh. Gelombang yang punya poster sendiri (PSB.gelombang[].poster) menampilkannya selama gelombang itu dibuka
const POSTER = [["psb1", "Poster penerimaan santri baru"], ["psb2", "Poster jadwal dan informasi PSB"]];
export function PosterUtuh() {
  const [buka, setBuka] = useState(""), g = PSB.gelombang.find(x => x.n === statusPsb().kini), l = (g && g.poster) || POSTER;
  return html`<div class=${"tmp-ps" + (l === POSTER ? "" : " p45")}>${l.map(([f, t]) => html`<button type="button" key=${f} aria-label=${t + ", ketuk untuk memperbesar"} onClick=${() => setBuka(f)}><img src=${`tamu/${f}.webp?v=1`} alt=${t} loading="lazy" /></button>`)}</div>
    ${buka ? html`<${TahanKembali} onBack=${() => setBuka("")} /><div class="tmp-ps-b" role="dialog" aria-label="Poster PSB" onClick=${() => setBuka("")}><img src=${`tamu/${buka}.webp?v=1`} alt="Poster PSB" /><button type="button" aria-label="Tutup"><${Icon} n="x" s=${22} /></button></div>` : null}`;
}
// daftar gelombang di tab Pondok
export function DaftarGelombang() {
  const k = statusPsb().kini;
  return html`<ul class="tmp-gel">${PSB.gelombang.map(g => html`<li key=${g.n} class=${g.n === k ? "kini" : ""}><b>Gelombang ${g.n}</b><span>${g.t.join(" ")}${g.ket ? ", " + g.ket : ""}</span>${g.n === k ? html`<em>Sedang dibuka</em>` : null}${g.n === k && g.info ? html`<p>${g.info}</p>` : null}</li>`)}</ul>`;
}
