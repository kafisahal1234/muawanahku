// v8.33 Menu Fiqih (keputusan pengguna 21 Des 2026): jalur utama mazhab Syafi'i (kitab pesantren: Safinah → Kasyifatus Saja, Fathul Qarib),
// kotak "Perbandingan 4 mazhab" pada masalah khilafiyah (Al-Fiqh 'ala al-Madzahib al-Arba'ah, Bidayatul Mujtahid), baris "Praktik di
// Indonesia" (NU, Muhammadiyah, MUI — hanya yang ada sumbernya), dan rujukan ke halaman KITAB ASLI (PDF cetakan lama, bebas hak cipta,
// dipasang lewat buku_masuk.yml). Ringkasan di tiap masalah ditulis tim dari halaman kitab yang dirujuk — bukan salinan, bukan fatwa.
// Layar: fiqih (tab Cari · Belajar · Kitab · Saya), fiqihBab {id}, fiqihMasalah {id}. Simpanan & riwayat di HP (mq:fq-*).
// Terhubung dua arah dengan Video Islami & Artikel Islami (kata kunci tiap masalah; balik: FiqihDariJudul).
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Seg } from "./ui.js";
import { toast } from "./store.js";
import { Kepala } from "./tajwid_game.js";
import { RakPdf, Lanjutkan, PenandaDaftar, normal, bukuKunci, urlHal } from "./buku_pdf.js";
import { BUKU } from "./buku_peta.js";
import { BAB_FQ, MASALAH, MAZHAB, babFq, masalahFq, cocokJudul, KITAB_FQ, labelKitab } from "./fiqih_peta.js";
import { daftarVideo, KartuV } from "./video.js";
import { daftarArtikel, ArtikelItem } from "./artikel.js";

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const simpanan = () => LS.baca("mq:fq-simpan", []);
const tersimpan = id => simpanan().includes(id);
const togSimpan = id => { const l = simpanan(), ada = l.includes(id); LS.tulis("mq:fq-simpan", ada ? l.filter(x => x !== id) : [id, ...l].slice(0, 200)); return !ada; };
const riwayat = () => LS.baca("mq:fq-riwayat", []);
const catatRiwayat = id => LS.tulis("mq:fq-riwayat", [id, ...riwayat().filter(x => x !== id)].slice(0, 30));
const babDibuka = () => LS.baca("mq:fq-bab", {});
const tandaiBab = id => { const o = babDibuka(); if (!o[id]) { o[id] = Date.now(); LS.tulis("mq:fq-bab", o); } };
const warnaMz = k => (MAZHAB.find(m => m[0] === k) || [])[2] || "#0F7A4A";

// ---------- buka halaman kitab ----------
function bukaKitab(r) {
  const b = bukuKunci(r[0]);
  if (!b) return toast("Kitab ini sedang disiapkan. Coba lagi nanti.", "err");
  nav.go("bacaPdf", { id: b.id, hal: r[1] });
}
// pratinjau halaman asli (gambar halaman yang dirender server) — bukti bahwa ringkasan berasal dari kitab
function Intip({ r, besar }) {
  const b = bukuKunci(r[0]), src = b && b.gambar && urlHal(b, r[1]), m = KITAB_FQ[r[0]] || {};
  return html`<button type="button" class=${"fq-intip" + (besar ? " besar" : "")} onClick=${() => bukaKitab(r)} aria-label=${`Buka ${m.pendek || r[0]} halaman ${r[1]}`}>
    <span class="fq-intip-hal" style=${`--w:${m.warna || "#8A6A2E"}`}>${src ? html`<img src=${src} alt="" loading="lazy" decoding="async" />` : html`<${Icon} n="book" s=${22} />`}<i>${r[1]}</i></span>
    <span class="fq-intip-t"><b>${m.pendek || labelKitab(r[0])}</b><small>${r[3] || `Hal. ${r[1]}${r[2] && r[2] > r[1] ? "–" + r[2] : ""}`}</small></span></button>`;
}
const RakIntip = ({ l }) => l && l.length ? html`<div class="fq-intip-rak">${l.map(r => html`<${Intip} r=${r} />`)}</div>` : null;

// ---------- baris masalah ----------
function BarisMasalah({ m, tanpaBab }) {
  const b = babFq(m.bab);
  return html`<button type="button" class="fq-baris" onClick=${() => nav.go("fiqihMasalah", { id: m.id })}>
    <span class="fq-baris-t"><b>${m.t}</b><small>${tanpaBab ? m.sub || "" : (b ? b.judul : "") + (m.sub ? " · " + m.sub : "")}</small></span>
    ${m.beda ? html`<span class="fq-beda" title="Para ulama mazhab berbeda pendapat">${MAZHAB.map(z => html`<i style=${`background:${z[2]}`}></i>`)}</span>` : null}
    <${Icon} n="right" s=${17} c="#9AB0A5" /></button>`;
}

// ---------- aplikasi Fiqih ----------
const TABS = [["cari", "Cari", "search"], ["belajar", "Belajar", "bookopen"], ["kitab", "Kitab", "book"], ["saya", "Saya", "bookmark2"]];
export function FiqihApp() {
  useApp();
  const tamu = !nav.user || nav.user.kind === "tamu";
  const [tab, setTab0] = useState(() => { const v = LS.baca("mq:fq-tab", "cari"); return TABS.some(t => t[0] === v) ? v : "cari"; });
  const setTab = t => { setTab0(t); LS.tulis("mq:fq-tab", t); try { window.scrollTo(0, 0); } catch (e) { } };
  const j = TABS.find(t => t[0] === tab);
  if (tamu) return html`<div class="tja fq"><${Kepala} judul="Fiqih" kanan=${null} />
    <div class="wrap"><div class="bp-kosong"><${Icon} n="lock" s=${22} /><span>Menu Fiqih khusus akun pondok karena memuat kitab asli. Masuk dengan akun ustadz atau wali.</span></div></div></div>`;
  return html`<div class="tja fq">
    <${Kepala} judul=${tab === "cari" ? "Fiqih" : j[1]} sub=${tab === "cari" ? "Mazhab Syafi'i · perbandingan 4 mazhab" : null} kanan=${null} />
    <div class="tja-isi wrap" key=${tab}>
      ${tab === "cari" ? html`<${TabCari} />` : tab === "belajar" ? html`<${TabBelajar} />` : tab === "kitab" ? html`<${TabKitab} />` : html`<${TabSaya} keTab=${setTab} />`}
    </div>
    <nav class="tja-nav n4" role="tablist">${TABS.map(([id, t, ic]) => html`<button type="button" role="tab" aria-selected=${tab === id} class=${tab === id ? "on" : ""} onClick=${() => setTab(id)}>
      <${Icon} n=${ic} s=${22} w=${2.1} /><span>${t}</span></button>`)}</nav>
  </div>`;
}

function cariMasalah(q) {
  const n = normal(q); if (!n) return null;
  const kata = n.split(" ").filter(Boolean);
  return MASALAH.map(m => { const t = normal([m.t, m.sub, (babFq(m.bab) || {}).judul, ...(m.alias || [])].join(" ")); let v = 0; for (const w of kata) if (t.includes(w)) v++; return { m, v }; })
    .filter(o => o.v === kata.length).map(o => o.m);
}
function TabCari() {
  const [q, setQ] = useState(""), [bab, setBab] = useState("");
  const hasil = cariMasalah(q), babAda = BAB_FQ.filter(b => MASALAH.some(m => m.bab === b.id));
  const daftar = hasil || MASALAH.filter(m => !bab || m.bab === bab);
  return html`<div>
    <label class="bt-cari fq-cari"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="Cari masalah, mis. qunut, haid, zakat fitrah" />
      ${q ? html`<button type="button" aria-label="Hapus pencarian" onClick=${() => setQ("")}><${Icon} n="x" s=${16} /></button>` : null}</label>
    ${!hasil ? html`<div class="fq-pengantar">
      <p>Setiap masalah dijawab menurut <b>mazhab Syafi'i</b> — mazhab yang diajarkan di pondok — lalu dibandingkan dengan tiga mazhab lain bila ulama berbeda pendapat. Semua rujukan membuka <b>halaman kitab aslinya</b>.</p>
      <div class="fq-legenda">${MAZHAB.map(z => html`<span><i style=${`background:${z[2]}`}></i>${z[1]}</span>`)}</div></div>
      <div class="fq-chips" role="tablist"><button type="button" class=${!bab ? "on" : ""} onClick=${() => setBab("")}>Semua</button>${babAda.map(b => html`<button type="button" class=${bab === b.id ? "on" : ""} onClick=${() => setBab(b.id)}>${b.judul}</button>`)}</div>` : null}
    ${hasil && !hasil.length ? html`<div class="fq-kosong"><p>Belum ada masalah "${q.trim()}" di menu ini.</p><p class="small">Coba kata lain, atau cari langsung di kitab lewat tab <b>Belajar</b> (bab per bab).</p></div>` : html`
      <p class="bt-label">${hasil ? `${hasil.length} masalah` : bab ? babFq(bab).judul : "Masalah yang sering ditanyakan"}</p>
      <div class="bt-kartu">${daftar.map(m => html`<${BarisMasalah} m=${m} />`)}</div>`}
    <p class="bt-catat">Ringkasan disusun tim pondok dari halaman kitab yang dirujuk. Untuk amalan pribadi yang ragu, tanyakan ustadz.</p>
  </div>`;
}
function TabBelajar() {
  const dibuka = babDibuka();
  return html`<div>
    <${Lanjutkan} menu="fiqih" />
    <p class="bt-label">Bab fiqih <small>urutan Safinatun Najah & Fathul Qarib</small></p>
    <div class="fq-bab-l">${BAB_FQ.map((b, i) => { const n = MASALAH.filter(m => m.bab === b.id).length;
      return html`<button type="button" class=${"fq-bab" + (dibuka[b.id] ? " dibuka" : "")} onClick=${() => nav.go("fiqihBab", { id: b.id })}>
        <span class="fq-bab-no">${i + 1}</span>
        <span class="fq-bab-t"><b>${b.judul}</b><small>${b.ket}</small>${n ? html`<em>${n} masalah</em>` : null}</span>
        <span class="fq-bab-ar" dir="rtl" lang="ar">${b.ar}</span></button>`; })}</div>
  </div>`;
}
function TabKitab() {
  return html`<div>
    <p class="fq-pengantar small">Kitab ditampilkan dari cetakan aslinya (cetakan lama, tanpa catatan modern). Ketuk untuk membaca; geser kiri-kanan untuk berpindah halaman.</p>
    <${RakPdf} menu="fiqih" />
    <p class="bt-label">Peran tiap kitab</p>
    <div class="bt-kartu fq-peran">${Object.entries(KITAB_FQ).filter(([k]) => !/-[2-5]$/.test(k)).map(([k, m]) => html`<div class="fq-peran-r">
      <i style=${`background:${m.warna}`}></i><span class="bt-tx"><b>${m.pendek}</b><small>${m.peran}</small></span></div>`)}</div>
    <${PenandaDaftar} menu="fiqih" />
  </div>`;
}
function TabSaya({ keTab }) {
  const s = simpanan().map(masalahFq).filter(Boolean), r = riwayat().map(masalahFq).filter(Boolean), nb = Object.keys(babDibuka()).length;
  return html`<div>
    <div class="fq-saya-ring"><div><b>${nb}</b><small>dari ${BAB_FQ.length} bab dibuka</small></div><div><b>${r.length}</b><small>masalah dibaca</small></div><div><b>${s.length}</b><small>disimpan</small></div></div>
    <p class="bt-label">Masalah tersimpan</p>
    ${s.length ? html`<div class="bt-kartu">${s.map(m => html`<${BarisMasalah} m=${m} />`)}</div>` : html`<div class="fq-kosong"><p class="small">Ketuk ikon simpan di halaman masalah agar mudah dibuka lagi.</p><button type="button" class="fq-btn2" onClick=${() => keTab("cari")}>Cari masalah</button></div>`}
    ${r.length ? html`<p class="bt-label">Terakhir dibaca</p><div class="bt-kartu">${r.slice(0, 10).map(m => html`<${BarisMasalah} m=${m} />`)}</div>` : null}
    <${PenandaDaftar} menu="fiqih" />
  </div>`;
}

// ---------- satu bab ----------
export function FiqihBab({ id }) {
  useApp();
  const b = babFq(id);
  useEffect(() => { if (b) tandaiBab(b.id); }, [id]);
  if (!b) return html`<div class="tja fq"><${Kepala} judul="Fiqih" kanan=${null} /><div class="wrap"><div class="fq-kosong"><p>Bab tidak ditemukan.</p></div></div></div>`;
  const ms = MASALAH.filter(m => m.bab === b.id), i = BAB_FQ.indexOf(b), sblm = BAB_FQ[i - 1], ssdh = BAB_FQ[i + 1];
  return html`<div class="tja fq">
    <${Kepala} judul=${b.judul} sub=${`Bab ${i + 1} dari ${BAB_FQ.length}`} kanan=${null} />
    <div class="wrap">
      <div class="fq-bab-hero"><span dir="rtl" lang="ar">${b.ar}</span><p>${b.ket}</p></div>
      ${b.syafii && b.syafii.length ? html`<p class="bt-label">Baca bab ini · mazhab Syafi'i</p><${RakIntip} l=${b.syafii} />` : null}
      ${b.banding && b.banding.length ? html`<p class="bt-label">Perbandingan mazhab</p><${RakIntip} l=${b.banding} />` : null}
      ${b.pokok && b.pokok.length ? html`<p class="bt-label">Pokok bahasan</p><div class="bt-kartu fq-pokok">${b.pokok.map(([t, refs]) => html`<div class="fq-pokok-r"><b>${t}</b>
        <span>${refs.map(r => html`<button type="button" onClick=${() => bukaKitab(r)} style=${`--w:${(KITAB_FQ[r[0]] || {}).warna || "#2E8B6E"}`}>${(KITAB_FQ[r[0]] || {}).singkat || r[0]} · hal. ${r[1]}</button>`)}</span></div>`)}</div>` : null}
      ${ms.length ? html`<p class="bt-label">Masalah dalam bab ini</p><div class="bt-kartu">${ms.map(m => html`<${BarisMasalah} m=${m} tanpaBab />`)}</div>` : null}
      <div class="fq-nav2">${sblm ? html`<button type="button" onClick=${() => nav.replace("fiqihBab", { id: sblm.id })}><${Icon} n="left" s=${16} /><span><small>Sebelumnya</small>${sblm.judul}</span></button>` : html`<span></span>`}
        ${ssdh ? html`<button type="button" class="kanan" onClick=${() => nav.replace("fiqihBab", { id: ssdh.id })}><span><small>Berikutnya</small>${ssdh.judul}</span><${Icon} n="right" s=${16} /></button>` : null}</div>
    </div></div>`;
}

// ---------- satu masalah ----------
const cocok = (re, l) => { if (!re) return []; let r; try { r = new RegExp(re, "i"); } catch (e) { return []; } return l.filter(x => r.test(x.j)); };
function bukaLuar(u) { try { window.open(u, "_blank", "noopener"); } catch (e) { location.href = u; } }
export function FiqihMasalah({ id }) {
  useApp();
  const m = masalahFq(id), [, segar] = useState(0);
  useEffect(() => { if (m) catatRiwayat(m.id); }, [id]);
  if (!m) return html`<div class="tja fq"><${Kepala} judul="Fiqih" kanan=${null} /><div class="wrap"><div class="fq-kosong"><p>Masalah tidak ditemukan.</p></div></div></div>`;
  const b = babFq(m.bab), simpan = tersimpan(m.id);
  const video = cocok(m.cari, daftarVideo()).slice(0, 6), artikel = cocok(m.cari, daftarArtikel()).slice(0, 4);
  const lain = MASALAH.filter(x => x.bab === m.bab && x.id !== m.id).slice(0, 4);
  const tombolSimpan = html`<button type="button" class=${"tja-ib kecil" + (simpan ? " on" : "")} aria-label=${simpan ? "Hapus dari simpanan" : "Simpan masalah"} onClick=${() => { const a = togSimpan(m.id); toast(a ? "Disimpan di HP" : "Dihapus dari simpanan"); segar(x => x + 1); }}><${Icon} n="bookmark2" s=${19} w=${simpan ? 2.6 : 2} /></button>`;
  return html`<div class="tja fq">
    <${Kepala} judul="Masalah fiqih" sub=${b ? b.judul + (m.sub ? " · " + m.sub : "") : ""} kanan=${tombolSimpan} />
    <div class="wrap">
      <h1 class="fq-tanya">${m.t}</h1>
      ${m.beda ? html`<p class="fq-ket-beda"><span class="fq-beda">${MAZHAB.map(z => html`<i style=${`background:${z[2]}`}></i>`)}</span>Ulama 4 mazhab berbeda pendapat</p>` : html`<p class="fq-ket-beda sama"><${Icon} n="check" s=${14} w=${2.8} />Keempat mazhab sejalan dalam pokoknya</p>`}

      <section class="fq-jawab" style=${`--w:${warnaMz("syafii")}`}>
        <header><i></i><b>Mazhab Syafi'i</b><small>diajarkan di pondok</small></header>
        ${m.syafii.map(p => html`<p>${p}</p>`)}
        ${m.dalil ? html`<p class="fq-dalil"><b>Dalil:</b> ${m.dalil}</p>` : null}
        <${RakIntip} l=${m.rujukSyafii} />
      </section>

      ${m.mazhab ? html`<section class="fq-banding">
        <header><b>Perbandingan 4 mazhab</b><small>${m.beda ? "beda pendapat" : "sejalan"}</small></header>
        ${MAZHAB.map(([k, nama, w]) => m.mazhab[k] ? html`<div class=${"fq-mz" + (k === "syafii" ? " utama" : "")} style=${`--w:${w}`}><span class="fq-mz-n">${nama}</span><p>${m.mazhab[k]}</p></div>` : null)}
        <${RakIntip} l=${m.rujukBanding} />
      </section>` : null}

      ${m.indo && m.indo.length ? html`<section class="fq-indo"><header><b>Praktik di Indonesia</b></header>
        ${m.indo.map(([org, teks, url]) => html`<button type="button" class="fq-indo-r" onClick=${() => bukaLuar(url)}><span class="fq-org">${org}</span><span class="bt-tx"><small>${teks}</small><em>Baca sumbernya <${Icon} n="external" s=${12} /></em></span></button>`)}
      </section>` : null}

      ${video.length ? html`<p class="bt-label">Video kajian terkait</p><div class="vd-rak fq-video">${video.map(v => html`<${KartuV} v=${v} />`)}</div>` : null}
      ${artikel.length ? html`<p class="bt-label">Artikel terkait</p><div class="fq-ar">${artikel.map(a => html`<${ArtikelItem} a=${a} kecil />`)}</div>` : null}
      ${lain.length ? html`<p class="bt-label">Masalah lain di bab ${b ? b.judul : ""}</p><div class="bt-kartu">${lain.map(x => html`<${BarisMasalah} m=${x} tanpaBab />`)}</div>` : null}
      <p class="bt-catat">Ringkasan ditulis tim pondok dari halaman kitab yang dirujuk, bukan fatwa. Ketuk halaman kitab untuk membaca teks aslinya; bila ragu dalam amalan, tanyakan ustadz.</p>
    </div></div>`;
}
