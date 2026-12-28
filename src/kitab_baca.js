// v8.41 Pembaca kitab berurutan seperti e-book (permintaan pengguna 21 Des 2026): Safinatun Najah (Fiqih) — dan nanti
import { SYARAH_SAFINAH } from "./maktabah_isi.js"; // v8.62
// Muqaddimah Al-Jazariyah (Tajwid) — dibaca dari pembukaan sampai akhir, fasal demi fasal.
// Tiap fasal: teks kitab (Arab berharakat) → terjemahan → pengantar → rincian satu per satu → yang perlu diingat →
// halaman kitab asli → masalah, video, artikel terkait → Sebelumnya/Berikutnya.
// Data di paket "kitab" (src/paket_kitab.js, dimuat saat dibutuhkan, tersimpan di HP). Kemajuan baca di HP: mq:kb-baca:<kitab>.
// Layar: kitabDaftar {k}, kitabFasal {k, n}.
import { paragraf, PAKET_LAIN, PAKET_KITAB } from "./paragraf.js"; // v8.51
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { muatPaket, paket } from "./paket.js";
import { Kepala } from "./tajwid_game.js";
import { normal } from "./buku_peta.js";
import { memuat, letakKata } from "./tajwid_cari.js";
import { masalahFq, pasangBank } from "./fiqih_peta.js";
import { pasangCubitHuruf } from "./cubit_huruf.js";
import { gulirEl } from "./gulir.js";
import { sedangBelajar, tandaiSelesai } from "./belajar_data.js"; // v9.23
import { useTemaKitab, TombolTema } from "./tema_kitab.js"; // v8.55
import { kitabById } from "./maktabah_data.js";
import { KITAB_TEKS } from "./kitab_teks.js";
import { warnaKitab } from "./sampul.js";
import { daftarVideo, KartuV } from "./video.js";
import { daftarArtikel, ArtikelItem } from "./artikel.js";

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
export const dibaca = k => LS.baca("mq:kb-baca:" + k, {});
const tandai = (k, n) => { const o = dibaca(k); if (!o[n]) { o[n] = Date.now(); LS.tulis("mq:kb-baca:" + k, o); } if (sedangBelajar(k)) tandaiSelesai(k, n); };
const akhir = k => LS.baca("mq:kb-akhir:" + k, null);

// data kitab dari paket (null selama memuat)
const paketDari = k => PAKET_LAIN[k] || "kitab";
export function useKitab(k) {
  const [, segar] = useState(0);
  const p = paket(paketDari(k));
  useEffect(() => { if (!p) muatPaket(paketDari(k)).then(() => segar(x => x + 1), () => segar(x => x + 1)); }, []);
  return p ? p[k] || null : undefined;
}
export const kitabSiap = k => { const p = paket(paketDari(k)); return p ? p[k] : null; };
// v8.67: kitab tersebar di beberapa paket (PAKET_KITAB di paragraf.js). muatKitab(k) = paket kitab itu saja; tanpa k = semuanya.
const _teks = {};
export const muatTeks = k => _teks[k] || (_teks[k] = fetch(`kitab/${k}.json?v=${KITAB_TEKS[k].v}`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => (_teks[k].isi = d), e => { delete _teks[k]; throw e; }));
export const teksSiap = k => (_teks[k] && _teks[k].isi) || null;
// kitab besar yang ikut dibaca Tanya Kitab (yang sudah diterjemahkan): kunci = id kitab di Maktabah
export const TEKS_TANYA = { "r-nurulyaqin": "nurulyaqin", "r-iqna": "iqna" };
const teksTanya = () => Object.fromEntries(Object.entries(TEKS_TANYA).map(([k, t]) => [k, teksSiap(t)]).filter(x => x[1]));
export const isiKitab = () => Object.assign({}, ...PAKET_KITAB.map(n => paket(n) || {}), teksTanya());
export const semuaKitabSiap = () => PAKET_KITAB.every(n => paket(n));
export const muatKitab = k => Promise.all((k ? [paketDari(k)] : PAKET_KITAB).map(n => muatPaket(n).then(p => { if (p.bank) pasangBank(p.bank); return p; }).catch(() => null))).then(isiKitab);

const ada = f => !!(f && (f.ar || (f.bait && f.bait.length)));
const fasalAda = d => d.fasal.filter(ada);
const baitObj = f => !!(f.bait && f.bait.length && f.bait[0] && f.bait[0].no);
// unit (bab) yang memuat bait nomor no — dipakai Tajwid untuk membuka dalil tepat di baitnya
export function unitBait(k, no) { const d = kitabSiap(k); if (!d) return null; const f = d.fasal.find(x => baitObj(x) && x.bait.some(b => b.no === no)); return f ? f.n : null; }
// buka Al-Jazariyah tepat di bait nomor `no` (Tajwid, topik, ebook)
export const bukaBait = no => muatKitab("jazariyah").then(() => { const n = unitBait("jazariyah", no); if (n != null) nav.go("kitabFasal", { k: "jazariyah", n, b: no }); });
const bagianDari = (d, n) => d.bagian.find(b => b.fasal.includes(n));
const urutan = d => d.bagian.flatMap(b => b.fasal);
const fasalKe = (d, n) => d.fasal.find(f => f.n === n);
const labelFasal = (d, n) => { const f = fasalKe(d, n); return f && f.lbl ? f.lbl : n === 0 ? "Pembukaan" : `${d.satuan || "Fasal"} ${n}`; };
export function kemajuan(d) { const o = dibaca(d.id), ada = fasalAda(d); return { sudah: ada.filter(f => o[f.n]).length, ada: ada.length, semua: d.fasal.length }; }

// ---------- kartu di menu Fiqih / Tajwid ----------
export function KartuKitab({ k }) {
  useApp();
  const d = useKitab(k);
  if (d === undefined) return html`<div class="kb-kartu kb-muat"><${Kerangka} n=${1} /></div>`;
  if (!d) return null;
  const km = kemajuan(d), a = akhir(k), lanjut = a != null && ada(fasalKe(d, a)) ? a : (fasalAda(d).find(f => !dibaca(k)[f.n]) || fasalAda(d)[0] || {}).n;
  const pct = km.ada ? Math.round(km.sudah / km.ada * 100) : 0;
  return html`<section class="kb-kartu" style=${`--w:${d.warna || "#0F6B4A"}`}>
    <button type="button" class="kb-kartu-buka" onClick=${() => nav.go("kitabDaftar", { k })}>
      <span class="kb-sampul" aria-hidden="true"><span dir="rtl">${d.ar}</span></span>
      <span class="kb-kartu-t"><small>Belajar kitab dari awal</small><b>${d.judul}</b><em>${d.penulis}</em>
        <span class="kb-bar"><i style=${`width:${pct}%`}></i></span><small>${km.sudah} dari ${km.ada} ${d.satuanJamak || "fasal"} dibaca${km.ada < km.semua ? ` · ${km.semua - km.ada} sedang disusun` : ""}</small></span></button>
    <div class="kb-kartu-aksi">
      <button type="button" class="kb-btn" onClick=${() => nav.go("kitabFasal", { k, n: lanjut })}>${km.sudah ? "Lanjutkan" : "Mulai membaca"} · ${labelFasal(d, lanjut)}</button>
      <button type="button" class="kb-btn2" onClick=${() => nav.go("kitabDaftar", { k })}>Daftar isi</button></div>
  </section>`;
}

// ---------- daftar isi ----------
export function KitabDaftar({ k }) {
  useApp(); useTemaKitab();
  const d = useKitab(k);
  if (!d) return html`<div class="tja kb"><${Kepala} judul="Kitab" kanan=${html`<${TombolTema} />`} /><div class="wrap">${d === undefined ? html`<${Kerangka} n=${6} />` : html`<p class="fq-kosong">Kitab tidak ditemukan.</p>`}</div></div>`;
  const o = dibaca(k), km = kemajuan(d);
  return html`<div class="tja kb">
    <${Kepala} judul=${d.judul} sub="Daftar isi" kanan=${html`<${TombolTema} />`} />
    <div class="wrap">
      <section class="kb-sampul-besar" style=${`--w:${d.warna || "#0F6B4A"}`}>
        <span class="kb-sb-ar" dir="rtl">${d.ar}</span>
        <p>${d.ket}</p>
        <dl><div><dt>Penulis</dt><dd>${d.penulis}</dd></div>${d.syarah ? html`<div><dt>Penjelasan dari</dt><dd>${d.syarah}</dd></div>` : null}</dl>
        <div class="kb-bar"><i style=${`width:${km.ada ? km.sudah / km.ada * 100 : 0}%`}></i></div>
        <small>${km.sudah} dari ${km.ada} ${d.satuanJamak || "fasal"} sudah dibaca</small>
      </section>
      <button type="button" class="mk-btn2 mk-bljr" onClick=${() => nav.go("belajarKitab", { k })}><${Icon} n="target" s=${17} />${sedangBelajar(k) ? "Target dan kuis kitab ini" : "Belajar tiap hari dengan kuis"}</button>
      ${d.bagian.map((b, bi) => { const l = b.fasal.map(n => fasalKe(d, n)).filter(Boolean), s = l.filter(f => o[f.n]).length;
        return html`<section class="kb-bag">
          <header><span class="kb-bag-no">${bi + 1}</span><span class="kb-bag-t"><b>${b.j}</b><small>${l.length} ${d.satuanJamak || "fasal"}${s ? ` · ${s} dibaca` : ""}</small></span><span class="kb-bag-ar" dir="rtl">${b.ar}</span></header>
          <div class="kb-bag-l">${l.map(f => html`<button type="button" class=${"kb-f" + (o[f.n] ? " sudah" : "") + (ada(f) ? "" : " segera")} disabled=${!ada(f)} onClick=${() => nav.go("kitabFasal", { k, n: f.n })}>
            <span class="kb-f-no">${o[f.n] ? html`<${Icon} n="check" s=${13} w=${3} />` : f.n === 0 ? "•" : f.n}</span>
            <span class="kb-f-t">${f.j}${baitObj(f) ? html`<small>Bait ${f.bait[0].no}–${f.bait[f.bait.length - 1].no}</small>` : null}${ada(f) ? null : html`<small>sedang disusun</small>`}</span>${ada(f) ? html`<${Icon} n="right" s=${16} c="#9AB0A5" />` : null}</button>`)}</div>
        </section>`; })}
      <p class="bt-catat">${d.catatan || "Terjemah dan penjelasan disusun dengan bantuan AI dari kitab dan syarahnya, bukan fatwa. Bila ragu dalam amalan, tanyakan ustadz."}</p>
    </div></div>`;
}

const cocokPola = (v, l) => { if (!v) return []; let re; try { re = new RegExp(v, "i"); } catch (e) { return []; } return l.filter(x => re.test(x.j)); };

// ---------- satu fasal ----------
const UK_MIN = 20, UK_MAKS = 56;
export function KitabFasal({ k, n, b, pas }) {
  const rj = t => (t && pas && !pas.ar && pas.tr && pas.tr.includes(t) ? " kb-rj" : ""); // penjelasan yang dirujuk jawaban: diberi stabilo
  useApp(); useTemaKitab();
  const d = useKitab(k), ujung = useRef(null), [ukAr, setUkAr] = useState(() => LS.baca("mq:kb-ukar", 26));
  useEffect(() => { if (d) LS.tulis("mq:kb-akhir:" + k, n);
    const el = d ? (b ? document.getElementById("bait-" + b) : document.querySelector(".kb-rj")) : null;
    if (el) { setTimeout(() => { try { el.scrollIntoView({ block: "center" }); if (b) { el.classList.add("kb-sorot"); setTimeout(() => el.classList.remove("kb-sorot"), 2600); } } catch (e) { } }, 60); }
    else try { window.scrollTo(0, 0); } catch (e) { } }, [n, b, !!d]);
  useEffect(() => { // ditandai sudah dibaca saat bagian akhir fasal terlihat
    const el = ujung.current; if (!el || !d || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { tandai(k, n); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el); return () => io.disconnect();
  }, [n, !!d]);
  // cubit di halaman = ukuran huruf Arab
  const isiRef = useRef(null), ukRef = useRef(ukAr); ukRef.current = ukAr;
  useEffect(() => { const el = isiRef.current; if (!el) return; const batas = v => Math.max(UK_MIN, Math.min(UK_MAKS, v));
    return pasangCubitHuruf(el, { gulir: gulirEl, ambil: () => ukRef.current, coba: v => el.style.setProperty("--uk-ar", batas(v) + "px"),
      selesai: v => { setUkAr(batas(v)); LS.tulis("mq:kb-ukar", batas(v)); } }); }, [n, !!d]);
  if (!d) return html`<div class="tja kb"><${Kepala} judul="Kitab" kanan=${html`<${TombolTema} />`} /><div class="wrap">${d === undefined ? html`<${Kerangka} n=${6} />` : html`<p class="fq-kosong">Kitab tidak ditemukan.</p>`}</div></div>`;
  const f = fasalKe(d, n), u = urutan(d).filter(x => ada(fasalKe(d, x))), i = u.indexOf(n), sb = u[i - 1], ss = u[i + 1], bag = bagianDari(d, n);
  if (!ada(f)) return html`<div class="tja kb"><${Kepala} judul=${d.judul} kanan=${html`<${TombolTema} />`} /><div class="wrap"><div class="fq-kosong"><p>Fasal ini sedang disusun.</p><button type="button" class="fq-btn2" onClick=${() => nav.replace("kitabDaftar", { k })}>Ke daftar isi</button></div></div></div>`;
  const masalah = (f.m || []).map(masalahFq).filter(Boolean), video = cocokPola(f.v, daftarVideo()).slice(0, 6), artikel = cocokPola(f.v, daftarArtikel()).slice(0, 3);
  const ganti = x => { tandai(k, n); nav.replace("kitabFasal", { k, n: x }); };
  const uk = v => { const z = Math.max(UK_MIN, Math.min(UK_MAKS, v)); setUkAr(z); LS.tulis("mq:kb-ukar", z); };
  const kanan = html`<span class="fq-kp"><${TombolTema} kelas="sempit" /><button type="button" class="tja-ib kecil" aria-label="Huruf Arab lebih kecil" onClick=${() => uk(ukAr - 3)}>A-</button><button type="button" class="tja-ib kecil" aria-label="Huruf Arab lebih besar" onClick=${() => uk(ukAr + 3)}>A+</button><button type="button" class="tja-ib kecil" aria-label="Daftar isi" onClick=${() => nav.go("kitabDaftar", { k })}><${Icon} n="list" s=${19} /></button></span>`;
  const pos = u.length ? Math.round((i + 1) / u.length * 100) : 0;
  return html`<div class="tja kb">
    <${Kepala} judul=${d.judul} sub=${`${labelFasal(d, n)} · ${bag ? bag.j : ""}`} kanan=${kanan} />
    <div class="kb-maju" aria-hidden="true"><i style=${`width:${pos}%`}></i></div>
    <div class="wrap kb-isi" ref=${isiRef} style=${`--uk-ar:${ukAr}px`}>
      <header class=${"kb-jd" + (/^(pembukaan|penutup)/i.test(f.j) ? " emas" : "")} style=${`--wk:${warnaKitab(kitabById(k) || {})}`}>
        <p class="kb-lbl">${labelFasal(d, n)}${bag && bag.j !== labelFasal(d, n) ? html` · <span>${bag.j}</span>` : null}</p>
        <h1 class="kb-judul">${f.j}</h1>
        ${f.bab ? html`<p class="kb-bab-ar" dir="rtl">${f.bab}</p>` : null}</header>

      ${baitObj(f) ? html`
      ${(f.jelas || []).map(([j, t]) => html`<section class="kb-pengantar"><header>${j}</header><p>${t}</p></section>`)}
      <p class="bt-label">${f.bait.length} bait · baca Arabnya, lalu arti dan penjelasannya</p>
      ${f.bait.map(x => html`<section class=${"kb-bt" + (+b === +x.no ? " rujuk" : "")} id=${"bait-" + x.no}>
        <header><span class="kb-bt-no">${x.no}</span>Bait ${x.no}</header>
        <p class="kb-bait" dir="rtl"><span>${x.a[0]}</span><span>${x.a[1]}</span></p>
        <p class="kb-bt-arti"><b>Artinya:</b> ${x.t}</p>
        ${x.j ? html`<p class="kb-bt-j">${x.j}</p>` : null}</section>`)}` : html`
      ${!f.bait && f.ar && f.tr ? html`<section class="kb-matan"><header><${Icon} n="book" s=${15} /> Teks kitab & terjemahan</header>
        ${paragraf(f.ar, f.tr).map(pp => html`<div class="kb-pp"><p class="kb-ar" dir="rtl">${pp.ar}</p><p class="kb-pp-tr" lang="id">${pp.tr}</p></div>`)}
      </section>` : html`
      <section class="kb-matan"><header><${Icon} n="book" s=${15} /> Teks kitab</header>
        ${(f.bait ? f.bait : [f.ar]).map(t => Array.isArray(t) ? html`<p class="kb-bait" dir="rtl"><span>${t[0]}</span><span>${t[1]}</span></p>` : html`<p class="kb-ar" dir="rtl">${t}</p>`)}
      </section>
      ${f.tr ? html`<section class="kb-arti"><header>Terjemahan</header><p>${f.tr}</p></section>` : null}`}
      ${(f.jelas || []).map(([j, t]) => html`<section class="kb-pengantar"><header>${j}</header><p><span class=${rj(t)}>${t}</span></p></section>`)}`}
${f.tj && _bukaTj ? html`<button type="button" class="fq-teks-buka kb-asli kb-tj" onClick=${() => _bukaTj(f.tj)}><span><b>Pelajari lebih lengkap di Pelajaran Tajwid</b><small>Penjelasan bergambar, contoh ayat, dan latihan</small></span>Buka <${Icon} n="right" s=${15} /></button>` : null}

      ${(f.poin || []).length ? html`<section class="kb-rinci"><header><${Icon} n="list" s=${15} /> Penjelasan satu per satu</header>
        <ol>${f.poin.map(([ar, j, t], x) => html`<li><span class="kb-no">${x + 1}</span><div><p class="kb-p-j"><b>${j}</b>${ar ? html`<span dir="rtl">${ar}</span>` : null}</p>${t ? html`<p><span class=${rj(t)}>${t}</span></p>` : null}</div></li>`)}</ol></section>` : null}

      ${(f.ingat || []).length ? html`<section class="kb-ingat"><header><${Icon} n="sparkle" s=${15} /> Perlu diingat</header><ul>${f.ingat.map(t => html`<li><span class=${rj(t)}>${t}</span></li>`)}</ul></section>` : null}

      ${d.id === "safinah" && SYARAH_SAFINAH[f.n] != null ? html`<button type="button" class="fq-teks-buka kb-asli" onClick=${() => nav.go("maktabahBaca", { k: "kasyifah", n: SYARAH_SAFINAH[f.n], tr: 1 })}><span><b>Baca syarahnya: Kasyifatus Saja</b><small>Teks Arab berharakat dan terjemah per paragraf</small></span>Buka <${Icon} n="right" s=${15} /></button>` : null}
      

      ${masalah.length ? html`<p class="bt-label">Masalah terkait</p><div class="bt-kartu">${masalah.map(m => html`<button type="button" class="fq-baris" onClick=${() => nav.go("fiqihMasalah", { id: m.id })}>
        <span class="fq-baris-ic"><${Icon} n="bookopen" s=${16} /></span><span class="fq-baris-t"><b>${m.t}</b><small>${m.ringkas || ""}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`)}</div>` : null}
      ${video.length ? html`<p class="bt-label">Video kajian terkait</p><div class="vd-rak fq-video">${video.map(v => html`<${KartuV} v=${v} />`)}</div>` : null}
      ${artikel.length ? html`<p class="bt-label">Artikel terkait</p><div class="fq-ar-l">${artikel.map(a => html`<${ArtikelItem} a=${a} kecil />`)}</div>` : null}

      <div ref=${ujung} class="kb-selesai"><${Icon} n="check" s=${15} w=${3} /> ${labelFasal(d, n)} selesai dibaca</div>
      <div class="fq-nav2 kb-nav">${sb != null ? html`<button type="button" onClick=${() => ganti(sb)}><${Icon} n="left" s=${16} /><span><small>Sebelumnya</small>${fasalKe(d, sb).j}</span></button>` : html`<span></span>`}
        ${ss != null ? html`<button type="button" class="kanan" onClick=${() => ganti(ss)}><span><small>Berikutnya</small>${fasalKe(d, ss).j}</span><${Icon} n="right" s=${16} /></button>` : html`<button type="button" class="kanan" onClick=${() => { tandai(k, n); nav.replace("kitabDaftar", { k }); }}><span><small>Selesai</small>Kembali ke daftar isi</span><${Icon} n="list" s=${16} /></button>`}</div>
      <p class="bt-catat">${d.catatan || "Terjemah dan penjelasan disusun dengan bantuan AI dari kitab dan syarahnya, bukan fatwa. Bila ragu dalam amalan, tanyakan ustadz."}</p>
    </div></div>`;
}
let _bukaTj = null;
export const pasangPembukaTajwid = fn => { _bukaTj = fn; };

// ---------- pencarian di dalam kitab (dipakai pencarian Fiqih/Tajwid) ----------
let _idx = {};
export function cariKitab(k, vs) {
  const d = kitabSiap(k); if (!d || !vs || !vs.length) return [];
  if (!_idx[k]) _idx[k] = fasalAda(d).map(f => { const bt = baitObj(f) ? f.bait : [];
    const tr = f.tr || bt.map(x => x.t).join(" ");
    return { f, t: [[normal(f.j), 6], [normal((f.poin || []).map(p => p[1]).join(" ") + " " + (f.cari || "")), 4], [normal(tr), 3],
    [normal([...(f.jelas || []).flat(), ...(f.poin || []).map(p => p[2]), ...(f.ingat || []), ...bt.map(x => x.j)].join(" ")), 1]],
    teks: [tr, ...(f.poin || []).map(p => p[1] + ": " + p[2]), ...bt.map(x => `Bait ${x.no}: ${x.t} ${x.j || ""}`), ...(f.jelas || []).map(x => x.join(": ")), ...(f.ingat || [])] }; });
  return _idx[k].map(o => { let skor = 0, c = 0;
    vs.forEach(v => { let best = 0; for (const [t, w] of o.t) if (w > best && v.some(x => memuat(t, x))) best = w; if (best) { c++; skor += best; } });
    return { ...o, skor, c }; }).filter(o => o.c >= Math.max(1, Math.ceil(vs.length * 0.6))).sort((a, b) => b.c - a.c || b.skor - a.skor);
}
export function BarisFasal({ k, o, vs }) {
  const d = kitabSiap(k), semua = (vs || []).flat().filter(x => x.length >= 3).sort((a, b) => b.length - a.length);
  let cup = o.f.tr || o.teks[0], bn = null;
  for (const t of o.teks) { const lt = t.toLowerCase(); const x = semua.find(s => letakKata(lt, s) >= 0); if (x) { const j = letakKata(lt, x), a = Math.max(0, j - 50), z = Math.min(t.length, j + x.length + 70);
    const mb = /^Bait (\d+):/.exec(t); if (mb) bn = +mb[1];
    cup = html`${a ? "…" : ""}${t.slice(a, j)}<mark>${t.slice(j, j + x.length)}</mark>${t.slice(j + x.length, z)}${z < t.length ? "…" : ""}`; break; } }
  return html`<button type="button" class="fq-baris" onClick=${() => nav.go("kitabFasal", { k, n: o.f.n, b: bn })}>
    <span class="fq-baris-ic kb-ic"><${Icon} n="book" s=${16} /></span>
    <span class="fq-baris-t"><b>${o.f.j}</b><small>${d ? d.judul + " · " + labelFasal(d, o.f.n) + " — " : ""}${cup}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`;
}
