// v6.16 Mode TAMU (tanpa akun) — keputusan pengguna 7 Des 2026: keluarga besar, alumni & masyarakat bisa membuka
// fitur umum tanpa username/sandi: Al-Qur'an, Dzikir & Doa, Tasbih, Jadwal Sholat, Info Pondok, dan Kabar Pondok (hanya baca,
// tampilan sama dengan akun lain). Tamu TIDAK membaca database pondok: Kabar dibaca dari salinan siap tampil
//   mk_publik/<idKabar>   = isi posting (tanpa NIS, tanpa id akun) + jumlah Barakallah/bagikan/simpan + komentar (nama & teks)
//   mk_publikFoto/<kunci> = foto poster (sekali per orang/foto, kunci = sidik isi) — dimuat hanya saat posting tampil
//   mk_publikIndeks/indeks = sidik tiap dokumen (hanya staf) → yang ditulis hanya yang berubah
// Salinan disusun otomatis oleh HP akun ustadz/staf yang sedang membuka aplikasi (sama seperti data ringkas santri),
// dari kabarItems() yang sama dengan akun lain. Pengingat ibadah (Al-Kahfi, dzikir) dihitung sendiri di HP tamu.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Kerangka, Card, Tile } from "./ui.js";
import { S, segarkanTampilan, toast } from "./store.js";
import * as L from "./logic.js";
import { FotoAv } from "./common.js";
import { APP_LOGO } from "./logo_app.js";
import { Ikon, WARNA } from "./ikon.js";
import * as KB from "./kabar.js";
import * as SE from "./story_edit.js";
import { HomeTop } from "./s_home.js";
import { KartuSholat } from "./s_sholat.js";
import { IKON_IG, IKON_TIKTOK } from "./ikon_sosmed.js";
import { dengarTerbaru, bacaDoc, tulisDoc, hapusDoc, diStorage } from "./cloud.js";
import { VERSI } from "./s_system.js";
import { KartuPasang } from "./pasang.js";
import { ArtikelBeranda } from "./artikel.js";
import { VideoBeranda } from "./video.js";
import { KartuHariIni } from "./hariini.js";
import { KartuKuis } from "./kuis.js";
import { aturDaftarTab } from "./geser_tab.js";

export const TAMU = { kind: "tamu", id: "tamu" };
export const tamu = () => !!nav.user && nav.user.kind === "tamu";
export const masukTamu = () => nav.setUser(TAMU, { splash: false });
export const keHalamanMasuk = () => nav.setUser(null);

// ---------------- menyusun salinan publik (di HP akun staf) ----------------
const KOLOM = ["tipe", "label", "rubrik", "judul", "isi", "nama", "ayah", "kelas", "asrama", "halaqah", "totalHafalan", "juz", "penguji", "nilai", "catatan", "poster", "link", "detail", "tglMilad", "tglLabel", "pengumuman"];
const sidik = o => L.hashTeks(JSON.stringify(o));
// sidik foto disimpan sementara per teks foto (foto yang sama dipakai banyak posting → tidak dihitung ulang)
const _sf = new Map(); const sidikTeks = t => { let h = _sf.get(t); if (!h) { h = L.hashTeks(t); if (_sf.size > 3000) _sf.clear(); _sf.set(t, h); } return h; };
export function bangunPublik() {
  const items = {}, foto = {};
  KB.kabarItems().filter(x => x.tipe !== "pengingat").forEach(x => {
    const d = { id: x.id, waktu: Number(x.waktu) || 0 };
    KOLOM.forEach(k => { if (x[k] != null && x[k] !== "") d[k] = x[k]; });
    if (x.tipe === "album") d.fotos = (x.fotos || []).map((f, i) => { if (diStorage(f)) return f; const k = "a" + sidikTeks(f); foto[k] = { foto: f }; return "ref:" + k; });
    else if (x.foto || x.fotoBadan) { const f = {}; ["foto", "fotoBadan", "fotoMasker"].forEach(k => { if (x[k]) f[k] = x[k]; });
      if (JSON.stringify(f).length > 950000) delete f.foto; // batas dokumen database 1 MB
      const k = "f" + L.hashTeks(Object.keys(f).map(x => x + sidikTeks(f[x])).join("|")); foto[k] = f; d.fotoRef = k; }
    const r = KB.reaksiKabar(x.id); d.nSuka = r.length; if (r.length) d.suka = r.slice(0, 2).map(y => KB.infoPelaku(y.oleh).nama);
    d.nBagi = KB.aksiKabar(x.id, "bagi").length; d.nSimpan = KB.aksiKabar(x.id, "simpan").length;
    const km = KB.komenKabar(x.id); if (km.length) d.komen = km.slice(-80).map(c => { const o = { id: c.id, n: KB.infoPelaku(c.oleh).nama, t: c.teks, ts: c.ts || 0 }; if (c.balas) o.b = c.balas; if (c.sematkan) o.p = true; const s = KB.sukaKomen(c.id).length; if (s) o.s = s; return o; });
    items[x.id] = d;
  });
  return { items, foto };
}
let _sibuk = false, _tAkhir = 0;
export async function selaraskanPublik() {
  if (_sibuk || !S.ready || !S.cloud || !S.sesi || S.sesi.jenis !== "staff" || S.terputus || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  // v6.50 hemat HP: hanya HP Admin/Mudir yang menyusun salinan tamu, paling cepat tiap 10 menit (dulu semua HP staf tiap menit)
  const st = nav.user && nav.user.kind === "staff" ? L.staffById(nav.user.id) : null; if (!st || !(st.roles || []).some(r => r === "admin" || r === "mudir")) return;
  if (!Object.keys(S.data.santriEdit || {}).length || Date.now() - _tAkhir < 600000) return; // data induk belum terbaca → jangan menyusun (bisa menghapus posting)
  _sibuk = true; _tAkhir = Date.now();
  try {
    const { items, foto } = bangunPublik(), h = {}, f = {};
    Object.entries(items).forEach(([id, d]) => { h[id] = sidik(d); }); Object.keys(foto).forEach(k => { f[k] = 1; }); // kunci foto = sidik isinya
    const sig = sidik({ h, f }); let lama = ""; try { lama = localStorage.getItem("mq:pub-sig") || ""; } catch (e) { }
    if (sig === lama) return;
    const idx = (await bacaDoc("publikIndeks", "indeks", true)) || {}, ih = idx.h || {}, iF = idx.f || {};
    for (const [k, d] of Object.entries(foto)) if (iF[k] !== f[k]) await tulisDoc("publikFoto", k, d);
    for (const [id, d] of Object.entries(items)) if (ih[id] !== h[id]) await tulisDoc("publik", id, d);
    // pengaman: bila tiba-tiba lebih dari 30% posting hilang (data belum lengkap terbaca), jangan menghapus apa pun
    const nLama = Object.keys(ih).length, nBaru = Object.keys(h).length, bolehHapus = !(nLama > 10 && nBaru < nLama * 0.7);
    if (bolehHapus) { for (const id of Object.keys(ih)) if (!(id in h)) await hapusDoc("publik", id);
      for (const k of Object.keys(iF)) if (!(k in f)) await hapusDoc("publikFoto", k); }
    await tulisDoc("publikIndeks", "indeks", { h: bolehHapus ? h : { ...ih, ...h }, f: bolehHapus ? f : { ...iF, ...f }, ts: Date.now() });
    try { localStorage.setItem("mq:pub-sig", sig); } catch (e) { }
  } catch (e) { console.warn("Kabar tamu belum diperbarui:", e && (e.code || e.message)); }
  finally { _sibuk = false; }
}

// ---------------- membaca kabar (HP tamu) ----------------
const T = { n: 0, l: [], siap: false, lepas: null, galat: false };
const FOTO = new Map(), MINTA = new Set();
function dengarKabar(n) {
  if (!S.cloud || T.n >= n) return; try { T.lepas && T.lepas(); } catch (e) { }
  T.n = n; T.lepas = dengarTerbaru("publik", "waktu", n, (l, e) => { if (e) { T.galat = true; T.siap = true; } else { T.l = l; T.siap = true; T.galat = false; } segarkanTampilan(); });
}
function fotoDari(k) {
  if (!k) return null; if (FOTO.has(k)) return FOTO.get(k);
  if (!S.cloud) return null;
  if (!MINTA.has(k)) { MINTA.add(k); bacaDoc("publikFoto", k).then(d => { FOTO.set(k, d || {}); segarkanTampilan(); }).catch(() => { MINTA.delete(k); }); }
  return null;
}
const lengkapi = d => {
  if (d.tipe === "album") return { ...d, fotos: (d.fotos || []).map(f => (String(f).startsWith("ref:") ? (fotoDari(f.slice(4)) || {}).foto : f)).filter(Boolean), nFoto: (d.fotos || []).length };
  return { ...d, ...(fotoDari(d.fotoRef) || {}) };
};
let _lokal = { v: -1, l: [] };
// daftar kabar untuk tamu: salinan publik + pengingat ibadah (dihitung di HP). Mode uji lokal: langsung dari data HP.
export function kabarTamu(n) {
  const ingat = KB.kabarItems().filter(x => x.tipe === "pengingat");
  let l;
  if (S.cloud) { dengarKabar(n); l = T.l; }
  else { if (_lokal.v !== S.ver) { const b = bangunPublik(); Object.entries(b.foto).forEach(([k, d]) => FOTO.set(k, d)); _lokal = { v: S.ver, l: Object.values(b.items).sort((a, b2) => b2.waktu - a.waktu) }; } l = _lokal.l.slice(0, n); }
  return [...ingat, ...l].sort((a, b) => b.waktu - a.waktu).map(lengkapi);
}
const siapTamu = () => !S.cloud || T.siap;
const adaLagi = n => (S.cloud ? T.l.length >= n : _lokal.l.length > n);

// ---------------- tampilan ----------------
const angka = v => (v >= 1000 ? (v / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " rb" : String(v || 0));
function AjakMasuk({ apa, onClose }) {
  return html`<${Sheet} open=${true} title="Khusus akun pondok" onClose=${onClose}>
    <div class="tm-ajak"><span class="tm-ajak-ic"><${Icon} n="heart" s=${26} w=${2.2} /></span>
      <p>${apa} hanya untuk ustadz dan wali santri yang sudah punya akun.</p>
      <p class="small">Wali santri masuk dengan NIS ananda dan kata sandi dari pondok.</p>
      <button type="button" class="btn primary full" onClick=${() => { onClose(); keHalamanMasuk(); }}>Masuk ke akun</button>
      <button type="button" class="btn ghost full" onClick=${onClose}>Nanti saja</button></div></${Sheet}>`;
}
function KomenTamu({ x, onClose, onAjak }) {
  const semua = (x.komen || []).slice().sort((a, b) => (b.p ? 1 : 0) - (a.p ? 1 : 0) || a.ts - b.ts), ids = new Set(semua.map(c => c.id));
  const induk = semua.filter(c => !c.b || !ids.has(c.b)), anak = id => semua.filter(c => c.b === id).sort((a, b) => a.ts - b.ts);
  const K = (c, kecil) => html`<div key=${c.id} class=${"ig-km" + (c.p ? " pin" : "") + (kecil ? " balasan" : "")}><${FotoAv} nama=${c.n} size=${kecil ? 26 : 34} />
    <div class="ig-km-t"><p><b>${c.n}</b> <span class="ig-km-w">${KB.waktuRelatif(c.ts)}${c.p ? " · disematkan" : ""}</span></p><p class="ig-km-isi">${c.t}</p>${c.s ? html`<span class="ig-km-a"><span>${c.s} suka</span></span>` : null}</div></div>`;
  return html`<${Sheet} open=${true} title=${`Komentar · ${semua.length}`} onClose=${onClose}>
    <div class="tm-komen">${induk.length ? induk.map(c => html`<div class="ig-kt">${K(c)}${anak(c.id).map(b => K(b, true))}</div>`)
      : html`<div class="ig-ks-kosong"><b>Belum ada komentar</b></div>`}</div>
    <button type="button" class="btn primary full tm-komen-masuk" onClick=${() => { onClose(); onAjak("Menulis komentar"); }}><${Icon} n="chat" s=${18} /> Masuk untuk berkomentar</button></${Sheet}>`;
}
function PostTamu({ x, onBagi, onKomen, onAjak }) {
  const [buka, setBuka] = useState(false), ketuk = useRef(0);
  const dua = () => { const n = Date.now(); if (n - ketuk.current < 320) { ketuk.current = 0; onAjak("Memberi Barakallah"); } else ketuk.current = n; };
  const nk = (x.komen || []).length, nama = (x.suka || [])[0];
  const fakta = [["Kelas", x.kelas], ["Asrama", x.asrama], ["Halaqah", x.halaqah], ["Penguji", x.penguji], ["Nilai", x.nilai != null ? String(x.nilai) : ""]].filter(([, v]) => v && v !== "—" && v !== "Belum tercatat");
  const media = x.tipe === "album" ? (x.fotos.length ? html`<${SE.AlbumMedia} fotos=${x.fotos} />` : html`<div class="tm-media-muat"><${Kerangka} n=${1} jenis="post" /></div>`) : html`<${KB.Poster} x=${x} />`;
  return html`<article class="ig-post" data-id=${x.id}>
    <header class="ig-h"><span class="ig-h-prof"><span class="ig-av"><img src=${APP_LOGO} alt="" /></span><span class="ig-nm"><b>muawanah.official</b><small>${x.rubrik}</small></span></span><span class="ig-wkt">${KB.waktuRelatif(x.waktu)}</span></header>
    <div class="ig-media" onClick=${dua}>${media}</div>
    ${x.tipe === "pengingat" ? null : html`<div class="ig-aksi">
      <button type="button" class="ig-ib" aria-label=${"Barakallah · " + (x.nSuka || 0)} onClick=${() => onAjak("Memberi Barakallah")}><${Icon} n="heart" s=${26} w=${2} />${x.nSuka ? html`<b class="ig-n">${angka(x.nSuka)}</b>` : null}</button>
      <button type="button" class="ig-ib" aria-label=${"Komentar · " + nk} onClick=${() => onKomen(x)}><${Icon} n="chat" s=${25} w=${2} />${nk ? html`<b class="ig-n">${angka(nk)}</b>` : null}</button>
      <button type="button" class="ig-ib" aria-label=${"Bagikan · " + (x.nBagi || 0)} onClick=${() => onBagi(x)}><${Icon} n="send" s=${24} w=${2} />${x.nBagi ? html`<b class="ig-n">${angka(x.nBagi)}</b>` : null}</button></div>`}
    ${x.nSuka ? html`<p class="ig-likes tm-likes">${x.nSuka > 1 ? html`Disukai <b>${nama}</b> dan <b>${x.nSuka - 1} lainnya</b>` : html`Disukai <b>${nama}</b>`}</p>` : null}
    <div class=${"ig-cap" + (buka ? " buka" : "")}><b>muawanah.official</b> ${x.judul}. ${buka || String(x.isi || "").length < 80 ? html`<span class="ig-isi">${x.isi}</span>${fakta.length ? html`<span class="ig-fakta">${fakta.map(([a, v]) => html`<span>${a}: <b>${v}</b></span>`)}</span>` : null}${x.catatan ? html`<span class="ig-isi">Catatan penguji: ${x.catatan}</span>` : null}`
      : html`<span class="ig-isi">${String(x.isi || "").slice(0, 70).replace(/\s+\S*$/, "")}… </span><button type="button" class="ig-more" onClick=${() => setBuka(true)}>selengkapnya</button>`}</div>
    ${x.tipe === "pengingat" ? null : html`<button type="button" class="ig-komen" onClick=${() => onKomen(x)}>${nk ? `Lihat semua ${nk} komentar` : "Belum ada komentar"}</button>`}
  </article>`;
}
function useLembar() {
  const [bagi, setBagi] = useState(null), [komen, setKomen] = useState(null), [ajak, setAjak] = useState(null);
  const lembar = html`<${KB.BagikanSheet} x=${bagi} onClose=${() => setBagi(null)} />
    ${komen ? html`<${KomenTamu} x=${komen} onClose=${() => setKomen(null)} onAjak=${setAjak} />` : null}
    ${ajak ? html`<${AjakMasuk} apa=${ajak} onClose=${() => setAjak(null)} />` : null}`;
  return { lembar, onBagi: setBagi, onKomen: setKomen, onAjak: setAjak };
}
export function KabarTamuTab() {
  useApp(); const [n, setN] = useState(8), ujung = useRef(null), lb = useLembar();
  const l = kabarTamu(n);
  useEffect(() => { const el = ujung.current; if (!el || !("IntersectionObserver" in window)) return; const o = new IntersectionObserver(e => { if (e[0].isIntersecting) setN(v => v + 6); }, { rootMargin: "600px" }); o.observe(el); return () => o.disconnect(); }, [l.length]);
  return html`<div class="ig tm-kabar">
    <header class="ig-top"><b>Kabar Pondok</b><span class="ig-top-r"><button type="button" class="tm-masuk-kecil" onClick=${keHalamanMasuk}>Masuk</button></span></header>
    <div class="ig-feed">${!siapTamu() ? html`<${Kerangka} n=${2} jenis="post" />`
      : l.length ? l.map(x => html`<${PostTamu} key=${x.id} x=${x} ...${lb} />`)
      : html`<div class="kb-kosong-sec"><${Icon} n="kabar" s=${22} /><span><b>Belum ada kabar</b><small>${T.galat ? "Kabar belum bisa dimuat. Periksa internet lalu buka lagi." : "Tasmi', selesai juz, milad, dan pengumuman pondok tampil di sini."}</small></span></div>`}
      ${siapTamu() && adaLagi(n) ? html`<div ref=${ujung} class="ig-muat"><${Kerangka} n=${1} jenis="post" /></div>` : l.length ? html`<p class="ig-habis">Anda sudah melihat semua kabar</p>` : null}</div>
    ${lb.lembar}</div>`;
}

// v8.28: menu tamu = menu umum (sama sistem & susunan dengan akun pondok, tanpa menu internal)
const PINTAS = () => [["quranI", "Al-Qur'an", "teal", () => nav.go("quran")], ["tafsirI", "Tafsir", "teal", () => nav.go("tafsir")], ["doaI", "Dzikir & Doa", "teal", () => nav.go("dzikir")], ["jamI", "Jadwal Sholat", "teal", () => nav.go("sholat")],
  ["artikelI", "Artikel", "teal", () => nav.go("artikel")], ["videoI", "Video", "teal", () => nav.go("video")], ["bintang", "Kuis Islami", "gold", () => nav.go("kuis")], ["masjid", "Info Pondok", "emerald", () => nav.setTab("info")]];
export function TamuBeranda() {
  useApp(); const lb = useLembar(), l = kabarTamu(4).filter(x => x.tipe !== "pengingat").slice(0, 3);
  return html`<${HomeTop} tglDiKartu=${true} nama="Sahabat Qur'an" tanpaBell=${true}><${KartuSholat} /></${HomeTop}>
    <div class="wrap wl-wrap tm-wrap">
      <${Card} title="Menu" cls="home-menu"><div class="tiles">${PINTAS().map(([ic, lb2, w, go]) => html`<${Tile} icon=${ic} label=${lb2} color=${w} onClick=${go} />`)}</div></${Card}>
      <${KartuPasang} /><${KartuHariIni} /><${KartuKuis} /><button type="button" class="tm-akun" onClick=${keHalamanMasuk}><span class="tm-akun-ic"><${Icon} n="user" s=${20} w=${2.2} /></span>
        <span class="tm-akun-t"><b>Punya akun pondok?</b><small>Ustadz & wali santri: masuk untuk melihat perkembangan ananda.</small></span><${Icon} n="right" s=${18} /></button>
      <section class="tm-sec" aria-label="Kabar terbaru"><header class="tm-sec-h"><h2>Kabar terbaru</h2>${l.length ? html`<button type="button" class="link" onClick=${() => nav.setTab("kabarTab")}>Lihat semua</button>` : null}</header>
        ${!siapTamu() ? html`<${Kerangka} n=${1} jenis="post" />` : l.length ? html`<div class="ig-feed">${l.map(x => html`<${PostTamu} key=${x.id} x=${x} ...${lb} />`)}</div>`
          : html`<div class="kb-kosong-sec"><${Icon} n="kabar" s=${22} /><span><b>Belum ada kabar</b><small>Kabar pondok tampil di sini.</small></span></div>`}</section>
      <${VideoBeranda} />
      <${ArtikelBeranda} />
    </div>${lb.lembar}`;
}

const SOSMED = [["web", "Situs resmi", "www.muawanahqu.com", "https://www.muawanahqu.com"], ["ig", "Instagram", "@muawanah.official", "https://www.instagram.com/muawanah.official"], ["tt", "TikTok", "@muawanah.id", "https://www.tiktok.com/@muawanah.id"]];
const IkonMerek = ({ j }) => (j === "web" ? html`<${Icon} n="globe" s=${20} w=${2.1} />` : html`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d=${j === "ig" ? IKON_IG : IKON_TIKTOK} /></svg>`);
export function InfoPondok() {
  useApp();
  return html`<div class="tm-info">
    <header class="tm-info-h"><span class="tm-info-logo applogo"><img src=${APP_LOGO} alt="" /></span>
      <h1>Kampung Qur'an Al Muawanah</h1><p>Pondok Tahfidz Modern · Metro, Lampung</p></header>
    <div class="wrap tm-info-isi">
      <section class="card tm-info-kartu"><h2>Tentang pondok</h2>
        <p>Pondok tahfidz untuk santri tingkat SMP yang memadukan hafalan Al-Qur'an, pembinaan adab di asrama, dan pelajaran sekolah.</p>
        <ul class="tm-poin"><li><b>Pondok 29</b><span>Kelas 7 & 8</span></li><li><b>Pondok 21</b><span>Kelas 9</span></li><li><b>Target hafalan</b><span>2 juz tiap semester</span></li></ul></section>
      <section class="card tm-info-kartu"><h2>Ikuti kami</h2>
        ${SOSMED.map(([j, t, h, u]) => html`<a class="tm-tautan" href=${u} target="_blank" rel="noopener"><span class=${"tm-tautan-ic m-" + j}><${IkonMerek} j=${j} /></span><span><b>${t}</b><small>${h}</small></span><${Icon} n="right" s=${18} /></a>`)}</section>
      <section class="card tm-info-kartu"><h2>Aplikasi MuawanahQu</h2>
        <p>Tanpa akun Anda bisa membaca Al-Qur'an & tafsir, dzikir & doa, jadwal sholat, artikel, video kajian, kuis, dan Kabar Pondok. Akun dibuat oleh pondok untuk ustadz dan wali santri.</p>
        <button type="button" class="btn primary full" onClick=${keHalamanMasuk}>Masuk ke akun</button>
        <button type="button" class="tm-baris" onClick=${() => nav.go("privasi")}><${Icon} n="shield" s=${18} /><span>Kebijakan Privasi</span><${Icon} n="right" s=${16} /></button>
        <button type="button" class="tm-baris" onClick=${() => nav.go("tentang")}><${Icon} n="star" s=${18} /><span>Tentang aplikasi · ${VERSI}</span><${Icon} n="right" s=${16} /></button></section>
    </div></div>`;
}

// tab bawah tamu (gaya sama dengan akun lain)
const TAB_TAMU = [["home", "Beranda", "home"], ["kabarTab", "Kabar", "kabar"], ["info", "Info", "globe"], ["masuk", "Masuk", "user"]];
export function TamuNav() {
  aturDaftarTab(TAB_TAMU.filter(x => x[0] !== "masuk").map(x => x[0]));
  return html`<nav class="bnav bnav-wa tm-nav" aria-label="Navigasi tamu">${TAB_TAMU.map(([k, lab, ic]) => html`<button type="button" class=${nav.tab === k ? "on" : ""} aria-current=${nav.tab === k ? "page" : null}
    onClick=${() => (k === "masuk" ? keHalamanMasuk() : nav.setTab(k))}><i><${Icon} n=${ic} s=${24} w=${2.1} /></i><em>${lab}</em></button>`)}</nav>`;
}
export const TAMU_TABS = { home: TamuBeranda, kabarTab: KabarTamuTab, info: InfoPondok };
// layar yang boleh dibuka tamu (selain itu kembali ke Beranda tamu)
export const LAYAR_TAMU = new Set(["quran", "quranHalaman", "quranAyat", "quranSimpan", "quranCari", "tafsir", "tafsirAyat", "quranAtur", "quranUnduh", "quranTajwid", "dzikir", "dzikirKoleksi", "dzikirBaca", "tasbih", "sholat", "privasi", "tentang", "artikel", "artikelBaca", "artikelWeb", "video", "videoTonton", "kuis"
]);
