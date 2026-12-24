// v11.3 Beranda Games Islami: empat mode (Balita, Anak-anak, Remaja, Dewasa), rak film pendek, dan ruang permainan. Mode dipilih lewat gambar, tanpa penjelasan umur.
import { useEffect } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import { segarkanTampilan } from "./store.js";
import { bunyi, bicara } from "./kuis_suara.js";
import { usePaketGambar, Gb } from "./kuis_rupa.js";
import { GambarGol } from "./kuis_papan.js";
import { GOL, idGol, setGol, sudahPilih } from "./kuis_gol.js";
import { bintangGi, levelGi, mainMode, bukaGi, GambarGi } from "./gi_main.js";
import { filmMode, KartuFilm, bukaFilm } from "./gi_film.js";
import { RUANG } from "./gi_isi.js";

const pilihMode = g => { setGol(g.id); bunyi("pilih"); bicara(g.n + "."); window.scrollTo(0, 0); segarkanTampilan(); };
/** pilihan mode kecil di atas Beranda dan rak kuis */
export const ModePilih = () => { const kini = sudahPilih() ? idGol() : ""; return html`<div class="gi-mode" role="group" aria-label="Pilih mode">${GOL.map(g => html`<button type="button" key=${g.id} class=${kini === g.id ? "on" : ""} style=${`--wm:${g.w}`} aria-pressed=${kini === g.id} onClick=${() => { if (kini !== g.id) pilihMode(g); }}><${GambarGol} g=${g.id} s=${46} /><b>${g.n}</b></button>`)}</div>`; };
/** pertama kali dibuka: empat gambar besar */
export function PilihAwal() {
  useEffect(() => { const w = setTimeout(() => bicara("Siapa yang mau main hari ini?"), 700); return () => clearTimeout(w); }, []);
  return html`<div class="gi-awal"><h1>Siapa yang mau main hari ini?</h1><p>Bisa diganti kapan saja.</p><div class="rk">${GOL.map((g, i) => html`<button type="button" key=${g.id} style=${`--wm:${g.w};--k:${i}`} onClick=${() => pilihMode(g)}><${GambarGol} g=${g.id} s=${120} />${g.n}</button>`)}</div></div>`;
}
const jumlah = (g, m) => Object.values(bintangGi(g, m)).reduce((a, x) => a + x, 0);
export const JudulRuang = ({ t, w }) => html`<div class="gi-kepala" style=${`--kw:${w}`}><i aria-hidden="true"></i><h2>${t}</h2></div>`;
const Ubin = ({ x, m }) => { const b = jumlah(x.id, m); return html`<button type="button" style=${`--kw:${x.w}`} aria-label=${`${x.n}${b ? `, ${b} dari 15 bintang` : ""}`} onClick=${() => bukaGi(x.id, m)}>${b ? html`<em aria-hidden="true"><${Icon} n="star" s=${12} w=${3} />${b}</em>` : null}<${GambarGi} g=${x.id} /><b>${x.n}</b></button>`; };
/** permainan pilihan hari ini: didahulukan yang belum pernah dimainkan */
export function MainHariIni({ m }) {
  const l = mainMode(m), hari = Math.floor((Date.now() + 25200000) / 864e5), sisa = l.filter(x => !jumlah(x.id, m)), a = sisa.length ? sisa : l, x = a[hari % a.length];
  return html`<button type="button" class="qz-lanjut gi-kini" style=${`--kw:${x.w}`} onClick=${() => bukaGi(x.id, m)}><span><small>Ayo main</small><b>${x.n}</b><em>Level ${levelGi(x.id, m)}</em><i><${Icon} n="play" s=${19} />Mulai</i></span><${GambarGi} g=${x.id} /></button>`;
}
export const RakFilm = ({ m }) => { usePaketGambar(); const l = filmMode(m).filter(f => !f.id.startsWith("s-")); return l.length ? html`<${JudulRuang} t="Film pendek" w="#17224A" /><div class="gi-rak">${l.map(f => html`<${KartuFilm} key=${f.id} f=${f} onClick=${() => bukaFilm(f.id)} />`)}</div>` : null; };
/** Sirah Nabi: film dari yang paling mudah, ditambah menyusun garis waktu (selain balita) */
export const RakSirah = ({ m }) => { usePaketGambar(); const l = filmMode(m).filter(f => f.id.startsWith("s-")); return l.length ? html`<${JudulRuang} t="Sirah Nabi" w="#8A5520" /><div class="gi-rak">${l.map(f => html`<${KartuFilm} key=${f.id} f=${f} onClick=${() => bukaFilm(f.id)} />`)}</div>${m === "balita" ? null : html`<button type="button" class="gi-garis" onClick=${() => { bunyi("pilih"); nav.go("kuisLangkah", { j: "cerita", id: "garis" }); }}><span aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>Susun garis waktu sirah</b><${Icon} n="right" s=${20} w=${2.6} /></button>`}` : null; };
export const RuangMain = ({ m }) => { usePaketGambar(); const l = mainMode(m); return html`${RUANG.map(([id, n, w]) => { const isi = l.filter(x => x.r === id); return isi.length ? html`<section key=${id}><${JudulRuang} t=${n} w=${w} /><div class="gi-ruang">${isi.map(x => html`<${Ubin} key=${x.id} x=${x} m=${m} />`)}</div></section>` : null; })}`; };
/** permainan bergambar tentang Al-Qur'an dan huruf hijaiyah untuk balita dan anak-anak */
export const RuangQuran = () => html`<section><${JudulRuang} t="Al-Qur'an dan hijaiyah" w="#0E6B5D" /><div class="gi-ruang">${[["huruf", "Huruf kembar", "#2F7FC1", html`<b class="qb-h">ب</b><b class="qb-h">ب</b>`], ["hewan", "Hewan di Al-Qur'an", "#7A5BC0", html`<${Gb} n="unta" />`], ["dengar", "Dengar surah", "#0E6B5D", html`<${Gb} n="masjid" />`]].map(([g, n, w, gb]) => html`<button type="button" key=${g} style=${`--kw:${w}`} onClick=${() => { bunyi("pilih"); nav.go("kuisBalita", { g }); }}><span class="gi-gb" aria-hidden="true">${gb}</span><b>${n}</b></button>`)}</div></section>`;
