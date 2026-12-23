// v9.3 Sambung Surah (gagasan pengguna: permainan hafalan per juz dan surah, dengan atau tanpa bayangan ayat). Layar kuisSambung (pilih) dan kuisSambung {k, m} (main).
// Satu bagian = beberapa ayat berurutan (±45 kata); pemain mengetuk kata berikutnya sampai bagian itu selesai. m: 0 = dengan bayangan, 1 = dari hafalan, 2 = isi potongan yang hilang (v9.36).
// Teks = mushaf Kemenag (aset_quran/arab.json, tersimpan di HP). Bintang di HP: mq:kuis-main → sm {"<surah>.<bagian>.<m>": bintang}. Juz terakhir: smj, cara: smm.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, useSinyal, Icon, Kerangka, Confirm } from "./ui.js";
import { SURAH, JUZ } from "./quran_meta.js";
import { pasangHuruf, siapkanArab } from "./quran.js";
import { NAMA_AR } from "./quran_nama.js";
import { rng, acak, namaSurah } from "./hariini.js";
import { data, simpan, catatMain, getar, Kepala, Bintang, Bintang3, Angka, Rayakan, catatMisi, klaimMisi, HADIAH_MISI, tenang } from "./kuis_dasar.js";
import { bunyi, bacaAyat, izinAyat, hentiAyat, TombolAyat, semangat, sorak } from "./kuis_suara.js";
import { kataAyat, gameHariIni } from "./kuis_game.js";
import { Lebah, Daun } from "./kebun.js";
import { CariSemua } from "./cari.js";

let _t = null;
function useTeks() { const [, set] = useState(0), [err, setErr] = useState(""), sinyal = useSinyal(); useEffect(() => { if (_t) return; let hidup = true; setErr(""); siapkanArab().then(d => { _t = d.a; if (hidup) set(1); }).catch(e => hidup && setErr(e.message)); return () => { hidup = false; }; }, [sinyal]); return { T: _t, err }; }
const JUZ_URUT = [30, 29, ...Array.from({ length: 28 }, (_, i) => i + 1)], MIN = 45;
const juzDari = (s, a) => { let j = 1; JUZ.forEach(([x, y], i) => { if (s > x || (s === x && a >= y)) j = i + 1; }); return j; };
const _bg = {};
/** bagian sebuah surah: [[ayat awal, ayat akhir], …]; batasnya tetap karena bintang disimpan menurut nomor bagian */
export function bagian(T, s) {
  if (_bg[s]) return _bg[s]; const out = []; let awal = 1, n = 0; const l = T[s - 1].map(t => kataAyat(t).length), total = l.reduce((a, x) => a + x, 0), sisa = i => l.slice(i).reduce((a, x) => a + x, 0);
  if (total <= MIN * 1.7) return (_bg[s] = [[1, l.length]]);
  l.forEach((k, i) => { n += k; if (n >= MIN && sisa(i + 1) >= MIN * 0.6) { out.push([awal, i + 1]); awal = i + 2; n = 0; } }); if (awal <= l.length) out.push([awal, l.length]); return (_bg[s] = out);
}
const isiJuz = (T, j) => { const [s0] = JUZ[j - 1], s1 = j < 30 ? JUZ[j][0] : 114, out = []; for (let s = s0; s <= s1; s++) { const b = bagian(T, s).map((x, i) => ({ i, a: x[0], z: x[1] })).filter(x => juzDari(s, x.a) === j); if (b.length) out.push({ s, b, semua: bagian(T, s).length }); } return j === 30 ? out.reverse() : out; };
const bt = (s, i, m) => (data().sm || {})[`${s}.${i}.${m}`] || 0;
const polos = w => w.replace(/[^\u0621-\u064A\u0671]/g, "");
export function susunSambung(T, s, i, seed) {
  const r = rng(seed), [a, z] = bagian(T, s)[i], ayat = []; for (let n = a; n <= z; n++) ayat.push({ a: n, k: kataAyat(T[s - 1][n - 1]) });
  const kata = ayat.flatMap(x => x.k), unik = [...new Map(kata.concat(T[s - 1].slice(0, 12).flatMap(kataAyat), T[0].flatMap(kataAyat), T[113].flatMap(kataAyat)).map(w => [polos(w), w])).entries()];
  ayat.forEach(x => { x.o = x.k.map((w, n) => { const p = polos(w), dekat = [...new Map(x.k.slice(n + 1, n + 4).map(y => [polos(y), y])).entries()].filter(y => y[0] !== p), ada = new Set([p]), sl = []; [...acak(dekat, Math.floor(r() * 1e9)).slice(0, 2), ...acak(unik, Math.floor(r() * 1e9))].forEach(([q, y]) => { if (sl.length < 3 && q && !ada.has(q)) { ada.add(q); sl.push(y); } }); return acak([w, ...sl], Math.floor(r() * 1e9)); }); });
  // v9.36 "Isi yang hilang": satu potongan (1–4 kata) tiap ayat disembunyikan, kata [g0, g1)
  ayat.forEach(x => { const n = x.k.length, pj = Math.max(1, Math.min(4, Math.round(n * 0.35))); x.g0 = n <= pj ? 0 : Math.floor(r() * (n - pj + 1)); x.g1 = Math.min(n, x.g0 + pj); });
  return { ayat, jml: kata.length };
}
const GAYA = "--kw:#7A3B8F;--km:#F1E4F6";
let _m = null; // permainan berjalan
const mulai = (k, m, ganti) => { _m = null; data().sbk = { k, m }; simpan(); izinAyat(); bunyi("pilih"); (ganti ? nav.replace : nav.go).call(nav, "kuisSambung", { k, m }); };
const CARA = [["Ada bayangan", "Ayatnya terlihat samar"], ["Dari hafalan", "Tanpa bayangan, poin 2 kali"], ["Isi yang hilang", "Lengkapi potongan ayat yang disembunyikan"]];

export function KuisSambung({ k, m }) { return k ? html`<${Main} k=${k} m=${m || 0} />` : html`<${Pilih} />`; }
function Pilih() {
  useApp(); pasangHuruf(); const { T, err } = useTeks(), d = data(), [j, setJ] = useState(d.smj || 30), [m, setM] = useState(d.smm || 0), [buka, setBuka] = useState(0), [ulang, setUlang] = useState(0), rel = useRef(null);
  useEffect(() => { const e = rel.current && rel.current.querySelector(".on"); if (e) rel.current.scrollLeft = e.offsetLeft - rel.current.clientWidth / 2 + e.clientWidth / 2; }, [j]);
  const l = T ? isiJuz(T, j) : [], semua = l.flatMap(x => x.b.map(b => bt(x.s, b.i, m))), dapat = semua.reduce((a, x) => a + x, 0);
  // v9.38 kemajuan juz = bagian yang sudah berbintang dari ketiga cara; "Lanjutkan" = permainan terakhir
  const tiap = l.flatMap(x => x.b.flatMap(b => CARA.map((_, c) => (bt(x.s, b.i, c) ? 1 : 0)))), persen = tiap.length ? Math.round(tiap.reduce((a, x) => a + x, 0) / tiap.length * 100) : 0;
  const akhir = d.sbk && T && bagian(T, +d.sbk.k.split(".")[0])[+d.sbk.k.split(".")[1]] ? d.sbk : null;
  const gantiJuz = x => { setJ(x); setBuka(0); d.smj = x; simpan(); bunyi("ketuk"); };
  const punya = x => x.b.some(b => CARA.some((_, c) => bt(x.s, b.i, c)));
  const hapusSurah = s => { Object.keys(d.sm || {}).forEach(k => { if (k.startsWith(s + ".")) delete d.sm[k]; }); simpan(); setUlang(0); };
  return html`<div class="kl sbg" style=${GAYA}><${Kepala} judul="Sambung Ayat" /><div class="wrap kl-isi">
    <section class="sb-hero"><button type="button" class="sy-pdh" aria-label="Juz sebelumnya" disabled=${j === 1} onClick=${() => gantiJuz(j - 1)}><${Icon} n="left" s=${24} w=${2.8} /></button><span class="sb-cincin" style=${`--p:${persen}`} role="img" aria-label=${`Juz ${j} selesai ${persen} persen`}><b>${persen}%</b></span><div><h2>Juz ${j}</h2><p>Ketuk kata berikutnya sampai ayatnya lengkap. Tiga level tiap surah.</p></div><button type="button" class="sy-pdh" aria-label="Juz berikutnya" disabled=${j === 30} onClick=${() => gantiJuz(j + 1)}><${Icon} n="right" s=${24} w=${2.8} /></button></section>
    ${akhir ? html`<button type="button" class="sb-lanjut" onClick=${() => mulai(akhir.k, akhir.m)}><${Icon} n="play" s=${22} /><span><b>Lanjutkan</b><small>${namaSurah(+akhir.k.split(".")[0])}, level ${akhir.m + 1}</small></span></button>` : null}
    <div class="sb-cara" role="radiogroup" aria-label="Cara bermain">${CARA.map(([n, ket], i) => html`<button type="button" key=${i} role="radio" aria-checked=${m === i} class=${m === i ? "on" : ""} onClick=${() => { setM(i); d.smm = i; simpan(); bunyi("ketuk"); }}><i aria-hidden="true" dir="rtl"><u></u><u></u><u class="s"></u></i><em>Level ${i + 1}</em><b>${n}</b><small>${ket}</small></button>`)}</div>
    <div class="sb-juz" ref=${rel} role="group" aria-label="Pilih juz">${JUZ_URUT.map(x => html`<button type="button" key=${x} aria-pressed=${x === j} class=${x === j ? "on" : ""} onClick=${() => gantiJuz(x)}><small>Juz</small><b>${x}</b></button>`)}</div>
    ${T ? html`<p class="sb-jml"><${Icon} n="star" s=${17} />${dapat} dari ${semua.length * 3} bintang di Juz ${j}</p><ul class="sb-dft" key=${j}>${l.map(x => { const satu = x.b.length === 1, nl = x.b.map(b => bt(x.s, b.i, m)), sd = nl.filter(Boolean).length, bk = buka === x.s;
      return html`<li key=${x.s}><button type="button" class="sb-sr" aria-expanded=${satu ? null : bk} onClick=${() => { if (satu) mulai(`${x.s}.${x.b[0].i}`, m); else { bunyi("ketuk"); setBuka(bk ? 0 : x.s); } }}><span class="sb-no">${x.s}</span><span class="sb-nm"><b>${namaSurah(x.s)}</b>${satu ? html`<${Bintang} n=${nl[0]} s=${17} />` : html`<small>${sd} dari ${x.b.length} bagian selesai</small>`}</span><span class="sb-lv" role="img" aria-label=${`Level selesai: ${CARA.filter((_, c) => x.b.every(b => bt(x.s, b.i, c))).length} dari 3`}>${CARA.map((_, c) => html`<i key=${c} class=${x.b.every(b => bt(x.s, b.i, c)) ? "ok" : x.b.some(b => bt(x.s, b.i, c)) ? "sbg" : ""}></i>`)}</span><em dir="rtl">${NAMA_AR[x.s - 1]}</em></button>${punya(x) ? html`<button type="button" class="sb-ulang" onClick=${() => setUlang(x.s)}>Ulang surah ini</button>` : null}
        ${bk && !satu ? html`<div class="sb-bg">${x.b.map((b, n) => html`<button type="button" key=${b.i} class=${nl[n] ? "ok" : ""} onClick=${() => mulai(`${x.s}.${b.i}`, m)}><b>${b.a === b.z ? `Ayat ${b.a}` : `Ayat ${b.a} sampai ${b.z}`}</b><${Bintang} n=${nl[n]} s=${15} /></button>`)}</div>` : null}</li>`; })}</ul>` : err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${6} />`}<${Confirm} open=${!!ulang} danger title="Ulang surah ini?" text=${ulang ? `Bintang ${namaSurah(ulang)} dihapus. Poin tetap ada.` : ""} yes="Ulang" onNo=${() => setUlang(0)} onYes=${() => hapusSurah(ulang)} /></div></div>`;
}
function Main({ k, m }) {
  useApp(); pasangHuruf(); const { T, err } = useTeks(), [, ulang] = useState(0), segar = () => ulang(n => n + 1), [s, i] = k.split(".").map(Number), kini = useRef(null), w = useRef(0), [goyang, setGoyang] = useState("");
  if (T && (!_m || _m.k !== k || _m.m !== m)) _m = { k, m, ...susunSambung(T, s, i, Date.now() & 0x7fffffff), n: 0, p: 0, sudah: 0, keliru: 0, macet: 0, no: Date.now(), hasil: null };
  if (T && _m.m === 2 && !_m.siap) { _m.siap = true; _m.p = _m.ayat[0].g0; _m.jml = _m.ayat.reduce((a, q) => a + q.g1 - q.g0, 0); }
  const x = T ? _m : null;
  useEffect(() => () => clearTimeout(w.current), []);
  useEffect(() => { if (x && x.n && !x.hasil && kini.current) kini.current.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); else window.scrollTo(0, 0); }, [x && x.n, x && x.no, x && !!x.hasil]);
  if (!x) return html`<div class=${"kl kl-m sbg sb-main sy sy-" + m} style=${GAYA}><${Kepala} judul=${namaSurah(s)} /><div class="wrap kl-isi">${err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${5} />`}</div></div>`;
  if (x.hasil) return html`<${Selesai} x=${x} s=${s} i=${i} T=${T} />`;
  const y = x.ayat[x.n], benar = y.k[x.p], sisa = x.tunjuk === undefined ? (x.tunjuk = 3) : x.tunjuk, pilih = (v, e) => {
    if (x.jeda) return;
    if (v !== benar) { x.keliru++; x.macet++; x.run = 0; setGoyang(v); getar(20); bunyi("salah"); if (x.macet === 2) semangat(); clearTimeout(w.current); w.current = setTimeout(() => setGoyang(""), 420); segar(); return; }
    terbang(e && e.currentTarget, v); x.p++; x.sudah++; x.macet = 0; x.run = (x.run || 0) + 1; getar(8); setGoyang("");
    if (x.p < (m === 2 ? y.g1 : y.k.length)) { bunyi("kata", Math.min(7, x.run - 1)); segar(); return; }
    izinAyat(); x.jeda = true; bunyi("benar", Math.min(4, x.n + 1)); if (x.n < x.ayat.length - 1 && x.n % 2 === 0) sorak(x.run >= 6 ? "surah" : "benar", 0.2); segar();
    setTimeout(() => { if (_m !== x) return; x.jeda = false; if (x.n < x.ayat.length - 1) { x.n++; x.p = m === 2 ? x.ayat[x.n].g0 : 0; } else tutup(x, s, i); segar(); }, 950);
  };
  // Petunjuk: kata yang benar ditandai, dihitung satu kali dibantu; 3 kali tiap bagian
  const petunjuk = () => { if (x.jeda || x.macet >= 2 || !sisa) return; x.tunjuk--; x.macet = 2; x.keliru++; x.run = 0; bunyi("ketuk"); segar(); };
  const dengar = async () => { if (m && x.bantu !== x.n) { x.bantu = x.n; x.keliru++; segar(); } if (await bacaAyat(s, y.a) === "gagal") { x.gagal = true; segar(); } };
  const l = bagian(T, s), kiri = l[i - 1] ? `${s}.${i - 1}` : s > 1 ? `${s - 1}.${bagian(T, s - 1).length - 1}` : "", kanan = l[i + 1] ? `${s}.${i + 1}` : s < 114 ? `${s + 1}.0` : "";
  const ket = x.gagal ? "Suara qari perlu sinyal." : x.jeda ? "Ayatnya lengkap!" : x.macet >= 2 ? "Ketuk kata yang menyala." : x.macet ? "Belum tepat, coba lagi." : m === 2 ? "Kata apa yang hilang?" : x.sudah ? "Ketuk kata berikutnya" : "Ketuk kata pertama";
  return html`<div class=${"kl kl-m sbg sb-main sy sy-" + m} style=${GAYA}><${Langit3} m=${m} /><${Kepala} judul=${`${namaSurah(s)}${l.length > 1 ? `, bagian ${i + 1}` : ""}`} />
    <div class="sy-atas"><span class="sy-lv">Level ${m + 1}</span><div class="sb-maju" role="img" aria-label=${`${x.sudah} dari ${x.jml} kata`}><span><i style=${`transform:scaleX(${x.sudah / x.jml})`}></i></span><b style=${`transform:translateX(${x.sudah / x.jml * 100}%)`}><${Lebah} key=${x.n + "." + x.keliru} mood=${x.jeda ? "ok" : x.macet ? "no" : ""} s=${30} /></b></div>${x.run >= 3 ? html`<span class="sy-kombo" key=${x.run}>${x.run} beruntun</span>` : null}</div>
    <div class="sy-tengah"><div class="sb-hal" dir="rtl">${x.ayat.slice(0, x.n + 1).map((q, n) => { const aktif = n === x.n, sel = !aktif || x.jeda; return html`<p key=${q.a} ref=${aktif ? kini : null} class=${aktif ? "kini" + (sel ? " jadi" : "") : ""}>${q.k.map((t, h) => (sel || h < x.p || (m === 2 && (h < q.g0 || h >= q.g1)) ? html`<span key=${"b" + h} class=${aktif && h === x.p - 1 && x.run ? "baru" : ""}>${t} </span>` : m === 2 ? html`<i key=${"k" + h} class=${h === x.p ? "" : "tunggu"} aria-hidden="true"></i>` : m ? (h === x.p ? html`<i key="i" aria-hidden="true"></i>` : null) : html`<em key=${"s" + h} class=${h === x.p ? "titik" : ""}>${t} </em>`))}<u aria-label=${"ayat " + q.a}>${sel ? q.a.toLocaleString("ar-EG", { useGrouping: false }) : ""}</u>${aktif && sel ? html`<${Daun} />` : null}</p>`; })}</div></div>
    <div class="sy-kaki"><p class=${"sy-ket" + (x.macet ? " no" : x.jeda ? " ok" : "")} role="status">${ket}</p>
      <div class="sb-op" dir="rtl" key=${x.n + "." + x.p}>${(y.o[Math.min(x.p, y.k.length - 1)] || []).map((v, n) => html`<button type="button" key=${v} disabled=${!!x.jeda} style=${`--k:${n}`} class=${(goyang === v ? "goyang" : "") + (x.macet >= 2 && v === benar ? " bantu" : "") + (polos(v).length > 9 ? " pj" : "")} onClick=${e => pilih(v, e)}>${v}</button>`)}</div>
      <div class="sy-alat"><button type="button" class="pdh" aria-label="Bagian sebelumnya" disabled=${!kiri} onClick=${() => mulai(kiri, m, 1)}><${Icon} n="left" s=${24} w=${2.8} /></button><button type="button" class="sb-tunjuk" onClick=${petunjuk} disabled=${x.macet >= 2 || !!x.jeda || !sisa}><${Icon} n="eye" s=${21} w=${2.3} />Petunjuk<em>${sisa}</em></button><button type="button" onClick=${dengar}><${Icon} n="volume" s=${21} w=${2.3} />Dengar</button><button type="button" class="pdh" aria-label="Bagian berikutnya" disabled=${!kanan} onClick=${() => mulai(kanan, m, 1)}><${Icon} n="right" s=${24} w=${2.8} /></button></div></div></div>`;
}
// pemandangan di belakang permainan: siang (bayangan), malam (hafalan), senja (isi yang hilang)
const Langit3 = ({ m }) => html`<svg class="sy-langit" viewBox="0 0 390 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${m === 1 ? html`<circle cx="318" cy="74" r="25" fill="#FFF3C4" /><circle cx="308" cy="67" r="23" fill="#233A78" />${[[40, 82], [88, 128], [150, 78], [205, 118], [250, 86], [350, 138], [22, 158], [124, 176], [286, 172]].map(([x, y], i) => html`<circle key=${i} class="kedip" style=${`--k:${i}`} cx=${x} cy=${y} r=${i % 3 ? 1.9 : 2.9} fill="#FFF7D6" />`)}`
    : html`<circle cx=${m === 2 ? 306 : 326} cy=${m === 2 ? 128 : 80} r=${m === 2 ? 38 : 27} fill=${m === 2 ? "#FFE08A" : "#FFD84D"} />${[[54, 96, 1], [214, 78, 0.8], [150, 152, 0.7]].map(([x, y, z], i) => html`<g key=${i} class="awan" style=${`--k:${i}`}><path transform=${`translate(${x} ${y}) scale(${z})`} d="M-32 12a13 13 0 0 1 3-25 18 18 0 0 1 34-4 14 14 0 0 1 24 10 10 10 0 0 1 0 19z" fill="#fff" fill-opacity=${m === 2 ? 0.55 : 0.92} /></g>`)}`}</svg>`;
/** kata yang diketuk terbang dari tombolnya ke tempatnya di ayat */
function terbang(el, v) {
  if (!el || !el.animate || tenang()) return; const a = el.getBoundingClientRect();
  requestAnimationFrame(() => requestAnimationFrame(() => { const t = document.querySelector(".sy .baru"); if (!t) return; const b = t.getBoundingClientRect(), g = document.createElement("div"); g.className = "sy-terbang"; g.textContent = v; g.setAttribute("aria-hidden", "true"); g.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; document.body.appendChild(g);
    const n = g.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.62)`, opacity: 0.25 }], { duration: 270, easing: "cubic-bezier(.3,.7,.3,1)" }); n.onfinish = n.oncancel = () => g.remove(); setTimeout(() => g.remove(), 500); }));
}
function tutup(x, s, i) {
  const b = x.keliru <= Math.max(1, Math.round(x.jml * 0.03)) ? 3 : x.keliru <= Math.max(3, x.jml * 0.12) ? 2 : 1, d = data(), kn = `${s}.${i}.${x.m}`, poin = Math.min(40, 10 + Math.round(x.jml / 3)) * (x.m === 1 ? 2 : 1) - (3 - b) * 4, ganda = gameHariIni() === "sambung";
  d.sm = d.sm || {}; const lama = d.sm[kn] || 0; d.sm[kn] = Math.max(lama, b); d.smm = x.m; const g = (d.g = d.g || {}).sambung || { tk: 1, b: 0, n: 0 }; d.g.sambung = { tk: 1, b: Math.max(g.b, b), n: g.n + 1 };
  x.poin = poin * (ganda ? 2 : 1); catatMisi("g"); const naik = catatMain(x.poin); x.hasil = { b, naik, ganda, rekor: b > lama && lama > 0, misi: klaimMisi(), ucap: "surah" };
}
function Selesai({ x, s, i, T }) {
  const h = x.hasil, l = bagian(T, s), [a, z] = l[i], lagi = l[i + 1] ? [`${s}.${i + 1}`, `Lanjut ayat ${l[i + 1][0]}`] : s > 1 && s >= 78 ? [`${s - 1}.0`, `Lanjut ${namaSurah(s - 1)}`] : s < 114 ? [`${s + 1}.0`, `Lanjut ${namaSurah(s + 1)}`] : null;
  return html`<div class="kl kl-m kl-hs" style=${GAYA}><${Kepala} judul="Sambung Ayat" /><${Rayakan} h=${h} tingkat=${h.naik} /><div class="wrap kl-isi"><section class="kl-piala"><${Lebah} mood="ok" kelas="piala" s=${38} /><${Bintang3} b=${h.b} /><h2>${namaSurah(s)}${l.length > 1 ? ` ayat ${a} sampai ${z}` : ""} selesai</h2><p>${x.keliru ? `${x.jml} kata, ${x.keliru} kali keliru atau dibantu.` : `${x.jml} kata tanpa keliru.`}</p>
      <dl><div><dt>Poin</dt><dd><${Angka} n=${x.poin} awal="+" /></dd></div><div><dt>Cara</dt><dd class="kc">${CARA[x.m][0]}</dd></div><div><dt>Total poin</dt><dd><${Angka} n=${data().poin} jeda=${900} /></dd></div></dl>
      ${h.ganda ? html`<p class="kl-naik misi">Pilihan hari ini, poinnya sudah 2 kali lipat</p>` : null}${h.misi ? html`<p class="kl-naik misi">Tugas kebun hari ini selesai: <b>+${HADIAH_MISI} poin</b></p>` : null}${h.naik ? html`<p class="kl-naik">Naik tingkat: <b>${h.naik}</b></p>` : null}</section>
    <div class="kl-aksi">${lagi ? html`<button type="button" class="kl-lanjut" onClick=${() => mulai(lagi[0], x.m, 1)}>${lagi[1]}</button>` : null}${!x.m ? html`<button type="button" class="kl-kedua" onClick=${() => mulai(x.k, 1, 1)}>Coba dari hafalan</button>` : h.b < 3 ? html`<button type="button" class="kl-kedua" onClick=${() => mulai(x.k, x.m, 1)}>Ulangi untuk 3 bintang</button>` : null}<button type="button" class="kl-kedua" onClick=${() => { _m = null; nav.back(); }}>Pilih surah lain</button></div>
    <h2 class="kl-j">Jelajahi surah ini</h2><div class="sb-jlj">${[["book", "Baca di Al-Qur'an", () => nav.go("quranAyat", { s, a })], ["file", "Terjemah & tafsir", () => nav.go("tafsirAyat", { s, a })], ["search", "Cari yang berkaitan", () => { CariSemua.q = namaSurah(s); CariSemua.t = Date.now(); nav.go("cariSemua"); }]].map(([ic, t, go]) => html`<button type="button" key=${t} onClick=${go}><${Icon} n=${ic} s=${21} w=${2.2} /><span>${t}</span></button>`)}</div>
    <h2 class="kl-j">Dengarkan qari</h2><div class="sb-dgr">${x.ayat.map(q => html`<div key=${q.a}><p dir="rtl">${T[s - 1][q.a - 1]}</p><${TombolAyat} s=${s} a=${q.a} label=${"Ayat " + q.a} /></div>`)}</div></div></div>`;
}
if (typeof location !== "undefined" && location.hostname === "localhost") window.__kuisSambung = { susunSambung, bagian, isiJuz, teks: () => _t, sesi: () => _m, juzDari };
