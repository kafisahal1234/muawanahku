// v10.0 Ebook Tajwid & Iqro' (permintaan pengguna 24 Des 2026: "semua jenis PDF dibuat ebook agar enteng aplikasinya") — pengganti
// enam PDF bawaan. Isi ditulis ulang di src/ebook_*.js (paket "ebook", tersimpan di HP), keterangan menunya di EBOOK (buku_peta.js).
// Layar: ebook {k} = daftar isi, ebookBaca {k, id} = satu halaman. Kemajuan & halaman terakhir di HP saja: mq:eb-baca:<k>, mq:eb-akhir:<menu>.
// Jenis blok halaman: teks | h | ul | ol | tb {k, r} | ay [surah, ayat] | ar+tr | g [titik] | ph huruf | peta | ingat | awas | sifat |
// pola huruf | latih huruf | pasang | bait n | ke [ebook, halaman, label] | hf [huruf]. Ayat selalu diambil dari mushaf, tidak diketik.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, useSinyal, Icon, Kerangka } from "./ui.js";
import { muatPaket, paket } from "./paket.js";
import { EBOOK, HURUF } from "./buku_peta.js";
import { Kepala, useArab, AyatSorot, namaAyat } from "./tajwid_game.js";
import { TombolTema } from "./tema_kitab.js";
import { putarContoh } from "./quran.js";
import { PosisiMulut, PosisiHuruf, LatihRekam } from "./tajwid_gambar.js";
import { PetaMakhraj, KREDIT_PETA } from "./tajwid_alat.js";
import { bukaBait } from "./kitab_baca.js";
import { pasangCubitHuruf } from "./cubit_huruf.js";
import { gulirEl } from "./gulir.js";

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const dibaca = k => LS.baca("mq:eb-baca:" + k, {});
const tandai = (k, id) => { const o = dibaca(k); if (!o[id]) { o[id] = Date.now(); LS.tulis("mq:eb-baca:" + k, o); } };
const daftar = menu => Object.entries(EBOOK).filter(([, m]) => m.menu === menu);
export const bukaEbook = (k, id) => nav.go("ebookBaca", { k, id });

function useEbook() {
  const [, segar] = useState(0), p = paket("ebook"), [gagal, setGagal] = useState(false), sinyal = useSinyal();
  useEffect(() => { if (!p) muatPaket("ebook").then(() => { setGagal(false); segar(x => x + 1); }, () => setGagal(true)); }, [sinyal]);
  return [p, gagal];
}

// ---------- menu ----------
const Sampul = ({ k }) => html`<span class="eb-sampul" style=${`--w:${EBOOK[k].warna}`} aria-hidden="true"><${Icon} n=${EBOOK[k].menu === "iqra" ? "list" : "bookopen"} s=${19} /></span>`;
export function RakEbook({ menu }) {
  return html`<div class="eb-rak">${daftar(menu).map(([k, m]) => { const s = Object.keys(dibaca(k)).length;
    return html`<button type="button" key=${k} onClick=${() => nav.go("ebook", { k })}><${Sampul} k=${k} />
      <span class="bt-tx"><b>${m.judul}</b><small>${m.ket}</small><em>${s ? `${Math.min(s, m.n)} dari ${m.n} halaman dibaca` : `${m.n} halaman`}</em></span><${Icon} n="right" s=${17} /></button>`; })}</div>`;
}
export function LanjutEbook({ menu }) {
  const a = LS.baca("mq:eb-akhir:" + menu, null), m = a && EBOOK[a.k];
  if (!m) return null;
  return html`<button type="button" class="tq-terus eb-lanjut" onClick=${() => bukaEbook(a.k, a.id)}><${Sampul} k=${a.k} /><span><small>Lanjutkan membaca</small><b>${a.j}</b><em>${m.judul}</em></span><${Icon} n="right" s=${17} /></button>`;
}

// ---------- isi ----------
const ARAB = /([\u0600-\u06FF\u0750-\u077F\uFB50-\uFDCF\u200C\u200D\u25CC]+(?:[ \u00A0]+[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDCF\u200C\u200D\u25CC]+)*)/;
const T = t => typeof t !== "string" || !ARAB.test(t) ? t : t.split(ARAB).map((x, i) => i % 2 ? html`<bdi class="eb-ar" dir="rtl">${x}</bdi>` : x);
const hanyaArab = t => typeof t === "string" && !!t.trim() && !t.replace(new RegExp(ARAB.source, "g"), "").replace(/[\s،,.…—-]/g, "");
const POLA = [["\u064E", "\u064E\u0627", "بَ"], ["\u0650", "\u0650\u064A", "بِ"], ["\u064F", "\u064F\u0648", "بُ"]]; // pendek, panjang, awal kata saat huruf sukun

function Ayat({ l, judul }) {
  const siap = useArab(), [latih, setLatih] = useState(null);
  return html`<div class="tjbk-box contoh">${judul ? html`<p class="tjbk-bl">${judul}</p>` : null}${l.map(([s, a]) => { const kunci = s + ":" + a;
    return html`<div class="tjbk-ct" key=${kunci}>${siap ? html`<${AyatSorot} c=${[s, a, []]} kecil />` : html`<${Kerangka} n=${1} jenis="teks" />`}
      <div class="tjbk-ct-k"><small>QS. ${namaAyat(s, a)}</small><button type="button" onClick=${() => putarContoh(s, a)}><${Icon} n="volume" s=${15} />Dengarkan</button>
        <button type="button" class=${"praktik" + (latih === kunci ? " on" : "")} onClick=${() => setLatih(latih === kunci ? null : kunci)}><${Icon} n="mic" s=${15} />Praktik</button></div>
      ${latih === kunci ? html`<${LatihRekam} s=${s} a=${a} putar=${putarContoh} />` : null}</div>`; })}</div>`;
}
function Tabel({ k = [], r }) {
  const kepala = k.some(x => x), n = r[0].length;
  return html`<div class="eb-tb"><table class=${n > 3 ? "rapat" : ""}>${kepala ? html`<thead><tr>${k.map(x => html`<th>${T(x)}</th>`)}</tr></thead>` : null}
    <tbody>${r.map(b => html`<tr>${b.map((x, i) => html`<td class=${hanyaArab(x) ? "ar" : i === 0 ? "j" : ""}>${T(x)}</td>`)}</tr>`)}</tbody></table></div>`;
}
function Blok({ b, p }) {
  if (typeof b === "string") return html`<p class="eb-p">${T(b)}</p>`;
  if (b.h) return html`<h2 class="eb-h">${T(b.h)}</h2>`;
  if (b.ul) return html`<ul class="eb-l">${b.ul.map(x => html`<li>${T(x)}</li>`)}</ul>`;
  if (b.ol) return html`<ol class="eb-l">${b.ol.map(x => html`<li>${T(x)}</li>`)}</ol>`;
  if (b.tb) return html`<${Tabel} ...${b.tb} />`;
  if (b.ay) return html`<${Ayat} l=${[b.ay]} />`;
  if (b.latih) return p.LATIH[b.latih] ? html`<${Ayat} l=${p.LATIH[b.latih]} judul="Latihan dengan ayat" />` : null;
  if (b.ar) return html`<div class="eb-lafaz"><p dir="rtl">${b.ar}</p>${b.tr ? html`<small>${T(b.tr)}</small>` : null}</div>`;
  if (b.g) return html`<${PosisiMulut} t=${b.g} judul="Gambar tempat keluarnya" />`;
  if (b.ph) return html`<${PosisiHuruf} id=${"h-" + b.ph} />`;
  if (b.peta) return html`<div class="tjbk-peta"><${PetaMakhraj} /><small>${KREDIT_PETA}</small></div>`;
  if (b.ingat) return html`<div class="tjbk-box def"><p>${T(b.ingat)}</p></div>`;
  if (b.awas) return html`<div class="tjbk-box awas"><p class="tjbk-bl">Kesalahan yang sering terjadi</p><ul>${b.awas.map(x => html`<li>${T(x)}</li>`)}</ul></div>`;
  if (b.sifat) return html`<dl class="eb-sifat">${b.sifat.map(s => html`<div><dt>${p.SIFAT[s][0]}</dt><dd>${T(p.SIFAT[s][1])}</dd></div>`)}</dl>`;
  if (b.pola) { const h = b.pola; return html`<div class="eb-pola" dir="rtl">${POLA.map(([pd, pj, aw]) => html`<div><span>${h + pd}</span><span>${h + pj}</span><span>${(h === "ب" ? aw.replace("ب", "ا") : aw) + h + "\u0652"}</span></div>`)}</div>`; }
  if (b.pasang) return html`<div class="eb-pasang" dir="rtl">${b.pasang.map(x => html`<span>${x}</span>`)}</div>`;
  if (b.bait) return html`<button type="button" class="eb-ke" onClick=${() => bukaBait(b.bait)}><${Icon} n="book" s=${17} /><span><small>Dalil</small><b>Al-Jazariyah bait ${b.bait}</b></span><${Icon} n="right" s=${16} /></button>`;
  if (b.ke) return html`<button type="button" class="eb-ke" onClick=${() => bukaEbook(b.ke[0], b.ke[1])}><${Icon} n="bookopen" s=${17} /><span><small>Baca juga</small><b>${b.ke[2]}</b></span><${Icon} n="right" s=${16} /></button>`;
  if (b.hf) return html`<div class="eb-hf"><p class="bt-label">Kartu hurufnya</p><div dir="rtl">${b.hf.map(i => { const h = HURUF.find(x => x.id === "h-" + i); return html`<button type="button" aria-label=${"Kartu huruf " + (h ? h.nama : i)} onClick=${() => bukaEbook("huruf", i)}>${h ? h.ar : i}</button>`; })}</div></div>`;
  return null;
}

const bagianDari = (d, i) => { let n = 0; for (const [j, x] of d.bagian) { if (i < n + x) return j; n += x; } return ""; };
const Tunggu = ({ judul, gagal, ada }) => html`<div class="tja kb"><${Kepala} judul=${judul} kanan=${html`<${TombolTema} />`} /><div class="wrap">${!ada ? html`<p class="fq-kosong">Bacaan ini tidak ditemukan.</p>` : gagal ? html`<p class="fq-kosong">Bacaan belum bisa dimuat. Sambungkan internet, nanti terbuka sendiri.</p>` : html`<${Kerangka} n=${6} />`}</div></div>`;

export function EbookDaftar({ k }) {
  useApp();
  const [p, gagal] = useEbook(), m = EBOOK[k], d = p && p.buku[k];
  if (!m || !d) return html`<${Tunggu} judul=${m ? m.judul : "Bacaan"} gagal=${gagal} ada=${!!m && !(p && !d)} />`;
  const o = dibaca(k), s = d.halaman.filter(h => o[h.id]).length, berikut = d.halaman.find(h => !o[h.id]) || d.halaman[0]; let n = 0;
  return html`<div class="tja kb">
    <${Kepala} judul=${m.judul} sub="Daftar isi" kanan=${html`<${TombolTema} />`} />
    <div class="wrap">
      <section class="kb-sampul-besar" style=${`--w:${m.warna}`}><span class="kb-sb-ar" dir="rtl">${d.ar}</span><p>${m.ket}</p>
        <div class="kb-bar"><i style=${`width:${s / d.halaman.length * 100}%`}></i></div><small>${s} dari ${d.halaman.length} halaman sudah dibaca</small></section>
      <button type="button" class="bt-mulai" onClick=${() => bukaEbook(k, berikut.id)}><${Icon} n="bookopen" s=${19} />${s && s < d.halaman.length ? "Lanjutkan" : s ? "Baca lagi" : "Mulai membaca"}</button>
      ${d.bagian.map(([j, x], bi) => { const awal = n, l = d.halaman.slice(awal, awal + x); n += x;
        return html`<section class="kb-bag" key=${j}><header><span class="kb-bag-no">${bi + 1}</span><span class="kb-bag-t"><b>${j}</b><small>${x} halaman</small></span></header>
          <div class="kb-bag-l">${l.map((h, i) => html`<button type="button" class=${"kb-f" + (o[h.id] ? " sudah" : "")} onClick=${() => bukaEbook(k, h.id)}>
            <span class="kb-f-no">${o[h.id] ? html`<${Icon} n="check" s=${13} w=${3} />` : awal + i + 1}</span><span class="kb-f-t">${h.j}</span><${Icon} n="right" s=${16} c="#9AB0A5" /></button>`)}</div></section>`; })}
      <p class="bt-catat">${d.sumber} Ditulis ulang dan disusun dengan bantuan AI. Pelafalan huruf tetap dipelajari langsung dari guru.</p>
    </div></div>`;
}

const UK_MIN = 20, UK_MAKS = 56;
export function EbookBaca({ k, id }) {
  useApp();
  const [p, gagal] = useEbook(), m = EBOOK[k], d = p && p.buku[k], i = d ? d.halaman.findIndex(h => h.id === id) : -1, h = i >= 0 ? d.halaman[i] : null;
  const ujung = useRef(null), isi = useRef(null), [uk, setUk0] = useState(() => LS.baca("mq:kb-ukar", 26)), ukRef = useRef(uk); ukRef.current = uk;
  const batas = v => Math.max(UK_MIN, Math.min(UK_MAKS, v)), setUk = v => { setUk0(batas(v)); LS.tulis("mq:kb-ukar", batas(v)); };
  useEffect(() => { if (!h) return; LS.tulis("mq:eb-akhir:" + m.menu, { k, id, j: h.j }); try { window.scrollTo(0, 0); } catch (e) { } }, [k, id, !!h]);
  useEffect(() => { // ditandai dibaca saat akhir halaman terlihat
    const el = ujung.current; if (!el || !h || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { tandai(k, id); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el); return () => io.disconnect(); }, [k, id, !!h]);
  useEffect(() => { const el = isi.current; if (!el) return; // cubit = ukuran huruf Arab
    return pasangCubitHuruf(el, { gulir: gulirEl, ambil: () => ukRef.current, coba: v => el.style.setProperty("--uk-ar", batas(v) + "px"), selesai: setUk }); }, [k, id, !!h]);
  if (!m || !h) return html`<${Tunggu} judul=${m ? m.judul : "Bacaan"} gagal=${gagal} ada=${!!m && !p} />`;
  const sb = d.halaman[i - 1], ss = d.halaman[i + 1], bag = bagianDari(d, i), ganti = x => { tandai(k, id); nav.replace("ebookBaca", { k, id: x.id }); };
  const kanan = html`<span class="fq-kp"><${TombolTema} kelas="sempit" /><button type="button" class="tja-ib kecil" aria-label="Huruf Arab lebih kecil" onClick=${() => setUk(uk - 3)}>A-</button><button type="button" class="tja-ib kecil" aria-label="Huruf Arab lebih besar" onClick=${() => setUk(uk + 3)}>A+</button><button type="button" class="tja-ib kecil" aria-label="Daftar isi" onClick=${() => nav.go("ebook", { k })}><${Icon} n="list" s=${19} /></button></span>`;
  return html`<div class="tja kb eb">
    <${Kepala} judul=${m.pendek} sub=${`Hal. ${i + 1} dari ${d.halaman.length}`} kanan=${kanan} />
    <div class="kb-maju" aria-hidden="true"><i style=${`width:${Math.round((i + 1) / d.halaman.length * 100)}%`}></i></div>
    <div class="wrap kb-isi eb-isi" ref=${isi} style=${`--uk-ar:${uk}px`} key=${id}>
      <p class="kb-lbl">${bag}</p>
      <h1 class="kb-judul">${T(h.j)}</h1>
      ${h.ar ? html`<p class="eb-besar" dir="rtl">${h.ar.replace(" — ", "  ")}</p>` : null}
      ${h.blok.map((b, x) => html`<${Blok} key=${x} b=${b} p=${p} />`)}
      <div ref=${ujung} class="kb-selesai"><${Icon} n="check" s=${15} w=${3} /> Halaman ${i + 1} selesai dibaca</div>
      <div class="fq-nav2 kb-nav">${sb ? html`<button type="button" onClick=${() => ganti(sb)}><${Icon} n="left" s=${16} /><span><small>Sebelumnya</small>${sb.j}</span></button>` : html`<span></span>`}
        ${ss ? html`<button type="button" class="kanan" onClick=${() => ganti(ss)}><span><small>Berikutnya</small>${ss.j}</span><${Icon} n="right" s=${16} /></button>` : html`<button type="button" class="kanan" onClick=${() => { tandai(k, id); nav.replace("ebook", { k }); }}><span><small>Selesai</small>Ke daftar isi</span><${Icon} n="right" s=${16} /></button>`}</div>
      <p class="bt-catat">${d.sumber} Ditulis ulang dan disusun dengan bantuan AI. Pelafalan huruf tetap dipelajari langsung dari guru.</p>
    </div></div>`;
}
