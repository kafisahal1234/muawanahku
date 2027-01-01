// v11.2 Belajar di Games Islami (permintaan pengguna 24 Des 2026: "buat pembelajaran, belajar, ada work sheet dll").
// Satu topik = satu perhentian Petualangan: Materi (disusun dari langkah perhentian itu, tanpa isi agama baru), Video terkait (bila ada),
// Lembar kerja dihapus 1 Jan 2027 (permintaan pemilik).
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon } from "./ui.js";
import { Panggung } from "./kuis_dasar.js";
import { bunyi, TombolBacakan } from "./kuis_suara.js";
import { PETA } from "./petualang_isi.js";
import { mainkanLangkah, bintangPt, WAKTU } from "./petualang.js";
import { URUT_WUDHU, TITIK_SUJUD, Adegan } from "./adegan.js";
import { Gb, usePaketGambar } from "./kuis_rupa.js";
import { Terkait } from "./terkait.js";
import { Pemandu } from "./kuis_praktik.js";
import { PENGINGAT } from "./pengingat.js";

export const KELOMPOK = [["Akidah", ["islam", "iman"]], ["Bersuci", ["wudhu", "batal"]], ["Sholat", ["waktu", "gerakan", "fatihah"]], ["Al-Qur'an", ["huruf"]], ["Puasa dan sedekah", ["puasa", "sedekah"]], ["Akhlak", ["makan", "marah", "ibu", "salam"]]];
const topik = id => PETA.find(p => p.id === id);
const ke = (l, p) => { bunyi("pilih"); nav.go(l, p); };
const besar = s => s[0].toUpperCase() + s.slice(1);

// ---------- materi: diringkas dari langkah perhentian ----------
/** bagian materi: [{ k: ajar|poin|urut|banding|tahu|praktik|daftar, ... }] */
export function materi(p) {
  const m = [];
  p.l.forEach(x => {
    if (x.k === "ajar") m.push({ k: "ajar", t: x.t, x: x.x, gb: x.gb, g: x.g });
    else if (x.k === "buka") m.push({ k: "poin", t: x.t.replace(/\s*(Ketuk|Buka) .*$/, ""), i: x.i });
    else if (x.k === "urut") m.push({ k: "urut", t: x.t, i: x.o });
    else if (x.k === "pilah") m.push({ k: "banding", a: x.a, b: x.b, i: x.i, ar: x.ar });
    else if (x.k === "pilih" || (x.k === "peraga" && x.o)) m.push({ k: "tahu", t: x.t, j: x.o[0], x: x.j });
    else if (x.k === "adegan" && x.o) { const b = x.o.find(o => o[1]); m.push({ k: "tahu", t: x.t, j: b[0], x: b[2] }); }
    else if (x.k === "wudhu") m.push({ k: "daftar", t: "Urutan wudhu", i: URUT_WUDHU.map(w => [besar(w[1]), w[2] ? "Wajib" : "Sunnah"]) });
    else if (x.k === "matahari") m.push({ k: "daftar", t: "Lima waktu sholat", i: WAKTU.filter(w => w[0]).map(w => [w[0], w[3]]) });
    else if (x.k === "sujud") m.push({ k: "daftar", t: "Tujuh anggota sujud", i: Object.values(TITIK_SUJUD).map(s => [s[0], ""]) });
    else if (x.k === "tindak") m.push({ k: "praktik", t: x.t });
  });
  return m;
}
const KartuMateri = ({ b, w }) => {
  if (b.k === "ajar") return html`<article class="bl-kt">${b.g ? html`<div class="bl-gbr"><${Adegan} g=${b.g} /></div>` : b.gb ? html`<span class="bl-ikon" aria-hidden="true"><${Gb} n=${b.gb} /></span>` : null}<h3>${b.t}</h3><p>${b.x}</p><${TombolBacakan} t=${b.x} panjang=${b.x} /></article>`;
  if (b.k === "poin") return html`<article class="bl-kt"><h3>${b.t}</h3><ol class="bl-poin">${b.i.map(([n, k]) => html`<li key=${n}><b>${n}</b><span>${k}</span></li>`)}</ol></article>`;
  if (b.k === "urut") return html`<article class="bl-kt"><h3>${"Urutan " + b.t.replace(/^.*?Susun (kembali )?/i, "").replace(/^Urutkan /i, "")}</h3><ol class="bl-urut">${b.i.map(t => html`<li key=${t}>${t}</li>`)}</ol></article>`;
  if (b.k === "daftar") return html`<article class="bl-kt"><h3>${b.t}</h3><ul class="bl-daftar">${b.i.map(([n, k]) => html`<li key=${n}><b>${n}</b>${k ? html`<span class=${k === "Wajib" ? "wj" : k === "Sunnah" ? "sn" : ""}>${k}</span>` : null}</li>`)}</ul></article>`;
  if (b.k === "banding") return html`<article class="bl-kt"><h3>${b.a} atau ${b.b}?</h3><div class="bl-banding">${[0, 1].map(k => html`<div key=${k} class=${"k" + k}><b>${k ? b.b : b.a}</b><ul>${b.i.filter(x => x[1] === k).map(x => html`<li key=${x[0]} class=${b.ar ? "ar" : ""}>${x[0]}</li>`)}</ul></div>`)}</div></article>`;
  if (b.k === "tahu") return html`<article class="bl-kt tahu"><h3><span aria-hidden="true">?</span>${b.t}</h3><p class="bl-jw"><${Icon} n="check" s=${18} w=${3} />${b.j}</p>${b.x ? html`<p>${b.x}</p>` : null}</article>`;
  return html`<article class="bl-kt praktik" style=${`--kw:${w}`}><h3>Praktikkan</h3><p>${b.t}</p></article>`;
};

// ---------- layar ----------
const BAG = [["materi", "Materi"], ["video", "Video"]];
export function KuisMateri({ id, bag = "materi" }) {
  useApp(); usePaketGambar(); const p = topik(id), [b, setB] = useState(bag);
  useEffect(() => { window.scrollTo(0, 0); }, [b]);
  if (!p) return null;
  const pilihBag = BAG.filter(x => x[0] !== "video" || p.tk), sel = pilihBag.find(x => x[0] === b) ? b : "materi", adeg = (p.l.find(x => x.g) || {}).g;
  return html`<div class="kl qz pt bl" style=${`--kw:${p.w}`}><${Panggung} judul=${p.n}><${Pemandu}>${sel === "video" ? "Tonton penjelasannya dari para ustadz." : "Baca pelan-pelan, lalu coba mainkan."}</${Pemandu}></${Panggung}>
    <div class="wrap qz-isi">${pilihBag.length > 1 ? html`<div class="bl-seg" role="tablist">${pilihBag.map(([k, n]) => html`<button type="button" role="tab" key=${k} aria-selected=${sel === k} class=${sel === k ? "on" : ""} onClick=${() => { bunyi("ketuk"); setB(k); }}>${n}</button>`)}</div>` : null}
      ${sel === "materi" ? html`${adeg && !materi(p).some(m => m.g) ? html`<div class="bl-sampul"><${Adegan} g=${adeg} /></div>` : null}${materi(p).map((m, i) => html`<${KartuMateri} key=${i} b=${m} w=${p.w} />`)}
        <div class="bl-main"><button type="button" class="kl-lanjut" onClick=${() => mainkanLangkah("peta", p.id)}><${Icon} n="play" s=${18} />${bintangPt("peta", p.id) ? "Mainkan lagi" : "Sekarang mainkan"}</button></div>
        ${p.s && p.s.length ? html`<section class="pt-sumber"><h2>Pelajari dari sumbernya</h2>${p.s.map(x => html`<button type="button" key=${x.t} onClick=${() => ke(x.buka[0], x.buka[1])}><span>${x.t}</span><${Icon} n="right" s=${18} w=${2.4} /></button>`)}<p class="qz-ingat">${PENGINGAT.singkat}</p></section>` : null}`
      : html`<${Terkait} id=${p.tk} maks=${6} buka=${6} />`}</div></div>`;
}
/** tab Belajar di Games Islami: topik berkelompok */
export function TabBelajar() {
  usePaketGambar();
  return html`<div class="bl-rumah"><p class="bl-intro">Baca materinya, tonton videonya, lalu mainkan.</p>
    ${KELOMPOK.map(([n, l]) => html`<section key=${n}><h2 class="qz-j">${n}</h2><div class="bl-daftar-t">${l.map(topik).filter(Boolean).map(p => html`<button type="button" key=${p.id} style=${`--kw:${p.w}`} onClick=${() => ke("kuisMateri", { id: p.id })}><span class="gb" aria-hidden="true"><${Gb} n=${p.gb} /></span><span class="nm"><b>${p.n}</b><small>${p.tk ? "Materi dan video" : "Materi"}</small></span><${Icon} n="right" s=${18} w=${2.4} /></button>`)}</div></section>`)}</div>`;
}
