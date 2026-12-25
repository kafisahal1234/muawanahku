// v18.5 Ruang Games Islami: isi di balik enam pintu Beranda. Satu ruang menampilkan satu kelompok saja; kelompok lain dipilih lewat baris di atas.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon } from "./ui.js";
import { bunyi } from "./kuis_suara.js";
import { Panggung } from "./kuis_dasar.js";
import { usePaketGambar, Gb } from "./kuis_rupa.js";
import { idGol } from "./kuis_gol.js";
import { pintu, Ubin } from "./gi_rumah.js";
import { mainMode } from "./gi_main.js";
import { filmMode, KartuFilm, bukaFilm } from "./gi_film.js";
import { RUANG } from "./gi_isi.js";
import { RakKarya } from "./gi_karya.js";
import { bukaGame } from "./kuis_game.js";
import { DaftarCerita } from "./petualang.js";
import { RakCetakBalita } from "./arena_belajar.js";
import { hasilSaya } from "./kuis.js";
import { daftarVideo, KartuV } from "./video.js";

// v18.6 video orang sungguhan: hanya dari channel yang sudah disetujui di Video Islami (diputar dari YouTube), disaring menurut judul. Balita tidak diberi video.
const VIDEO = { anak: /\banak|adab|akhlak|kisah|wudhu|wudu|sholat|shalat|santri|orang ?tua|\bibu\b/i, remaja: /remaja|pemuda|anak muda|kisah|sirah|\bnabi\b|sahabat|santri|ilmu|belajar|teman|hijrah|adab|akhlak/i, dewasa: /kisah|sirah|\bnabi\b|sahabat|keluarga|suami|istri|rumah tangga|\banak|rezeki|rizki|adab|akhlak|sabar|syukur/i };
const TAHAN = /zina|cerai|talak|nifas|haid|junub|onani|syahwat|jima|poligami|bunuh|politik|pilpres|perang/i;
export const videoMode = m => { const r = VIDEO[m]; if (!r) return []; const h = {}; return daftarVideo().filter(v => v.i && r.test(v.j) && !(m !== "dewasa" && TAHAN.test(v.j)) && (h[v.s] = (h[v.s] || 0) + 1) <= 4).slice(0, 16); };
const _ingat = {}; // kelompok terakhir tiap ruang, supaya kembali ke tempat yang sama
const ke = (s, p) => () => { bunyi("pilih"); nav.go(s, p || {}); };
/** baris besar: gambar, nama, keterangan pendek */
const Baris = ({ l }) => html`<div class="gi-baris">${l.map(([n, k, g, w, f]) => html`<button type="button" key=${n} style=${`--kw:${w}`} onClick=${f}><span class="kt" aria-hidden="true">${g[0] === "=" ? html`<b class="qb-h">${g.slice(1)}</b>` : html`<${Gb} n=${g} />`}</span><span><b>${n}</b><small>${k}</small></span><${Icon} n="right" s=${20} w=${2.6} /></button>`)}</div>`;
const Rak = ({ l }) => html`<div class="gi-layar">${l.map(f => html`<${KartuFilm} key=${f.id} f=${f} onClick=${() => bukaFilm(f.id)} />`)}</div>`;
const Kisi = ({ l, m }) => html`<div class="gi-ruang">${l.map(x => html`<${Ubin} key=${x.id} x=${x} m=${m} />`)}</div>`;

/** kelompok tiap ruang: [id, nama, isi] */
function kelompok(r, m) {
  const film = filmMode(m), sirah = film.filter(f => f.id.startsWith("s-")), main = mainMode(m), kecil = m === "balita";
  const vd = r === "tonton" ? videoMode(m) : [];
  if (r === "tonton") return [["film", "Film", () => html`<${Rak} l=${film.filter(f => !f.id.startsWith("s-"))} />`], ["sirah", "Sirah Nabi", () => html`<${Rak} l=${sirah} />${kecil ? null : html`<button type="button" class="gi-garis" onClick=${ke("kuisLangkah", { j: "cerita", id: "garis" })}><span aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>Susun garis waktu sirah</b><${Icon} n="right" s=${20} w=${2.6} /></button>`}`], kecil ? null : ["cerita", "Cerita pilihan", () => html`<${DaftarCerita} />`], vd.length ? ["video", "Video", () => html`<div class="vd-grid gr-vd">${vd.map(v => html`<${KartuV} key=${v.i} v=${v} lebar />`)}</div>`] : null].filter(Boolean);
  if (r === "karya") return [["karya", "", () => html`<${Kisi} l=${main.filter(x => x.r === "seni")} m=${m} /><${RakKarya} />`]];
  if (r === "main") return [...RUANG.filter(x => x[0] !== "seni" && main.some(y => y.r === x[0])).map(([id, n]) => [id, n.split(" ")[0], () => html`<${Kisi} l=${main.filter(x => x.r === id)} m=${m} />`]), kecil ? null : ["lain", "Lainnya", () => html`<${Baris} l=${[["Pilah kartu", "Seret ke keranjang yang tepat", "tas", "#C2571A", ke("kuisPilah")], ["Permainan bertingkat", "Susun ayat, pasangkan, dan simulasi", "bola", "#2766B5", ke("kuisPermainan")], ["Main bersama", "2 sampai 4 orang, satu HP", "rumah", "#B0432B", ke("kuisKeluarga")]]} />`]].filter(Boolean);
  if (r === "quran") { const huruf = [["Huruf kembar", "Cari huruf hijaiyah yang sama", "=ب", "#2F7FC1", ke("kuisBalita", { g: "huruf" })], ["Hewan di Al-Qur'an", "Cari hewan yang disebut", "unta", "#7A5BC0", ke("kuisBalita", { g: "hewan" })], ["Dengar surah", "Ayat demi ayat bersama qari", "telinga", "#0E6B5D", ke("kuisBalita", { g: "dengar" })]], ibadah = [["Petualangan", "14 perhentian yang dipandu", "masjid", "#1E7564", ke("kuisPeta")], ["Praktik ibadah", "Tonton, lalu tirukan", "air", "#0E7490", ke("kuisPraktik")], ["Sambung ayat", "Hafalan per surah, tiga level", "buku", "#6E3A86", () => bukaGame("sambung")]]; return [["quran", "", () => html`<${Baris} l=${kecil ? huruf : m === "anak" ? [...ibadah, ...huruf] : ibadah} />`]]; }
  if (r === "kuis") { const hs = hasilSaya(); return [["kuis", "", () => html`<${Baris} l=${[["Kuis bertingkat", "Pilih tema, lalu naik level", "bintang", "#0E6B5D", ke("kuisRak")], ["Kuis bersama hari ini", hs ? `Skormu ${hs.skor} dari 5` : "Lima soal yang sama untuk semua", "matahari", "#9A6A0B", ke("kuis", { bersama: 1 })], ["Main bersama", "2 sampai 4 orang, satu HP", "rumah", "#B0432B", ke("kuisKeluarga")], ["Kuis kilat", "Jawab sebanyak mungkin", "roket", "#6E3A86", () => bukaGame("kilat")]]} />`]]; }
  return [["cetak", "", () => html`<${RakCetakBalita} m=${m} />`]];
}
const AJAK = { karya: "Mau membuat apa hari ini?", main: "Pilih permainannya.", tonton: "Duduk yang nyaman, lalu pilih.", quran: "Belajar sambil bermain.", kuis: "Siap menjawab?", cetak: "Lihat dulu, lalu simpan jadi PDF." };
export function KuisRuang({ r = "main" }) {
  useApp(); usePaketGambar(); const m = idGol(), P = pintu(r) || pintu("main"), l = kelompok(r, m), kc = r + m, [g, setG] = useState(_ingat[kc] || l[0][0]), kini = l.find(x => x[0] === g) || l[0];
  useEffect(() => { _ingat[kc] = kini[0]; }, [kini[0]]);
  return html`<div class=${`kl kbn qz gr r-${r} m-${m}`} style=${`--kw:${P[1]}`}><${Panggung} judul=${P[0]} lagu="rumah"><p class="qz-pg-k">${AJAK[r]}</p></${Panggung}><div class="wrap qz-isi">
    ${l.length > 1 ? html`<div class="gr-pil" role="tablist" data-tanpa-tarik>${l.map(([id, n]) => html`<button type="button" role="tab" key=${id} aria-selected=${kini[0] === id} class=${kini[0] === id ? "on" : ""} onClick=${e => { bunyi("ketuk"); setG(id); try { e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); } catch (x) { } }}>${n}</button>`)}</div>` : null}
    <div class="gr-isi" key=${kini[0] + m}>${kini[2]()}</div></div></div>`;
}
