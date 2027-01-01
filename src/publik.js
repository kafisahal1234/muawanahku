// v8.72 (keputusan pengguna 22 Des 2026): tampilan tamu dirombak & semua menu umum terbuka, lihat MENU dan LAYAR_TAMU.
// v6.16 Mode TAMU (tanpa akun) — keputusan pengguna 7 Des 2026: keluarga besar, alumni & masyarakat bisa membuka
// fitur umum tanpa username/sandi: Al-Qur'an, Dzikir & Doa, Tasbih, Jadwal Sholat, Info Pondok, dan Kabar Pondok (hanya baca,
// tampilan sama dengan akun lain). Tamu TIDAK membaca database pondok: Kabar dibaca dari salinan siap tampil
//   mk_publik/<idKabar>   = isi posting (tanpa NIS, tanpa id akun) + jumlah Barakallah/bagikan/simpan + komentar (nama & teks)
//   mk_publikFoto/<kunci> = foto poster (sekali per orang/foto, kunci = sidik isi) — dimuat hanya saat posting tampil
//   mk_publikIndeks/indeks = sidik tiap dokumen (hanya staf) → yang ditulis hanya yang berubah
// Salinan disusun otomatis oleh HP akun ustadz/staf yang sedang membuka aplikasi (sama seperti data ringkas santri),
// dari kabarItems() yang sama dengan akun lain. Pengingat ibadah (Al-Kahfi, dzikir) dihitung sendiri di HP tamu.
import { useEffect, useRef, useState } from "preact/hooks";
import { menuBeranda, UbinMenu, TombolAtur } from "./s_home.js";
import { html, nav, useApp, Icon, Sheet, SubHeader, Kerangka, Tunda } from "./ui.js";
import { S, segarkanTampilan, toast } from "./store.js";
import * as L from "./logic.js";
import { FotoAv } from "./common.js";
import { APP_LOGO } from "./logo_app.js";
import { Ikon, WARNA } from "./ikon.js";
import { temaSaatIni, setTema, UKURAN, ukuranSaatIni, setUkuran } from "./i18n.js";
import { MASALAH } from "./fiqih_peta.js";
import { BarisSoal } from "./tanya_bagian.js";
import * as KB from "./kabar.js";
import * as SE from "./story_edit.js";
import { bacaLokasi, statusSholat, Mundur, KartuSholat, simpanLokasi, namaPendek, LokasiSheet, adzanAktif, setAdzan } from "./s_sholat.js";
import { IKON_IG, IKON_TIKTOK } from "./ikon_sosmed.js";
import { dengarTerbaru, bacaDoc, tulisDoc, tulisPublik, hapusDoc, diStorage, sukaTamu, sudahSukaTamu } from "./cloud.js";
import { VERSI } from "./s_system.js";
import { BarisPembaruan } from "./pembaruan.js"; // v27.5
import { AjakPasangTamu, perluPasang } from "./pasang.js";
import { infaqTampil, KartuInfaq } from "./infaq.js";
import { dariToko, posterDiAtas, TAUTAN_ADZAN } from "./dalam_android.js";
import { tampilIsi, LaporSheet } from "./lapor_isi.js";
import { AjakNilai } from "./ulasan.js";
import { KajianTamu } from "./video.js";
import { KartuHariIni } from "./hariini.js";
import { aturDaftarTab } from "./geser_tab.js";
import { PosterGeser, salinanSlide, ID_SLIDE, SITUS, bagianPondok, tautanPsb, FotoGedung } from "./poster_tamu.js";
import { PSB, psbTayang, DaftarGelombang, PosterUtuh } from "./psb_tamu.js";
import { Quran } from "./quran.js";
import { AjakSimpan, ProfilTamu } from "./tamu_id.js";

export const TAMU = { kind: "tamu", id: "tamu" };
export const tamu = () => !!nav.user && nav.user.kind === "tamu";
export const masukTamu = () => nav.setUser(TAMU, { splash: false });
export const keHalamanMasuk = () => nav.go("masuk");

// ---------------- menyusun salinan publik (di HP akun staf) ----------------
const KOLOM = ["tipe", "label", "rubrik", "judul", "isi", "nama", "ayah", "kelas", "asrama", "halaqah", "totalHafalan", "juz", "penguji", "nilai", "catatan", "poster", "link", "detail", "tglMilad", "tglLabel", "pengumuman"];
const sidik = o => L.hashTeks(JSON.stringify(o));
// sidik foto disimpan sementara per teks foto (foto yang sama dipakai banyak posting → tidak dihitung ulang)
const _sf = new Map(); const sidikTeks = t => { let h = _sf.get(t); if (!h) { h = L.hashTeks(t); if (_sf.size > 3000) _sf.clear(); _sf.set(t, h); } return h; };
// v9.46 (keputusan pengguna 23 Des 2026): milad santri ikut tampil untuk tamu, hanya tanggal dan bulannya. Tahun lahir, umur, dan NIS tidak boleh ikut (bagian kata sandi wali).
export function bangunPublik() {
  const items = {}, foto = {};
  KB.kabarItems().filter(x => x.tipe !== "pengingat" && !(x.alumniKabar && !x.publik)).forEach(x => {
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
  const sl = salinanSlide(foto, sidikTeks); if (sl) items[ID_SLIDE] = sl; // v8.76 poster Beranda tamu
  return { items, foto };
}
if (typeof location !== "undefined" && location.hostname === "localhost") window.__miladTamu = () => Object.values(bangunPublik().items).filter(x => x.tipe === "milad"); // hanya uji lokal
let _sibuk = false, _tAkhir = 0;
export async function selaraskanPublik(segera) { // segera = Admin baru mengubah poster → jangan menunggu 10 menit
  if (_sibuk || !S.ready || !S.cloud || !S.sesi || S.sesi.jenis !== "staff" || S.terputus || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  // v6.50 hemat HP: hanya HP Admin/Mudir yang menyusun salinan tamu, paling cepat tiap 10 menit (dulu semua HP staf tiap menit)
  const st = nav.user && nav.user.kind === "staff" ? L.staffById(nav.user.id) : null; if (!st || !(st.roles || []).some(r => r === "server" || r === "admin" || r === "mudir")) return;
  if (!Object.keys(S.data.santriEdit || {}).length || (!segera && Date.now() - _tAkhir < 600000)) return; // data induk belum terbaca → jangan menyusun (bisa menghapus posting)
  _sibuk = true; _tAkhir = Date.now();
  try {
    const { items, foto } = bangunPublik(), h = {}, f = {};
    Object.entries(items).forEach(([id, d]) => { h[id] = sidik(d); }); Object.keys(foto).forEach(k => { f[k] = 1; }); // kunci foto = sidik isinya
    const sig = sidik({ h, f }); let lama = ""; try { lama = localStorage.getItem("mq:pub-sig") || ""; } catch (e) { }
    if (sig === lama) return;
    const idx = (await bacaDoc("publikIndeks", "indeks", true)) || {}, ih = idx.h || {}, iF = idx.f || {};
    for (const [k, d] of Object.entries(foto)) if (iF[k] !== f[k]) await tulisDoc("publikFoto", k, d);
    for (const [id, d] of Object.entries(items)) if (ih[id] !== h[id]) await tulisPublik(id, d);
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
  else { if (_lokal.v !== S.ver) { const b = bangunPublik(); Object.entries(b.foto).forEach(([k, d]) => FOTO.set(k, d)); _lokal = { v: S.ver, sl: (b.items[ID_SLIDE] || {}).l, l: Object.values(b.items).sort((a, b2) => b2.waktu - a.waktu) }; } l = _lokal.l.slice(0, n); }
  return [...ingat, ...l.filter(x => x.id !== ID_SLIDE)].sort((a, b) => b.waktu - a.waktu).map(lengkapi);
}
const slideLokal = () => { kabarTamu(1); return _lokal.sl; }; // mode uji tanpa database
const siapTamu = () => !S.cloud || T.siap;
const adaLagi = n => (S.cloud ? T.l.length >= n : _lokal.l.length > n);

// ---------------- suka dari tamu (v8.91): tanpa akun, satu per HP ----------------
const KS = "mq:suka-tamu"; let _suka = null, _sibukSuka = new Set();
const sukaKu = () => { if (!_suka) { try { _suka = JSON.parse(localStorage.getItem(KS) || "{}"); } catch (e) { _suka = {}; } } return _suka; };
const catatSuka = (id, ya) => { const s = sukaKu(); if (ya) s[id] = Date.now(); else delete s[id]; try { localStorage.setItem(KS, JSON.stringify(s)); } catch (e) { } segarkanTampilan(); };
async function ubahSuka(id, ya) {
  if (_sibukSuka.has(id) || !!sukaKu()[id] === ya) return; catatSuka(id, ya); if (!S.cloud) return;
  _sibukSuka.add(id);
  try { await sukaTamu(id, ya); }
  catch (e) { // sudah pernah suka dari HP ini (catatan di HP terhapus) → cukup ditandai; selain itu kembalikan
    let ada = !ya; try { ada = await sudahSukaTamu(id); } catch (x) { }
    if (ada !== ya) { catatSuka(id, ada); toast(navigator.onLine === false ? "Tanpa internet, suka belum tersimpan." : "Suka belum bisa disimpan. Coba lagi nanti.", "err"); } }
  finally { _sibukSuka.delete(id); }
}

// ---------------- tampilan ----------------
const angka = v => (v >= 1000 ? (v / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " rb" : String(v || 0));
function AjakMasuk({ apa, onClose }) {
  return html`<${Sheet} open=${true} title="Khusus akun pondok" onClose=${onClose}>
    <div class="tm-ajak"><span class="tm-ajak-ic"><${Icon} n="heart" s=${26} w=${2.2} /></span>
      <p>${apa} hanya untuk ustadz dan wali santri yang sudah punya akun.</p>
      <p class="small">Wali santri masuk dengan username dan kata sandi dari pondok.</p>
      <button type="button" class="btn primary full" onClick=${() => { onClose(); keHalamanMasuk(); }}>Masuk ke akun</button>
      <button type="button" class="btn ghost full" onClick=${onClose}>Nanti saja</button></div></${Sheet}>`;
}
function KomenTamu({ x, onClose, onAjak }) {
  const semua = (x.komen || []).filter(c => tampilIsi(c.id)).sort((a, b) => (b.p ? 1 : 0) - (a.p ? 1 : 0) || a.ts - b.ts), ids = new Set(semua.map(c => c.id));
  const induk = semua.filter(c => !c.b || !ids.has(c.b)), anak = id => semua.filter(c => c.b === id).sort((a, b) => a.ts - b.ts);
  const [lapor, setLapor] = useState(null), [bukaBalas, setBukaBalas] = useState({});
  const K = (c, kecil) => html`<div key=${c.id} class=${"ig-km" + (c.p ? " pin" : "") + (kecil ? " balasan" : "")}><${FotoAv} nama=${c.n} size=${kecil ? 26 : 34} />
    <div class="ig-km-t"><p><b>${c.n}</b> <span class="ig-km-w">${KB.waktuRelatif(c.ts)}${c.p ? " · disematkan" : ""}</span></p><p class="ig-km-isi">${c.t}</p><span class="ig-km-a">${c.s ? html`<span>${c.s} suka</span>` : null}<button type="button" onClick=${() => setLapor(c)}>Laporkan</button></span></div></div>`;
  if (lapor) return html`<${LaporSheet} x=${{ jenis: "komentar", target: lapor.id, kabar: x.id, isi: lapor.t, tamu: 1 }} onClose=${() => setLapor(null)} />`;
  return html`<${Sheet} open=${true} title=${`Komentar · ${semua.length}`} onClose=${onClose}>
    <div class="tm-komen">${induk.length ? induk.map(c => { const a = anak(c.id), buka = !!bukaBalas[c.id];
        return html`<div key=${c.id} class="ig-kt">${K(c)}${buka ? a.map(b => K(b, true)) : null}${a.length ? html`<${KB.BarisBalasan} n=${a.length} buka=${buka} onKlik=${() => setBukaBalas(o => ({ ...o, [c.id]: !buka }))} />` : null}</div>`; })
      : html`<div class="ig-ks-kosong"><b>Belum ada komentar</b></div>`}</div>
    <button type="button" class="btn primary full tm-komen-masuk" onClick=${() => { onClose(); onAjak("Menulis komentar"); }}><${Icon} n="chat" s=${18} /> Masuk untuk berkomentar</button></${Sheet}>`;
}
function PostTamu({ x, onBagi, onKomen, onAjak }) {
  const [buka, setBuka] = useState(false), ketuk = useRef(0);
  const saya = !!sukaKu()[x.id], [hati, setHati] = useState(false), [pop, setPop] = useState(false), [unduh, setUnduh] = useState(false);
  const besar = () => { setHati(true); setTimeout(() => setHati(false), 750); };
  const sukai = () => { setPop(true); setTimeout(() => setPop(false), 360); if (!saya) besar(); ubahSuka(x.id, !saya); };
  const dua = () => { if (x.tipe === "pengingat") return; const n = Date.now(); if (n - ketuk.current < 320) { ketuk.current = 0; besar(); ubahSuka(x.id, true); } else ketuk.current = n; };
  const simpan = async () => { setUnduh(true); try { await KB.unduhPoster(x); toast(x.tipe === "album" ? "Foto diunduh" : "Poster diunduh"); } catch (e) { toast(e.message || "Belum bisa diunduh.", "err"); } setUnduh(false); };
  const nSuka = Math.max((x.nSuka || 0) + Math.max(0, x.nTamu || 0) + (saya && !S.cloud ? 1 : 0), saya ? 1 : 0), nk = (x.komen || []).length, nama = saya ? "Anda" : (x.suka || [])[0];
  const fakta = [["Kelas", x.kelas], ["Asrama", x.asrama], ["Halaqah", x.halaqah], ["Penguji", x.penguji], ["Nilai", x.nilai != null ? String(x.nilai) : ""]].filter(([, v]) => v && v !== "—" && v !== "Belum tercatat");
  const media = x.tipe === "album" ? (x.fotos.length ? html`<${SE.AlbumMedia} fotos=${x.fotos} />` : html`<div class="tm-media-muat"><${Kerangka} n=${1} jenis="post" /></div>`) : html`<${KB.Poster} x=${x} />`;
  return html`<article class="ig-post" data-id=${x.id}>
    <header class="ig-h"><span class="ig-h-prof"><span class="ig-av"><img src=${APP_LOGO} alt="" /></span><span class="ig-nm"><b>muawanah.official</b><small>${x.rubrik}</small></span></span><span class="ig-wkt">${KB.waktuRelatif(x.waktu)}</span></header>
    <div class="ig-media" onClick=${dua}>${media}${hati ? html`<span class="ig-hati" aria-hidden="true"><${Icon} n="heart" s=${96} w=${1.5} /></span>` : null}</div>
    ${x.tipe === "pengingat" ? null : html`<div class="ig-aksi">
      <button type="button" class=${"ig-ib" + (saya ? " on" : "") + (pop ? " pop" : "")} aria-pressed=${saya} aria-label=${"Suka · " + nSuka} onClick=${sukai}><${Icon} n="heart" s=${26} w=${2} />${nSuka ? html`<b class="ig-n">${angka(nSuka)}</b>` : null}</button>
      <button type="button" class="ig-ib" aria-label=${"Komentar · " + nk} onClick=${() => onKomen(x)}><${Icon} n="chat" s=${25} w=${2} />${nk ? html`<b class="ig-n">${angka(nk)}</b>` : null}</button>
      <button type="button" class="ig-ib" aria-label=${"Bagikan · " + (x.nBagi || 0)} onClick=${() => onBagi(x)}><${Icon} n="send" s=${24} w=${2} />${x.nBagi ? html`<b class="ig-n">${angka(x.nBagi)}</b>` : null}</button>
      <button type="button" class="ig-ib tm-unduh" disabled=${unduh} aria-label=${x.tipe === "album" ? "Unduh foto" : "Unduh poster"} onClick=${simpan}><${Icon} n="download" s=${25} w=${2} /></button></div>`}
    ${nSuka && x.tipe !== "pengingat" ? html`<p class="ig-likes tm-likes">${!nama ? html`Disukai <b>${nSuka} orang</b>` : nSuka > 1 ? html`Disukai <b>${nama}</b> dan <b>${nSuka - 1} lainnya</b>` : html`Disukai <b>${nama}</b>`}</p>` : null}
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
    <header class="ig-top"><b>Kabar Pondok</b></header>
    <div class="ig-feed">${!siapTamu() ? html`<${Kerangka} n=${2} jenis="post" />`
      : l.length ? l.map(x => html`<${PostTamu} key=${x.id} x=${x} ...${lb} />`)
      : html`<div class="kb-kosong-sec"><${Icon} n="kabar" s=${22} /><span><b>Belum ada kabar</b><small>${T.galat ? "Kabar belum bisa dimuat. Periksa internet lalu buka lagi." : "Tasmi', selesai juz, milad, dan pengumuman pondok tampil di sini."}</small></span></div>`}
      ${siapTamu() && adaLagi(n) ? html`<div ref=${ujung} class="ig-muat"><${Kerangka} n=${1} jenis="post" /></div>` : l.length ? html`<p class="ig-habis">Anda sudah melihat semua kabar</p>` : null}</div>
    ${lb.lembar}</div>`;
}

// satu kabar: dibuka dari Beranda tamu atau dari tautan yang dibagikan
export function KabarTamuSatu({ id }) {
  useApp(); const lb = useLembar(), [lama, setLama] = useState(false), [sendiri, setSendiri] = useState(null), semua = kabarTamu(12), lain = semua.filter(k => k.id !== id && k.tipe !== "pengingat").slice(0, 5), x = semua.find(k => k.id === id) || (sendiri && sendiri.id ? lengkapi(sendiri) : null);
  useEffect(() => { const t = setTimeout(() => setLama(true), 6000); return () => clearTimeout(t); }, []); // database baru tersambung beberapa detik setelah dibuka → jangan buru-buru bilang tidak ada
  useEffect(() => { if (x || !S.cloud || !siapTamu()) return; let hidup = true; bacaDoc("publik", id).then(d => { if (hidup) setSendiri(d ? { ...d, id } : { kosong: 1 }); }).catch(() => { if (hidup) setSendiri({ kosong: 1 }); }); return () => { hidup = false; }; }, [id, siapTamu(), !!x]);
  return html`<div class="ig tm-kabar tm-satu"><${SubHeader} title="Kabar Pondok" />
    ${x ? html`<div class="ig-feed"><${PostTamu} x=${x} ...${lb} />${lain.length ? html`<h2 class="tm-lain">Kabar lainnya</h2>${lain.map(k => html`<${PostTamu} key=${k.id} x=${k} ...${lb} />`)}` : null}</div>` : !lama || !siapTamu() || (S.cloud && !sendiri) ? html`<div class="ig-feed"><${Kerangka} n=${1} jenis="post" /></div>`
      : html`<div class="kb-kosong-sec"><${Icon} n="kabar" s=${22} /><span><b>Kabar ini belum bisa ditampilkan</b><small>Mungkin sudah dihapus, atau internet sedang terputus.</small></span></div>`}
    <div class="wrap"><button type="button" class="btn ghost full" onClick=${() => nav.setTab("kabarTab")}>Lihat semua kabar</button></div>${lb.lembar}</div>`;
}

// ---------------- menu umum (satu daftar untuk Beranda tamu & panel samping laptop) ----------------
export const MENU = () => [
  ["Ibadah", [["quranI", "Al-Qur'an", "quran"], ["tafsirI", "Tafsir", "tafsir"], ["doaI", "Dzikir & Doa", "dzikir"], ["jamI", "Jadwal Sholat", "sholat"]]],
  ["Belajar", [["tajwidI", "Tajwid", "tajwid"], ["fiqihI", "Fiqih", "fiqih"], ["maktabahI", "Kitab", "maktabah"], ["obrolan", "Tanya Kitab", "tanyaKitab"], ["kamusI", "Kamus Bahasa", "kamusBahasa"]]],
  ["Kajian", [["videoI", "Video", "video"], ["artikelI", "Artikel", "artikel"], ["iqra", "Hadits", "maktabahKitab", { k: "arbain" }], ["bintang", "Games Islami", "kuis"], ...(infaqTampil() ? [["hati", "Infaq", "infaq"]] : [])]],
];
const warnaMenu = ic => (ic === "bintang" ? "gold" : ic === "hati" || ic === "kamusI" ? "coral" : "teal");
// v23.4 (permintaan pengguna 29 Des 2026: "tetep 2 baris"): HP 7 menu + Lainnya seperti akun lain; urutan v9.40 dipakai lagi. Al-Qur'an ada di tab bawah dan juga di menu (permintaan pengguna: "Ya gpp double").
const URUT_TAMU = ["Al-Qur'an", "Dzikir & Doa", "Tajwid", "Fiqih", "Kitab", "Games Islami", "Infaq", "Kamus Bahasa", "Jadwal Sholat", "Tafsir", "Tanya Kitab", "Hadits", "Video", "Artikel"], letakTamu = l => { const i = URUT_TAMU.indexOf(l); return i < 0 ? 99 : i; };
export const menuTamu = () => MENU().flatMap(x => x[1]).sort((a, b) => letakTamu(a[1]) - letakTamu(b[1])).map(([icon, label, ke, p]) => ({ icon, label, color: warnaMenu(icon), go: () => nav.go(ke, p || {}) }));

// ---------------- kepala Beranda tamu (v8.80): foto/poster bersih → nama pondok → waktu sholat sederhana (v8.81: tanpa gambar, keputusan pengguna) ----------------
function KepalaTamu() {
  const lok = bacaLokasi(), s = statusSholat(lok), gelap = document.documentElement.dataset.tema === "gelap", ref = useRef(null), [, ulang] = useState(0);
  // selama foto masih di bawah jam & baterai HP, penutup status bar dilepas supaya foto penuh sampai atas; warnanya mengikuti langit foto
  useEffect(() => {
    const h = document.documentElement, el = ref.current && ref.current.querySelector(".pt"), m = document.querySelector('meta[name="theme-color"]'), lama = m && m.content; let ob = 0;
    const atur = ya => { h.classList.toggle("tm-foto", ya); h.classList.toggle("tm-gulir", !ya); if (m) m.content = "#0B6A5D"; posterDiAtas(ya); }; atur(true);
    if (el && window.IntersectionObserver) { ob = new IntersectionObserver(e => atur(e[e.length - 1].isIntersecting), { rootMargin: "-60px 0px 0px 0px" }); ob.observe(el); }
    return () => { if (ob) ob.disconnect(); h.classList.remove("tm-foto", "tm-gulir"); posterDiAtas(false); if (m) m.content = lama; };
  }, []);
  return html`<button type="button" class="tmb" aria-label="Kembali ke atas" onClick=${() => window.scrollTo({ top: 0, behavior: "smooth" })}><span class="tmb-k"><img src="tamu/lambang.webp?v=1" alt="" /><b>Kampung Qur'an <u>Al Muawanah</u></b><span><strong>${s.nx} ${s.jamNx.replace(":", ".")} ${s.zona}</strong><small><${Mundur} lok=${lok} /></small></span></span></button>
  <header class="tmh" ref=${ref}>
    <button type="button" class="tmh-tema" aria-label=${gelap ? "Tampilan terang" : "Tampilan gelap"} onClick=${() => { setTema(gelap ? "terang" : "gelap"); ulang(x => x + 1); }}><${Icon} n=${gelap ? "sun" : "moon"} s=${20} w=${2.1} /></button>
    <${PosterGeser} lokal=${slideLokal} fotoDari=${fotoDari} />
    <div class="tmh-isi">
      <h1>Kampung Qur'an Al Muawanah</h1>
      <div class="hc hc-setengah tmh-ks"><${KartuSholat} diam /></div></div></header>`;
}
const Judul = ({ t, aksi, ke }) => html`<header class="tm-j"><h2>${t}</h2>${aksi ? html`<button type="button" onClick=${ke}>${aksi}<${Icon} n="right" s=${15} w=${2.4} /></button>` : null}</header>`;
function SeringDitanya() {
  const m = MASALAH.filter(x => !x.bank), h = Math.floor((Date.now() + 7 * 36e5) / 864e5), l = [0, 1, 2, 3].map(i => m[(h * 4 + i * 7) % m.length]).filter((x, i, a) => x && a.indexOf(x) === i);
  return html`<section class="tm-b"><${Judul} t="Sering ditanyakan" aksi="Tanya sendiri" ke=${() => nav.go("tanyaKitab")} />
    <div class="tq-l">${l.map(x => html`<${BarisSoal} key=${x.id} m=${x} onPilih=${y => nav.go("fiqihMasalah", { id: y.id })} />`)}</div></section>`;
}
function RakKabar() {
  const l = kabarTamu(8).filter(x => x.tipe !== "pengingat").slice(0, 8);
  if (siapTamu() && !l.length) return null;
  return html`<section class="tm-b"><${Judul} t="Kabar pondok" aksi="Semua kabar" ke=${() => nav.setTab("kabarTab")} />
    <div class="tm-rak">${!siapTamu() ? [0, 1, 2, 3].map(i => html`<span class="tm-kb muat" key=${i}></span>`)
      : l.map(x => html`<button type="button" class="tm-kb" key=${x.id} onClick=${() => nav.go("kabarTamu", { id: x.id })}><span class="tm-kb-p">${x.tipe === "album" ? (x.fotos[0] ? html`<img src=${x.fotos[0]} alt="" loading="lazy" />` : null) : html`<${KB.Poster} x=${x} />`}</span><b>${x.judul}</b><small>${KB.waktuRelatif(x.waktu)}</small></button>`)}</div></section>`;
}
export function TamuBeranda() {
  useApp();
  return html`<div class="tm tmu"><${KepalaTamu} />
    <div class="wrap tm-isi">
      <section class="tm-menu"><header class="tm-j"><h2>Menu</h2><${TombolAtur} /></header><div class="tm-ubin"><${UbinMenu} m=${menuBeranda(null)} /></div></section>
      <button type="button" class="tmu-cari" onClick=${() => nav.go("cariSemua")}><${Icon} n="search" s=${20} w=${2.2} /><span>Cari surah, doa, kitab, atau pertanyaan</span></button>
      <${KartuInfaq} /><${AjakSimpan} /><${AjakPasangTamu} />
      <div class="tmu-hari"><${KartuHariIni} /></div>
      <${SeringDitanya} />
      <${Tunda} tinggi=${300}><${RakKabar} /></${Tunda}>
      <${Tunda} tinggi=${420}><${KajianTamu} /></${Tunda}>
      <${AjakNilai} />
    </div></div>`;
}
const KepalaTab = ({ t, ket }) => html`<header class="tmu-kp"><div class="tmu-kp-i"><h1>${t}</h1>${ket ? html`<p>${ket}</p>` : null}</div></header>`;

const SOSMED = [...(SITUS.aktif ? [["web", "Website pondok", SITUS.nama, SITUS.url]] : []), ["ig", "Instagram", "@muawanah.official", "https://www.instagram.com/muawanah.official"], ["tt", "TikTok", "@muawanah.id", "https://www.tiktok.com/@muawanah.id"]];
const IkonMerek = ({ j }) => (j === "web" ? html`<${Icon} n="globe" s=${20} w=${2.1} />` : html`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d=${j === "ig" ? IKON_IG : IKON_TIKTOK} /></svg>`);
// tab Pondok: masuk wali/ustadz, profil, pendaftaran, media sosial
export function InfoPondok() {
  useApp();
  useEffect(() => { const b = bagianPondok.ke; bagianPondok.ke = ""; if (!b) return; const t = setTimeout(() => { const el = document.getElementById("tm-" + b); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 260); return () => clearTimeout(t); }, []);
  return html`<div class="tm tmu tm-pondok">
    <header class="tmp-h"><${FotoGedung} alt="Gedung pondok" /><div><h1>Kampung Qur'an Al Muawanah</h1><p>Pondok tahfidz modern di Metro, Lampung</p></div></header>
    <div class="wrap tm-isi tmp-isi">
      <section class="tmu-masuk"><h2>Wali santri atau ustadz?</h2><p>Masuk dengan username dan kata sandi dari pondok. Wali bisa melihat hafalan, kehadiran, dan rekap ananda.</p>
        <button type="button" class="btn primary full tm-masuk" onClick=${keHalamanMasuk}>Masuk Wali / Ustadz</button></section>
      <section class="tmp-t"><p>Pondok tahfidz khusus putra tingkat SMP dan SMA yang memadukan hafalan Al-Qur'an, pembinaan adab di asrama, dan pelajaran sekolah.</p>
        <dl><div><dt>Pondok 29</dt><dd>Kelas 7 dan 8</dd></div><div><dt>Pondok 21</dt><dd>Kelas 9</dd></div><div><dt>Target hafalan</dt><dd>2 juz tiap semester</dd></div></dl></section>
      <section class="tm-b" id="tm-psb"><${Judul} t=${"Penerimaan santri baru" + (psbTayang() ? " " + PSB.tahun : "")} /><div class="tmp-l tmp-akun">${psbTayang() ? html`<${DaftarGelombang} /><${PosterUtuh} />` : null}${psbTayang() && PSB.aktif ? html`<div class="btn-row">${Object.entries(PSB.daftar).map(([j, u]) => html`<a class="btn primary full" key=${j} href=${u} target="_blank" rel="noopener">Daftar ${j}</a>`)}</div>` : null}<p>${PSB.aktif ? "Program dan rincian biaya" : "Program, rincian biaya, dan pendaftaran lewat WhatsApp"} ada di website pondok. Alamat: Jl. Dewi Sartika 29, Banjarsari, Metro Utara, Kota Metro.</p>
        <a class=${"btn full " + (PSB.aktif ? "outline" : "primary")} href=${tautanPsb()} target="_blank" rel="noopener">${PSB.aktif ? "Buka website pondok" : "Buka website pendaftaran"}</a></div></section>
      <section class="tm-b" id="tm-sosmed"><${Judul} t="Ikuti pondok" /><div class="tmp-l">${SOSMED.map(([j, t, h, u]) => html`<a class="tm-tautan" href=${u} target="_blank" rel="noopener"><span class=${"tm-tautan-ic m-" + j}><${IkonMerek} j=${j} /></span><span><b>${t}</b><small>${h}</small></span><${Icon} n="right" s=${18} /></a>`)}</div></section>
    </div></div>`;
}
// tab Pengaturan (kunci tab tetap "akun"): hanya pengaturan milik tamu, tiap baris sudah berfungsi
const bagikanAplikasi = async () => {
  const url = "https://login.muawanahqu.com", text = "MuawanahQu: Al-Qur'an, dzikir, jadwal sholat, kitab, dan Games Islami dalam satu aplikasi.";
  try { if (navigator.share) { await navigator.share({ title: "MuawanahQu", text, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("Alamat aplikasi disalin"); } catch (e) { toast("Alamatnya: login.muawanahqu.com"); }
};
const BarisAtur = ({ ic, t, ket, nilai, onClick, href }) => { const isi = html`<${Icon} n=${ic} s=${22} w=${1.9} /><span>${t}${ket ? html`<small>${ket}</small>` : null}</span>${nilai ? html`<em>${nilai}</em>` : null}<${Icon} n="right" s=${18} />`;
  return href ? html`<a class="tmu-br" href=${href}>${isi}</a>` : html`<button type="button" class="tmu-br" onClick=${onClick}>${isi}</button>`; };
const TEMA = [["terang", "Terang"], ["gelap", "Gelap"], ["sistem", "Ikuti HP"]];
export function PengaturanTamu() {
  useApp(); const [lembar, setLembar] = useState(""), [, ulang] = useState(0), segar = () => ulang(x => x + 1), tutup = () => setLembar("");
  const lok = bacaLokasi(), adzan = adzanAktif(), nama = (l, k) => (l.find(x => x[0] === k) || l[0])[1];
  const pilihan = (l, kini, atur) => html`<div class="tmu-pl" role="radiogroup">${l.map(([k, t]) => html`<button type="button" role="radio" aria-checked=${kini === k} onClick=${() => { atur(k); segar(); }}><span>${t}</span>${kini === k ? html`<${Icon} n="check" s=${20} w=${2.6} />` : null}</button>`)}</div>`;
  return html`<div class="tm tmu tmu-tab"><${KepalaTab} t="Pengaturan" />
    <div class="wrap tm-isi tmu-at">
      <${ProfilTamu} />
      <section><h2>Umum</h2>
        <${BarisAtur} ic="moon" t="Tampilan" nilai=${nama(TEMA, temaSaatIni())} onClick=${() => setLembar("tema")} />
        <${BarisAtur} ic="alignL" t="Ukuran huruf" nilai=${nama(UKURAN, ukuranSaatIni())} onClick=${() => setLembar("huruf")} />
        <${BarisAtur} ic="grid" t="Susunan menu Beranda" onClick=${() => nav.go("semuaMenu", { atur: true })} />
        <${BarisAtur} ic="bookmark" t="Ayat yang disimpan" onClick=${() => nav.go("quranSimpan")} /></section>
      <section><h2>Ibadah</h2>
        <${BarisAtur} ic="bookopen" t="Al-Qur'an" onClick=${() => nav.go("quranAtur")} />
        <${BarisAtur} ic="pin" t="Lokasi waktu sholat" nilai=${namaPendek(lok).split(",")[0]} onClick=${() => setLembar("lokasi")} />
        ${dariToko() ? html`<${BarisAtur} ic="bell" t="Atur adzan" href=${TAUTAN_ADZAN} />`
      : html`<label class="tmu-br tmu-sk"><${Icon} n="bell" s=${22} w=${1.9} /><span>Pengingat waktu sholat<small>15 menit sebelumnya dan saat masuk waktu, selama aplikasi terbuka</small></span><input type="checkbox" role="switch" checked=${adzan} onChange=${e => { setAdzan(e.target.checked); segar(); }} /></label>`}</section>
      <section><header><h2>Tentang aplikasi</h2><small>Versi ${VERSI.replace(/^v/, "")}</small></header>
        ${perluPasang() && !dariToko() ? html`<${BarisAtur} ic="download" t="Pasang aplikasi" onClick=${() => nav.go("pasangAplikasi")} />` : null}
        <${BarisPembaruan} bangun=${(ket, f) => html`<${BarisAtur} ic="repeat" t="Pembaruan aplikasi" ket=${ket} onClick=${f} />`} />
        <${BarisAtur} ic="share" t="Bagikan aplikasi" onClick=${bagikanAplikasi} />
        <${BarisAtur} ic="star" t="Beri penilaian dan masukan" onClick=${() => nav.go("ulasan")} />
        <${BarisAtur} ic="globe" t="Ikuti media sosial pondok" onClick=${() => { bagianPondok.ke = "sosmed"; nav.setTab("info"); }} />
        <${BarisAtur} ic="shield" t="Kebijakan Privasi" onClick=${() => nav.go("privasi")} />
        <${BarisAtur} ic="info" t="Tentang MuawanahQu" onClick=${() => nav.go("tentang")} /></section>
    </div>
    <${Sheet} open=${lembar === "tema"} title="Tampilan" onClose=${tutup}>${pilihan(TEMA, temaSaatIni(), setTema)}</${Sheet}>
    <${Sheet} open=${lembar === "huruf"} title="Ukuran huruf" onClose=${tutup}>${pilihan(UKURAN, ukuranSaatIni(), setUkuran)}</${Sheet}>
    <${LokasiSheet} open=${lembar === "lokasi"} onClose=${tutup} lokasi=${lok} onPilih=${l => { simpanLokasi(l); segar(); }} />
  </div>`;
}

// ---------------- navigasi tamu: tab bawah (HP/tablet) & panel samping (laptop) ----------------
// v23.1: Beranda, Al-Qur'an, Kabar (tengah), Pondok, Pengaturan. Masuk akun pondok lewat tab Pondok.
const TAB_TAMU = [["home", "Beranda", "home"], ["quran", "Al-Qur'an", "buka"], ["kabarTab", "Kabar", "kabar"], ["info", "Pondok", "globe"], ["akun", "Pengaturan", "settings"]];
export function TamuNav() {
  aturDaftarTab(TAB_TAMU.map(x => x[0]));
  return html`<nav class="bnav bnav-wa tm-nav" aria-label="Navigasi">${TAB_TAMU.map(([k, lab, ic]) => html`<button type="button" class=${nav.tab === k ? "on" : ""} aria-current=${nav.tab === k ? "page" : null} onClick=${() => nav.setTab(k)}><i><${Icon} n=${ic} s=${23} w=${2} /></i><em>${lab}</em></button>`)}</nav>`;
}
export function SisiTamu() {
  const isi = MENU().flatMap(x => x[1].map(y => y[2])), dasar = nav.top && (([...nav.stack].reverse().find(x => isi.includes(x.screen)) || nav.top).screen);
  return html`<aside class="side tm-side" aria-label="Navigasi">
    <div class="side-brand"><span class="ht-logo applogo"><img src=${APP_LOGO} alt="" /></span><div><b>Muawanah<i>Qu</i></b><small>Kampung Qur'an Al Muawanah</small></div></div>
    <button type="button" class="tm-side-m" onClick=${keHalamanMasuk}><${Icon} n="user" s=${19} w=${2.2} />Masuk Wali / Ustadz</button>
    <nav class="side-nav">${TAB_TAMU.map(([k, lab, ic]) => html`<button type="button" class=${!dasar && nav.tab === k ? "on" : ""} onClick=${() => nav.setTab(k)}><${Icon} n=${ic} s=${21} w=${2.2} /><span>${lab}</span></button>`)}</nav>
    ${MENU().map(([j, l]) => [j, l.filter(x => x[2] !== "quran")]).map(([j, l]) => html`<div class="side-menu" key=${j}><small class="side-judul">${j}</small>${l.map(([ic, t, ke, p]) => html`<button type="button" class=${dasar === ke ? "on" : ""} onClick=${() => { if (!(nav.top && nav.top.screen === ke)) nav.go(ke, p || {}); }}><span class="side-ic" style=${`background:${WARNA[warnaMenu(ic)][2]}`}><${Ikon} n=${ic} warna=${warnaMenu(ic)} s=${20} /></span><span class="side-lb">${t}</span></button>`)}</div>`)}
    <small class="side-foot">MuawanahQu ${VERSI}</small></aside>`;
}
export const TAMU_TABS = { home: TamuBeranda, quran: Quran, kabarTab: KabarTamuTab, info: InfoPondok, akun: PengaturanTamu };
// layar yang boleh dibuka tamu (selain itu kembali ke Beranda tamu). Tidak termasuk: foto kitab/PDF (bacaPdf, iqra) dan semua menu akun.
export const LAYAR_TAMU = new Set(["infaq", "infaqIsi", "infaqKabar", "masuk", "semuaMenu", "cariSemua", "kuisTema", "kuisMain", "kuisGame", "kuisSambung", "kuisBalita", "kuisKeluarga", "kuisPraktik", "kuisJalan", "kuisPeta", "kuisLangkah", "kuisCerita", "kuisPilah", "giMain", "giSeru", "giFilm", "giKarya", "kuisRuang", "kuisRak", "kuisPermainan", "kuisMateri", "pasangAplikasi", "ulasan", "kabarTamu", "quran", "quranHalaman", "quranAyat", "quranSimpan", "quranCari", "tafsir", "tafsirAyat", "quranAtur", "quranUnduh", "quranTajwid", "dzikir", "dzikirKoleksi", "dzikirBaca", "tasbih", "sholat", "privasi", "tentang", "artikel", "artikelBaca", "artikelWeb", "video", "videoTonton", "kuis",
  "kamusBahasa", "tajwid", "tajwidBab", "tajwidMateri", "tajwidUji", "tajwidMain", "tajwidPeta", "bukuTopik", "bukuLatihan", "fiqih", "fiqihBab", "fiqihMasalah", "tanyaKitab", "kitabDaftar", "kitabFasal", "belajarKitab", "belajarKuis", "maktabah", "maktabahKitab", "maktabahBaca", "maktabahPengarang"]);
// tautan yang dibagikan (#buka=…) dibuka tanpa akun: Kabar → posting itu, layar umum → layarnya
export function bukaTautanTamu(o) {
  if (!o || !o.s) return;
  if (o.s === "kabar") return o.p && o.p.id ? nav.go("kabarTamu", { id: String(o.p.id) }) : nav.setTab("kabarTab");
  if (LAYAR_TAMU.has(o.s)) nav.go(o.s, o.p || {});
}
