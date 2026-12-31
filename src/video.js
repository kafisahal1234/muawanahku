// v8.6 Video Islami (keputusan pengguna 18 Des 2026: seperti bagian Video NU Online, letak di Beranda tepat di atas
// Artikel Islami). Daftar video terbaru dari channel YouTube lembaga resmi (NU Online, Suara Muhammadiyah TV, Tebuireng,
// Pondok Lirboyo, Sidogiri TV) diambil server (tools/artikel/video.mjs → mk_video/daftar). Admin bisa menambah video
// (tempel tautan YouTube) & menyembunyikan video → mk_video/manual {item, sembunyi, ts}. Video diputar dari
// youtube-nocookie hanya saat diketuk (tidak memutar sendiri, hemat kuota). Semua akun & tamu, tanpa notifikasi.
import { FiqihDariJudul } from "./fiqih_kait.js";
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, useSinyal, Icon, SubHeader, Btn, Kerangka, Sheet, Field, Confirm, SearchBox } from "./ui.js";
import { segarkanTampilan, toast } from "./store.js";
import { dengarDoc, fbSiap, tulisDoc } from "./cloud.js";
import { KAT, NAMA_KAT, warnaKat, tgl, Pemuat, bolehTambahArtikel, useLengket, daftarArtikel, artikelBeranda, artikelSedangMuat, ArtikelIsiBeranda, RakArtikelBeranda, ArtikelItem, ArtikelUtama } from "./artikel.js";

export const SUMBER_V = { arirkm: "Ari RKM · Kelas Tajwid", maqdis: "Metode Maqdis", ambya: "Ambya Abu Fathin", akademitahsin: "Akademi Tahsin", tajwidpemula: "Belajar Tajwid Pemula", yassar: "Yassar Qur'an Academy", metodeummi: "Belajar Ngaji Metode Ummi", ngajisyafii: "Ngaji Mazhab Syafi'i", nawawi: "Ma'had Imam An-Nawawi", tjfiqih: "Tanya Jawab Fiqih Syafi'i", nu: "NU Online", smtv: "Suara Muhammadiyah TV", tbi: "Tebuireng", lirboyo: "Pondok Lirboyo", sidogiri: "Sidogiri TV", uah: "Ustadz Adi Hidayat", uas: "Ustadz Abdul Somad", gusbaha: "Gus Baha · Santri Gayeng", khalid: "Ustadz Khalid Basalamah", oemarmita: "Ustadz Oemar Mita", fatihkarim: "Ustadz Fatih Karim · Cinta Quran TV", gontor: "Gontor TV", gontor2: "Gontor TV", halimah: "Ustadzah Halimah Alaydrus", hanan: "Ustadz Hanan Attaki", aisah: "dr. Aisah Dahlan", radiotajwid: "Radio Tajwid", rumahtajwid: "Rumah Tajwid", udaridwan: "Uda Ridwan Channel", hardi: "Ustadz Hardi Damri, Lc.", aisar: "Aisar TV · Ust. Abu Hamid Fauzi", ayotahsin: "Ayo Tahsin", ahsantv: "Ahsan TV · Talaqqi", ngajilagi: "Ngaji Lagi Indonesia", tilawati: "Tilawati Pusat", ummi: "Ummi Foundation", wafa: "Wafa Indonesia", ayman: "Syaikh Ayman Suwaid", qs: "Quraish Shihab", buya: "Buya Yahya · Al-Bahjah TV", admin: "Pilihan pondok" };
export const namaSumber = v => v.sn || SUMBER_V[v.s] || "YouTube";
const asalV = v => namaSumber(v) + (v.t ? " · " + tgl(v.t) : ""); // video dari luar daftar (terkait.js) tanpa tanggal
// v8.32 sampul WebP (±40% lebih ringan dari JPG); bila WebP tidak ada → JPG; gagal juga → kotak gelap
const sampul = i => `https://i.ytimg.com/vi/${i}/mqdefault.jpg`;
export function GambarYT({ i, besar }) {
  const n = besar ? "hqdefault" : "mqdefault";
  return html`<img src=${`https://i.ytimg.com/vi_webp/${i}/${n}.webp`} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"
    onError=${e => { const el = e.currentTarget; if (!el.dataset.jpg) { el.dataset.jpg = 1; el.src = `https://i.ytimg.com/vi/${i}/${n}.jpg`; } else el.style.visibility = "hidden"; }} />`;
}

// ---------- data: dua dokumen, disimpan juga di HP agar langsung tampil ----------
const V = { l: null, m: { item: [], sembunyi: [] }, mulai: false, siap: false, g: null };
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
function mulai() {
  if (V.mulai) return; V.mulai = true;
  const c = baca("mq:video", null); if (c && Array.isArray(c.item)) V.l = c.item;
  const cm = baca("mq:videoManual", null); if (cm) V.m = { item: cm.item || [], sembunyi: cm.sembunyi || [] };
  let coba = 0;
  const pasang = () => {
    if (!fbSiap()) { if (++coba < 40) setTimeout(pasang, 1500); else { V.siap = true; segarkanTampilan(); } return; }
    dengarDoc("video", "daftar", (d, e) => { V.siap = true; if (!e && d && Array.isArray(d.item)) { V.l = d.item; V.g = null; try { localStorage.setItem("mq:video", JSON.stringify({ item: d.item })); } catch (x) { } } segarkanTampilan(); });
    dengarDoc("video", "manual", (d, e) => { if (e) return; V.m = { item: (d && d.item) || [], sembunyi: (d && d.sembunyi) || [] }; V.g = null; try { localStorage.setItem("mq:videoManual", JSON.stringify(V.m)); } catch (x) { } segarkanTampilan(); });
  };
  pasang();
  setTimeout(() => { if (!V.siap) { V.siap = true; segarkanTampilan(); } }, 9000);
}
export function daftarVideo() {
  mulai(); const l = V.l || [];
  if (!V.g || V.g.l !== l || V.g.m !== V.m) {
    const sem = new Set(V.m.sembunyi), ada = new Set();
    const v = [...V.m.item, ...l].filter(x => !sem.has(x.i) && !ada.has(x.i) && ada.add(x.i)).sort((a, b) => b.t - a.t);
    V.g = { l, m: V.m, v };
  }
  return V.g.v;
}
const sedangMuat = () => !V.l && !V.siap;
// video di luar daftar Video Islami (tautan terkait di bawah jawaban): dititip dulu agar layar tonton mengenalinya
let titipan = [];
export const titipVideo = l => { titipan = l; };
export const videoTersembunyi = i => { mulai(); return V.m.sembunyi.includes(i); };
async function simpanManual(m) {
  const v = { item: m.item.slice(0, 200), sembunyi: m.sembunyi.slice(-400), ts: Date.now() };
  if (fbSiap()) await tulisDoc("video", "manual", v);
  V.m = { item: v.item, sembunyi: v.sembunyi }; V.g = null; try { localStorage.setItem("mq:videoManual", JSON.stringify(V.m)); } catch (e) { } segarkanTampilan();
}
// id video dari tautan YouTube (watch?v=, youtu.be/, shorts/, embed/, live/)
export function idYoutube(u) {
  const s = String(u || "").trim();
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m && /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)/.test((s.match(/^https?:\/\/([^/]+)/) || [])[1] || "") ? m[1] : "";
}

// ---------- v8.32 posisi tonton & riwayat (di HP saja) ----------
// mq:videoPos = { <id>: { p detik terakhir, d durasi, t waktu, v data video } } — maks. 80 video
const POS = "mq:videoPos";
let _pos = null;
const posisiSemua = () => { if (!_pos) { try { _pos = JSON.parse(localStorage.getItem(POS)) || {}; } catch (e) { _pos = {}; } } return _pos; };
export const posisiVideo = i => posisiSemua()[i] || null;
export function catatPosisi(v, p, d, selesai) {
  if (!v || !(d > 0)) return;
  const o = posisiSemua(), lama = o[v.i];
  o[v.i] = { p: selesai ? d : Math.max(0, Math.round(p)), d: Math.round(d), t: Date.now(), v: { i: v.i, j: v.j, s: v.s, k: v.k, t: v.t, ...(v.sn ? { sn: v.sn } : {}) } };
  const k = Object.keys(o); if (k.length > 80) k.sort((a, b) => o[a].t - o[b].t).slice(0, k.length - 80).forEach(x => delete o[x]);
  try { localStorage.setItem(POS, JSON.stringify(o)); } catch (e) { }
  if (!lama || selesai || Math.abs((lama.p || 0) - p) > 20) segarkanTampilan();
}
// 0–1 bagian yang sudah ditonton; ≥ .92 dianggap selesai
export const persenTonton = i => { const x = posisiVideo(i); return x && x.d ? Math.min(1, x.p / x.d) : 0; };
const sudahDitonton = i => persenTonton(i) >= .92;
// detik mulai saat video dibuka lagi (lanjutkan), kecuali hampir di awal / hampir selesai
const detikLanjut = i => { const x = posisiVideo(i); return x && x.d && x.p > 15 && x.p < x.d - 30 ? x.p : 0; };
export const riwayatVideo = () => Object.values(posisiSemua()).sort((a, b) => b.t - a.t).map(x => x.v);
export const lanjutkanVideo = () => Object.values(posisiSemua()).filter(x => x.d && x.p / x.d > .03 && x.p / x.d < .92).sort((a, b) => b.t - a.t).map(x => x.v);
function hapusRiwayat() { _pos = {}; try { localStorage.removeItem(POS); } catch (e) { } segarkanTampilan(); }

// v8.32 hemat kuota: putar otomatis video berikutnya hanya saat Wi-Fi (Android memberi tahu jenis sambungan; iPhone tidak)
export const pakaiDataSeluler = () => { try { const c = navigator.connection; return !!(c && (c.saveData || c.type === "cellular" || /(^|-)2g|3g/.test(c.effectiveType || ""))); } catch (e) { return false; } };

// v8.32 kajian berseri: "… Part 2", "Bagian 3", "Eps 4", "#5", "Kajian ke-6" dari channel yang sama dikelompokkan
const POLA_SERI = /(?:^|[\s\-–—|:,(\[])(?:part|bagian|bag\.?|eps?\.?|episode|seri|sesi|pertemuan(?:\s*ke)?|kajian\s*ke|jilid|vol\.?)\s*[-#:.]?\s*(?:ke[-\s]?)?(\d{1,3})\b[)\]]?|\s#(\d{1,3})\b/i;
function nomorSeri(j) {
  const m = String(j || "").match(POLA_SERI); if (!m) return null;
  // judul seri = bagian sebelum penanda ("Kajian Fiqih Shalat Part 2: Rukun" → "kajian fiqih shalat"); bila terlalu pendek, judul tanpa penanda
  const n = +(m[1] || m[2]), bersih = t => t.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F\s]/g, " ").replace(/\s+/g, " ").trim();
  let dasar = bersih(String(j).slice(0, m.index)); if (dasar.length < 8) dasar = bersih(String(j).replace(m[0], " "));
  return dasar.length >= 6 ? { n, dasar } : null;
}
const _seri = { l: null, m: null };
function petaSeri() {
  const l = daftarVideo(); if (_seri.l === l) return _seri.m;
  const g = new Map();
  for (const v of l) { const x = nomorSeri(v.j); if (!x) continue; const k = (v.sn || v.s) + "|" + x.dasar; if (!g.has(k)) g.set(k, []); g.get(k).push({ v, n: x.n }); }
  const m = new Map();
  for (const a of g.values()) { if (a.length < 2) continue; a.sort((p, q) => p.n - q.n || p.v.t - q.v.t); a.forEach(x => m.set(x.v.i, a)); }
  _seri.l = l; _seri.m = m; return m;
}
export const seriVideo = i => petaSeri().get(i) || null;

// v8.32 Pilihan Pondok: Admin menyematkan video (ditandai p:1 di mk_video/manual — tanpa ubah aturan database)
export const videoPilihan = () => daftarVideo().filter(v => v.p);
async function aturSemat(v) {
  const it = V.m.item, ada = it.find(x => x.i === v.i);
  let baru;
  // pilihan bawaan server (bertanda p di daftar): dilepas dengan salinan p:0 di daftar manual
  const bawaan = (V.l || []).some(x => x.i === v.i && x.p);
  if (v.p && bawaan) baru = [{ ...v, p: 0 }, ...it.filter(x => x.i !== v.i)];
  else if (v.p) baru = ada && ada.m ? it.map(x => x.i === v.i ? (({ p, ...r }) => r)(x) : x) : it.filter(x => x.i !== v.i);
  else baru = ada ? it.map(x => x.i === v.i ? { ...x, p: 1 } : x) : [{ ...v, p: 1 }, ...it];
  await simpanManual({ item: baru, sembunyi: V.m.sembunyi });
  toast(v.p ? "Dilepas dari Pilihan Pondok" : "Masuk Pilihan Pondok", "ok");
}
const cocokCari = (v, q) => { const t = `${v.j} ${namaSumber(v)} ${NAMA_KAT[v.k] || ""}`.toLowerCase(); return q.split(/\s+/).filter(Boolean).every(w => t.includes(w)); };

// v26.2 durasi di sudut sampul ("12:34"); video yang belum punya data durasi memakai catatan pernah ditonton
const lamaV = v => v.d || (posisiVideo(v.i) || {}).d || 0;
const Durasi = ({ v }) => (lamaV(v) ? html`<span class="vd-dur">${fmtMenit(lamaV(v))}</span>` : null);
const teksLama = d => { const m = Math.max(1, Math.round(d / 60)); return m < 60 ? m + " menit" : `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ""}`; };
const panjangV = v => !!v.l || (v.d || 0) > 3600; // siaran langsung atau lebih dari 1 jam

// tanda di atas sampul: bilah kemajuan / sudah ditonton / pilihan pondok
function TandaSampul({ v }) {
  const pc = persenTonton(v.i);
  return html`${pc >= .92 ? html`<span class="vd-tanda">Sudah ditonton</span>` : pc > .02 ? html`<span class="vd-tanda lanjut"><${Icon} n="play" s=${10} w=${3} />Lanjutkan</span>` : v.p ? html`<span class="vd-tanda pilih"><${Icon} n="star" s=${11} w=${2.6} />Pilihan Pondok</span>` : null}
    ${pc > .02 ? html`<i class="vd-maju" style=${`transform:scaleX(${Math.min(1, pc).toFixed(3)})`}></i>` : null}`;
}

// ---------- kartu & bagian Beranda ----------
// v8.32 warna tetap per channel (mudah dikenali), bukan ikut kategori
const WARNA_CH = { nu: "#0F7A4A", smtv: "#1D5FA8", tbi: "#0E6B5C", lirboyo: "#7A5A12", sidogiri: "#1F6E3B", uah: "#8A3A2E", uas: "#2E4F86", gusbaha: "#556B1E", khalid: "#5E3F86", oemarmita: "#4A5A8C", fatihkarim: "#9A4B3C", gontor: "#1A5A85", gontor2: "#1A5A85", halimah: "#94406F", hanan: "#2C6F92", aisah: "#A35322", qs: "#3D6B2F", buya: "#00796B", admin: "#A87A12" };
const CADANGAN_CH = ["#1F6E5A", "#3A5A9A", "#8A4A2A", "#6A3F86", "#2F7A3A", "#8A3A5A"];
export const warnaCh = v => WARNA_CH[v.s] && !(v.s === "admin" && v.sn) ? WARNA_CH[v.s] : CADANGAN_CH[[...String(v.sn || v.s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % CADANGAN_CH.length];
const baru = v => v.t > Date.now() - 864e5 && !posisiVideo(v.i);
export function KartuV({ v, lebar }) {
  return html`<button type="button" class=${"vd-k" + (lebar ? " lebar" : "") + (sudahDitonton(v.i) ? " ditonton" : "")} onClick=${() => nav.go("videoTonton", { i: v.i })}>
    <span class="vd-img"><${GambarYT} i=${v.i} /><i class="vd-play"><${Icon} n="play" s=${18} w=${2.6} /></i><${Durasi} v=${v} /><${TandaSampul} v=${v} /></span>
    <span class="vd-t"><small><i class="ar-dot" style=${`background:${warnaKat(v.k)}`}></i>${NAMA_KAT[v.k] || "Kajian"}${baru(v) ? html`<span class="ar-baru">Baru</span>` : null}</small><b>${v.j}</b><time>${asalV(v)}</time></span></button>`;
}
// Beranda: 10 terbaru tapi maks. 2 per channel dulu, agar satu channel yang rajin unggah tidak memenuhi rak
function campur(l, n = 10, per = 2) {
  const hit = {}, a = [], sisa = [];
  for (const v of l) ((hit[v.s] = (hit[v.s] || 0) + 1) <= per ? a : sisa).push(v);
  return a.concat(sisa).slice(0, n);
}
// v8.32 urutan rak Beranda: lanjutkan menonton (maks. 2) → Pilihan Pondok → terbaru (yang belum ditonton dulu)
export function rakVideoBeranda() {
  const l = daftarVideo(), ada = new Set(), hasil = [];
  const tambah = v => { if (v && !ada.has(v.i)) { ada.add(v.i); hasil.push(v); } };
  lanjutkanVideo().slice(0, 2).forEach(x => tambah(l.find(v => v.i === x.i) || x));
  videoPilihan().slice(0, 4).forEach(tambah);
  campur(l.filter(v => !sudahDitonton(v.i) && !panjangV(v)), 14).forEach(tambah);
  return hasil.slice(0, 12);
}
export const videoSedangMuat = () => sedangMuat();
export function RakVideo() {
  useApp();
  const l = rakVideoBeranda();
  if (sedangMuat()) return html`<${Kerangka} n=${2} />`;
  if (!l.length) return html`<p class="vd-kosong">Belum ada video. Video baru diambil otomatis tiap 3 jam.</p>`;
  return html`<div class="vd-rak">${l.map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div>`;
}
export function VideoBeranda() {
  useApp();
  const l = daftarVideo();
  if (sedangMuat()) return html`<section class="card vd-sec"><div class="ar-sec-h"><h3>Video Islami</h3></div><${Kerangka} n=${2} /></section>`;
  if (!l.length) return null;
  return html`<section class="card vd-sec" aria-label="Video Islami">
    <div class="ar-sec-h"><h3>Video Islami</h3><button type="button" class="link" onClick=${() => nav.go("video")}>Lihat semua</button></div>
    <${RakVideo} />
  </section>`;
}

// v8.32 Beranda: satu kartu "Kajian Islami" bertab Video · Artikel (menggantikan dua kartu berurutan) — semua akun & tamu
const TAB_KJ = "mq:kajianTab";
// v8.38 (keputusan pengguna): tanpa tab — baris Video & baris Artikel langsung terlihat, masing-masing digeser ke samping
export function KartuKajian() {
  useApp();
  const nv = daftarVideo().length, na = daftarArtikel().length, muat = sedangMuat() && artikelSedangMuat();
  if (!muat && !nv && !na) return null;
  const Judul = ({ ic, t, n, ke }) => html`<button type="button" class="kjn-sub" onClick=${() => nav.go(ke)}><${Icon} n=${ic} s=${16} w=${2.4} /><b>${t}</b>${n ? html`<small>${n}</small>` : null}<span>Lihat semua<${Icon} n="right" s=${15} /></span></button>`;
  return html`<section class="card kjn" aria-label="Kajian Islami">
    <div class="kjn-h"><h3>Kajian Islami</h3></div>
    ${nv || muat ? html`<${Judul} ic="play" t="Video" n=${nv} ke="video" /><${RakVideo} />` : null}
    ${na || muat ? html`<${Judul} ic="bookopen" t="Artikel" n=${na} ke="artikel" /><${RakArtikelBeranda} />` : null}
  </section>`;
}

// v8.81 baris ringkas seperti artikel (gambar kecil kiri, judul kanan); kartu lebar hanya di menu Video
function VideoBaris({ v, akun }) {
  return html`<button type="button" class=${"tm-vb" + (sudahDitonton(v.i) ? " ditonton" : "")} onClick=${() => nav.go("videoTonton", { i: v.i })}><span class="tm-vb-g"><${GambarYT} i=${v.i} />${lamaV(v) ? html`<${Durasi} v=${v} />` : html`<i><${Icon} n="play" s=${14} w=${2.6} /></i>`}</span>
    <span class="tm-vb-t"><small><i class="ar-dot" style=${`background:${warnaKat(v.k)}`}></i>${NAMA_KAT[v.k] || "Kajian"}${akun && baru(v) ? html`<span class="ar-baru">Baru</span>` : null}</small><b>${v.j}</b><time>${asalV(v)}</time></span></button>`;
}
// v8.80 Beranda tamu: video & artikel digulir ke bawah, dua tab (keputusan pengguna 22 Des 2026).
// 27 Des 2026 (pemilik: "gulirnya tetap ke bawah ke atas, bukan ke samping"): Beranda staf dan wali memakai susunan yang sama (akun), menggantikan KartuKajian yang digeser ke samping.
export const KajianBeranda = () => html`<${KajianTamu} akun />`;
export function KajianTamu({ akun } = {}) {
  useApp();
  const v = rakVideoBeranda().concat(daftarVideo()).filter((x, i, a) => a.findIndex(y => y.i === x.i) === i), a = akun ? artikelBeranda() : daftarArtikel(), muat = sedangMuat() && artikelSedangMuat();
  const [tab, setTab] = useState(() => { try { return localStorage.getItem("mq:kajianTamu") || "video"; } catch (e) { return "video"; } }), [n, setN] = useState(6), ref = useRef(null);
  if (!muat && !v.length && !a.length) return null;
  const vid = tab === "video", l = vid ? v : a;
  const pilih = t => { if (t === tab) return; setTab(t); setN(6); try { localStorage.setItem("mq:kajianTamu", t); } catch (e) { }
    const el = ref.current; if (el && el.getBoundingClientRect().top < 0) requestAnimationFrame(() => el.scrollIntoView({ block: "start" })); };
  return html`<section class=${"tm-b tm-kj" + (akun ? " kj-akun" : "")} aria-label="Kajian Islami" ref=${ref}><h2>Kajian Islami</h2>
    <div class="tm-kj-tab" role="tablist">${[["video", "Video"], ["artikel", "Artikel"]].map(([k, t]) => html`<button type="button" role="tab" aria-selected=${tab === k} class=${tab === k ? "on" : ""} onClick=${() => pilih(k)}>${t}${akun && (k === "video" ? v : a).length ? html` <small>${(k === "video" ? v : a).length}</small>` : null}</button>`)}</div>
    ${muat ? html`<${Kerangka} n=${3} />` : !l.length ? html`<p class="vd-kosong">${vid ? "Belum ada video." : "Belum ada artikel."} Isi baru diambil otomatis tiap 3 jam.</p>`
      : vid ? html`<div class="tm-kj-a">${l.slice(0, n).map(x => html`<${VideoBaris} v=${x} akun=${akun} key=${x.i} />`)}</div>`
        : html`<div class="tm-kj-a"><${ArtikelUtama} a=${l[0]} akun=${akun} />${l.slice(1, n + 1).map(x => html`<${ArtikelItem} a=${x} key=${x.i} />`)}</div>`}
    ${l.length > 1 ? html`<div class="tm-kj-k">${l.length > n ? html`<button type="button" class="btn ghost" onClick=${() => setN(n + 6)}>Tampilkan lagi</button>` : null}<button type="button" class="btn ghost" onClick=${() => nav.go(vid ? "video" : "artikel")}>${vid ? "Semua video" : "Semua artikel"}</button></div>` : null}</section>`;
}

// ---------- layar semua video ----------
function TambahVideo({ open, onClose }) {
  const [u, setU] = useState(""), [j, setJ] = useState(""), [k, setK] = useState("hikmah"), [sn, setSn] = useState(""), [sibuk, setSibuk] = useState(false);
  const id = idYoutube(u);
  const isiOtomatis = async url => {
    const i = idYoutube(url); if (!i || j) return;
    try { const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + i)); if (r.ok) { const d = await r.json(); if (d.title) setJ(String(d.title).slice(0, 160)); if (d.author_name) setSn(String(d.author_name).slice(0, 60)); } } catch (e) { }
  };
  const kirim = async () => {
    if (!id) { toast("Tempel tautan video YouTube"); return; }
    if (j.trim().length < 5) { toast("Tulis judul video"); return; }
    if (daftarVideo().some(x => x.i === id)) { toast("Video ini sudah ada"); return; }
    setSibuk(true);
    try {
      await simpanManual({ item: [{ i: id, j: j.trim().slice(0, 160), s: "admin", ...(sn.trim() ? { sn: sn.trim().slice(0, 60) } : {}), k, t: Date.now(), m: 1 }, ...V.m.item], sembunyi: V.m.sembunyi.filter(x => x !== id) });
      toast("Video ditambahkan", "ok"); setU(""); setJ(""); setSn(""); onClose();
    } catch (e) { toast("Gagal menyimpan. Periksa sinyal lalu coba lagi."); }
    setSibuk(false);
  };
  return html`<${Sheet} open=${open} title="Tambah video" onClose=${onClose}>
    <p class="small" style="margin:0 2px 12px">Tempel tautan video YouTube. Pilih video dari lembaga Islam terpercaya.</p>
    <${Field} label="Tautan YouTube" hint=${u.trim() && !id ? "Tautan belum dikenali sebagai video YouTube." : ""}><input class="in" type="url" inputmode="url" value=${u} onInput=${e => { setU(e.target.value); isiOtomatis(e.target.value); }} placeholder="https://youtu.be/…" /></${Field}>
    ${id ? html`<img class="vd-pra" src=${sampul(id)} alt="" referrerpolicy="no-referrer" />` : null}
    <${Field} label="Judul video"><input class="in" value=${j} maxlength="160" onInput=${e => setJ(e.target.value)} /></${Field}>
    <${Field} label="Nama channel (boleh kosong)"><input class="in" value=${sn} maxlength="60" onInput=${e => setSn(e.target.value)} placeholder="Pilihan pondok" /></${Field}>
    <${Field} label="Kategori"><select class="in" value=${k} onChange=${e => setK(e.target.value)}>${KAT.filter(x => x[0]).map(([v, n]) => html`<option value=${v}>${n}</option>`)}</select></${Field}>
    <${Btn} onClick=${kirim} disabled=${sibuk}>${sibuk ? "Menyimpan…" : "Tambahkan"}</${Btn}>
  </${Sheet}>`;
}
// rak geser kecil (Lanjutkan menonton, Pilihan Pondok)
function RakKecil({ judul, ikon, l, aksi }) {
  if (!l.length) return null;
  return html`<section class="vd-rak-s"><div class="vd-rak-h"><${Icon} n=${ikon} s=${17} w=${2.3} /><b>${judul}</b>${aksi || null}</div>
    <div class="vd-rak">${l.map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div></section>`;
}
// v26.2 pilih ustadz atau channel: satu tombol di bawah pencarian, daftarnya di lembar bawah
const kunciCh = v => (v.s === "admin" ? "sn:" + (v.sn || "") : v.s.replace(/2$/, ""));
const ORANG = /^(Ustadz|Ustadzah|Buya|Gus|dr\.|Quraish|Uda|Ari|Ambya)(?=\s)/;
function LembarChannel({ open, onClose, semua, pilih, onPilih }) {
  if (!open) return null;
  const m = new Map(); semua.forEach(v => { const k = kunciCh(v), x = m.get(k) || { k, v, n: 0 }; x.n++; m.set(k, x); });
  const l = [...m.values()].sort((a, b) => namaSumber(a.v).localeCompare(namaSumber(b.v), "id")), grup = [["Ustadz dan ustadzah", l.filter(x => ORANG.test(namaSumber(x.v)))], ["Pondok, lembaga, dan kelas", l.filter(x => !ORANG.test(namaSumber(x.v)))]];
  return html`<${Sheet} open=${true} title="Pilih ustadz atau channel" onClose=${onClose}><div class="vd-pch">
    <button type="button" class=${pilih ? "" : "on"} aria-pressed=${!pilih} onClick=${() => onPilih("")}><span class="vd-ch-av kecil" style="background:#0F6B4A" aria-hidden="true"><${Icon} n="users" s=${16} /></span><b>Semua channel</b><small>${semua.length}</small></button>
    ${grup.map(([t, g]) => (g.length ? html`<h4>${t}</h4>${g.map(x => html`<button type="button" key=${x.k} class=${pilih === x.k ? "on" : ""} aria-pressed=${pilih === x.k} onClick=${() => onPilih(x.k)}><${Avatar} v=${x.v} kecil /><b>${namaSumber(x.v)}</b><small>${x.n} video</small></button>`)}` : null))}</div></${Sheet}>`;
}
export function VideoSemua({ k: awal = "" }) {
  useApp(); const lk = useLengket();
  const [k, setK] = useState(awal), [q, setQ] = useState(""), [n, setN] = useState(16), [tambah, setTambah] = useState(false), [hapusR, setHapusR] = useState(false), [ch, setCh] = useState(""), [bukaCh, setBukaCh] = useState(false);
  const semua = daftarVideo(), jml = {}, dariCh = ch && semua.find(v => kunciCh(v) === ch); semua.filter(v => !ch || kunciCh(v) === ch).forEach(v => (jml[v.k] = (jml[v.k] || 0) + 1));
  const kunci = q.trim().toLowerCase();
  const sumber = k === "simpan" ? videoTersimpan() : k === "riwayat" ? riwayatVideo().map(x => semua.find(v => v.i === x.i) || x) : semua;
  const l = sumber.filter(v => (!k || k === "simpan" || k === "riwayat" || v.k === k) && (!ch || kunciCh(v) === ch) && (!kunci || cocokCari(v, kunci))), tampil = l.slice(0, n);
  const ekstra = [...(videoTersimpan().length ? [["simpan", "Tersimpan"]] : []), ...(riwayatVideo().length ? [["riwayat", "Riwayat"]] : [])];
  const chip = [...KAT.filter(([id]) => !id || jml[id] || id === k), ...ekstra];
  const awalBersih = !k && !kunci && !ch, lanjut = awalBersih ? lanjutkanVideo().slice(0, 8).map(x => semua.find(v => v.i === x.i) || x) : [], pilih = awalBersih ? videoPilihan() : [];
  const kosong = k === "simpan" ? "Belum ada video tersimpan. Ketuk Simpan di bawah video." : k === "riwayat" ? "Belum ada video yang ditonton." : kunci ? `Tidak ada video yang cocok dengan "${q.trim()}".` : ch ? "Belum ada video dari channel ini di bagian ini." : "Belum ada video. Video baru diambil otomatis tiap 3 jam.";
  return html`<${SubHeader} title="Video Islami" sub="Dari lembaga Islam resmi" right=${bolehTambahArtikel() ? html`<button type="button" class="sub-ib" aria-label="Tambah video" onClick=${() => setTambah(true)}><${Icon} n="plus" s=${22} /></button>` : null} />
    <div class="wrap ar-wrap">
      <${SearchBox} value=${q} onInput=${v => { setQ(v); setN(16); }} ph="Cari judul, ustadz, atau tema" />
      <div class="vd-pilih-ch"><button type="button" class=${dariCh ? "on" : ""} onClick=${() => setBukaCh(true)}>${dariCh ? html`<${Avatar} v=${dariCh} kecil /><b>${namaSumber(dariCh)}</b>` : html`<${Icon} n="users" s=${18} /><b>Pilih ustadz atau channel</b>`}<${Icon} n="down" s=${17} /></button>
        ${ch ? html`<button type="button" class="x" aria-label="Tampilkan semua channel" onClick=${() => { setCh(""); setN(16); }}><${Icon} n="x" s=${18} /></button>` : null}</div>
      <${LembarChannel} open=${bukaCh} onClose=${() => setBukaCh(false)} semua=${semua} pilih=${ch} onPilih=${x => { setCh(x); setBukaCh(false); setK(""); setQ(""); setN(16); }} />
      <div class="ar-chips lengket" ref=${lk} role="tablist">${chip.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${k === id} class=${k === id ? "on" : ""} onClick=${() => { setK(id); setN(16); window.scrollTo(0, 0); }}>${id && NAMA_KAT[id] ? html`<i class="ar-dot" style=${`background:${warnaKat(id)}`}></i>` : id === "simpan" ? html`<${Icon} n="bookmark" s=${14} />` : id === "riwayat" ? html`<${Icon} n="clock" s=${14} />` : null}${id ? t : "Terbaru"}</button>`)}</div>
      ${sedangMuat() && k !== "simpan" && k !== "riwayat" ? html`<div class="card"><${Kerangka} n=${4} /></div>` : html`
        <${RakKecil} judul="Lanjutkan menonton" ikon="play" l=${lanjut} />
        <${RakKecil} judul="Pilihan Pondok" ikon="star" l=${pilih} />
        ${lanjut.length || pilih.length ? html`<h4 class="vd-judul-bag">Terbaru</h4>` : null}
        ${k === "riwayat" && l.length ? html`<div class="vd-riw-h"><small>${l.length} video pernah ditonton di HP ini</small><button type="button" class="link" onClick=${() => setHapusR(true)}>Hapus riwayat</button></div>` : null}
        ${!l.length ? html`<div class="card ar-kosong-k"><${Icon} n=${kunci ? "search" : k === "simpan" ? "bookmark" : k === "riwayat" ? "clock" : "play"} s=${28} c="#9AB0A5" /><p>${kosong}</p>${kunci ? html`<${Btn} kind="ghost" onClick=${() => setQ("")}>Hapus pencarian</${Btn}>` : null}</div>`
          : html`<div class="vd-ytlist feed">${tampil.map(v => html`<${KartuYT} v=${v} key=${v.i} />`)}</div>${l.length > tampil.length ? html`<${Pemuat} onLagi=${() => setN(x => x + 16)} />` : null}`}`}
      <p class="ar-catatan">Video milik channel YouTube lembaga sumbernya dan diputar dari YouTube. Iklan YouTube kadang muncul.</p>
      ${bolehTambahArtikel() ? html`<${TambahVideo} open=${tambah} onClose=${() => setTambah(false)} />` : null}
      <${Confirm} open=${hapusR} title="Hapus riwayat tonton?" text="Daftar video yang pernah ditonton dan posisi terakhirnya di HP ini dihapus." yes="Hapus" danger onYes=${() => { setHapusR(false); hapusRiwayat(); setK(""); toast("Riwayat dihapus"); }} onNo=${() => setHapusR(false)} />
    </div>`;
}

// ---------- layar tonton ----------
async function bagikan(v) {
  const u = "https://youtu.be/" + v.i;
  try { if (navigator.share) { await navigator.share({ title: v.j, text: `${v.j} (${namaSumber(v)})`, url: u }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(`${v.j}\n${u}`); toast("Tautan disalin"); } catch (e) { toast("Tautan: " + u); }
}
// v8.18 layar tonton gaya YouTube: pemutar menempel di atas saat daftar digulir, putar otomatis video berikutnya,
// Simpan (di HP), saring "Berikutnya" per channel/kategori, daftar ringkas (sampul kiri, judul kanan)
const SIMPAN_V = "mq:videoSimpan", AUTO_V = "mq:videoAuto";
const bacaL = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
export const videoTersimpan = () => bacaL(SIMPAN_V, []);
function aturSimpanV(v) {
  const l = videoTersimpan(), ada = l.some(x => x.i === v.i), baru = ada ? l.filter(x => x.i !== v.i) : [{ ...v }, ...l].slice(0, 100);
  try { localStorage.setItem(SIMPAN_V, JSON.stringify(baru)); } catch (e) { }
  toast(ada ? "Dihapus dari Tersimpan" : "Video disimpan"); segarkanTampilan();
}
const inisial = t => String(t || "?").replace(/^(Ustadz(ah)?|Ust\.|Pondok|Buya|Gus|dr\.)\s+/i, "").trim().charAt(0).toUpperCase();
const Avatar = ({ v, kecil }) => html`<span class=${"vd-ch-av" + (kecil ? " kecil" : "")} style=${`background:${warnaCh(v)}`} aria-hidden="true">${inisial(namaSumber(v))}</span>`;
function KartuYT({ v, nomor, aktif }) {
  const buka = () => nav.top && nav.top.screen === "videoTonton" ? nav.replace("videoTonton", { i: v.i }) : nav.go("videoTonton", { i: v.i });
  const sr = seriVideo(v.i);
  return html`<button type="button" class=${"vd-yt" + (sudahDitonton(v.i) && !aktif ? " ditonton" : "") + (aktif ? " aktif" : "")} onClick=${aktif ? null : buka} aria-current=${aktif ? "true" : null}>
    <span class="vd-yt-img"><${GambarYT} i=${v.i} besar /><${Durasi} v=${v} /><${TandaSampul} v=${v} />${sr && !nomor ? html`<span class="vd-seri-l"><${Icon} n="list" s=${12} w=${2.6} />Seri · ${sr.length} video</span>` : null}</span>
    <span class="vd-yt-b"><${Avatar} v=${v} kecil />
      <span class="vd-yt-t"><b>${nomor ? html`<em class="vd-no">${aktif ? "Sedang diputar · " : ""}Bagian ${nomor}</em>` : null}${v.j}</b><small>${asalV(v)}${baru(v) ? html` <span class="ar-baru">Baru</span>` : null}</small></span></span></button>`;
}
export function VideoTonton({ i }) {
  useApp();
  const [hapus, setHapus] = useState(false), [auto, setAuto] = useState(() => bacaL(AUTO_V, true)), [buka, setBuka] = useState(false);
  const dariJawaban = titipan.some(x => x.i === i), titip = dariJawaban ? titipan.filter(x => !videoTersembunyi(x.i)) : [], semua = dariJawaban ? [...titip, ...daftarVideo().filter(x => !titip.some(y => y.i === x.i))] : daftarVideo();
  const v = semua.find(x => x.i === i) || videoTersimpan().find(x => x.i === i) || (posisiVideo(i) || {}).v;
  const sr = v ? seriVideo(v.i) : null;
  const [saring, setSaring] = useState(() => sr ? "seri" : "semua");
  const atas = useRef(null);
  const lainSemua = v ? semua.filter(x => x.i !== i) : [];
  // dibuka dari jawaban: daftar "Terkait" dan putar otomatis hanya video yang memang dipilih untuk pertanyaan itu, bukan video terbaru apa saja
  const sejalan = dariJawaban ? titip.filter(x => x.i !== i) : lainSemua;
  const urut = l => l.sort((a, b) => sudahDitonton(a.i) - sudahDitonton(b.i) || titip.includes(b) - titip.includes(a) || (b.s === v.s) - (a.s === v.s) || (b.k === v.k) - (a.k === v.k) || b.t - a.t);
  const mode = saring === "seri" && !sr ? "semua" : saring;
  const daftar = !v ? [] : mode === "seri" ? sr.map(x => x.v) : mode === "channel" ? lainSemua.filter(x => x.s === v.s && (x.sn || "") === (v.sn || "")) : mode === "kat" ? lainSemua.filter(x => x.k === v.k) : mode === "simpan" ? videoTersimpan().filter(x => x.i !== i) : urut(sejalan.slice());
  // berikutnya: bagian seri sesudahnya dulu, selain itu video terkait yang belum ditonton
  const posSeri = sr ? sr.findIndex(x => x.v.i === i) : -1;
  const berikut = !v ? null : sr && posSeri >= 0 && sr[posSeri + 1] ? sr[posSeri + 1].v : urut(sejalan.filter(x => !sr || !sr.some(y => y.v.i === x.i)))[0];
  useEffect(() => {
    const el = atas.current; if (!el) return;
    // v8.21 seperti YouTube: tanpa kepala hijau, video di paling atas; pita saringan menempel tepat di bawah video
    const ukur = () => { el.style.top = "0px"; const s2 = document.querySelector(".vd-saring"); if (s2) s2.style.top = el.offsetHeight + "px"; };
    ukur(); const t = setTimeout(ukur, 300); addEventListener("resize", ukur); return () => { clearTimeout(t); removeEventListener("resize", ukur); };
  }, [i]);
  useEffect(() => { if (v) putarVideo(v, auto); }, [v && v.i]);
  useEffect(() => { PV.auto = auto; PV.berikut = berikut; }, [auto, berikut && berikut.i]);
  if (!v) return html`<${SubHeader} title="Video" /><div class="wrap">${sedangMuat() ? html`<div class="card"><${Kerangka} n=${3} /></div>` : html`<div class="card ar-kosong-k"><p>Video ini sudah tidak ada di daftar.</p><${Btn} onClick=${() => nav.go("video")}>Lihat video lain</${Btn}></div>`}</div>`;
  const admin = bolehTambahArtikel(), simpan = videoTersimpan().some(x => x.i === v.i), adaSimpan = videoTersimpan().some(x => x.i !== i);
  // v8.26: Kembali selalu ke daftar Video Islami (bukan ke Beranda); video lanjut di pemutar mini
  const keDaftar = () => { if (dariJawaban || v.s === "luar") return nav.back(); const st = nav.stack || [], lalu = st[st.length - 2]; if (lalu && lalu.screen === "video") nav.back(); else nav.replace("video", {}); };
  const chip = [...(sr ? [["seri", `Seri ini · ${sr.length}`]] : []), ["semua", "Terkait"], ["channel", "Dari " + namaSumber(v).split(" · ")[0]], ["kat", NAMA_KAT[v.k] || "Kategori sama"], ...(adaSimpan ? [["simpan", "Tersimpan"]] : [])];
  const seluler = pakaiDataSeluler(), nomorDi = x => sr && mode === "seri" ? (sr.find(y => y.v.i === x.i) || {}).n : null;
  const aksi = [
    [simpan ? "bookmark2" : "bookmark", simpan ? "Tersimpan" : "Simpan", () => aturSimpanV(v), simpan],
    ["share", "Bagikan", () => bagikan(v)],
    ["repeat", "Otomatis", () => { const n = !auto; setAuto(n); try { localStorage.setItem(AUTO_V, JSON.stringify(n)); } catch (e) { } toast(n ? "Putar otomatis menyala · hanya saat Wi-Fi" : "Putar otomatis mati"); }, auto],
    ["external", "YouTube", () => { try { window.open("https://www.youtube.com/watch?v=" + v.i, "_blank", "noopener,noreferrer"); } catch (e) { } }],
    ...(admin ? [["star", v.p ? "Dipilih" : "Pilihkan", async () => { try { await aturSemat(v); } catch (e) { toast("Gagal menyimpan"); } }, !!v.p], ["trash", v.m ? "Hapus" : "Sembunyi", () => setHapus(true)]] : []),
  ];
  return html`
    <div class="vd-tonton">
      <div class="vd-atas" ref=${atas}><div class="vd-bar-atas"><button type="button" class="vd-ba-b" onClick=${keDaftar}><${Icon} n="left" s=${20} w=${2.4} />Kembali</button><b class="vd-ba-j">Video Islami</b><button type="button" class="vd-ba-b" onClick=${() => { tutupVideo(); nav.back(); }}>Tutup<${Icon} n="x" s=${18} w=${2.4} /></button></div><div class="vd-pemutar vd-tempat"></div></div>
      <div class="vd-info">
        ${sr && posSeri >= 0 ? html`<span class="vd-seri-pil"><${Icon} n="list" s=${13} w=${2.6} />Bagian ${sr[posSeri].n} dari ${sr.length}</span>` : null}
        <button type="button" class=${"vd-judul" + (buka ? " buka" : "")} onClick=${() => setBuka(x => !x)}>${v.j}</button>
        <p class="vd-meta">${NAMA_KAT[v.k] || "Kajian"}${v.t ? " · " + tgl(v.t) : ""}${lamaV(v) ? " · " + teksLama(lamaV(v)) : ""}${v.p ? html` · <b class="vd-meta-p">Pilihan Pondok</b>` : null}</p>
        <div class="vd-ch"><${Avatar} v=${v} /><span class="vd-ch-n"><b>${namaSumber(v)}</b><small>Channel YouTube</small></span>
          <button type="button" class="vd-ch-b" onClick=${() => setSaring("channel")}>Video lainnya</button></div>
        <${FiqihDariJudul} judul=${v.j} />
        <div class=${"vd-aksi n" + aksi.length}>${aksi.map(([ic, t, f, on]) => html`<button type="button" class=${on ? "on" : ""} onClick=${f}><span class="vd-aksi-ic"><${Icon} n=${ic} s=${19} /></span><small>${t}</small></button>`)}</div>
        ${admin ? html`<${Confirm} open=${hapus} title=${v.m ? "Hapus video ini dari daftar?" : "Sembunyikan video ini?"} text="Video tidak lagi tampil untuk semua akun." yes=${v.m ? "Hapus" : "Sembunyikan"} danger onYes=${async () => { setHapus(false); try { await simpanManual(v.m ? { item: V.m.item.filter(x => x.i !== v.i), sembunyi: V.m.sembunyi } : { item: V.m.item.filter(x => x.i !== v.i), sembunyi: [...V.m.sembunyi, v.i] }); toast("Video disembunyikan"); nav.back(); } catch (e) { toast("Gagal menyimpan"); } }} onNo=${() => setHapus(false)} />` : null}
      </div>
      <div class="vd-lanjut">
        <div class="vd-saring" role="tablist">${chip.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${mode === id} class=${mode === id ? "on" : ""} onClick=${() => setSaring(id)}>${t}</button>`)}</div>
        ${auto && berikut ? html`<p class="vd-next"><${Icon} n="repeat" s=${14} w=${2.4} />${seluler ? "Putar otomatis menunggu Wi-Fi (sekarang data seluler)" : html`Berikutnya: <b>${berikut.j}</b>`}</p>` : null}
        ${daftar.length ? html`<div class="vd-ytlist">${daftar.slice(0, 30).map(x => html`<${KartuYT} v=${x} key=${x.i} nomor=${nomorDi(x)} aktif=${x.i === i} />`)}</div>` : html`<p class="vd-kosong">Belum ada video lain di sini.</p>`}
      </div>
    </div>`;
}

// ---------- v8.18 satu pemutar untuk seluruh aplikasi (seperti YouTube) ----------
// iframe dibuat sekali dan TIDAK dipindah di DOM (memindah = video mulai ulang): di layar tonton ia ditempatkan
// tepat di atas kotak .vd-tempat; di layar lain ia mengecil jadi pemutar mini di pojok kanan bawah dan tetap berputar.
export const PV = { v: null, auto: true, berikut: null, main: true };
export function putarVideo(v, auto) { if (!PV.v || PV.v.i !== v.i) { if (PV.v && PV.pos) catatPosisi(PV.v, PV.pos, PV.dur); PV.pos = 0; PV.dur = 0; PV.v = { ...v, mulai: detikLanjut(v.i) }; PV.main = true; if (PV.v.mulai) toast("Melanjutkan dari " + fmtMenit(PV.v.mulai) + " (posisi terakhir)"); } PV.auto = auto; segarkanTampilan(); }
const fmtMenit = d => { d = Math.round(d); const j = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), dt = String(d % 60).padStart(2, "0"); return j ? `${j}:${String(m).padStart(2, "0")}:${dt}` : `${m}:${dt}`; };
export function tutupVideo() { if (PV.v && PV.pos) catatPosisi(PV.v, PV.pos, PV.dur); PV.v = null; PV.pos = 0; PV.dur = 0; PV.berikut = null; segarkanTampilan(); }
const perintah = (el, func) => { try { el && el.contentWindow && el.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*"); } catch (e) { } };
export function PemutarGlobal({ tab }) {
  useApp();
  const ifr = useRef(null), kotak = useRef(null), [, ulang] = useState(0), sinyal = useSinyal();
  const v = PV.v, top = nav.top, layarTonton = !!(top && top.screen === "videoTonton" && v && top.params && top.params.i === v.i);
  const masuk = !!(nav.user && nav.user.kind);
  // ikuti letak kotak .vd-tempat di layar tonton
  useEffect(() => {
    if (!layarTonton) return;
    let raf = 0;
    const pas = () => { raf = 0; const el = kotak.current, t = document.querySelector(".vd-tempat"); if (!el || !t) return; const r = t.getBoundingClientRect(); el.style.top = r.top + "px"; el.style.left = r.left + "px"; el.style.width = r.width + "px"; el.style.height = r.height + "px"; };
    const minta = () => { if (!raf) raf = requestAnimationFrame(pas); };
    pas(); const t1 = setTimeout(pas, 60), t2 = setTimeout(pas, 320);
    addEventListener("scroll", minta, { passive: true, capture: true }); addEventListener("resize", minta);
    return () => { clearTimeout(t1); clearTimeout(t2); if (raf) cancelAnimationFrame(raf); removeEventListener("scroll", minta, true); removeEventListener("resize", minta); };
  }, [layarTonton, v && v.i]);
  // kabar status dari YouTube: selesai → putar otomatis berikutnya; main/jeda untuk tombol mini
  useEffect(() => {
    const terima = e => {
      if (!/youtube(-nocookie)?\.com$/.test(String(e.origin).replace(/^https?:\/\//, ""))) return;
      let d = e.data; try { if (typeof d === "string") d = JSON.parse(d); } catch (x) { return; }
      const st = d && (d.event === "onStateChange" ? d.info : d.event === "infoDelivery" && d.info && "playerState" in d.info ? d.info.playerState : null);
      // v8.32 catat posisi tonton (tiap ±5 dtk, saat jeda & selesai) → "Lanjutkan menonton" & tanda sudah ditonton
      const inf = d && (d.event === "infoDelivery" || d.event === "initialDelivery") && d.info;
      if (inf && PV.v) {
        if (typeof inf.duration === "number" && inf.duration > 0) PV.dur = inf.duration;
        if (typeof inf.currentTime === "number") { PV.pos = inf.currentTime; const kini = Date.now(); if (!PV.catat || kini - PV.catat > 5000) { PV.catat = kini; catatPosisi(PV.v, PV.pos, PV.dur); } }
      }
      if (st == null) return;
      if (st === 2 && PV.v) catatPosisi(PV.v, PV.pos || 0, PV.dur);
      if (st === 0 && PV.v) catatPosisi(PV.v, PV.dur || 0, PV.dur, true);
      if (st === 1 || st === 2) { const m = st === 1; if (m !== PV.main) { PV.main = m; ulang(x => x + 1); } }
      if (st === 0 && PV.auto && PV.berikut) {
        // v8.32 hemat kuota: data seluler / hemat data → tidak lanjut sendiri
        if (pakaiDataSeluler()) { toast("Video berikutnya tidak diputar otomatis karena memakai data seluler."); return; }
        const b = PV.berikut; PV.v = { ...b, mulai: detikLanjut(b.i) }; PV.main = true; PV.berikut = null; PV.pos = 0; PV.dur = 0;
        if (nav.top && nav.top.screen === "videoTonton") nav.replace("videoTonton", { i: b.i }); else segarkanTampilan();
      }
    };
    const simpanPos = () => { if (PV.v && PV.pos) catatPosisi(PV.v, PV.pos, PV.dur); };
    const sembunyi = () => { if (document.visibilityState === "hidden") simpanPos(); };
    addEventListener("message", terima); addEventListener("pagehide", simpanPos); document.addEventListener("visibilitychange", sembunyi);
    return () => { removeEventListener("message", terima); removeEventListener("pagehide", simpanPos); document.removeEventListener("visibilitychange", sembunyi); };
  }, []);
  useEffect(() => { if (!masuk && PV.v) tutupVideo(); }, [masuk]);
  if (!v || !masuk) return null;
  const dengarkan = () => { try { const w = ifr.current && ifr.current.contentWindow; if (!w) return; w.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); w.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"], id: 1, channel: "widget" }), "*"); } catch (e) { } };
  const asal = (() => { try { return encodeURIComponent(location.origin); } catch (e) { return ""; } })();
  const mini = !layarTonton;
  return html`<div class=${"vd-glob" + (mini ? " mini" : "")} ref=${kotak} style=${mini ? posMini() : "top:-999px"}>
    <div class="vd-glob-v"><iframe ref=${ifr} key=${v.i} onLoad=${dengarkan} src=${`https://www.youtube-nocookie.com/embed/${v.i}?autoplay=1&rel=0&playsinline=1&modestbranding=1&enablejsapi=1${v.mulai ? "&start=" + Math.floor(v.mulai) : ""}${asal ? "&origin=" + asal : ""}`} title=${v.j} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
      ${!sinyal ? html`<div class="vd-luring"><${Icon} n="wifioff" s=${mini ? 22 : 30} w=${2.2} />${mini ? null : html`<b>Tanpa sinyal</b><small>Video butuh internet. Akan lanjut sendiri saat sinyal kembali.</small>`}</div>` : null}
      ${mini ? html`<div class="vd-glob-geser" onPointerDown=${e => mulaiGeser(e, kotak.current, () => nav.go("videoTonton", { i: v.i }))}></div>
        <button type="button" class="vd-glob-ib kiri" aria-label=${PV.main ? "Jeda" : "Putar"} onClick=${() => { const m = !PV.main; perintah(ifr.current, m ? "playVideo" : "pauseVideo"); PV.main = m; ulang(x => x + 1); }}><${Icon} n=${PV.main ? "pause" : "play"} s=${22} /></button>
        <button type="button" class="vd-glob-ib kanan" aria-label="Tutup video" onClick=${tutupVideo}><${Icon} n="x" s=${22} /></button>` : null}</div>
  </div>`;
}
// v8.19 jendela mini bisa digeser ke mana saja (seperti YouTube); dilepas → menempel ke tepi kiri/kanan terdekat,
// tinggi bebas (tetap di dalam layar); posisi diingat di HP. Ketuk (tanpa geser) = buka layar video.
const POS_V = "mq:videoMiniPos";
const lebarMini = () => Math.round(Math.min(innerWidth * .5, 320));
function batasPos(x, y, w, h) {
  const atas = 8 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0) + 40, bawah = innerHeight - h - 96;
  return [Math.max(8, Math.min(innerWidth - w - 8, x)), Math.max(atas, Math.min(Math.max(atas, bawah), y))];
}
function posMini() {
  const w = lebarMini(), h = Math.round(w * 9 / 16); let p = bacaL(POS_V, null);
  const sisi = p && p.s === "kiri" ? 8 : innerWidth - w - 8, y = p && typeof p.y === "number" ? p.y * innerHeight : innerHeight - h - 104;
  const [bx, by] = batasPos(sisi, y, w, h);
  return `width:${w}px;height:${h}px;transform:translate3d(${bx}px,${by}px,0)`;
}
function mulaiGeser(e, el, ketuk) {
  if (!el) return; e.preventDefault();
  const w = el.offsetWidth, h = el.offsetHeight, m = new DOMMatrix(getComputedStyle(el).transform);
  const x0 = m.m41, y0 = m.m42, sx = e.clientX, sy = e.clientY; let x = x0, y = y0, gerak = false, raf = 0;
  const gambar = () => { raf = 0; el.style.transform = `translate3d(${x}px,${y}px,0)`; };
  const pindah = ev => { const dx = ev.clientX - sx, dy = ev.clientY - sy; if (!gerak && Math.hypot(dx, dy) < 8) return; if (!gerak) { gerak = true; el.classList.add("seret"); } [x, y] = batasPos(x0 + dx, y0 + dy, w, h); if (!raf) raf = requestAnimationFrame(gambar); };
  const lepas = () => {
    removeEventListener("pointermove", pindah); removeEventListener("pointerup", lepas); removeEventListener("pointercancel", lepas);
    if (raf) cancelAnimationFrame(raf); el.classList.remove("seret");
    if (!gerak) { ketuk(); return; }
    const kiri = x + w / 2 < innerWidth / 2, [bx, by] = batasPos(kiri ? 8 : innerWidth - w - 8, y, w, h);
    el.classList.add("tempel"); el.style.transform = `translate3d(${bx}px,${by}px,0)`; setTimeout(() => el.classList.remove("tempel"), 260);
    try { localStorage.setItem(POS_V, JSON.stringify({ s: kiri ? "kiri" : "kanan", y: by / innerHeight })); } catch (x) { }
  };
  addEventListener("pointermove", pindah); addEventListener("pointerup", lepas); addEventListener("pointercancel", lepas);
}
