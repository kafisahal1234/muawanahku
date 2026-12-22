// v8.81 (keputusan pengguna 22 Des 2026): dua poster PSB 2027/2028 milik pondok disusun ulang jadi slide mendatar yang bergerak di Beranda tamu.
// Santri & tulisan kuas dipotong dari poster aslinya (aset_tamu/santri.webp, kuas.webp) tanpa diubah. Huruf judul Anton (SIL OFL).
// Gelombang yang sedang dibuka & sisa hari dihitung sendiri dari tanggal. TAHUN DEPAN: cukup ganti isi PSB di bawah ini.
import { useState } from "preact/hooks";
import { html, Icon, TahanKembali } from "./ui.js";
import * as L from "./logic.js";

export const PSB = {
  tahun: "2027/2028", tingkat: "SMP & SMA", tayangSampai: "2027-06-30",
  web: "https://kampungquran-almuawanah.github.io/Penerimaan-Santri-Baru/", // website PSB sementara (tautan di bio IG): biaya, program, daftar lewat WhatsApp
  dibuat: Date.parse("2026-12-22T19:00:00+07:00"), // poster PSB Admin yang lebih baru dari ini menggantikan slide bawaan; yang lebih lama disembunyikan (jangan dobel)
  gelombang: [{ n: 1, a: "2026-10-01", z: "2026-12-31", t: ["1 Okt – 31 Des", "2026"] }, { n: 2, a: "2027-01-01", z: "2027-03-31", t: ["1 Jan – 31 Mar", "2027"] }, { n: 3, a: "2027-04-01", z: "", t: ["Mulai 1 April", "2027"], ket: "sampai kuota terpenuhi" }],
};
export const psbTayang = () => L.today() <= PSB.tayangSampai;
const beda = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export function statusPsb() {
  const t = L.today(), g = PSB.gelombang.find(x => t >= x.a && (!x.z || t <= x.z)), nx = PSB.gelombang.find(x => x.a > t);
  if (!g) return { kini: 0, teks: nx ? `Gelombang ${nx.n} dibuka ${beda(t, nx.a)} hari lagi` : "Pendaftaran ditutup" };
  const s = g.z ? beda(t, g.z) : -1;
  return { kini: g.n, teks: s < 0 ? `Gelombang ${g.n} dibuka, kuota terbatas` : s === 0 ? `Gelombang ${g.n} ditutup hari ini` : `Gelombang ${g.n} ditutup ${s} hari lagi` };
}
export const SlidePsb = () => html`<span class="psb"><i class="psb-atap"></i>
  <b class="psb-j"><span>Penerimaan</span><span>Santri Baru</span></b><img class="psb-kuas" src="tamu/kuas.webp?v=1" alt="" />
  <img class="psb-santri" src="tamu/santri.webp?v=1" alt="Dua santri membawa mushaf dan laptop" />
  <span class="psb-pita"><span class="em">Tingkat ${PSB.tingkat}</span><span class="tk">${PSB.tahun.replace("/", "–")}</span></span></span>`;
export function SlideJadwal({ foto }) {
  const s = statusPsb();
  return html`<span class="psb jdw"><i class="psb-atap"></i><span class="jdw-foto">${foto}</span>
    <b class="psb-j"><span>Jadwal PSB</span></b><span class="jdw-th">${PSB.tahun}</span>
    <span class="jdw-g">${PSB.gelombang.map(g => html`<span key=${g.n} style=${`--n:${g.n - 1}`} class=${g.n === s.kini ? "kini" : ""}><b>Gelombang ${g.n}</b><em>${g.t[0]}<br />${g.t[1]}</em>${g.n === s.kini ? html`<i>Sedang dibuka</i>` : null}</span>`)}</span>
    <span class="jdw-k">${s.teks}</span></span>`;
}
// poster asli dari pondok, utuh; ketuk = layar penuh
export function PosterUtuh() {
  const [buka, setBuka] = useState("");
  return html`<div class="tmp-ps">${[["psb1", "Poster penerimaan santri baru"], ["psb2", "Poster jadwal dan informasi PSB"]].map(([f, t]) => html`<button type="button" key=${f} aria-label=${t + ", ketuk untuk memperbesar"} onClick=${() => setBuka(f)}><img src=${`tamu/${f}.webp?v=1`} alt=${t} loading="lazy" /></button>`)}</div>
    ${buka ? html`<${TahanKembali} onBack=${() => setBuka("")} /><div class="tmp-ps-b" role="dialog" aria-label="Poster PSB" onClick=${() => setBuka("")}><img src=${`tamu/${buka}.webp?v=1`} alt="Poster PSB" /><button type="button" aria-label="Tutup"><${Icon} n="x" s=${22} /></button></div>` : null}`;
}
// daftar gelombang di tab Pondok
export function DaftarGelombang() {
  const k = statusPsb().kini;
  return html`<ul class="tmp-gel">${PSB.gelombang.map(g => html`<li key=${g.n} class=${g.n === k ? "kini" : ""}><b>Gelombang ${g.n}</b><span>${g.t.join(" ")}${g.ket ? ", " + g.ket : ""}</span>${g.n === k ? html`<em>Sedang dibuka</em>` : null}</li>`)}</ul>`;
}
