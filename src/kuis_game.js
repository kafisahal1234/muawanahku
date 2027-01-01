// v8.99 Permainan Kuis Islami (keputusan pengguna 22 Des 2026: "lebih seru, hidup, kreatif, animatif"). Layar kuisGame {g}:
//  susun = Susun Ayat (ketuk kata sampai menjadi ayat; kata yang keliru ditolak, jadi yang tampil selalu susunan yang benar)
//  tebak = Tebak Surah (ayat terbuka sedikit demi sedikit; makin sedikit kata yang dibuka makin besar poinnya)
//  kartu = Kartu Pasangan (balik kartu: nama surah atau Asmaul Husna dengan artinya)
//  geser = Benar atau Salah (geser kartu pernyataan ke kanan atau kiri)
//  jejak, panen, simak = kuis_game2.js (v9.2). Satu permainan tiap hari jadi pilihan hari ini: poinnya 2 kali lipat.
//  kilat = kuis_kilat.js (v9.50), tantangan pilihan 60 detik.
// Selain Kilat tidak ada waktu; semuanya tanpa nyawa; bersuara (kuis_suara.js). Isi TIDAK dikarang: teks ayat mushaf Kemenag (paket harian), data surah, Asmaul Husna, dan soal benar/salah kuis yang bersumber kitab.
// Tingkat 1–5 per permainan naik setelah dapat minimal 2 bintang.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { SURAH } from "./quran_meta.js";
import { pasangHuruf } from "./quran.js";
import { rng, acak, namaSurah, hariKe } from "./hariini.js";
import { useKuis } from "./kuis_rupa.js";
import { ambil, pengecoh, mirip } from "./kuis.js";
import { data, simpan, catatMain, getar, puji, Kepala, Bintang3, Angka, Beruntun, Rayakan, catatMisi, klaimMisi, HADIAH_MISI } from "./kuis_dasar.js";
import { bunyi, sorak, sorakBenar, semangat, bacaNanti, izinAyat, hentiAyat, TombolAyat } from "./kuis_suara.js";
import { buatJejak, buatPanen, buatSimak, Jejak, Panen, Simak } from "./kuis_game2.js";
import { buatKilat, Kilat } from "./kuis_kilat.js";
import { Daun, Lebah } from "./kebun.js";
import { PILIH_TEMA, idGol } from "./kuis_gol.js";
import { benarSalahBank } from "./kuis_campur.js";
import { BarisJuara } from "./kuis_juara.js";

export const GAME = [
  { id: "sambung", n: "Sambung Ayat", ket: "Hafalan per surah, 3 level", w: "#7A3B8F", m: "#F1E4F6" },
  { id: "kilat", n: "Kilat 60 Detik", ket: "Jawab sebanyak-banyaknya", w: "#C2371F", m: "#FFE4DC" },
  { id: "susun", n: "Susun Ayat", ket: "Susun kata menjadi ayat", w: "#1F5E93", m: "#DDEAF6" },
  { id: "jejak", n: "Jejak Ayat", ket: "Tarik jari mengikuti ayat", w: "#8A5A12", m: "#F8ECD3" },
  { id: "panen", n: "Panen Buah", ket: "Petik yang sesuai", w: "#2F7A3E", m: "#DFF1DD" },
  { id: "simak", n: "Simak Qari", ket: "Dengar, lalu tebak", w: "#A03A5C", m: "#FAE3EA" },
  { id: "tebak", n: "Tebak Surah", ket: "Dari beberapa kata saja", w: "#5B4A9E", m: "#E8E4F7" },
  { id: "kartu", n: "Kartu Pasangan", ket: "Balik kartu, cari artinya", w: "#0E6B5D", m: "#DAF0E9" },
  { id: "geser", n: "Benar atau Salah", ket: "Geser kartu kanan atau kiri", w: "#A24A24", m: "#FBE7DC" },
];
export const gameHariIni = () => GAME[hariKe() % GAME.length].id;
const MAKS_TK = 5, MUSHAF = "Mushaf Al-Qur'an Standar Indonesia (Kemenag RI)";
const rentang = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), acakR = (l, r) => acak(l, Math.floor(r() * 1e9));
const tingkat = g => Math.min(MAKS_TK, ((data().g || {})[g] || {}).tk || 1);
let _s = null; // permainan berjalan (di luar layar supaya kembali dari Al-Qur'an tidak mengulang)
export const bukaGame = g => { _s = null; bunyi("pilih"); if (g === "sambung") return nav.go("kuisSambung", {}); sorak("mulai"); if (g === "simak") izinAyat(); nav.go("kuisGame", { g }); };

// gambar kecil di kartu menu permainan
export function GambarGame({ g }) {
  const kt = (x, y, w, c, k) => html`<rect class=${"gg" + k} x=${x} y=${y} width=${w} height="17" rx="6" fill=${c} />`, garis = (x, y, w) => html`<rect x=${x} y=${y} width=${w} height="4" rx="2" fill="#fff" opacity=".85" />`;
  const isi = g === "kilat" ? html`<circle cx="60" cy="34" r="25" fill="#fff" /><rect x="54" y="2" width="12" height="8" rx="3" fill="#FFD166" /><circle cx="60" cy="34" r="19" fill="#FFE4DC" /><path class="gg1" d="M65 18L51 37h9l-4 14 14-19h-9z" fill="#F08A1C" stroke="#F08A1C" stroke-width="2" stroke-linejoin="round" /><g stroke="#FFD166" stroke-width="4.500" stroke-linecap="round"><path class="gg3" d="M14 24h12M8 36h14M16 48h10" /><path class="gg4" d="M94 24h12M98 36h14M94 48h10" /></g>` : g === "sambung" ? html`<rect x="22" y="5" width="76" height="54" rx="9" fill="#FFF8E7" />${[[72, 14, 18], [50, 14, 18], [30, 14, 16]].map(([x, y, w]) => html`<rect x=${x} y=${y} width=${w} height="6" rx="3" fill="#7A3B8F" />`)}<rect x="64" y="28" width="26" height="6" rx="3" fill="#7A3B8F" /><g class="gg2"><rect x="30" y="25" width="30" height="12" rx="5" fill="#F3BE52" /></g><g fill="#D9C3E2"><rect x="58" y="44" width="32" height="6" rx="3" /><rect x="32" y="44" width="22" height="6" rx="3" /></g>`
    : g === "susun" ? html`${kt(72, 12, 34, "#FFD166", 1)}${garis(80, 18.5, 18)}${kt(36, 12, 32, "#7FC8F8", 2)}${garis(43, 18.5, 18)}<rect x="8" y="12" width="24" height="17" rx="6" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".8" />${kt(22, 40, 30, "#8EE3B5", 3)}${garis(28, 46.5, 18)}${kt(58, 40, 38, "#FFA69E", 4)}${garis(66, 46.5, 22)}`
    : g === "jejak" ? html`<path d="M24 16h36v32h38" stroke="#FFE08A" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" />${[[10, 7], [46, 7], [82, 7], [10, 39], [46, 39], [82, 39]].map(([x, y], i) => html`<rect x=${x} y=${y} width="28" height="18" rx="7" fill=${[0, 1, 4, 5].includes(i) ? "#fff" : "rgba(255,255,255,.35)"} />`)}<g class="gg1"><circle cx="96" cy="48" r="6" fill="#4A3110" /><circle cx="102" cy="48" r="5" fill="#F6B92C" /></g>`
    : g === "panen" ? html`<ellipse cx="60" cy="26" rx="46" ry="23" fill="#6DBB68" /><g class="gg1"><circle cx="34" cy="26" r="9" fill="#F0B429" /></g><g class="gg3"><circle cx="60" cy="20" r="9" fill="#E4572E" /></g><g class="gg4"><circle cx="86" cy="28" r="9" fill="#F0B429" /></g><path d="M36 46h48l-6 15H42z" fill="#E0A95B" />`
    : g === "simak" ? html`<rect x="51" y="8" width="18" height="30" rx="9" fill="#fff" /><path d="M43 29a17 17 0 0 0 34 0M60 46v10M50 57h20" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" /><g stroke="#FFD166" stroke-width="4.500" stroke-linecap="round"><path class="gg1" d="M30 22v18" /><path class="gg2" d="M20 27v8" /><path class="gg3" d="M90 22v18" /><path class="gg4" d="M100 27v8" /></g>`
    : g === "tebak" ? html`<path d="M60 17C48 9 30 8 16 12v38c14-4 32-3 44 5 12-8 30-9 44-5V12C90 8 72 9 60 17z" fill="#FFF8E7" /><path d="M60 17v38" stroke="#D9C9A0" stroke-width="2" /><g fill="#5B4A9E"><rect x="70" y="20" width="25" height="4" rx="2" /><rect x="80" y="29" width="15" height="4" rx="2" /></g><g fill="#D8CFF1" class="gg2"><rect x="68" y="38" width="27" height="4" rx="2" /><rect x="25" y="20" width="26" height="4" rx="2" /><rect x="25" y="29" width="26" height="4" rx="2" /><rect x="25" y="38" width="26" height="4" rx="2" /></g>`
    : g === "kartu" ? html`<g class="gg1"><rect x="26" y="8" width="34" height="46" rx="8" fill="#F3BE52" transform="rotate(-10 43 31)" /><path d="M43 20l3 7.5 7.5 3-7.5 3-3 7.5-3-7.5-7.5-3 7.5-3z" fill="#B98420" transform="rotate(-10 43 31)" /></g><g class="gg3"><rect x="60" y="9" width="34" height="46" rx="8" fill="#fff" transform="rotate(9 77 32)" /><g transform="rotate(9 77 32)" fill="#0E6B5D"><rect x="68" y="24" width="18" height="4" rx="2" /><rect x="71" y="33" width="12" height="4" rx="2" /></g></g>`
    : html`<rect x="34" y="13" width="52" height="42" rx="9" fill="#fff" opacity=".45" transform="rotate(-6 60 34)" /><g class="gg4"><rect x="34" y="11" width="52" height="42" rx="9" fill="#fff" transform="rotate(7 60 32)" /><path d="M50 33l7 7 14-15" stroke="#2A9D63" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round" /></g><path d="M18 26l-7 7 7 7M102 26l7 7-7 7" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".9" />`;
  return html`<svg class="gm-gb" viewBox="0 0 120 64" aria-hidden="true">${isi}</svg>`;
}

// ---------- menyusun soal ----------
// kata = potongan berspasi; tanda waqaf yang berdiri sendiri ikut kata sebelumnya
export const kataAyat = t => t.split(" ").reduce((a, w) => { if (a.length && !/[\u0621-\u064A\u0671]/.test(w)) a[a.length - 1] += " " + w; else a.push(w); return a; }, []);
export const PANJANG = [[3, 4], [4, 5], [5, 6], [6, 8], [7, 12]], SURAH_TK = [[1, ...rentang(105, 114)], [1, ...rentang(97, 114)], rentang(91, 114), rentang(84, 114), rentang(78, 114)];
export const semuaAyat = (H, set) => set.flatMap(s => (H.pendek[s] || []).map((t, i) => ({ s, a: i + 1, t, k: kataAyat(t) })));
function buatSusun(H, tk, r) {
  const [lo, hi] = PANJANG[tk - 1], c = acakR(semuaAyat(H, SURAH_TK[tk - 1]), r).filter(x => x.k.length >= lo && x.k.length <= hi && new Set(x.k).size >= 3), out = [];
  c.forEach(x => { if (out.length < 5 && !out.some(y => y.t === x.t || (y.s === x.s && c.length > 25))) out.push(x); });
  return out.sort((a, b) => a.k.length - b.k.length).map(x => { let u; for (let i = 0; i < 9; i++) { u = acakR(x.k.map((w, j) => ({ w, j })), r); if (u.some((y, j) => y.w !== x.k[j])) break; } return { ...x, acak: u, lalu: x.a > 1 ? H.pendek[x.s][x.a - 2] : "" }; });
}
function buatTebak(H, tk, r) {
  const set = SURAH_TK[tk - 1], semua = semuaAyat(H, rentang(78, 114).concat(1)), jml = {}; semua.forEach(x => { (jml[x.t] = jml[x.t] || new Set()).add(x.s); });
  const gab = {}; semua.forEach(x => { gab[x.s] = (gab[x.s] || "") + " " + x.t; });
  const c = acakR(semua.filter(x => set.includes(x.s) && x.k.length >= 4 && jml[x.t].size === 1), r), out = [];
  c.forEach(x => { if (out.length >= 5 || out.some(y => y.s === x.s)) return; const awal = x.k.slice(0, 2).join(" "), sl = acakR(set.filter(s => s !== x.s && !(gab[s] || "").includes(awal)), r).slice(0, 3); if (sl.length === 3) out.push({ ...x, opsi: acakR([x.s, ...sl], r) }); });
  return out;
}
function buatKartu(H, tk, r) {
  const pas = tk % 2 ? pengecoh(r, tk === 1 ? rentang(99, 114) : tk === 3 ? rentang(78, 114) : [...rentang(2, 77)], (s, o) => SURAH[s - 1][2].length <= 24 && !o.some(y => mirip(SURAH[y - 1][2], SURAH[s - 1][2]) || SURAH[y - 1][2] === SURAH[s - 1][2]), 6).map(s => [namaSurah(s), SURAH[s - 1][2], ""])
    : pengecoh(r, H.asma.slice(tk === 2 ? 0 : 33, tk === 2 ? 40 : 99), (c, o) => c[2].length <= 26 && !o.some(y => mirip(y[2], c[2])), 6).map(x => [x[0], x[2], x[1]]);
  return { jenis: tk % 2 ? "Nama surah dan artinya" : "Asmaul Husna dan artinya", pas, kartu: acakR(pas.flatMap((p, i) => [{ i, t: p[0], ar: p[2] }, { i, t: p[1], arti: 1 }]), r) };
}
function buatGeser(H, tk, r) {
  const lihat = data().lihat, bank = Object.entries(H.kuis || {}).filter(([t]) => PILIH_TEMA[idGol()].includes(t)).flatMap(([t, lv]) => lv.flatMap((l, i) => l.map((q, j) => ({ q, kunci: `${t}${i + 1}.${j}` })))).filter(x => x.q.k === "b").map(x => ({ ...x, z: (lihat[x.kunci] || 0) + r() * 0.9 })).sort((a, b) => a.z - b.z);
  const out = [...bank.slice(0, 3).map(x => ({ kunci: x.kunci, t: x.q.t, y: x.q.y, j: x.q.j, s: x.q.s })), ...benarSalahBank(H, PILIH_TEMA[idGol()], r, 3)], set = tk < 3 ? [1, ...rentang(93, 114)] : [1, 2, 12, 18, 36, 55, 56, 67, ...rentang(78, 114)];
  acakR(["arti", "ayat", "jenis"], r).forEach(jn => { const s = ambil(r, set.filter(v => !out.some(o => o.sr === v))), [, , arti, n, gol] = SURAH[s - 1], y = r() < 0.5 ? 1 : 0, nm = "Surah " + namaSurah(s);
    if (jn === "arti") { const lain = ambil(r, set.filter(v => !mirip(SURAH[v - 1][2], arti) && SURAH[v - 1][2] !== arti)); out.push({ sr: s, t: `${nm} artinya "${y ? arti : SURAH[lain - 1][2]}".`, y, j: `${nm} artinya "${arti}".`, s: MUSHAF }); }
    else if (jn === "ayat") { const b = y ? n : Math.max(3, n + ambil(r, [-2, -1, 1, 2, 3])), v = b === n && !y ? n + 1 : b; out.push({ sr: s, t: `${nm} terdiri dari ${v} ayat.`, y, j: `${nm} terdiri dari ${n} ayat.`, s: MUSHAF }); }
    else { const lain = gol === "Makkiyah" ? "Madaniyah" : "Makkiyah"; out.push({ sr: s, t: `${nm} termasuk surah ${y ? gol : lain}.`, y, j: `${nm} termasuk surah ${gol}.`, s: MUSHAF }); } });
  pengecoh(r, H.asma, (c, o) => !o.some(y => mirip(y[2], c[2])), 4).forEach((c, i, l) => { if (i % 2) return; const y = r() < 0.5 ? 1 : 0; out.push({ t: `${c[0]} berarti "${y ? c[2] : l[i + 1][2]}".`, ar: c[1], y, j: `${c[0]} berarti "${c[2]}".`, s: "Asmaul Husna, HR. At-Tirmidzi" }); });
  return acakR(out, r);
}
const BUAT = { jejak: buatJejak, panen: buatPanen, simak: buatSimak, susun: buatSusun, tebak: buatTebak, kartu: buatKartu, geser: buatGeser, kilat: (H, tk, r) => buatKilat(H, tk, r) };
export const susunGame = (H, g, tk, seed) => BUAT[g](H, tk, rng(seed));

// ---------- permainan ----------
export const Ruas = ({ s, n }) => html`<div class="gm-ruas" role="img" aria-label=${`${s.jw.length} dari ${n} selesai`}>${rentang(1, n).map((_, i) => html`<i class=${s.jw[i] ? (s.jw[i].ok ? "ok" : "no") : i === s.jw.length ? "kini" : ""}></i>`)}<span class="gm-lbk" style=${`width:${100 / n}%;transform:translateX(${Math.min(n - 1, s.jw.length ? s.jw.length - (s.jw[s.i] ? 1 : 0) : 0) * 100}%)`}><${Lebah} key=${s.jw.length} mood=${s.jw.length && s.jw[s.jw.length - 1] ? (s.jw[s.jw.length - 1].ok ? "ok" : "no") : ""} s=${26} /></span></div>`;
export function Kaki({ ok, judul, poin, children, onLanjut, akhir }) {
  return html`<div class=${"kl-kaki" + (ok ? " ok" : "")} role="status"><div><p class="kl-kaki-j"><b>${judul}</b>${poin ? html`<span>+${poin} poin</span>` : null}</p>${children}<button type="button" class="kl-lanjut" onClick=${() => { hentiAyat(); bunyi("ketuk"); onLanjut(); }}>${akhir ? "Lihat hasil" : "Lanjut"}</button></div></div>`;
}
export const jawabSoal = (s, j, segar) => { izinAyat(); s.jw.push(j); s.run = j.ok ? s.run + 1 : 0; s.poin += j.poin || 0; getar(j.ok ? 12 : 20); bunyi(j.ok ? "benar" : "salah", s.run); if (j.ok) sorakBenar(s.run); else semangat(); if (j.ok) catatMisi("r", s.run); segar(); };
export const maju = (s, n, segar) => { if (s.i < n - 1) s.i++; else tutup(s, s.jw.filter(j => j.ok).length, n); segar(); };
function Susun({ s, segar }) {
  const q = s.q[s.i], n = s.q.length, jw = s.jw[s.i], [isi, setIsi] = useState(jw ? q.acak.map(x => x.j).sort((a, b) => a - b) : []), [keliru, setKeliru] = useState(0), [goyang, setGoyang] = useState(-1), [macet, setMacet] = useState(0);
  const k = isi.length, ketuk = x => {
    if (jw || isi.includes(x.j)) return;
    if (x.w === q.k[k]) { const u = [...isi, x.j]; setIsi(u); setMacet(0); getar(8); if (u.length < q.k.length) bunyi("kata", k); else { jawabSoal(s, { ok: keliru <= 1, poin: keliru === 0 ? 12 : keliru === 1 ? 8 : 3 }, segar); bacaNanti(q.s, q.a); } }
    else { setKeliru(keliru + 1); setMacet(macet + 1); setGoyang(x.j); getar(20); bunyi("batal"); setTimeout(() => setGoyang(-1), 420); }
  };
  return html`<${Ruas} s=${s} n=${n} /><div class="kl-soal"><h2>QS. ${namaSurah(q.s)} ayat ${q.a}</h2>${q.lalu ? html`<p class="kl-cara">Lanjutan dari ayat ini:</p><p class="gm-lalu" dir="rtl">${q.lalu}</p>` : html`<p class="kl-cara">Ayat pertama surah ini.</p>`}
    <p class=${"gm-ayat" + (jw ? " jadi" : "")} dir="rtl" aria-live="polite">${isi.map((_, i) => html`<span key=${i}>${q.k[i]} </span>`)}${jw ? html`<${Daun} />` : html`<i aria-hidden="true"></i>`}</p>
    ${jw ? null : html`<p class="kl-cara">${macet >= 2 ? "Kata berikutnya sudah ditandai." : k ? "Ketuk kata berikutnya." : "Ketuk kata yang pertama."}</p>`}
    <div class="gm-kata" dir="rtl">${q.acak.map(x => html`<button type="button" key=${x.j} class=${(isi.includes(x.j) ? "pakai" : "") + (goyang === x.j ? " goyang" : "") + (macet >= 2 && !isi.includes(x.j) && x.w === q.k[k] ? " bantu" : "")} disabled=${!!jw || isi.includes(x.j)} onClick=${() => ketuk(x)}>${x.w}</button>`)}</div></div>
    ${jw ? html`<${Kaki} ok=${jw.ok} judul=${jw.ok ? puji(s.i, s.run) : "Ayatnya sudah tersusun"} poin=${jw.poin} akhir=${s.i === n - 1} onLanjut=${() => maju(s, n, segar)}>${jw.ok ? null : html`<p>Lebih dari satu kali keliru, jadi belum dihitung benar.</p>`}<div class="gm-dua"><${TombolAyat} s=${q.s} a=${q.a} /><button type="button" onClick=${() => nav.go("quranAyat", { s: q.s, a: q.a })}>Buka ayatnya</button></div></${Kaki}>` : null}`;
}
const NILAI = [15, 12, 9, 6];
function Tebak({ s, segar }) {
  const q = s.q[s.i], n = s.q.length, jw = s.jw[s.i], [buka, setBuka] = useState(jw ? q.k.length : 2), nilai = NILAI[Math.min(3, Math.floor((buka - 1) / 2))];
  return html`<${Ruas} s=${s} n=${n} /><div class="kl-soal"><div class="gm-tb"><h2>Potongan ayat surah apa?</h2>${jw ? null : html`<span key=${nilai}>${nilai} poin</span>`}</div>
    <p class=${"gm-ayat tebak" + (jw ? " jadi" : "")} dir="rtl">${q.k.map((w, i) => (i < buka || jw ? html`<span key=${"b" + i}>${w} </span>` : html`<em key=${"t" + i} style=${`width:${Math.min(90, 22 + w.length * 4)}px`} aria-hidden="true"></em>`))}${jw && jw.ok ? html`<${Daun} />` : null}</p>
    ${jw ? null : html`<button type="button" class="kl-bantu" disabled=${buka >= q.k.length} onClick=${() => { setBuka(Math.min(q.k.length, buka + 2)); getar(8); bunyi("daun"); }}>${buka < q.k.length ? "Buka 2 kata lagi" : "Semua kata sudah terbuka"}</button>`}
    <div class="gm-empat">${q.opsi.map(v => html`<button type="button" key=${v} class=${"kl-op" + (!jw ? "" : v === q.s ? " benar" : v === jw.v ? " salah" : " redup")} disabled=${!!jw} onClick=${() => { jawabSoal(s, { ok: v === q.s, v, poin: v === q.s ? nilai : 0 }, segar); bacaNanti(q.s, q.a); }}><span>${namaSurah(v)}</span></button>`)}</div></div>
    ${jw ? html`<${Kaki} ok=${jw.ok} judul=${jw.ok ? puji(s.i, s.run) : "Belum tepat"} poin=${jw.poin} akhir=${s.i === n - 1} onLanjut=${() => maju(s, n, segar)}><p>QS. ${namaSurah(q.s)} ayat ${q.a}</p><div class="gm-dua"><${TombolAyat} s=${q.s} a=${q.a} /><button type="button" onClick=${() => nav.go("quranAyat", { s: q.s, a: q.a })}>Buka ayatnya</button></div></${Kaki}>` : null}`;
}
function Kartu({ s, segar }) {
  const { kartu, pas, jenis } = s.q, [buka, setBuka] = useState([]), [kata, setKata] = useState(""), w = useRef([]), dapat = s.dapat || (s.dapat = []);
  useEffect(() => () => w.current.forEach(clearTimeout), []);
  const nanti = (f, ms) => w.current.push(setTimeout(f, ms));
  const ketuk = i => {
    if (buka.length > 1 || buka.includes(i) || dapat.includes(kartu[i].i)) return; const b = [...buka, i]; setBuka(b); getar(6); bunyi("kartu"); if (b.length < 2) return;
    s.balik = (s.balik || 0) + 1; const [x, y] = b.map(j => kartu[j]);
    if (x.i === y.i) nanti(() => { dapat.push(x.i); s.poin += 5; getar([10, 40, 10]); bunyi("benar", dapat.length); sorakBenar(dapat.length); setKata(`${pas[x.i][0]}: ${pas[x.i][1]}`); setBuka([]); segar(); if (dapat.length === pas.length) nanti(() => { s.poin += s.balik <= 10 ? 20 : s.balik <= 15 ? 10 : 0; tutup(s, dapat.length, pas.length, s.balik <= 10 ? 3 : s.balik <= 15 ? 2 : 1); segar(); }, 1300); }, 420);
    else { nanti(() => bunyi("batal"), 480); nanti(() => { setBuka([]); bunyi("kartu"); }, 1150); }
  };
  return html`<div class="kl-soal"><div class="gm-tb"><h2>${jenis}</h2><span>${dapat.length} dari ${pas.length}</span></div><p class="kl-cara" role="status">${kata || "Balik dua kartu. Ingat letaknya, lalu temukan pasangannya."}</p>
    <div class="gm-meja">${kartu.map((k, i) => { const ada = dapat.includes(k.i), t = ada || buka.includes(i); return html`<button type="button" key=${i} class=${(t ? "buka" : "") + (ada ? " dapat w" + dapat.indexOf(k.i) : "")} style=${`--i:${i}`} aria-label=${t ? k.t : `Kartu ${i + 1}, tertutup`} disabled=${ada} onClick=${() => ketuk(i)}><span class="gm-isi"><span class="gm-blk" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 4l5.9 13.9L44 24l-14.1 6L24 44l-5.9-14L4 24l14.1-6.100z" /><path d="M10 10l8.5 3.5L24 4l5.5 9.5L38 10l-3.5 8.5L44 24l-9.5 5.5L38 38l-8.5-3.5L24 44l-5.5-9.5L10 38l3.5-8.5L4 24l9.5-5.5z" opacity=".45" /></svg></span><span class=${"gm-dpn" + (k.arti ? " arti" : "")}>${t ? html`${k.ar ? html`<em dir="rtl">${k.ar}</em>` : null}<b>${k.t}</b>` : null}</span></span>${ada && dapat[dapat.length - 1] === k.i ? html`<${Daun} />` : null}</button>`; })}</div>
    <p class="gm-ket">${s.balik ? `${s.balik} kali membalik. ` : ""}Sampai 10 kali dapat 3 bintang.</p></div>`;
}
function Geser({ s, segar }) {
  const n = s.q.length, i = s.jw.length, q = s.q[Math.min(i, n - 1)], el = useRef(null), g = useRef(null), [lempar, setLempar] = useState(null), lalu = i ? { q: s.q[i - 1], j: s.jw[i - 1] } : null, usai = i >= n;
  const w = useRef(0); useEffect(() => () => clearTimeout(w.current), []);
  const taruh = x => { const e = el.current; if (!e) return; e.style.transform = x ? `translateX(${x}px) rotate(${x / 22}deg)` : ""; e.style.setProperty("--gy", Math.max(0, Math.min(1, x / 90))); e.style.setProperty("--gn", Math.max(0, Math.min(1, -x / 90))); };
  const jawab = v => { if (lempar || usai) return; setLempar(v ? "ya" : "no"); bunyi("geser"); const ok = v === q.y; if (q.kunci) { const d = data(); d.lihat[q.kunci] = (d.lihat[q.kunci] || 0) + 1; simpan(); }
    w.current = setTimeout(() => { setLempar(null); jawabSoal(s, { ok, v, poin: ok ? 5 + (s.run >= 2 ? 2 : 0) : 0 }, segar); }, 240); izinAyat(); };
  const turun = e => { if (lempar || usai) return; g.current = { x: e.clientX, d: 0 }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } el.current.style.transition = "none"; };
  const gerak = e => { if (!g.current) return; g.current.d = e.clientX - g.current.x; taruh(g.current.d); };
  const lepas = e => { const p = g.current; if (!p) return; g.current = null; el.current.style.transition = ""; if (e.type !== "pointercancel" && Math.abs(p.d) > 80) { el.current.style.transform = ""; jawab(p.d > 0 ? 1 : 0); } else taruh(0); };
  return html`<${Ruas} s=${s} n=${n} /><div class="gm-tumpuk">${usai ? null : html`${i < n - 2 ? html`<div class="gm-kt b2" aria-hidden="true"></div>` : null}${i < n - 1 ? html`<div class="gm-kt b1" aria-hidden="true"></div>` : null}
      <div class=${"gm-kt" + (lempar ? " l-" + lempar : "")} key=${i} ref=${el} onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${lepas} onPointerCancel=${lepas}><span class="gm-cap ya" aria-hidden="true">Benar</span><span class="gm-cap no" aria-hidden="true">Salah</span>${q.ar ? html`<em dir="rtl">${q.ar}</em>` : null}<p>${q.t}</p></div>`}${usai ? html`<div class="gm-kt selesai"><p>Semua kartu sudah dijawab.</p></div>` : null}</div>
    ${usai ? html`<button type="button" class="kl-lanjut" onClick=${() => { tutup(s, s.jw.filter(j => j.ok).length, n); segar(); }}>Lihat hasil</button>` : html`<div class="gm-yn"><button type="button" class="no" onClick=${() => jawab(0)}><${Icon} n="x" s=${24} w=${3} />Salah</button><button type="button" class="ya" onClick=${() => jawab(1)}>Benar<${Icon} n="check" s=${24} w=${3} /></button></div>`}
    ${lalu ? html`<div class=${"gm-bahas" + (lalu.j.ok ? " ok" : "")} key=${"b" + i} role="status"><b>${lalu.j.ok ? puji(i, s.run) : "Belum tepat"}${lalu.j.poin ? html`<span>+${lalu.j.poin}</span>` : null}</b><p>${lalu.j.ok ? "" : html`<q>${lalu.q.t}</q> `}${lalu.q.j}</p><small>${lalu.q.s}</small></div>` : html`<p class="kl-cara gm-awal">Geser kartu ke kanan bila benar, ke kiri bila salah.</p>`}`;
}
const LAYAR = { jejak: Jejak, panen: Panen, simak: Simak, susun: Susun, tebak: Tebak, kartu: Kartu, geser: Geser, kilat: p => html`<${Kilat} ...${p} />` };

export function tutup(s, n, dari, b) {
  if (s.hasil) return; const bt = b || (n >= dari ? 3 : n >= dari * 0.8 ? 2 : n >= dari * 0.6 ? 1 : 0), d = data(), l = (d.g = d.g || {})[s.g] || { tk: 1, b: 0, n: 0 }, naikTk = bt >= 2 && s.tk < MAKS_TK && l.tk === s.tk;
  d.g[s.g] = { tk: naikTk ? s.tk + 1 : l.tk, b: Math.max(l.b, bt), n: l.n + 1 };
  const ganda = s.g === gameHariIni(); if (ganda) s.poin *= 2; catatMisi("g"); const naik = catatMain(s.poin); s.hasil = { n, dari, b: bt, naikTk, ganda, naik, misi: klaimMisi() }; getar(bt ? [14, 60, 14] : 20);
}
export function KuisGame({ g }) {
  useApp(); pasangHuruf(); const { H, err } = useKuis(), x = GAME.find(y => y.id === g) || GAME[0], [, ulang] = useState(0), segar = () => ulang(n => n + 1), gaya = `--kw:${x.w};--km:${x.m}`;
  if (H && (!_s || _s.g !== x.id)) { const tk = tingkat(x.id); _s = { g: x.id, tk, q: susunGame(H, x.id, tk, Date.now() & 0x7fffffff), i: 0, jw: [], run: 0, poin: 0, hasil: null, no: Date.now() }; }
  const s = H ? _s : null; useEffect(() => { window.scrollTo(0, 0); }, [s && s.no, s && s.i, s && !!s.hasil]);
  if (!s) return html`<div class="kl kl-m" style=${gaya}><${Kepala} judul=${x.n} /><div class="wrap kl-isi">${err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`;
  const P = LAYAR[x.id], lagi = () => { _s = null; bunyi("pilih"); sorak("lagi"); if (x.id === "simak") izinAyat(); segar(); }, h = s.hasil;
  if (h) return html`<div class="kl kl-m kl-hs" style=${gaya}><${Kepala} judul=${x.n} /><${Rayakan} h=${h} tingkat=${h.naik} /><div class="wrap kl-isi"><section class="kl-piala"><${Lebah} mood=${h.b ? "ok" : ""} kelas="piala" s=${38} /><${Bintang3} b=${h.b} /><h2>${h.b === 3 ? "MasyaAllah, luar biasa" : h.b ? "Bagus, selesai" : "Sedikit lagi"}</h2><p>${x.id === "kilat" ? `${h.n} jawaban benar dalam 60 detik.` : x.id === "kartu" ? `${h.dari} pasangan dalam ${s.balik} kali membalik.` : `${h.n} dari ${h.dari} benar.`}</p>
      <dl><div><dt>Poin</dt><dd><${Angka} n=${s.poin} awal="+" /></dd></div><div><dt>Tingkat</dt><dd>${s.tk} dari ${MAKS_TK}</dd></div><div><dt>Total poin</dt><dd><${Angka} n=${data().poin} jeda=${900} /></dd></div></dl>
      ${h.naikTk ? html`<p class="kl-naik">Tingkat ${s.tk + 1} terbuka</p>` : null}${h.ganda ? html`<p class="kl-naik misi">Pilihan hari ini, poinnya sudah 2 kali lipat</p>` : null}${h.misi ? html`<p class="kl-naik misi">Tugas kebun hari ini selesai: <b>+${HADIAH_MISI} poin</b></p>` : null}${h.naik ? html`<p class="kl-naik">Naik tingkat: <b>${h.naik}</b></p>` : null}</section><${BarisJuara} />
    <div class="kl-aksi"><button type="button" class="kl-lanjut" onClick=${lagi}>${h.naikTk ? `Main tingkat ${s.tk + 1}` : "Main lagi"}</button><button type="button" class="kl-kedua" onClick=${() => { _s = null; nav.back(); }}>Pilih permainan lain</button></div></div></div>`;
  return html`<div class=${"kl kl-m gm g-" + x.id} style=${gaya}><${Kepala} judul=${x.n} kanan=${s.run >= 2 ? html`<${Beruntun} n=${s.run} />` : html`<span class="gm-tk">Tingkat ${s.tk}</span>`} /><div class="wrap kl-isi"><${P} key=${s.no + "." + (x.id === "geser" || x.id === "kilat" ? 0 : s.i)} s=${s} segar=${segar} /></div></div>`;
}
if (typeof location !== "undefined" && location.hostname === "localhost") window.__kuisGame = { susunGame, sesi: () => _s };
