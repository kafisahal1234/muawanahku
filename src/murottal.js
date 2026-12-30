// v6.12 Murottal (suara qori) di layar Al-Qur'an — seperti bar "Putar surah" NU Online (keputusan pengguna).
// v6.13: tetap berbunyi saat HP terkunci (keputusan pengguna). iPhone tidak mengizinkan aplikasi web memulai FILE BARU saat
// layar terkunci (bug WebKit 229688/261554), jadi diputar SATU FILE PER SURAH (Quran.com / quranicaudio, tanpa kunci API)
// dengan data waktu per ayat untuk sorotan & pindah halaman. Berpindah ayat (media session ⏭/⏮) = geser posisi di file yang
// sama → jalan juga saat terkunci. Bila data waktu tidak bisa diambil, kembali ke cara lama: file per ayat (everyayah.com).
// v6.14: suara bisa DIUNDUH per qori (murottal_unduh.js) → diputar dari HP tanpa internet sebagai satu berkas gabungan
// (lanjut antar-surah walau terkunci). Yang belum diunduh tetap dialirkan dari internet. Berhenti sendiri bila keluar dari layar Al-Qur'an.
import { useEffect, useState } from "preact/hooks";
import { html, nav, Icon, Sheet } from "./ui.js";
import * as UN from "./murottal_unduh.js";
import { toast } from "./store.js";
import { SURAH } from "./quran_meta.js";

export const QORI = [
  { id: "alafasy", nama: "Mishary Rasyid Alafasy", folder: "Alafasy_64kbps", qc: 7 },
  { id: "ghamdi", nama: "Sa'ad Al-Ghamidi", folder: "Ghamadi_40kbps", qc: 13 },
  { id: "husary", nama: "Mahmoud Khalil Al-Husary", folder: "Husary_64kbps", qc: 6, ket: "Pelan & tartil, cocok untuk menghafal" },
];
const SUMBER = "https://everyayah.com/data/";
const KUNCI = "mq:quran", KUNCI_WAKTU = "mq:murottal-waktu";
const SENYAP = "data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA/+M4wAAAAAAAAAAAAEluZm8AAAAPAAAABQAAAkAAgICAgICAgICAgICAgICAgICAgKCgoKCgoKCgoKCgoKCgoKCgoKCgwMDAwMDAwMDAwMDAwMDAwMDAwMDg4ODg4ODg4ODg4ODg4ODg4ODg4P//////////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEUAAAAAAAAAJAvfcVLgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+MYxAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVV/+MYxDsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxHYAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxLEAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxMQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
const setelan = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || "{}") || {}; } catch (e) { return {}; } };
const simpanSetelan = o => { try { localStorage.setItem(KUNCI, JSON.stringify({ ...setelan(), ...o })); } catch (e) { } };
export const qoriKini = () => QORI.find(q => q.id === setelan().qori) || QORI[0];
const tiga = n => String(n).padStart(3, "0");
const alamat = (q, s, a) => SUMBER + q.folder + "/" + tiga(s) + tiga(a) + ".mp3";
const adaBasmalah = s => s !== 1 && s !== 9;

// ---------- data waktu per ayat (file surah utuh) ----------
// {url, w: [[mulai_ms, akhir_ms] per ayat]} — disimpan di HP (maks. 40 surah terakhir) agar putar berikutnya langsung
const _waktu = new Map();
const bacaSimpanWaktu = () => { try { return JSON.parse(localStorage.getItem(KUNCI_WAKTU) || "{}") || {}; } catch (e) { return {}; } };
function waktuTersimpan(q, s) {
  const k = q.id + ":" + s; if (_waktu.has(k)) return _waktu.get(k);
  const d = bacaSimpanWaktu()[k]; if (d && d.url && d.w) { _waktu.set(k, d); return d; } return null;
}
function simpanWaktu(q, s, d) {
  const k = q.id + ":" + s; _waktu.set(k, d);
  try { const all = bacaSimpanWaktu(); delete all[k]; all[k] = d; const ks = Object.keys(all); ks.slice(0, Math.max(0, ks.length - 40)).forEach(x => delete all[x]); localStorage.setItem(KUNCI_WAKTU, JSON.stringify(all)); } catch (e) { }
}
function olahWaktu(j, s) { // dua bentuk jawaban: api v4 {audio_file:{audio_url,timestamps}} / qdc {audio_files:[{audio_url,verse_timings}]}
  const f = j && (j.audio_file || (j.audio_files && j.audio_files[0])); if (!f || !f.audio_url) return null;
  const t = f.timestamps || f.verse_timings || [], jml = SURAH[s - 1][3], w = [];
  for (const x of t) { const a = Number(String(x.verse_key || "").split(":")[1]); if (a >= 1 && a <= jml) w[a - 1] = [x.timestamp_from | 0, x.timestamp_to | 0]; }
  if (w.length !== jml || w.some(x => !x)) return null;
  return { url: f.audio_url, w };
}
async function ambilWaktu(q, s) {
  const ada = waktuTersimpan(q, s); if (ada) return ada;
  const pakai = (u, ms) => Promise.race([fetch(u).then(r => (r.ok ? r.json() : null)), new Promise(r => setTimeout(() => r(null), ms))]).catch(() => null);
  for (const u of [`https://api.quran.com/api/v4/chapter_recitations/${q.qc}/${s}?segments=true`,
    `https://api.qurancdn.com/api/qdc/audio/reciters/${q.qc}/audio_files?chapter=${s}&segments=true`]) {
    const d = olahWaktu(await pakai(u, 7000), s); if (d) { simpanWaktu(q, s, d); return d; }
  }
  return null;
}

// ---------- status (satu untuk seluruh aplikasi) ----------
const M = { s: 0, a: 0, main: false, muat: false, basmalah: false, tutup: false, mode: "" };
let _audio = null, _pra = null, _sorot = null, _wk = null, _wkq = "", _minta = 0, _tunggu = null, _lok = null, _lokUrl = "";
const KUNCI_POS = "mq:murottal-pos";
const simpanPos = () => { try { if (M.s) localStorage.setItem(KUNCI_POS, JSON.stringify({ s: M.s, a: M.a, q: qoriKini().id, t: Date.now() })); } catch (e) { } };
const kabari = () => { tandai(); simpanPos(); keadaanMedia(); try { window.dispatchEvent(new Event("mq-murottal")); } catch (e) { } };
// v6.17 sesi murottal masih hidup (diputar / dijeda dengan posisi) → aplikasi tidak boleh dimuat ulang otomatis
export const sesiAktif = () => !!(M.s && _audio && (M.main || M.muat || (_audio.getAttribute("src") && _audio.src !== SENYAP)));
// adakah berkas suara asli yang siap dilanjutkan (bukan senyap, belum rusak)
const adaBerkas = () => !!(_audio && _audio.getAttribute("src") && _audio.src !== SENYAP && !_audio.error);
export function useMurottal() { const [, setV] = useState(0); useEffect(() => { const f = () => setV(v => v + 1); addEventListener("mq-murottal", f); return () => removeEventListener("mq-murottal", f); }, []); return M; }
export const status = () => M;
if (typeof location !== "undefined" && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__murottal = { M, audio: () => _audio, lok: () => _lok, putar: (s, a) => putar(s, a), jeda: () => jeda(), berhenti: () => berhenti() }; // hanya untuk uji lokal
function tandai() { // sorot kata-kata ayat yang sedang dibaca (mushaf per halaman) & kartu ayat (per ayat)
  if (!_sorot) { _sorot = document.createElement("style"); _sorot.id = "mq-murottal"; document.head.appendChild(_sorot); }
  const k = M.s + ":" + M.a;
  _sorot.textContent = M.s && (M.main || M.muat) && !M.basmalah ? `.qr-k[data-sa="${k}"],.qr-ay[data-sa="${k}"]{color:var(--qr-sorot,#9A6B1F)!important;-webkit-text-stroke-color:var(--qr-sorot,#9A6B1F)!important}#qa-${M.s}-${M.a}{background:var(--qr-sorot-bg,rgba(201,163,92,.12))!important;box-shadow:inset 3px 0 0 var(--qr-sorot,#9A6B1F)}` : "";
}
const gagal = () => toast(navigator.onLine === false ? "Suara qori butuh internet. Sambungkan internet lalu coba lagi." : "Suara qori belum bisa diputar. Coba lagi sebentar lagi.", "err");
function audio() {
  if (_audio) return _audio;
  _audio = new Audio(); _audio.preload = "auto"; _audio.setAttribute("playsinline", "");
  _audio.addEventListener("playing", () => { if (_audio.src === SENYAP) return; M.muat = false; M.main = true; kabari(); });
  _audio.addEventListener("waiting", () => { M.muat = true; kabari(); });
  _audio.addEventListener("pause", () => { if (!_audio.ended && _audio.src !== SENYAP) { M.main = false; kabari(); } });
  _audio.addEventListener("ended", () => { if (_audio.src !== SENYAP) lanjut(); });
  _audio.addEventListener("timeupdate", ikutiWaktu);
  _audio.addEventListener("error", () => { if (_audio.src === SENYAP || !_audio.getAttribute("src") || (!M.main && !M.muat)) return; M.main = M.muat = false; kabari(); gagal(); });
  return _audio;
}
// mode surah: tentukan ayat dari posisi waktu
function ikutiWaktu() {
  if (M.mode === "lokal") return ikutiLokal();
  if (M.mode !== "surah" || !_wk || !_audio || _audio.src === SENYAP) return;
  if (_tunggu != null) { if (Math.abs(_audio.currentTime - _tunggu) > 0.8) return; _tunggu = null; } // belum sampai posisi awal (sedang menggeser)
  const t = _audio.currentTime * 1000, w = _wk.w;
  let i = Math.max(0, Math.min(w.length - 1, M.a - 1));
  if (t < w[i][0]) { while (i > 0 && t < w[i][0]) i--; } else { while (i < w.length - 1 && t >= w[i + 1][0]) i++; }
  const bas = i === 0 && adaBasmalah(M.s) && t < w[0][0] - 150;
  if (i + 1 !== M.a || bas !== M.basmalah) { M.a = i + 1; M.basmalah = bas; kabari(); mediaSession(); }
}
// mode lokal (dari HP): satu berkas gabungan banyak surah; seg = [[surah, ayat (0 = basmalah), mulai_ms], ...]
function idxLokal(t) { const g = _lok.seg; let lo = 0, hi = g.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (g[m][2] <= t) lo = m; else hi = m - 1; } return lo; }
function ikutiLokal() {
  if (!_lok || !_audio || _audio.src === SENYAP) return;
  if (_tunggu != null) { if (Math.abs(_audio.currentTime - _tunggu) > 0.8) return; _tunggu = null; }
  const [s, a] = _lok.seg[idxLokal(_audio.currentTime * 1000 + 30)], bas = a === 0, aa = bas ? 1 : a;
  if (s !== M.s || aa !== M.a || bas !== M.basmalah) { M.s = s; M.a = aa; M.basmalah = bas; kabari(); mediaSession(); }
}
function cariLokal(s, a, basmalah) { // posisi (ms) ayat s:a di garis waktu; ayat 1 diawali basmalah bila diminta
  if (!_lok) return -1; const g = _lok.seg;
  if (basmalah) { const i = g.findIndex(x => x[0] === s && x[1] === 0); if (i >= 0) return g[i][2]; }
  const i = g.findIndex(x => x[0] === s && x[1] === a); return i >= 0 ? g[i][2] : -1;
}
function setelLokal(g, s, a, basmalah) {
  const el = audio(), lama = _lokUrl; el.loop = false; M.mode = "lokal"; _lok = g; _lokUrl = g.url; _wk = null; _wkq = qoriKini().id;
  const ms = Math.max(0, cariLokal(s, a, basmalah)), detik = ms / 1000; _tunggu = detik > 0.2 ? detik : null;
  el.src = g.url + (detik > 0.2 ? "#t=" + detik.toFixed(2) : "");
  const geser = () => { el.removeEventListener("loadedmetadata", geser); if (detik > 0.2 && Math.abs(el.currentTime - detik) > 1) { try { el.currentTime = detik; } catch (e) { } } };
  el.addEventListener("loadedmetadata", geser); el.addEventListener("canplay", geser, { once: true });
  if (lama && lama !== g.url) setTimeout(() => { try { URL.revokeObjectURL(lama); } catch (e) { } }, 3000);
  M.muat = true; kabari(); mainkan(el); mediaSession();
}
function praMuat(s, a) { // mode per ayat: ayat berikutnya disiapkan agar tidak ada jeda antarayat
  const n = berikut(s, a); if (!n) return;
  try { if (!_pra) { _pra = new Audio(); _pra.preload = "auto"; _pra.muted = true; } _pra.src = alamat(qoriKini(), n[0], n[1]); _pra.load(); } catch (e) { }
}
const berikut = (s, a) => (a < SURAH[s - 1][3] ? [s, a + 1] : s < 114 ? [s + 1, 1] : null);
// HP menolak memulai berkas baru saat aplikasi di latar belakang (iPhone): lanjutkan sendiri begitu aplikasi dibuka lagi
let _tundaLanjut = false;
const mainkan = el => { const p = el.play(); if (p && p.catch) p.catch(e => { if (e && e.name === "NotAllowedError") { if (document.hidden && M.s) _tundaLanjut = true; M.main = M.muat = false; kabari(); } }); };
document.addEventListener("visibilitychange", () => { if (!document.hidden && _tundaLanjut && _audio && M.s) { _tundaLanjut = false; M.main = true; kabari(); mainkan(_audio); } });
function setelAyat() { // cara lama: satu file per ayat
  const el = audio(), q = qoriKini(), bas = M.basmalah; el.loop = false; M.mode = "ayat"; _wk = null;
  el.src = bas ? alamat(q, 1, 1) : alamat(q, M.s, M.a);
  M.muat = true; kabari(); mainkan(el);
  if (!bas) praMuat(M.s, M.a); else { try { if (!_pra) { _pra = new Audio(); _pra.preload = "auto"; _pra.muted = true; } _pra.src = alamat(q, M.s, M.a); _pra.load(); } catch (e) { } }
  mediaSession();
}
function setelSurah(d, mulaiMs) { // satu file surah; mulai di posisi ayat (fragmen #t= + currentTime setelah metadata)
  const el = audio(); el.loop = false; M.mode = "surah"; _wk = d; _wkq = qoriKini().id;
  const detik = Math.max(0, mulaiMs) / 1000; _tunggu = detik > 0.2 ? detik : null;
  el.src = d.url + (detik > 0.2 ? "#t=" + detik.toFixed(2) : "");
  const geser = () => { el.removeEventListener("loadedmetadata", geser); if (detik > 0.2 && Math.abs(el.currentTime - detik) > 1) { try { el.currentTime = detik; } catch (e) { } } };
  el.addEventListener("loadedmetadata", geser); el.addEventListener("canplay", geser, { once: true });
  M.muat = true; kabari(); mainkan(el); mediaSession();
}
async function mulai(s, a) {
  const q = qoriKini(), no = ++_minta, el = audio(), bas = M.basmalah;
  const d0 = waktuTersimpan(q, s);
  if (el.paused || el.src === SENYAP) { el.loop = true; el.src = SENYAP; const p = el.play(); if (p && p.catch) p.catch(() => { }); } // buka izin putar iPhone & jaga sesi suara tetap hidup selama menyiapkan (senyap berulang)
  M.muat = true; kabari();
  await UN.siapkan();
  if (UN.punyaLokal(q.id, s, a)) { // sudah diunduh → putar dari HP (tanpa internet, lanjut antar-surah)
    const g = await UN.garisLokal(q.id, s, a);
    if (no !== _minta) { if (g) URL.revokeObjectURL(g.url); return; }
    if (g) return setelLokal(g, s, a, bas);
  }
  if (navigator.onLine === false && !d0) { M.main = M.muat = false; if (el.src === SENYAP) { el.loop = false; el.pause(); } kabari(); return toast(`Suara ${q.nama} untuk surah ini belum diunduh. Unduh di Pengaturan Al-Qur'an → Unduh suara (offline).`, "err"); }
  const d = d0 || (await ambilWaktu(q, s));
  if (no !== _minta) return; // sudah diganti permintaan lain
  if (d) setelSurah(d, a === 1 ? 0 : d.w[a - 1][0]); else setelAyat();
}
// putar mulai surah s ayat a (ayat 1 surah selain Al-Fatihah & At-Taubah diawali basmalah)
export function putar(s, a = 1) {
  if (_wkq === qoriKini().id && _audio && _audio.src !== SENYAP && keSA(s, a, a === 1 && adaBasmalah(s))) { M.tutup = false; return; }
  M.s = s; M.a = a; M.tutup = false; M.basmalah = a === 1 && adaBasmalah(s); M.main = true;
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { } // Safari: tetap bunyi saat terkunci/mode senyap
  mulai(s, a).catch(e => { console.warn("murottal", e); if (_audio && _audio.src === SENYAP) { _audio.loop = false; _audio.pause(); } M.main = M.muat = false; kabari(); gagal(); });
}
// lompat ke ayat lain di berkas yang sedang diputar (geser posisi saja → tetap jalan walau layar terkunci):
// mode surah = ayat di surah yang sama; mode lokal (dari HP) = ayat mana pun di garis waktu, termasuk surah berikutnya
function keSA(s, a, basmalah) {
  if (!_audio) return false;
  let ms = -1;
  if (M.mode === "surah" && _wk && s === M.s && a >= 1 && a <= _wk.w.length) { ms = _wk.w[a - 1][0]; basmalah = false; }
  else if (M.mode === "lokal" && _lok) { ms = cariLokal(s, a, basmalah); if (ms >= 0 && basmalah && !_lok.seg.some(x => x[0] === s && x[1] === 0)) basmalah = false; }
  if (ms < 0) return false;
  M.s = s; M.a = a; M.basmalah = !!basmalah; _tunggu = ms / 1000; try { _audio.currentTime = _tunggu; } catch (e) { }
  if (_audio.paused) lanjutkan(); kabari(); mediaSession(); return true;
}
function lanjut() {
  if (M.mode === "lokal") { // garis waktu habis (ayat berikutnya belum diunduh / akhir mushaf) → lanjut dari internet bila bisa
    const g = _lok && _lok.seg[_lok.seg.length - 1], n = g && berikut(g[0], g[1] || 1); if (!n) { M.main = false; kabari(); return; }
    M.s = n[0]; M.a = n[1]; M.basmalah = n[1] === 1 && adaBasmalah(n[0]); mulai(n[0], n[1]).catch(() => { M.main = M.muat = false; kabari(); }); return;
  }
  if (M.mode === "surah") { const n = M.s < 114 ? M.s + 1 : 0; if (!n) { M.main = false; kabari(); return; } M.s = n; M.a = 1; M.basmalah = adaBasmalah(n); mulai(n, 1).catch(() => { M.main = M.muat = false; kabari(); }); return; }
  if (M.basmalah) { M.basmalah = false; setelAyat(); return; }
  const n = berikut(M.s, M.a); if (!n) { M.main = false; kabari(); return; }
  M.s = n[0]; M.a = n[1]; M.basmalah = n[1] === 1 && adaBasmalah(n[0]);
  setelAyat();
}
export function jeda() { _minta++; _tundaLanjut = false; if (_audio) _audio.pause(); M.main = false; M.muat = false; kabari(); }
export function lanjutkan() {
  // berkas masih ada → putar LANGSUNG (sinkron, tanpa menunggu apa pun) agar tombol layar kunci/Pusat Kontrol selalu bekerja
  if (adaBerkas()) {
    // tanpa internet & sedang memutar dari internet padahal surah ini sudah diunduh → pindah ke suara di HP
    if (navigator.onLine === false && M.mode !== "lokal" && UN.punyaLokal(qoriKini().id, M.s, M.a)) { _wkq = ""; return putar(M.s, M.a); }
    M.main = true; const p = _audio.play(); if (p && p.catch) p.catch(() => { const pos = M; _wkq = ""; putar(pos.s || 1, pos.a || 1); }); kabari(); return;
  }
  const t = posTersimpan(); if (!M.s && t) { M.s = t.s; M.a = t.a; }
  _wkq = ""; putar(M.s || 1, M.a || 1);
}
const posTersimpan = () => { try { const o = JSON.parse(localStorage.getItem(KUNCI_POS) || "null"); return o && o.s >= 1 && o.s <= 114 ? o : null; } catch (e) { return null; } };
export function berhenti() {
  _minta++; if (_audio) { _audio.pause(); _audio.removeAttribute("src"); try { _audio.load(); } catch (e) { } }
  if (_lokUrl) { try { URL.revokeObjectURL(_lokUrl); } catch (e) { } _lokUrl = ""; }
  M.main = M.muat = false; M.s = 0; M.a = 0; M.basmalah = false; M.mode = ""; _wk = null; _lok = null;
  try { localStorage.removeItem(KUNCI_POS); const ms = navigator.mediaSession; if (ms) { ms.metadata = null; ms.playbackState = "none"; } } catch (e) { }
  kabari();
}
export function tutupBar() { berhenti(); M.tutup = true; kabari(); }
export function bukaBar() { M.tutup = false; kabari(); }
export function gantiQori(id) {
  simpanSetelan({ qori: id }); const jalan = M.main || M.muat;
  if (M.s && jalan) { _wkq = ""; putar(M.s, M.a); } else if (_audio) { _audio.removeAttribute("src"); M.main = false; M.mode = ""; }
  kabari();
}
// v6.17 tombol layar kunci / Pusat Kontrol dipasang SEKALI saat aplikasi dibuka (juga setelah aplikasi dimuat ulang),
// sehingga "Putar" selalu ada yang menangani; posisi terakhir dipulihkan dari HP bila pemutar belum ada.
let _tombol = false;
function pasangTombolMedia() {
  const ms = typeof navigator !== "undefined" && navigator.mediaSession; if (!ms || _tombol) return; _tombol = true;
  const coba = (k, f) => { try { ms.setActionHandler(k, f); } catch (e) { } };
  coba("play", () => lanjutkan()); coba("pause", () => jeda());
  coba("stop", () => berhenti());
  coba("nexttrack", () => { if (!M.s) return lanjutkan(); const n = berikut(M.s, M.a); if (n) putar(n[0], n[1]); });
  coba("previoustrack", () => { if (!M.s) return lanjutkan(); if (M.a > 1) putar(M.s, M.a - 1); });
}
function keadaanMedia() { try { const ms = navigator.mediaSession; if (ms && M.s) ms.playbackState = M.main || M.muat ? "playing" : "paused"; } catch (e) { } }
try { if (typeof navigator !== "undefined" && navigator.mediaSession && localStorage.getItem(KUNCI_POS)) pasangTombolMedia(); } catch (e) { }
function mediaSession() {
  const ms = navigator.mediaSession; if (!ms || !M.s) return;
  try {
    ms.metadata = new MediaMetadata({ title: `${SURAH[M.s - 1][0]} · ${M.basmalah ? "Basmalah" : "ayat " + M.a}`, artist: qoriKini().nama, album: "Al-Qur'an · MuawanahQu", artwork: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }] });
    pasangTombolMedia();
    ms.setActionHandler("nexttrack", () => { const n = berikut(M.s, M.a); if (n) putar(n[0], n[1]); });
    ms.setActionHandler("previoustrack", () => { if (M.a > 1) putar(M.s, M.a - 1); });
  } catch (e) { }
}
// dipanggil useTemaQuran: hitung layar Al-Qur'an yang terbuka. v6.14 (keputusan pengguna): suara TIDAK berhenti saat keluar
// dari Al-Qur'an (ke Beranda, menu lain, atau aplikasi lain) — di luar layar Al-Qur'an tampil pemutar mini (MiniMurottal).
let _layar = 0;
export function masukLayarQuran() { _layar++; UN.siapkan(); kabari(); return () => { _layar--; setTimeout(kabari, 0); }; }

// ---------- tampilan ----------
const Segi3 = () => html`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></svg>`;
const Jeda = () => html`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" /><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" /></svg>`;

// pemutar mini di luar layar Al-Qur'an (di atas tab bawah): putar/jeda, ketuk judul = kembali ke mushaf, × = hentikan
export function MiniMurottal({ tab }) {
  const m = useMurottal();
  if (_layar > 0 || m.tutup || !m.s) return null;
  const aktif = m.main || m.muat;
  const buka = () => nav.go(setelan().mode === "ayat" ? "quranAyat" : "quranHalaman", { s: m.s, a: m.a });
  return html`<div class=${"mr-mini" + (tab ? " ada-tab" : "")} role="region" aria-label="Murottal sedang diputar">
    <button type="button" class="mr-mini-putar" onClick=${() => (aktif ? jeda() : lanjutkan())} aria-label=${aktif ? "Jeda murottal" : "Putar murottal"}>${m.muat ? html`<span class="mr-spin" aria-hidden="true"></span>` : aktif ? html`<${Jeda} />` : html`<${Segi3} />`}</button>
    <button type="button" class="mr-mini-t" onClick=${buka} aria-label="Buka Al-Qur'an di ayat yang diputar"><b>${SURAH[m.s - 1][0]} · ${m.basmalah ? "Basmalah" : "ayat " + m.a}</b><small>${qoriKini().nama}${m.mode === "lokal" ? " · dari HP" : ""}</small></button>
    <button type="button" class="mr-mini-x" onClick=${berhenti} aria-label="Hentikan murottal"><${Icon} n="x" s=${18} w=${2.4} /></button>
  </div>`;
}

export function PilihQori({ open, onClose }) {
  useMurottal(); UN.useUnduh(); if (!open) return null;
  const kini = qoriKini().id;
  const simpan = q => { const n = UN.surahLengkap(q.id); return n ? html`<em class="mr-qori-hp"><${Icon} n="check" s=${12} w=${3} />${n === 114 ? "Seluruh Al-Qur'an tersimpan di HP" : n + " surah tersimpan di HP"}</em>` : null; };
  return html`<${Sheet} open=${true} title="Pilih Qori" onClose=${onClose}><div class="mr-qori" role="radiogroup" aria-label="Pilih qori">
    ${QORI.map(q => html`<button type="button" role="radio" aria-checked=${kini === q.id} class=${"mr-qori-b" + (kini === q.id ? " on" : "")} onClick=${() => { gantiQori(q.id); onClose(); }}>
      <span><b>${q.nama}</b>${q.ket ? html`<small>${q.ket}</small>` : null}${simpan(q)}</span><i></i></button>`)}
    <button type="button" class="mr-qori-unduh" onClick=${() => { onClose(); nav.go("quranUnduh"); }}><${Icon} n="download" s=${19} w=${2.2} /><span><b>Unduh suara untuk offline</b><small>Bisa didengar tanpa internet & lanjut antar-surah</small></span><${Icon} n="right" s=${16} /></button>
    <p class="mr-qori-p">Surah yang belum diunduh diputar dari internet (±0,5 MB per menit).</p></div></${Sheet}>`;
}

// bar di bawah layar baca. mulai = [surah, ayat] yang diputar bila menekan Putar (ayat pertama halaman / ayat yang terlihat)
// v6.15 (contoh NU Online): bar rendah di dasar layar — kiri "Putar surah" + Surah a/jml; kanan saat diam: [▶ Putar] · 🎙 (ganti qori) · ×,
// saat diputar: ⏪ ⏸ ⏩ ■ (hentikan) · 🎙. Tidak ada pemutar mengambang di luar Al-Qur'an: suara tetap berbunyi, kendali lewat layar kunci.
const Mundur = () => html`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M11.5 6v12L3 12zM21 6v12l-8.5-6z" fill="currentColor" /></svg>`;
const Maju = () => html`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12.5 6v12L21 12zM3 6v12l8.5-6z" fill="currentColor" /></svg>`;
const Kotak = () => html`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="15" rx="2.5" fill="currentColor" /></svg>`;
export function BarMurottal({ mulai }) {
  const m = useMurottal(), [pilih, setPilih] = useState(false);
  if (m.tutup || setelan().pemutar === false) return null;
  const ada = m.s > 0, [s, a] = ada ? [m.s, m.a] : mulai || [1, 1], aktif = m.main || m.muat, jalan = ada && (aktif || (_audio && _audio.getAttribute("src")));
  const tekan = () => { if (aktif) return jeda(); if (ada) return _audio && _audio.getAttribute("src") ? lanjutkan() : putar(m.s, m.a); putar(...(mulai || [s, a])); };
  const geser = d => { if (!ada) return; const n = d > 0 ? berikut(m.s, m.a) : m.a > 1 ? [m.s, m.a - 1] : m.s > 1 ? [m.s - 1, SURAH[m.s - 2][3]] : null; if (n) putar(n[0], n[1]); };
  const jml = SURAH[s - 1][3], persen = ada ? Math.min(100, (a / jml) * 100) : 0;
  return html`<div class=${"mr-bar mr-nu" + (jalan ? " main" : "")} role="region" aria-label="Pemutar murottal">
    ${ada ? html`<i class="mr-prog" style=${`transform:scaleX(${persen / 100})`}></i>` : null}
    ${nav.top ? html`<button type="button" class="mr-bulat mr-balik" onClick=${() => nav.back()} aria-label="Kembali ke layar sebelumnya"><${Icon} n="left" s=${22} w=${2.3} /></button>` : null}
    <div class="mr-info"><small>${m.mode === "lokal" && aktif ? "Putar surah · dari HP" : "Putar surah"}</small>
      <b>${SURAH[s - 1][0]} ${m.basmalah && aktif ? "· Basmalah" : `${a}/${jml}`}</b></div>
    <div class="mr-tombol">
      ${jalan ? html`
        <button type="button" class="mr-ib" onClick=${() => geser(-1)} aria-label="Ayat sebelumnya"><${Mundur} /></button>
        <button type="button" class="mr-ib besar" onClick=${tekan} aria-label=${aktif ? "Jeda" : "Lanjutkan"}>${m.muat ? html`<span class="mr-spin" aria-hidden="true"></span>` : aktif ? html`<${Jeda} />` : html`<${Segi3} />`}</button>
        <button type="button" class="mr-ib" onClick=${() => geser(1)} aria-label="Ayat berikutnya"><${Maju} /></button>
        <button type="button" class="mr-ib stop" onClick=${berhenti} aria-label="Hentikan murottal"><${Kotak} /></button>`
      : html`<button type="button" class="mr-putar" onClick=${tekan} aria-label="Putar murottal"><${Segi3} /><span>Putar</span></button>`}
      <button type="button" class="mr-bulat mr-mic" onClick=${() => setPilih(true)} aria-label=${"Ganti qori, sekarang " + qoriKini().nama} title=${qoriKini().nama}><${Icon} n="mic" s=${19} w=${2.2} /></button>
      ${jalan ? null : html`<button type="button" class="mr-bulat mr-x" onClick=${tutupBar} aria-label="Tutup pemutar"><${Icon} n="x" s=${18} w=${2.4} /></button>`}
    </div>
    <${PilihQori} open=${pilih} onClose=${() => setPilih(false)} />
  </div>`;
}
