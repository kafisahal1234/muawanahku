// v6.12 Murottal (suara qori) di layar Al-Qur'an — seperti bar "Putar surah" NU Online (keputusan pengguna).
// v6.13: tetap berbunyi saat HP terkunci (keputusan pengguna). iPhone tidak mengizinkan aplikasi web memulai FILE BARU saat
// layar terkunci (bug WebKit 229688/261554), jadi diputar SATU FILE PER SURAH (Quran.com / quranicaudio, tanpa kunci API)
// dengan data waktu per ayat untuk sorotan & pindah halaman. Berpindah ayat (media session ⏭/⏮) = geser posisi di file yang
// sama → jalan juga saat terkunci. Bila data waktu tidak bisa diambil, kembali ke cara lama: file per ayat (everyayah.com).
// Audio dialirkan, tidak disimpan di aplikasi/database; butuh internet. Berhenti sendiri bila keluar dari layar Al-Qur'an.
import { useEffect, useState } from "preact/hooks";
import { html, Icon, Sheet } from "./ui.js";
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
let _audio = null, _pra = null, _sorot = null, _wk = null, _wkq = "", _minta = 0, _tunggu = null;
const kabari = () => { tandai(); try { window.dispatchEvent(new Event("mq-murottal")); } catch (e) { } };
export function useMurottal() { const [, setV] = useState(0); useEffect(() => { const f = () => setV(v => v + 1); addEventListener("mq-murottal", f); return () => removeEventListener("mq-murottal", f); }, []); return M; }
export const status = () => M;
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
  if (M.mode !== "surah" || !_wk || !_audio || _audio.src === SENYAP) return;
  if (_tunggu != null) { if (Math.abs(_audio.currentTime - _tunggu) > 0.8) return; _tunggu = null; } // belum sampai posisi awal (sedang menggeser)
  const t = _audio.currentTime * 1000, w = _wk.w;
  let i = Math.max(0, Math.min(w.length - 1, M.a - 1));
  if (t < w[i][0]) { while (i > 0 && t < w[i][0]) i--; } else { while (i < w.length - 1 && t >= w[i + 1][0]) i++; }
  const bas = i === 0 && adaBasmalah(M.s) && t < w[0][0] - 150;
  if (i + 1 !== M.a || bas !== M.basmalah) { M.a = i + 1; M.basmalah = bas; kabari(); mediaSession(); }
}
function praMuat(s, a) { // mode per ayat: ayat berikutnya disiapkan agar tidak ada jeda antarayat
  const n = berikut(s, a); if (!n) return;
  try { if (!_pra) { _pra = new Audio(); _pra.preload = "auto"; _pra.muted = true; } _pra.src = alamat(qoriKini(), n[0], n[1]); _pra.load(); } catch (e) { }
}
const berikut = (s, a) => (a < SURAH[s - 1][3] ? [s, a + 1] : s < 114 ? [s + 1, 1] : null);
const mainkan = el => { const p = el.play(); if (p && p.catch) p.catch(e => { if (e && e.name === "NotAllowedError") { M.main = M.muat = false; kabari(); } }); };
function setelAyat() { // cara lama: satu file per ayat
  const el = audio(), q = qoriKini(), bas = M.basmalah; M.mode = "ayat"; _wk = null;
  el.src = bas ? alamat(q, 1, 1) : alamat(q, M.s, M.a);
  M.muat = true; kabari(); mainkan(el);
  if (!bas) praMuat(M.s, M.a); else { try { if (!_pra) { _pra = new Audio(); _pra.preload = "auto"; _pra.muted = true; } _pra.src = alamat(q, M.s, M.a); _pra.load(); } catch (e) { } }
  mediaSession();
}
function setelSurah(d, mulaiMs) { // satu file surah; mulai di posisi ayat (fragmen #t= + currentTime setelah metadata)
  const el = audio(); M.mode = "surah"; _wk = d; _wkq = qoriKini().id;
  const detik = Math.max(0, mulaiMs) / 1000; _tunggu = detik > 0.2 ? detik : null;
  el.src = d.url + (detik > 0.2 ? "#t=" + detik.toFixed(2) : "");
  const geser = () => { el.removeEventListener("loadedmetadata", geser); if (detik > 0.2 && Math.abs(el.currentTime - detik) > 1) { try { el.currentTime = detik; } catch (e) { } } };
  el.addEventListener("loadedmetadata", geser); el.addEventListener("canplay", geser, { once: true });
  M.muat = true; kabari(); mainkan(el); mediaSession();
}
async function mulai(s, a) {
  const q = qoriKini(), no = ++_minta, el = audio();
  const d0 = waktuTersimpan(q, s);
  if (!d0 && el.paused) { el.src = SENYAP; const p = el.play(); if (p && p.catch) p.catch(() => { }); } // buka izin putar iPhone (ketukan langsung)
  M.muat = true; kabari();
  const d = d0 || (await ambilWaktu(q, s));
  if (no !== _minta) return; // sudah diganti permintaan lain
  if (d) setelSurah(d, a === 1 ? 0 : d.w[a - 1][0]); else setelAyat();
}
// putar mulai surah s ayat a (ayat 1 surah selain Al-Fatihah & At-Taubah diawali basmalah)
export function putar(s, a = 1) {
  if (M.mode === "surah" && _wk && M.s === s && _wkq === qoriKini().id && _audio && _audio.src !== SENYAP && keAyat(a)) { M.tutup = false; return; }
  M.s = s; M.a = a; M.tutup = false; M.basmalah = a === 1 && adaBasmalah(s); M.main = true;
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { } // Safari: tetap bunyi saat terkunci/mode senyap
  mulai(s, a);
}
// lompat ke ayat lain di surah yang sama (mode surah: geser posisi saja → tetap jalan walau layar terkunci)
function keAyat(a) {
  if (M.mode === "surah" && _wk && _audio && a >= 1 && a <= _wk.w.length) { M.a = a; M.basmalah = false; _tunggu = _wk.w[a - 1][0] / 1000; try { _audio.currentTime = _tunggu; } catch (e) { } if (_audio.paused) lanjutkan(); kabari(); mediaSession(); return true; }
  return false;
}
function lanjut() {
  if (M.mode === "surah") { const n = M.s < 114 ? M.s + 1 : 0; if (!n) { M.main = false; kabari(); return; } M.s = n; M.a = 1; M.basmalah = adaBasmalah(n); mulai(n, 1); return; }
  if (M.basmalah) { M.basmalah = false; setelAyat(); return; }
  const n = berikut(M.s, M.a); if (!n) { M.main = false; kabari(); return; }
  M.s = n[0]; M.a = n[1]; M.basmalah = n[1] === 1 && adaBasmalah(n[0]);
  setelAyat();
}
export function jeda() { _minta++; if (_audio) _audio.pause(); M.main = false; M.muat = false; kabari(); }
export function lanjutkan() { if (!_audio || !_audio.getAttribute("src") || _audio.src === SENYAP) return putar(M.s || 1, M.a || 1); M.main = true; const p = _audio.play(); if (p && p.catch) p.catch(() => { }); kabari(); }
export function berhenti() { _minta++; if (_audio) { _audio.pause(); _audio.removeAttribute("src"); try { _audio.load(); } catch (e) { } } M.main = M.muat = false; M.s = 0; M.a = 0; M.basmalah = false; M.mode = ""; _wk = null; kabari(); }
export function tutupBar() { berhenti(); M.tutup = true; kabari(); }
export function bukaBar() { M.tutup = false; kabari(); }
export function gantiQori(id) {
  simpanSetelan({ qori: id }); const jalan = M.main || M.muat;
  if (M.s && jalan) putar(M.s, M.a); else if (_audio) { _audio.removeAttribute("src"); M.main = false; M.mode = ""; }
  kabari();
}
function mediaSession() {
  const ms = navigator.mediaSession; if (!ms || !M.s) return;
  try {
    ms.metadata = new MediaMetadata({ title: `${SURAH[M.s - 1][0]} · ${M.basmalah ? "Basmalah" : "ayat " + M.a}`, artist: qoriKini().nama, album: "Al-Qur'an · MuawanahQu", artwork: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }] });
    ms.setActionHandler("play", lanjutkan); ms.setActionHandler("pause", jeda);
    ms.setActionHandler("nexttrack", () => { const n = berikut(M.s, M.a); if (n && !(n[0] === M.s && keAyat(n[1]))) putar(n[0], n[1]); });
    ms.setActionHandler("previoustrack", () => { if (M.a > 1 && !keAyat(M.a - 1)) putar(M.s, M.a - 1); });
  } catch (e) { }
}
// dipanggil useTemaQuran: hitung layar Al-Qur'an yang terbuka; bila tidak ada lagi, suara dihentikan
let _layar = 0, _tHenti = 0;
export function masukLayarQuran() { _layar++; clearTimeout(_tHenti); return () => { _layar--; clearTimeout(_tHenti); _tHenti = setTimeout(() => { if (_layar <= 0) { berhenti(); M.tutup = false; } }, 500); }; }

// ---------- tampilan ----------
const Segi3 = () => html`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></svg>`;
const Jeda = () => html`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" /><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" /></svg>`;

export function PilihQori({ open, onClose }) {
  useMurottal(); if (!open) return null;
  const kini = qoriKini().id;
  return html`<${Sheet} open=${true} title="Pilih Qori" onClose=${onClose}><div class="mr-qori" role="radiogroup" aria-label="Pilih qori">
    ${QORI.map(q => html`<button type="button" role="radio" aria-checked=${kini === q.id} class=${"mr-qori-b" + (kini === q.id ? " on" : "")} onClick=${() => { gantiQori(q.id); onClose(); }}>
      <span><b>${q.nama}</b>${q.ket ? html`<small>${q.ket}</small>` : null}</span><i></i></button>`)}
    <p class="mr-qori-p">Suara diputar langsung dari internet (±0,5 MB per menit). Sumber: everyayah.com.</p></div></${Sheet}>`;
}

// bar di bawah layar baca. mulai = [surah, ayat] yang diputar bila menekan Putar (ayat pertama halaman / ayat yang terlihat)
export function BarMurottal({ mulai }) {
  const m = useMurottal(), [pilih, setPilih] = useState(false);
  if (m.tutup || setelan().pemutar === false) return null;
  const ada = m.s > 0, [s, a] = ada ? [m.s, m.a] : mulai || [1, 1], aktif = m.main || m.muat;
  const tekan = () => { if (aktif) return jeda(); if (ada) return _audio && _audio.getAttribute("src") ? lanjutkan() : putar(m.s, m.a); putar(...(mulai || [s, a])); };
  const jml = SURAH[s - 1][3], persen = ada ? Math.min(100, (a / jml) * 100) : 0;
  return html`<div class=${"mr-bar" + (aktif ? " main" : "")} role="region" aria-label="Pemutar murottal">
    <i class="mr-prog" style=${`transform:scaleX(${persen / 100})`}></i>
    <button type="button" class="mr-info" onClick=${() => setPilih(true)} aria-label=${"Pilih qori, sekarang " + qoriKini().nama}>
      <small>${qoriKini().nama}<${Icon} n="down" s=${13} w=${2.4} /></small>
      <b>${SURAH[s - 1][0]} ${m.basmalah && aktif ? "· Basmalah" : `${a}/${jml}`}</b></button>
    <button type="button" class="mr-putar" onClick=${tekan} aria-label=${aktif ? "Jeda" : "Putar"}>${m.muat ? html`<span class="mr-spin" aria-hidden="true"></span>` : aktif ? html`<${Jeda} />` : html`<${Segi3} />`}<span>${aktif ? "Jeda" : "Putar"}</span></button>
    <button type="button" class="mr-x" onClick=${tutupBar} aria-label="Tutup pemutar"><${Icon} n="x" s=${18} w=${2.4} /></button>
    <${PilihQori} open=${pilih} onClose=${() => setPilih(false)} />
  </div>`;
}
