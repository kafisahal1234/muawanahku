// v11.2 Tangga Juara dan pangkat di Games Islami (permintaan pengguna 24 Des 2026: "buat tantangan dari yang termudah sampai tersulit", "buat rank atau apa gitu").
// Tangga = 5 babak × 6 anak tangga, dari permainan yang sudah ada (Petualangan, Cerita, Pilah, Simulasi, Kuis level 1), diurutkan dari yang paling ringan.
// Anak tangga terbuka satu per satu; yang sudah selesai boleh diulang. Kemajuan dibaca dari bintang permainan itu sendiri (tidak ada data baru),
// kecuali hadiah babak yang sudah diberikan: data().tgb = [nomor babak]. Pangkat dari poin (kuis_dasar.js PANGKAT).
import { useState } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import { toast } from "./store.js";
import { data, simpan, catatMain, pangkat, langkah, KELAS_PANGKAT, getar } from "./kuis_dasar.js";
import { bunyi, bicara } from "./kuis_suara.js";
import { PETA, CERITA, PILAH } from "./petualang_isi.js";
import { bintangPt, SIMULASI, mainkanLangkah } from "./petualang.js";
import { tema, bintangKuis, mainkanKuis } from "./kuis_level.js";
import { Gb, usePaketGambar } from "./kuis_rupa.js";

export const BABAK = [
  { n: "Langkah pertama", k: "Mudah", w: "#2F8A4B", l: [["pilah", "hidup"], ["peta", "islam"], ["pilah", "rukun"], ["sim", "wudhu"], ["cerita", "antre"], ["kuis", "rukun", 1]] },
  { n: "Penjelajah", k: "Sedang", w: "#2A6FA8", l: [["peta", "iman"], ["peta", "wudhu"], ["pilah", "fardhu"], ["cerita", "paku"], ["peta", "salam"], ["kuis", "sholatku", 1]] },
  { n: "Pejuang ilmu", k: "Menantang", w: "#7A3B8F", l: [["peta", "batal"], ["pilah", "wudhu"], ["sim", "matahari"], ["cerita", "setoran"], ["peta", "makan"], ["kuis", "fiqih", 1]] },
  { n: "Pemberani", k: "Sulit", w: "#C2571A", l: [["peta", "gerakan"], ["sim", "sujud"], ["pilah", "sholat"], ["cerita", "temuan"], ["pilah", "puasa"], ["kuis", "adab", 1]] },
  { n: "Juara", k: "Paling sulit", w: "#B8323A", l: [["pilah", "najis"], ["peta", "huruf"], ["pilah", "tebal"], ["cerita", "rindu"], ["peta", "fatihah"], ["kuis", "tajwid", 1]] },
];
const HADIAH_BABAK = 50;
const cari = (l, id) => l.find(x => x.id === id) || {};
/** satu anak tangga → { no, b, j, id, t, l, nama, macam, gb, w } */
// dihitung saat pertama dipakai: modul ini saling impor dengan petualang.js dan kuis_level.js
let _tg = null;
export const tangga = () => _tg || (_tg = BABAK.flatMap((b, bi) => b.l.map(([j, id, lv], i) => {
  const x = j === "peta" ? cari(PETA, id) : j === "cerita" ? cari(CERITA, id) : j === "pilah" ? cari(PILAH, id) : j === "sim" ? { n: SIMULASI[id][0], gb: SIMULASI[id][2] } : null;
  const tm = j === "kuis" ? tema(id) : null;
  return { no: bi * 6 + i + 1, b: bi, j, id, l: lv, nama: tm ? `${tm.n}: ${tm.lv[lv - 1]}` : x.n, macam: { peta: "Petualangan", cerita: "Cerita", pilah: "Pilah kartu", sim: "Simulasi", kuis: "Kuis" }[j], gb: tm ? "bintang" : x.gb || "bintang", w: b.w };
})));
export const sudah = x => (x.j === "kuis" ? bintangKuis(x.id, x.l) : bintangPt(x.j, x.id)) > 0;
export const bintangTangga = x => (x.j === "kuis" ? bintangKuis(x.id, x.l) : bintangPt(x.j, x.id));
/** anak tangga berikutnya yang belum selesai, berurutan; null bila semuanya selesai */
export const tanggaKini = () => tangga().find(x => !sudah(x)) || null;
const terbuka = x => x.no === 1 || sudah(tangga()[x.no - 2]);
export const jmlSelesai = () => tangga().filter(sudah).length;
/** sesudah satu permainan selesai: anak tangga berikutnya bila permainan itu bagian dari tangga */
export const sesudah = (j, id) => { const i = tangga().findIndex(x => x.j === j && x.id === id); return i < 0 ? null : tangga().slice(i + 1).find(x => !sudah(x)) || null; };
export function mainTangga(x) {
  if (!terbuka(x)) { bunyi("batal"); getar(20); toast(`Selesaikan dulu anak tangga ${x.no - 1}`, "info"); return; }
  if (x.j === "kuis") mainkanKuis(x.id, x.l); else mainkanLangkah(x.j, x.id);
}
/** hadiah sekali untuk setiap babak yang tuntas */
function hadiahBabak() {
  const d = data(), sdh = d.tgb || []; BABAK.forEach((b, i) => {
    if (sdh.includes(i) || !tangga().filter(x => x.b === i).every(sudah)) return;
    d.tgb = [...(d.tgb || []), i]; simpan(); catatMain(HADIAH_BABAK); toast(`Babak ${b.n} tuntas. +${HADIAH_BABAK} poin`, "info"); bunyi("lulus", 3, 0.3); bicara("Selamat! Kamu naik tingkat!");
  });
}

// ---------- tampilan ----------
const Simpul = ({ x, kini }) => {
  const s = sudah(x), buka = terbuka(x), b = bintangTangga(x);
  return html`<li class=${s ? "ok" : kini ? "kini" : buka ? "" : "kunci"}><button type="button" aria-label=${`Anak tangga ${x.no}, ${x.macam} ${x.nama}${s ? `, ${b} bintang` : buka ? "" : ", terkunci"}`} onClick=${() => mainTangga(x)}>
    <span class="tg-gb" aria-hidden="true">${buka ? html`<${Gb} n=${x.gb} />` : html`<${Icon} n="lock" s=${20} w=${2.4} />`}${s ? html`<i><${Icon} n="check" s=${13} w=${3.6} /></i>` : null}</span>
    <span class="tg-nm"><small>${x.no}. ${x.macam}</small><b>${x.nama}</b></span>${s ? html`<span class="tg-bt" aria-hidden="true">${[1, 2, 3].map(k => html`<i key=${k} class=${k <= b ? "on" : ""}><${Icon} n="star" s=${13} w=${2} /></i>`)}</span>` : kini ? html`<span class="tg-main" aria-hidden="true"><${Icon} n="play" s=${16} /></span>` : null}</button></li>`;
};
/** layar Tantangan: seluruh tangga, babak demi babak */
export function TanggaJuara() {
  usePaketGambar(); hadiahBabak(); const kini = tanggaKini(), n = jmlSelesai(), [buka, setBuka] = useState(kini ? kini.b : 4); // hanya satu babak terbuka supaya tidak panjang
  return html`<section class="tg"><div class="tg-kp"><h2>Tangga Juara</h2><p>${n === tangga().length ? "MasyaAllah, semua anak tangga sudah kamu naiki." : `Dari yang paling mudah sampai paling sulit. ${n} dari ${tangga().length} anak tangga.`}</p><span class="tg-bar" aria-hidden="true"><i style=${`transform:scaleX(${n / tangga().length})`}></i></span></div>
    ${BABAK.map((b, bi) => { const l = tangga().filter(x => x.b === bi), dn = l.filter(sudah).length, bukaB = terbuka(l[0]);
      return html`<div key=${bi} class=${"tg-bb" + (dn === l.length ? " tuntas" : bukaB ? "" : " tutup") + (buka === bi ? " buka" : "")} style=${`--kw:${b.w}`}><button type="button" class="tg-bh" aria-expanded=${buka === bi} onClick=${() => { bunyi("ketuk"); setBuka(buka === bi ? -1 : bi); }}><span class="tg-no">${dn === l.length ? html`<${Icon} n="check" s=${20} w=${3.2} />` : bukaB ? bi + 1 : html`<${Icon} n="lock" s=${18} w=${2.4} />`}</span><div><b>Babak ${bi + 1}: ${b.n}</b><small>${b.k} · ${dn === l.length ? `tuntas, +${HADIAH_BABAK} poin` : `${dn} dari ${l.length}`}</small></div>${buka === bi ? html`<${Icon} n="up" s=${20} w=${2.4} />` : html`<span class="tg-ttk" aria-hidden="true">${l.map(x => html`<i key=${x.no} class=${sudah(x) ? "on" : ""}></i>`)}</span>`}</button>
        <ol>${l.map(x => html`<${Simpul} key=${x.no} x=${x} kini=${kini && kini.no === x.no} />`)}</ol></div>`; })}</section>`;
}
/** kartu besar di Beranda: anak tangga berikutnya */
export function PintuTangga() {
  usePaketGambar(); hadiahBabak(); const x = tanggaKini(), n = jmlSelesai(), b = x ? BABAK[x.b] : BABAK[4];
  return html`<section class="tg-hero" style=${`--kw:${b.w}`}><div class="tg-hero-gb" aria-hidden="true"><span><${Gb} n=${x ? x.gb : "bintang"} /></span><svg viewBox="0 0 120 70" preserveAspectRatio="none"><path d="M0 70V58h24V46h24V34h24V22h24V10h24v60z" fill="rgba(255,255,255,.16)" /></svg></div>
    <div class="tg-hero-is"><small>${x ? `Babak ${x.b + 1} · ${b.k} · anak tangga ${x.no} dari ${tangga().length}` : "Tangga Juara tuntas"}</small><h2>${x ? x.nama : "Semua babak selesai"}</h2><p>${x ? `${x.macam} berikutnya di Tangga Juara.` : "Ulangi yang mana saja untuk tiga bintang."}</p>
      <span class="tg-bar" aria-hidden="true"><i style=${`transform:scaleX(${n / tangga().length})`}></i></span>
      <div class="tb">${x ? html`<button type="button" class="kl-lanjut" onClick=${() => mainTangga(x)}><${Icon} n="play" s=${19} />${n ? "Lanjutkan" : "Mulai"}</button>` : null}</div></div></section>`;
}

// ---------- pangkat ----------
/** lencana segi enam berwarna kelas pangkat, nomor di tengah */
export const Emblem = ({ no, kelas, s = 56, redup }) => { const [, a, c] = KELAS_PANGKAT[kelas] || KELAS_PANGKAT.perunggu, id = "em" + kelas;
  return html`<svg class=${"em" + (redup ? " redup" : "")} width=${s} height=${s * 1.1} viewBox="0 0 40 44" aria-hidden="true"><defs><linearGradient id=${id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color=${c} /><stop offset="1" stop-color=${a} /></linearGradient></defs><path d="M20 2l17 10v20L20 42 3 32V12z" fill=${`url(#${id})`} stroke=${a} stroke-width="1.600" /><path d="M20 7l12.500 7.300v14.400L20 36 7.500 28.700V14.300z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.200" />${kelas === "berlian" || kelas === "emas" ? html`<path d="M12 9l2 3 2-3M24 9l2 3 2-3" stroke="#fff" stroke-width="1.400" fill="none" stroke-linecap="round" />` : null}<text x="20" y="27" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" stroke=${a} stroke-width=".6" paint-order="stroke">${no}</text></svg>`; };
export function KartuPangkat() {
  const d = data(), g = pangkat(d.poin), [kls] = KELAS_PANGKAT[g.kelas];
  return html`<section class="pk-kt"><div class="pk-kini"><${Emblem} no=${g.no} kelas=${g.kelas} s=${70} /><div><small>Pangkatmu · kelas ${kls}</small><h2>${g.nama}</h2><p>${g.ke ? `${g.sisa.toLocaleString("id-ID")} poin lagi menuju ${g.ke}` : "Pangkat tertinggi. MasyaAllah!"}</p><span class="tg-bar" aria-hidden="true"><i style=${`transform:scaleX(${g.isi})`}></i></span></div></div>
    <ol class="pk-tangga">${langkah.map(([p, n, k], i) => html`<li key=${n} class=${i + 1 < g.no ? "ok" : i + 1 === g.no ? "kini" : ""}><${Emblem} no=${i + 1} kelas=${k} s=${34} redup=${i + 1 > g.no} /><span><b>${n}</b><small>${i + 1 === g.no ? "Pangkatmu sekarang" : `${p.toLocaleString("id-ID")} poin`}</small></span></li>`)}</ol>
    <p class="pk-cara">Poin didapat dari setiap permainan, misi harian, tantangan 7 hari, dan hadiah tiap babak Tangga Juara.</p></section>`;
}
