// v8.70 Jejak pencarian Tanya Kitab: yang tampil adalah kitab & fasal yang BENAR-BENAR sedang dibaca (dari pencarian di HP dan
// dari kitab yang dibuka AI), bukan hiasan. Kitab terbuka dibaca dari kanan, lembarnya membalik tiap pindah bagian, stabilo
// menyapu baris yang dibaca. Tinggi panel tetap agar layar tidak bergeser; hanya transform & opacity agar ringan di HP.
import { useState, useEffect } from "preact/hooks";
import { html, Icon } from "./ui.js";

export const gerakDiam = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion:reduce)").matches;
const TIAP = 1250; // ms per bagian (v18.2 sedikit lebih cepat): lembarnya membalik 0,82 dtk lalu terbaca sebentar
// teks satu bagian: halaman kanan (awal) lalu halaman kiri (lanjutan); teks pendek cukup di halaman kanan
function duaHalaman(d) {
  const w = String((d && d.ar) || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).slice(0, 110), t = w.length > 56 ? 56 : w.length > 14 ? Math.ceil(w.length / 2) : w.length;
  return [w.slice(0, t).join(" "), w.slice(t).join(" ")];
}
const barisSapu = t => Math.min(3, Math.max(1, Math.round(t.replace(/[\u064B-\u0670]/g, "").length / 24)));
const Hal = ({ sisi, t, sapu }) => html`<div class=${"jk-hal " + sisi}>${sapu ? Array.from({ length: barisSapu(t) }, () => html`<i></i>`) : null}${t ? html`<p dir="rtl">${t}</p>` : html`<span></span><span></span><span></span><span></span>`}</div>`;
function Buku({ l, i }) {
  const n = l.length, kini = n ? duaHalaman(l[i % n]) : ["", ""], lalu = n && i ? duaHalaman(l[(i - 1) % n]) : ["", ""];
  return html`<div class="jk-buku" aria-hidden="true">
    <${Hal} sisi="kiri" t=${kini[1]} /><${Hal} sisi="kanan" t=${lalu[0]} />
    <i class="jk-bayang" key=${"b" + i}></i>
    <div class="jk-lembar" key=${n ? i : "k" + i}><${Hal} sisi="kiri muka" t=${lalu[1]} /><${Hal} sisi="kanan balik" t=${kini[0]} sapu=${!!kini[0]} /></div>
    <i class="jk-punggung"></i><i class="jk-pita"></i>
  </div>`;
}
// v23.2 tiga langkah yang benar-benar terjadi: kata yang dipahami → bagian kitab yang ditemukan → jawaban disusun
function Langkah({ j, l, d, susun }) {
  const kitab = new Set(j.dapat.map(x => x.sb)).size, kini = susun ? 2 : j.kata.length || l.length ? 1 : 0;
  const isi = [["Memahami pertanyaan", j.kata.length ? html`<ul class="jk-kata" aria-label="Yang dicari">${j.kata.map(k => html`<li key=${k}>${k}</li>`)}</ul>` : null],
    [l.length ? `Menemukan ${j.dapat.length} bagian di ${kitab} ${j.dapat.every(x => x.jn === "kitab") ? "kitab" : "sumber"}` : "Mencari di kitab", d ? html`<p key=${d.sb + d.jd}>${d.sb}, ${d.jd}</p>` : null],
    ["Menyusun jawaban", null]];
  return html`<ol class="jk-langkah">${isi.map(([t, ket], n) => html`<li class=${n < kini ? "sudah" : n === kini ? "kini" : ""} key=${n}><i aria-hidden="true">${n < kini ? html`<${Icon} n="check" s=${13} w=${3.4} />` : null}</i><div><b>${t}</b>${ket}</div></li>`)}</ol>`;
}
// j = {kata: [yang dicari], dapat: [bagian yang ditemukan]}; tahap = keterangan sedang apa; besar = panel samping di PC (hanya bukunya), tanpaBuku = keterangan di kolom jawaban PC
export function JejakKitab({ j, tahap, besar, tanpaBuku }) {
  const l = j.dapat.filter(d => d.ar), [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) setI(x => x + 1); }, TIAP); return () => clearInterval(t); }, []);
  useEffect(() => { if (l.length) setI(0); }, [!!l.length]);
  const d = l.length ? l[i % l.length] : null, susun = l.length > 0 && i >= Math.min(l.length, 3);
  return html`<div class=${"jk" + (besar ? " besar" : "") + (tanpaBuku ? " ringkas" : "")}>
    ${besar ? null : html`<small role="status">${tahap || "Mencari di kitab…"}</small>`}
    ${tanpaBuku ? null : html`<div class="jk-meja"><${Buku} l=${l} i=${i} /><div class="jk-t" key=${d ? i % l.length : "x"}><b>${d ? d.sb : "Membuka kitab"}</b><span>${d ? d.jd : "Mencari bagian yang membahas pertanyaan ini"}</span></div></div>`}
    ${besar ? null : html`<${Langkah} j=${j} l=${l} d=${d} susun=${susun} />`}
  </div>`;
}
export const catatJejak = (j, o) => {
  const ada = new Set(j.dapat.map(d => d.sb + d.jd)), dapat = [...j.dapat], kata = []; // kata yang baru dicari di depan
  [...(o.cari || []), ...j.kata].forEach(k => { k = String(k).trim(); if (k && k.length < 32 && kata.length < 6 && !kata.some(x => x.toLowerCase() === k.toLowerCase())) kata.push(k); });
  (o.dapat || []).forEach(d => { if (!ada.has(d.sb + d.jd)) { ada.add(d.sb + d.jd); dapat.push(d); } });
  return { ...j, kata, dapat };
};
export const ringkasJejak = j => (j && j.dapat.length ? { n: j.dapat.length, k: new Set(j.dapat.map(d => d.sb)).size, kt: j.dapat.every(d => d.jn === "kitab") ? 1 : 0 } : null);

// Jawaban AI datang bergumpal; ditulis per kata dengan tempo rata supaya terbaca seperti tulisan yang mengalir.
const rapiAlir = s => { s = s.replace(/\[S?\d*$/, ""); return (s.match(/\*\*/g) || []).length % 2 ? s + "**" : s; };
export function pengalir(tulis, mulai) {
  let penuh = "", n = 0, t = 0, cepat = 5.5;
  const langkah = () => {
    if (document.hidden) { if (n < penuh.length) { n = penuh.length; tulis(rapiAlir(penuh)); } return; }
    if (n >= penuh.length || Date.now() < mulai) return;
    n = Math.min(penuh.length, n + Math.max(8, Math.ceil((penuh.length - n) / cepat))); const sp = penuh.slice(n).search(/\s/); n = sp < 0 ? penuh.length : n + sp; tulis(rapiAlir(penuh.slice(0, n)));
  };
  return {
    isi(s) { s = s || ""; if (!s) { if (n) { n = 0; tulis(""); } penuh = ""; return; } if (n && !s.startsWith(penuh.slice(0, n))) n = 0; penuh = s; if (gerakDiam()) { n = s.length; return tulis(rapiAlir(s)); } if (!t) t = setInterval(langkah, 60); },
    async habis() { cepat = 3; for (let i = 0; i < 12 && n < penuh.length && !document.hidden; i++) await new Promise(r => setTimeout(r, 70)); clearInterval(t); },
    henti() { clearInterval(t); }
  };
}
