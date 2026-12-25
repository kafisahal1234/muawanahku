// v11.2 Belajar di Games Islami (permintaan pengguna 24 Des 2026: "buat pembelajaran, belajar, ada work sheet dll").
// Satu topik = satu perhentian Petualangan: Materi (disusun dari langkah perhentian itu, tanpa isi agama baru), Video terkait (bila ada),
// dan Lembar Kerja (pilihan ganda, benar atau salah, mengurutkan, praktik) yang bisa dikerjakan di HP atau dicetak sebagai buku kegiatan (lk_cetak.js, tanpa identitas pondok).
// Nilai lembar kerja di HP: data().lk = { <topik>: nilai 0–100 }; poin hanya sekali per topik.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon } from "./ui.js";
import { toast } from "./store.js";
import { data, simpan, catatMain, Panggung, getar, Bintang } from "./kuis_dasar.js";
import { bunyi, bicara, sorakBenar, semangat, TombolBacakan } from "./kuis_suara.js";
import { PETA } from "./petualang_isi.js";
import { mainkanLangkah, bintangPt, WAKTU } from "./petualang.js";
import { URUT_WUDHU, TITIK_SUJUD, Adegan } from "./adegan.js";
import { Gb, usePaketGambar } from "./kuis_rupa.js";
import { Terkait } from "./terkait.js";
import { Pemandu } from "./kuis_praktik.js";
import { PENGINGAT } from "./pengingat.js";
import { rng, acak } from "./acak.js";
import { KATA_LK } from "./lk_kata.js";
import { buatCari, kalimatKat } from "./lk_cetak.js";
import { LembarCetak, RakCetak } from "./lk_unduh.js";
import { idGol } from "./kuis_gol.js";

export const KELOMPOK = [["Akidah", ["islam", "iman"]], ["Bersuci", ["wudhu", "batal"]], ["Sholat", ["waktu", "gerakan", "fatihah"]], ["Al-Qur'an", ["huruf"]], ["Puasa dan sedekah", ["puasa", "sedekah"]], ["Akhlak", ["makan", "marah", "ibu", "salam"]]];
const topik = id => PETA.find(p => p.id === id);
const nilaiLk = id => (data().lk || {})[id];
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

// ---------- lembar kerja: soal dibuat dari isi topik (urutan tetap per topik, supaya PDF dan HP sama) ----------
export function lembarKerja(p) {
  const r = rng([...p.id].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) >>> 0), A = [], B = [], C = [], D = [];
  const acakR = l => acak(l, Math.floor(r() * 1e9));
  p.l.forEach(x => {
    if (x.k === "pilih" || (x.k === "peraga" && x.o)) A.push({ t: x.t, o: acakR(x.o), b: x.o[0] });
    if (x.k === "adegan" && x.o) { const b = x.o.find(o => o[1])[0]; A.push({ t: x.t, o: acakR(x.o.map(o => o[0])), b, kt: x.d.map(([s, k]) => (s === "narator" ? k : `“${k}”`)).join(" ") }); }
    if (x.k === "buka" && x.i.length > 2) x.i.slice(0, 3).forEach(([n, k], i) => { const lain = x.i.filter(y => y[0] !== n); A.push({ t: `Manakah yang dimaksud dengan ${n}?`, o: acakR([k, lain[i % lain.length][1], lain[(i + 1) % lain.length][1]]), b: k }); });
    if (x.k === "pilah") acakR(x.i).slice(0, 6).forEach((it, i) => { const balik = i % 2 === 1, kat = balik ? (it[1] ? x.a : x.b) : it[1] ? x.b : x.a; B.push({ t: it[0], kat, ar: x.ar, b: !balik, j: it[2] }); });
    if (x.k === "urut" && !C.length) C.push({ t: x.t, i: x.o, u: acakR(x.o) });
    if (x.k === "wudhu" && !C.length) C.push({ t: "Urutkan langkah wudhu berikut", i: URUT_WUDHU.slice(0, 6).map(w => besar(w[1])), u: acakR(URUT_WUDHU.slice(0, 6).map(w => besar(w[1]))) });
    if (x.k === "tindak") D.push(x.t);
  });
  p.l.filter(x => x.k === "pilah" && !x.ar).forEach(x => [0, 1].forEach(k => { if (A.length >= 4) return; const ya = x.i.filter(y => y[1] === k), tdk = x.i.filter(y => y[1] !== k); if (ya.length < 1 || tdk.length < 2) return; const pilihan = [acakR(ya)[0][0], ...acakR(tdk).slice(0, 2).map(y => y[0])]; const kt = k ? x.b : x.a; A.push({ t: /^(Batal|Tetap sah)$/.test(kt) ? `Manakah yang ${kt.toLowerCase()}?` : `Manakah yang termasuk ${kt[0].toLowerCase() + kt.slice(1)}?`, o: acakR(pilihan), b: pilihan[0] }); }));
  if (!B.length) p.l.filter(x => x.k === "buka").forEach(x => x.i.slice(0, 4).forEach(([n, k], i) => { const salah = i % 2 === 1, lain = x.i[(i + 2) % x.i.length]; B.push({ t: n, kat: salah ? lain[1] : k, bk: 1, b: !salah, j: `${n}: ${k}` }); }));
  return { A: A.slice(0, 5), B: B.slice(0, 6), C, D };
}
const ABC = "ABCD";
/** mencari kata dengan jari: tarik dari huruf pertama sampai huruf terakhir */
function CariKata({ c, kata, dapat, onDapat, buka }) {
  const kk = useRef(null), dari = useRef(null), [garis, setGaris] = useState(null), n = c.n;
  const petak = e => { const r = kk.current.getBoundingClientRect(); return [Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n))), Math.max(0, Math.min(n - 1, Math.floor((e.clientY - r.top) / r.height * n)))]; };
  // ujung garis diluruskan ke mendatar, menurun, atau miring yang terdekat
  const lurus = ([x, y], [a, b]) => { const dx = a - x, dy = b - y, j = Math.max(Math.abs(dx), Math.abs(dy)); if (!j) return [x, y]; const s = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, X = x + Math.round(Math.cos(s)) * j, Y = y + Math.round(Math.sin(s)) * j; return X < 0 || Y < 0 || X >= n || Y >= n ? null : [X, Y]; };
  const gerak = e => { if (!dari.current) return; const u = lurus(dari.current, petak(e)); if (u && (!garis || garis[2] !== u[0] || garis[3] !== u[1])) setGaris([...dari.current, ...u]); };
  const lepas = () => { const g = garis; dari.current = null; setGaris(null); if (!g) return; const l = c.letak.find(([k, x, y, dx, dy]) => { const a = x + dx * (k.length - 1), b = y + dy * (k.length - 1); return (g[0] === x && g[1] === y && g[2] === a && g[3] === b) || (g[0] === a && g[1] === b && g[2] === x && g[3] === y); }); if (l && !dapat.includes(l[0])) { bunyi("benar"); getar(12); onDapat(l[0]); } };
  const pita = (x, y, a, b, kls) => html`<path key=${kls + x + y + a + b} class=${kls} d=${`M${x + 0.5} ${y + 0.5}L${a + 0.501} ${b + 0.5}`} />`;
  return html`<div class="lk-cari" ref=${kk} data-tanpa-tarik role="application" aria-label=${"Cari kata: " + kata.map(x => x[0]).join(", ")} onPointerDown=${e => { if (buka) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } dari.current = petak(e); setGaris([...dari.current, ...dari.current]); }} onPointerMove=${gerak} onPointerUp=${lepas} onPointerCancel=${() => { dari.current = null; setGaris(null); }}>
    <svg viewBox=${`0 0 ${n} ${n}`} aria-hidden="true">${c.letak.filter(l => buka || dapat.includes(l[0])).map(([k, x, y, dx, dy]) => pita(x, y, x + dx * (k.length - 1), y + dy * (k.length - 1), dapat.includes(k) ? "ok" : "luput"))}${garis ? pita(...garis, "kini") : null}${c.petak.map((b, y) => b.map((h, x) => html`<text key=${x + "." + y} x=${x + 0.5} y=${y + 0.71} text-anchor="middle">${h}</text>`))}</svg></div>`;
}
function LembarKerja({ p }) {
  const lk = lembarKerja(p), kata = KATA_LK[p.id].slice(0, 5), [cari] = useState(() => buatCari(kata.map(x => x[0]), 9, p.id.length * 131 + p.id.charCodeAt(0))), [jw, setJw] = useState({}), [ur, setUr] = useState([]), [dapat, setDapat] = useState([]), [cek, setCek] = useState(false), [cetak, setCetak] = useState(false), lama = nilaiLk(p.id), C = lk.C[0];
  const n = lk.A.length + lk.B.length + lk.C.length + 1, terisi = Object.keys(jw).length + (C && ur.length === C.i.length ? 1 : 0) + (dapat.length === kata.length ? 1 : 0), adeg = (p.l.find(x => x.g) || {}).g;
  const pilih = (k, v) => { if (cek) return; bunyi("ketuk"); setJw({ ...jw, [k]: v }); };
  const susun = t => { if (cek) return; if (ur.includes(t)) { bunyi("batal"); setUr(ur.slice(0, ur.indexOf(t))); } else { bunyi("petik", ur.length + 1); setUr([...ur, t]); } };
  const urutBenar = C && C.i.every((t, i) => ur[i] === t), skor = () => lk.A.filter((q, i) => jw["a" + i] === q.b).length + lk.B.filter((q, i) => jw["b" + i] === q.b).length + (urutBenar ? 1 : 0) + (dapat.length === kata.length ? 1 : 0);
  const periksa = () => { const s = skor(), nl = Math.round(s / n * 100), d = data(); setCek(true); window.scrollTo(0, 0);
    if (nl >= 80) { bunyi("lulus", 3); sorakBenar(1); } else { bunyi("kurang"); semangat(); }
    if (lama == null) { catatMain(10 + Math.round(nl / 10)); toast(`Lembar kerja dinilai ${nl}. +${10 + Math.round(nl / 10)} poin`, "info"); }
    d.lk = { ...(d.lk || {}), [p.id]: Math.max(lama || 0, nl) }; simpan(); };
  const s = cek ? skor() : 0, nl = Math.round(s / n * 100), bt = nl >= 90 ? 3 : nl >= 70 ? 2 : nl >= 40 ? 1 : 0;
  const tanda = ok => (cek ? html`<span class=${"lk-t " + (ok ? "ok" : "no")} aria-label=${ok ? "Benar" : "Belum tepat"}><${Icon} n=${ok ? "check" : "x"} s=${15} w=${3.2} /></span>` : null);
  let no = 0; const Judul = ({ t, ok }) => html`<h3><i>${++no}</i>${t}${ok == null ? null : tanda(ok)}</h3>`;
  return html`<div class="lk">
    ${cek ? html`<section class="lk-nilai" role="status"><b>${nl}</b><div><${Bintang} n=${bt} s=${20} /><p>${s} dari ${n} benar. ${nl >= 80 ? "MasyaAllah, bagus sekali!" : "Lihat tanda merah, lalu baca lagi materinya."}</p></div><button type="button" class="kl-kedua" onClick=${() => { setJw({}); setUr([]); setDapat([]); setCek(false); }}>Kerjakan lagi</button></section>`
      : html`<div class="lk-kepala">${adeg ? html`<${Adegan} g=${adeg} />` : null}<div class="lk-maju" role="progressbar" aria-valuemin="0" aria-valuemax=${n} aria-valuenow=${terisi} aria-label="Kemajuan lembar kerja"><i style=${`transform:scaleX(${terisi / n})`}></i><b>${terisi === n ? "Lengkap! Ayo periksa" : terisi ? `${terisi} dari ${n} selesai` : lama != null ? `Nilai terbaikmu ${lama}` : `${n} tantangan menunggumu`}</b></div></div>`}
    ${lk.A.length ? html`<section class="lk-bag"><${Judul} t="Pilih yang paling tepat" /><ol>${lk.A.map((q, i) => html`<li key=${i}>${q.kt ? html`<p class="lk-kt">${q.kt}</p>` : null}<p>${q.t}${tanda(jw["a" + i] === q.b)}</p><div class="lk-op">${q.o.map((o, k) => html`<button type="button" key=${o} aria-pressed=${jw["a" + i] === o} class=${(jw["a" + i] === o ? "on" : "") + (cek && o === q.b ? " kunci" : "")} onClick=${() => pilih("a" + i, o)}><i>${ABC[k]}</i><span>${o}</span></button>`)}</div></li>`)}</ol></section>` : null}
    <section class="lk-bag"><${Judul} t="Temukan kata tersembunyi" ok=${dapat.length === kata.length} /><p class="lk-ajak">Tarik jarimu dari huruf pertama sampai huruf terakhir.</p><${CariKata} c=${cari} kata=${kata} dapat=${dapat} buka=${cek} onDapat=${k => setDapat([...dapat, k])} /><ul class="lk-kata">${kata.map(([k, t]) => html`<li key=${k} class=${dapat.includes(k) ? "ok" : ""}><b>${dapat.includes(k) || cek ? k : `${k.length} huruf`}</b><span>${t}</span></li>`)}</ul></section>
    ${lk.B.length ? html`<section class="lk-bag"><${Judul} t="Benar atau salah?" /><ol class="lk-bsl">${lk.B.map((q, i) => html`<li key=${i}><p>${q.bk ? html`<b>${q.t}:</b> ${q.kat}` : q.ar ? html`<span class="lk-ar">${q.t}</span> termasuk <b>${q.kat.toLowerCase()}</b>.` : kalimatKat(q) + "."}</p><div class="lk-bs">${[[true, "Benar", "check"], [false, "Salah", "x"]].map(([v, l, ik]) => html`<button type="button" key=${l} aria-label=${l} aria-pressed=${jw["b" + i] === v} class=${(v ? "ya" : "tdk") + (jw["b" + i] === v ? " on" : "") + (cek && v === q.b ? " kunci" : cek && jw["b" + i] === v ? " luput" : "")} onClick=${() => pilih("b" + i, v)}><${Icon} n=${ik} s=${20} w=${3.2} /></button>`)}</div>${cek && jw["b" + i] !== q.b && q.j ? html`<small class="lk-j">${q.j}</small>` : null}</li>`)}</ol></section>` : null}
    ${C ? html`<section class="lk-bag"><${Judul} t=${C.t.replace(/^Susun/, "Urutkan")} ok=${urutBenar} /><p class="lk-ajak">Ketuk dari yang pertama. Ketuk lagi untuk membatalkan.</p><div class="lk-ur">${C.u.map(t => { const k = ur.indexOf(t), b = C.i.indexOf(t); return html`<button type="button" key=${t} aria-pressed=${k >= 0} class=${(k >= 0 ? "on" : "") + (cek ? (k === b ? " ok" : " no") : "")} onClick=${() => susun(t)}><i>${cek ? b + 1 : k >= 0 ? k + 1 : ""}</i><span>${t}</span></button>`; })}</div></section>` : null}
    ${lk.D.length ? html`<section class="lk-bag"><${Judul} t="Praktikkan, lalu ceritakan" />${lk.D.map((t, i) => html`<label key=${i} class="lk-tulis"><span>${t}</span><textarea rows="3" maxlength="400" placeholder="Hari ini aku…" value=${(data().lkt || {})[p.id + i] || ""} onInput=${e => { const d = data(); d.lkt = { ...(d.lkt || {}), [p.id + i]: e.currentTarget.value }; simpan(); }} /></label>`)}</section>` : null}
    ${cek ? null : html`<div class="lk-aksi"><button type="button" class="kl-lanjut" disabled=${terisi < n} onClick=${periksa}>${terisi < n ? `Isi dulu semuanya (${terisi} dari ${n})` : "Periksa jawabanku"}</button></div>`}
    <button type="button" class="lk-cetak" onClick=${() => { bunyi("pilih"); setCetak(true); }}><span class="tm" aria-hidden="true"><i></i><i></i><i><${Gb} n=${p.gb} /></i></span><span><b>Lembar kerja untuk dicetak</b><small>Mewarnai, komik, teka-teki, gunting tempel, dan tantangan tujuh hari</small></span><${Icon} n="right" s=${20} w=${2.4} /></button>
    ${cetak ? html`<${LembarCetak} p=${p} lk=${lk} tutup=${() => setCetak(false)} />` : null}</div>`;
}

// ---------- layar ----------
const BAG = [["materi", "Materi"], ["video", "Video"], ["lk", "Lembar Kerja"]];
export function KuisMateri({ id, bag = "materi" }) {
  useApp(); usePaketGambar(); const p = topik(id), [b, setB] = useState(bag);
  useEffect(() => { window.scrollTo(0, 0); }, [b]);
  if (!p) return null;
  const pilihBag = BAG.filter(x => x[0] !== "video" || p.tk), sel = pilihBag.find(x => x[0] === b) ? b : "materi", adeg = (p.l.find(x => x.g) || {}).g;
  return html`<div class="kl qz pt bl" style=${`--kw:${p.w}`}><${Panggung} judul=${p.n}><${Pemandu}>${sel === "lk" ? "Kerjakan sendiri dulu, baru periksa." : sel === "video" ? "Tonton penjelasannya dari para ustadz." : "Baca pelan-pelan, lalu coba mainkan."}</${Pemandu}></${Panggung}>
    <div class="wrap qz-isi"><div class="bl-seg" role="tablist">${pilihBag.map(([k, n]) => html`<button type="button" role="tab" key=${k} aria-selected=${sel === k} class=${sel === k ? "on" : ""} onClick=${() => { bunyi("ketuk"); setB(k); }}>${n}${k === "lk" && nilaiLk(id) != null ? html`<small>${nilaiLk(id)}</small>` : null}</button>`)}</div>
      ${sel === "materi" ? html`${adeg && !materi(p).some(m => m.g) ? html`<div class="bl-sampul"><${Adegan} g=${adeg} /></div>` : null}${materi(p).map((m, i) => html`<${KartuMateri} key=${i} b=${m} w=${p.w} />`)}
        <div class="bl-main"><button type="button" class="kl-lanjut" onClick=${() => mainkanLangkah("peta", p.id)}><${Icon} n="play" s=${18} />${bintangPt("peta", p.id) ? "Mainkan lagi" : "Sekarang mainkan"}</button><button type="button" class="kl-kedua" onClick=${() => { bunyi("ketuk"); setB("lk"); }}>Kerjakan lembar kerja</button></div>
        ${p.s && p.s.length ? html`<section class="pt-sumber"><h2>Pelajari dari sumbernya</h2>${p.s.map(x => html`<button type="button" key=${x.t} onClick=${() => ke(x.buka[0], x.buka[1])}><span>${x.t}</span><${Icon} n="right" s=${18} w=${2.4} /></button>`)}<p class="qz-ingat">${PENGINGAT.singkat}</p></section>` : null}`
      : sel === "video" ? html`<${Terkait} id=${p.tk} maks=${6} buka=${6} />` : html`<${LembarKerja} p=${p} key=${id} />`}</div></div>`;
}
/** tab Belajar di Games Islami: topik berkelompok */
export function TabBelajar() {
  usePaketGambar(); const lk = data().lk || {}, dikerjakan = Object.keys(lk).length;
  return html`<div class="bl-rumah"><p class="bl-intro">Baca materinya, tonton videonya, lalu kerjakan lembar kerjanya. ${dikerjakan ? `${dikerjakan} lembar kerja sudah kamu kerjakan.` : "Setiap topik juga punya lembar kerja bergambar untuk dicetak."}</p>
    ${KELOMPOK.map(([n, l]) => html`<section key=${n}><h2 class="qz-j">${n}</h2><div class="bl-daftar-t">${l.map(topik).filter(Boolean).map(p => html`<button type="button" key=${p.id} style=${`--kw:${p.w}`} onClick=${() => ke("kuisMateri", { id: p.id })}><span class="gb" aria-hidden="true"><${Gb} n=${p.gb} /></span><span class="nm"><b>${p.n}</b><small>${p.tk ? "Materi · video · lembar kerja" : "Materi · lembar kerja"}</small></span>${lk[p.id] != null ? html`<em class=${lk[p.id] >= 80 ? "ok" : ""}>${lk[p.id]}</em>` : html`<${Icon} n="right" s=${18} w=${2.4} />`}</button>`)}</div></section>`)}<${RakCetak} m=${idGol()} topik=${KELOMPOK.flatMap(x => x[1]).map(topik)} lkDari=${lembarKerja} /></div>`;
}
/** rak yang sama di Beranda balita (tab Belajar tidak tampil di sana) */
export const RakCetakBalita = () => html`<${RakCetak} m="balita" topik=${KELOMPOK.flatMap(x => x[1]).map(topik)} lkDari=${lembarKerja} />`;
