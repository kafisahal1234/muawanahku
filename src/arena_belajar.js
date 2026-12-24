// v11.2 Belajar di Games Islami (permintaan pengguna 24 Des 2026: "buat pembelajaran, belajar, ada work sheet dll").
// Satu topik = satu perhentian Petualangan: Materi (disusun dari langkah perhentian itu, tanpa isi agama baru), Video terkait (bila ada),
// dan Lembar Kerja (pilihan ganda, benar atau salah, mengurutkan, praktik) yang bisa dikerjakan di HP atau diunduh PDF berkop pondok untuk dicetak.
// Nilai lembar kerja di HP: data().lk = { <topik>: nilai 0–100 }; poin hanya sekali per topik.
import { useState, useEffect } from "preact/hooks";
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
import { suratDoc, siapSurat } from "./surat.js";
import { unduhPdf, htmlKePdf } from "./pdf.js";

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
    if (x.k === "adegan" && x.o) { const b = x.o.find(o => o[1])[0]; A.push({ t: x.t, o: acakR(x.o.map(o => o[0])), b }); }
    if (x.k === "buka" && x.i.length > 2) x.i.slice(0, 3).forEach(([n, k], i) => { const lain = x.i.filter(y => y[0] !== n); A.push({ t: `Manakah yang dimaksud dengan ${n}?`, o: acakR([k, lain[i % lain.length][1], lain[(i + 1) % lain.length][1]]), b: k }); });
    if (x.k === "pilah") acakR(x.i).slice(0, 6).forEach((it, i) => { const balik = i % 2 === 1, kat = balik ? (it[1] ? x.a : x.b) : it[1] ? x.b : x.a; B.push({ t: it[0], kat, ar: x.ar, b: !balik, j: it[2] }); });
    if (x.k === "urut" && !C.length) C.push({ t: x.t, i: x.o, u: acakR(x.o) });
    if (x.k === "wudhu" && !C.length) C.push({ t: "Urutkan langkah wudhu berikut", i: URUT_WUDHU.slice(0, 6).map(w => besar(w[1])), u: acakR(URUT_WUDHU.slice(0, 6).map(w => besar(w[1]))) });
    if (x.k === "tindak") D.push(x.t);
  });
  p.l.filter(x => x.k === "pilah" && !x.ar).forEach(x => [0, 1].forEach(k => { if (A.length >= 4) return; const ya = x.i.filter(y => y[1] === k), tdk = x.i.filter(y => y[1] !== k); if (ya.length < 1 || tdk.length < 2) return; const pilihan = [acakR(ya)[0][0], ...acakR(tdk).slice(0, 2).map(y => y[0])]; A.push({ t: `Manakah yang termasuk ${k ? x.b : x.a}?`, o: acakR(pilihan), b: pilihan[0] }); }));
  if (!B.length) p.l.filter(x => x.k === "buka").forEach(x => x.i.slice(0, 4).forEach(([n, k], i) => { const salah = i % 2 === 1, lain = x.i[(i + 2) % x.i.length]; B.push({ t: n, kat: salah ? lain[1] : k, b: !salah, j: `${n}: ${k}` }); }));
  return { A: A.slice(0, 5), B: B.slice(0, 6), C, D };
}
const ABC = "ABCD";
function LembarKerja({ p }) {
  const lk = lembarKerja(p), [jw, setJw] = useState({}), [cek, setCek] = useState(false), n = lk.A.length + lk.B.length + lk.C.length, lama = nilaiLk(p.id);
  const pilih = (k, v) => { if (cek) return; bunyi("ketuk"); setJw({ ...jw, [k]: v }); };
  const benarC = c => c.u.every((t, i) => Number(jw["c" + i]) === c.i.indexOf(t) + 1);
  const skor = () => lk.A.filter((q, i) => jw["a" + i] === q.b).length + lk.B.filter((q, i) => jw["b" + i] === q.b).length + lk.C.filter(benarC).length;
  const terisi = Object.keys(jw).filter(k => k[0] !== "d").length, perlu = lk.A.length + lk.B.length + (lk.C[0] ? lk.C[0].u.length : 0);
  const periksa = () => { const s = skor(), nl = Math.round(s / Math.max(1, n) * 100), d = data(); setCek(true); window.scrollTo(0, 0);
    if (nl >= 80) { bunyi("lulus", 3); sorakBenar(1); } else { bunyi("kurang"); semangat(); }
    if (lama == null) { catatMain(10 + Math.round(nl / 10)); toast(`Lembar kerja dinilai ${nl}. +${10 + Math.round(nl / 10)} poin`, "info"); }
    d.lk = { ...(d.lk || {}), [p.id]: Math.max(lama || 0, nl) }; simpan(); };
  const s = cek ? skor() : 0, nl = Math.round(s / Math.max(1, n) * 100), bt = nl >= 90 ? 3 : nl >= 70 ? 2 : nl >= 40 ? 1 : 0;
  const tanda = ok => (cek ? html`<span class=${"lk-t " + (ok ? "ok" : "no")} aria-label=${ok ? "Benar" : "Belum tepat"}><${Icon} n=${ok ? "check" : "x"} s=${15} w=${3.2} /></span>` : null);
  return html`<div class="lk">
    ${cek ? html`<section class="lk-nilai" role="status"><b>${nl}</b><div><${Bintang} n=${bt} s=${20} /><p>${s} dari ${n} benar. ${nl >= 80 ? "MasyaAllah, bagus sekali!" : "Lihat tanda merah, lalu baca lagi materinya."}</p></div><button type="button" class="kl-kedua" onClick=${() => { setJw({}); setCek(false); }}>Kerjakan lagi</button></section>` : lama != null ? html`<p class="lk-lama">Nilai terbaikmu ${lama}. Boleh dikerjakan lagi.</p>` : null}
    ${lk.A.length ? html`<section class="lk-bag"><h3><i>A</i>Pilih jawaban yang paling tepat</h3><ol>${lk.A.map((q, i) => html`<li key=${i}><p>${q.t}${tanda(jw["a" + i] === q.b)}</p><div class="lk-op">${q.o.map((o, k) => html`<button type="button" key=${o} aria-pressed=${jw["a" + i] === o} class=${(jw["a" + i] === o ? "on" : "") + (cek && o === q.b ? " kunci" : "")} onClick=${() => pilih("a" + i, o)}><i>${ABC[k]}</i><span>${o}</span></button>`)}</div></li>`)}</ol></section>` : null}
    ${lk.B.length ? html`<section class="lk-bag"><h3><i>B</i>Benar atau salah?</h3><ol>${lk.B.map((q, i) => html`<li key=${i}><p><span class=${q.ar ? "lk-ar" : ""}>${q.t}</span> termasuk <b>${q.kat}</b>.${tanda(jw["b" + i] === q.b)}</p><div class="lk-bs">${[[true, "Benar"], [false, "Salah"]].map(([v, l]) => html`<button type="button" key=${l} aria-pressed=${jw["b" + i] === v} class=${(jw["b" + i] === v ? "on" : "") + (cek && v === q.b ? " kunci" : "")} onClick=${() => pilih("b" + i, v)}>${l}</button>`)}</div>${cek && jw["b" + i] !== q.b && q.j ? html`<small class="lk-j">${q.j}</small>` : null}</li>`)}</ol></section>` : null}
    ${lk.C.map(c => html`<section class="lk-bag" key="c"><h3><i>C</i>${c.t.replace(/^Susun/, "Urutkan")}: beri nomor 1 sampai ${c.i.length}${tanda(cek && benarC(c))}</h3><ul class="lk-urut">${c.u.map((t, i) => html`<li key=${t}><select aria-label=${`Nomor urut ${t}`} value=${jw["c" + i] || ""} disabled=${cek} onChange=${e => pilih("c" + i, e.currentTarget.value)}><option value="">–</option>${c.i.map((_, k) => html`<option key=${k} value=${k + 1}>${k + 1}</option>`)}</select><span>${t}</span>${cek ? html`<b class=${Number(jw["c" + i]) === c.i.indexOf(t) + 1 ? "ok" : "no"}>${c.i.indexOf(t) + 1}</b>` : null}</li>`)}</ul></section>`)}
    ${lk.D.length ? html`<section class="lk-bag"><h3><i>${lk.C.length ? "D" : "C"}</i>Praktik dan cerita</h3>${lk.D.map((t, i) => html`<label key=${i} class="lk-tulis"><span>${t} Tuliskan pengalamanmu.</span><textarea rows="3" maxlength="400" placeholder="Hari ini aku…" value=${(data().lkt || {})[p.id + i] || ""} onInput=${e => { const d = data(); d.lkt = { ...(d.lkt || {}), [p.id + i]: e.currentTarget.value }; simpan(); }} /></label>`)}</section>` : null}
    ${cek ? null : html`<div class="lk-aksi"><button type="button" class="kl-lanjut" disabled=${terisi < perlu} onClick=${periksa}>${terisi < perlu ? `Isi dulu semuanya (${terisi} dari ${perlu})` : "Periksa jawabanku"}</button></div>`}
    <div class="lk-unduh"><button type="button" class="kl-kedua" onClick=${() => unduhLk(p, false)}><${Icon} n="download" s=${18} />Unduh PDF untuk dicetak</button><button type="button" class="kl-tautan" onClick=${() => unduhLk(p, true)}>Unduh dengan kunci jawaban (guru)</button></div></div>`;
}

// ---------- PDF berkop pondok ----------
const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const GAYA = `<style>.lk1 h1{font-size:16pt;text-align:center;margin:0 0 1mm;color:#0F5B3E}.lk1 .sub{text-align:center;font-size:10pt;color:#3B4552;margin-bottom:4mm}
.lk1 .id{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5mm;font-size:10.5pt;margin-bottom:5mm}.lk1 .id span{border-bottom:.3mm solid #555;padding-bottom:1mm}
.lk1 h2{font-size:11.5pt;margin:4mm 0 2mm;padding:1.5mm 3mm;background:#E7F2EC;border-left:1.2mm solid #0F5B3E}.lk1 ol{margin:0;padding-left:6mm;font-size:10.5pt}.lk1 li{margin-bottom:2.6mm;line-height:1.45}
.lk1 .op{display:flex;flex-wrap:wrap;gap:1mm 6mm;margin-top:1mm}.lk1 .op span{min-width:40%}.lk1 .bs{float:right;font-weight:600}.lk1 .ar{font-size:15pt;font-family:serif}
.lk1 .ur li{list-style:none;margin-left:-6mm}.lk1 .ur b{display:inline-block;width:9mm;height:7mm;border:.3mm solid #555;margin-right:3mm;vertical-align:middle;text-align:center;line-height:7mm}
.lk1 .gr{border-bottom:.3mm dotted #777;height:8mm}.lk1 .kj{color:#B3261E;font-weight:700}.lk1 .ing{font-size:8.5pt;color:#555;margin-top:4mm}</style>`;
function htmlLk(p, kunci) {
  const lk = lembarKerja(p), k = t => (kunci ? ` <span class="kj">(${esc(t)})</span>` : ""), bag = [];
  let s1 = `${GAYA}<div class="lk1"><h1>Lembar Kerja: ${esc(p.n)}</h1><div class="sub">Games Islami MuawanahQu${kunci ? " · KUNCI JAWABAN" : ""}</div><div class="id"><span>Nama:</span><span>Kelas:</span><span>Tanggal:</span></div>`;
  if (lk.A.length) s1 += `<h2>A. Pilih jawaban yang paling tepat</h2><ol>${lk.A.map(q => `<li>${esc(q.t)}${k(ABC[q.o.indexOf(q.b)])}<div class="op">${q.o.map((o, i) => `<span>${ABC[i]}. ${esc(o)}</span>`).join("")}</div></li>`).join("")}</ol>`;
  if (lk.B.length) s1 += `<h2>B. Tulis B bila benar, S bila salah</h2><ol>${lk.B.map(q => `<li><span class="${q.ar ? "ar" : ""}">${esc(q.t)}</span> termasuk <b>${esc(q.kat)}</b>. <span class="bs">( ${kunci ? `<span class="kj">${q.b ? "B" : "S"}</span>` : "&nbsp;&nbsp;&nbsp;"} )</span></li>`).join("")}</ol>`;
  s1 += "</div>"; bag.push(s1);
  let s2 = `${GAYA}<div class="lk1">`; const huruf = lk.C.length ? "D" : "C";
  lk.C.forEach(c => { s2 += `<h2>C. ${esc(c.t.replace(/^Susun/, "Urutkan"))}: beri nomor 1 sampai ${c.i.length}</h2><ol class="ur">${c.u.map(t => `<li><b>${kunci ? `<span class="kj">${c.i.indexOf(t) + 1}</span>` : ""}</b>${esc(t)}</li>`).join("")}</ol>`; });
  if (lk.D.length) s2 += `<h2>${huruf}. Praktik dan cerita</h2><ol>${lk.D.map(t => `<li>${esc(t)} Tuliskan pengalamanmu.<div class="gr"></div><div class="gr"></div><div class="gr"></div></li>`).join("")}</ol>`;
  s2 += `<h2>Paraf</h2><div class="id"><span>Guru:</span><span>Orang tua:</span><span>Nilai:</span></div>${p.s && p.s.length ? `<p class="ing">Sumber: ${p.s.map(x => esc(x.t)).join("; ")}. ${esc(PENGINGAT.singkat)}</p>` : ""}</div>`;
  if (lk.C.length || lk.D.length) bag.push(s2); else bag[0] = bag[0].replace(/<\/div>$/, "") + s2.replace(GAYA + '<div class="lk1">', "");
  return suratDoc("Lembar Kerja " + p.n, bag);
}
async function unduhLk(p, kunci) { bunyi("pilih"); unduhPdf(`Lembar Kerja ${p.n}${kunci ? " (kunci)" : ""}`, async () => { await siapSurat(); return htmlKePdf(htmlLk(p, kunci), ".pg"); }); }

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
  return html`<div class="bl-rumah"><p class="bl-intro">Baca materinya, tonton videonya, lalu kerjakan lembar kerjanya. ${dikerjakan ? `${dikerjakan} lembar kerja sudah kamu kerjakan.` : "Lembar kerja bisa juga diunduh untuk dicetak."}</p>
    ${KELOMPOK.map(([n, l]) => html`<section key=${n}><h2 class="qz-j">${n}</h2><div class="bl-daftar-t">${l.map(topik).filter(Boolean).map(p => html`<button type="button" key=${p.id} style=${`--kw:${p.w}`} onClick=${() => ke("kuisMateri", { id: p.id })}><span class="gb" aria-hidden="true"><${Gb} n=${p.gb} /></span><span class="nm"><b>${p.n}</b><small>${p.tk ? "Materi · video · lembar kerja" : "Materi · lembar kerja"}</small></span>${lk[p.id] != null ? html`<em class=${lk[p.id] >= 80 ? "ok" : ""}>${lk[p.id]}</em>` : html`<${Icon} n="right" s=${18} w=${2.4} />`}</button>`)}</div></section>`)}</div>`;
}
