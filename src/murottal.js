// v6.12 Murottal (suara qori) di layar Al-Qur'an — seperti bar "Putar surah" NU Online (keputusan pengguna).
// Audio per ayat dari everyayah.com (dialirkan, tidak disimpan di aplikasi/database; butuh internet).
// Satu pemutar untuk semua layar Al-Qur'an: ayat yang dibaca disorot (lewat <style> agar tanpa render ulang),
// halaman mushaf ikut berpindah, lanjut ke surah berikutnya. Berhenti sendiri bila keluar dari layar Al-Qur'an.
import { useEffect, useState } from "preact/hooks";
import { html, Icon, Sheet } from "./ui.js";
import { toast } from "./store.js";
import { SURAH } from "./quran_meta.js";

export const QORI = [
  { id: "alafasy", nama: "Mishary Rasyid Alafasy", folder: "Alafasy_64kbps" },
  { id: "ghamdi", nama: "Sa'ad Al-Ghamidi", folder: "Ghamadi_40kbps" },
  { id: "husary", nama: "Mahmoud Khalil Al-Husary", folder: "Husary_64kbps", ket: "Pelan & tartil, cocok untuk menghafal" },
];
const SUMBER = "https://everyayah.com/data/";
const KUNCI = "mq:quran";
const setelan = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || "{}") || {}; } catch (e) { return {}; } };
const simpanSetelan = o => { try { localStorage.setItem(KUNCI, JSON.stringify({ ...setelan(), ...o })); } catch (e) { } };
export const qoriKini = () => QORI.find(q => q.id === setelan().qori) || QORI[0];
const tiga = n => String(n).padStart(3, "0");
const alamat = (q, s, a) => SUMBER + q.folder + "/" + tiga(s) + tiga(a) + ".mp3";

// ---------- status (satu untuk seluruh aplikasi) ----------
const M = { s: 0, a: 0, main: false, muat: false, basmalah: false, tutup: false };
let _audio = null, _pra = null, _sorot = null;
const kabari = () => { tandai(); try { window.dispatchEvent(new Event("mq-murottal")); } catch (e) { } };
export function useMurottal() { const [, setV] = useState(0); useEffect(() => { const f = () => setV(v => v + 1); addEventListener("mq-murottal", f); return () => removeEventListener("mq-murottal", f); }, []); return M; }
export const status = () => M;
function tandai() { // sorot kata-kata ayat yang sedang dibaca (mushaf per halaman) & kartu ayat (per ayat)
  if (!_sorot) { _sorot = document.createElement("style"); _sorot.id = "mq-murottal"; document.head.appendChild(_sorot); }
  const k = M.s + ":" + M.a;
  _sorot.textContent = M.s && (M.main || M.muat) && !M.basmalah ? `.qr-k[data-sa="${k}"],.qr-ay[data-sa="${k}"]{color:var(--qr-sorot,#9A6B1F)!important;-webkit-text-stroke-color:var(--qr-sorot,#9A6B1F)!important}#qa-${M.s}-${M.a}{background:var(--qr-sorot-bg,rgba(201,163,92,.12))!important;box-shadow:inset 3px 0 0 var(--qr-sorot,#9A6B1F)}` : "";
}
function audio() {
  if (_audio) return _audio;
  _audio = new Audio(); _audio.preload = "auto";
  _audio.addEventListener("playing", () => { M.muat = false; M.main = true; kabari(); });
  _audio.addEventListener("waiting", () => { M.muat = true; kabari(); });
  _audio.addEventListener("pause", () => { if (!_audio.ended) { M.main = false; kabari(); } });
  _audio.addEventListener("ended", lanjut);
  _audio.addEventListener("error", () => { if (!M.main && !M.muat) return; M.main = M.muat = false; kabari();
    toast(navigator.onLine === false ? "Suara qori butuh internet. Sambungkan internet lalu coba lagi." : "Suara qori belum bisa diputar. Coba lagi sebentar lagi.", "err"); });
  return _audio;
}
function praMuat(s, a) { // ayat berikutnya disiapkan agar tidak ada jeda antarayat
  const n = berikut(s, a); if (!n) return;
  try { if (!_pra) { _pra = new Audio(); _pra.preload = "auto"; _pra.muted = true; } _pra.src = alamat(qoriKini(), n[0], n[1]); _pra.load(); } catch (e) { }
}
const berikut = (s, a) => (a < SURAH[s - 1][3] ? [s, a + 1] : s < 114 ? [s + 1, 1] : null);
function setelSumber() {
  const el = audio(), q = qoriKini(), bas = M.basmalah;
  el.src = bas ? alamat(q, 1, 1) : alamat(q, M.s, M.a);
  M.muat = true; kabari();
  const p = el.play(); if (p && p.catch) p.catch(e => { if (e && e.name === "NotAllowedError") { M.main = M.muat = false; kabari(); } });
  if (!bas) praMuat(M.s, M.a); else { try { if (!_pra) { _pra = new Audio(); _pra.preload = "auto"; _pra.muted = true; } _pra.src = alamat(q, M.s, M.a); _pra.load(); } catch (e) { } }
  mediaSession();
}
// putar mulai surah s ayat a (ayat 1 surah selain Al-Fatihah & At-Taubah diawali basmalah)
export function putar(s, a = 1) {
  M.s = s; M.a = a; M.tutup = false; M.basmalah = a === 1 && s !== 1 && s !== 9; M.main = true;
  setelSumber();
}
function lanjut() {
  if (M.basmalah) { M.basmalah = false; setelSumber(); return; }
  const n = berikut(M.s, M.a); if (!n) { M.main = false; kabari(); return; }
  M.s = n[0]; M.a = n[1]; M.basmalah = n[1] === 1 && n[0] !== 1 && n[0] !== 9;
  setelSumber();
}
export function jeda() { if (_audio) _audio.pause(); M.main = false; M.muat = false; kabari(); }
export function lanjutkan() { if (!_audio || !_audio.src) return; M.main = true; const p = _audio.play(); if (p && p.catch) p.catch(() => { }); kabari(); }
export function berhenti() { if (_audio) { _audio.pause(); _audio.removeAttribute("src"); try { _audio.load(); } catch (e) { } } M.main = M.muat = false; M.s = 0; M.a = 0; M.basmalah = false; kabari(); }
export function tutupBar() { berhenti(); M.tutup = true; kabari(); }
export function bukaBar() { M.tutup = false; kabari(); }
export function gantiQori(id) {
  simpanSetelan({ qori: id }); const jalan = M.main || M.muat;
  if (M.s && jalan) setelSumber(); else if (_audio) { _audio.removeAttribute("src"); M.main = false; }
  kabari();
}
function mediaSession() {
  const ms = navigator.mediaSession; if (!ms || !M.s) return;
  try {
    ms.metadata = new MediaMetadata({ title: `${SURAH[M.s - 1][0]} · ayat ${M.a}`, artist: qoriKini().nama, album: "Al-Qur'an · MuawanahQu", artwork: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }] });
    ms.setActionHandler("play", lanjutkan); ms.setActionHandler("pause", jeda);
    ms.setActionHandler("nexttrack", () => { const n = berikut(M.s, M.a); if (n) putar(n[0], n[1]); });
    ms.setActionHandler("previoustrack", () => { if (M.a > 1) putar(M.s, M.a - 1); });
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
