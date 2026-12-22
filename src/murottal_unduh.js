// v6.14 Suara qori untuk offline (keputusan pengguna: "suara di-download semua, satu Al-Qur'an per qori", lanjut antar-surah).
// File per ayat diunduh dari server qori (everyayah.com / islamic.network / quran.com — yang mengizinkan unduhan dari aplikasi
// web dipilih otomatis lalu dipakai terus untuk qori itu). Tag ID3 & bingkai Xing dibuang (agar bisa disambung), durasi dihitung
// dari bingkai MP3, lalu disimpan sebagai Blob di IndexedDB HP ini saja (bukan di database pondok).
// Saat diputar, ayat-ayat tersimpan yang berurutan digabung jadi SATU berkas (Blob, tanpa menyalin isi) + garis waktu per ayat:
// iPhone tidak bisa memulai berkas baru saat layar terkunci, jadi satu berkas panjang = murottal lanjut antar-surah tanpa henti.
import { useEffect, useState } from "preact/hooks";
import { SURAH, JUZ } from "./quran_meta.js";

export const AWAL = [0]; SURAH.forEach((x, i) => AWAL.push(AWAL[i] + x[3]));
export const TOTAL = AWAL[114]; // 6236
export const no = (s, a) => AWAL[s - 1] + a;
export function sa(n) { let lo = 0, hi = 113; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (AWAL[m] < n) lo = m; else hi = m - 1; } return [lo + 1, n - AWAL[lo]]; }
export const rentangJuz = j => [no(...JUZ[j - 1]), j < 30 ? no(...JUZ[j]) - 1 : TOTAL];
export const rentangSurah = s => [no(s, 1), no(s, SURAH[s - 1][3])];

const tiga = n => String(n).padStart(3, "0");
const ea = f => ({ id: "ea", nama: "everyayah.com", url: (s, a) => `https://everyayah.com/data/${f}/${tiga(s)}${tiga(a)}.mp3` });
const isn = e => ({ id: "in", nama: "islamic.network", url: (s, a, n) => `https://cdn.islamic.network/quran/audio/64/${e}/${n}.mp3` });
const vq = f => ({ id: "vq", nama: "quran.com", url: (s, a) => `https://verses.quran.com/${f}/mp3/${tiga(s)}${tiga(a)}.mp3` });
export const SUMBER_UNDUH = {
  alafasy: [ea("Alafasy_64kbps"), isn("ar.alafasy"), vq("Alafasy")],
  ghamdi: [ea("Ghamadi_40kbps"), vq("Ghamadi")],
  husary: [ea("Husary_64kbps"), isn("ar.husary"), vq("Husary")],
};
export const PERKIRAAN_MB = { alafasy: 560, ghamdi: 290, husary: 710 }; // seluruh Al-Qur'an (64/40/64 kbps)

// ---------- IndexedDB ----------
let _db = null;
const bukaDb = () => _db || (_db = new Promise((ok, gagal) => {
  try {
    const r = indexedDB.open("mq-murottal", 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains("ayat")) d.createObjectStore("ayat"); if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta"); };
    r.onsuccess = () => ok(r.result); r.onerror = () => { _db = null; gagal(r.error); };
  } catch (e) { _db = null; gagal(e); }
}));
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function tulis(nama, fn) {
  const d = await bukaDb();
  return new Promise((ok, no) => { const tx = d.transaction(nama, "readwrite"); fn(tx.objectStore(nama)); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error); });
}
const kunci = (q, n) => q + "/" + String(n).padStart(4, "0");
const rentang = (q, a, b) => IDBKeyRange.bound(kunci(q, a), kunci(q, b));

// meta per qori: sumber + durasi (ms) & ukuran (byte) tiap ayat (0 = belum diunduh)
const _meta = {};
const metaKosong = () => ({ src: "", d: new Array(TOTAL + 1).fill(0), b: new Array(TOTAL + 1).fill(0) });
export async function muatMeta(q) {
  if (_meta[q]) return _meta[q];
  let m = null; try { m = await req((await bukaDb()).transaction("meta").objectStore("meta").get(q)); } catch (e) { }
  return (_meta[q] = _meta[q] || (m && m.d && m.d.length === TOTAL + 1 ? m : metaKosong()));
}
const simpanMeta = q => (_meta[q] ? tulis("meta", st => st.put(_meta[q], q)).catch(() => { }) : Promise.resolve());
let _siap = null;
export const siapkan = () => _siap || (_siap = Promise.all(Object.keys(SUMBER_UNDUH).map(muatMeta)).then(() => kabari(), () => { _siap = null; }));
export const metaSiap = q => !!_meta[q];
export function hitung(q, dari = 1, sampai = TOTAL) {
  const m = _meta[q]; let n = 0, b = 0;
  if (m) for (let i = dari; i <= sampai; i++) if (m.d[i]) { n++; b += m.b[i]; }
  return { n, total: sampai - dari + 1, b };
}
export const punyaLokal = (q, s, a) => !!(_meta[q] && _meta[q].d[no(s, a)]);
export function surahLengkap(q) { let n = 0; for (let s = 1; s <= 114; s++) { const [a, b] = rentangSurah(s), h = hitung(q, a, b); if (h.n === h.total) n++; } return n; }

// ---------- MP3: buang tag, hitung durasi dari bingkai ----------
const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
function bingkai(u, i) {
  if (i + 4 > u.length || u[i] !== 0xff || (u[i + 1] & 0xe0) !== 0xe0) return null;
  const v = (u[i + 1] >> 3) & 3, l = (u[i + 1] >> 1) & 3, bi = u[i + 2] >> 4, si = (u[i + 2] >> 2) & 3;
  if (v === 1 || l !== 1 || bi === 0 || bi === 15 || si === 3) return null; // hanya MPEG Layer III
  const br = (v === 3 ? BR1 : BR2)[bi] * 1000, sr = SR[v][si], spf = v === 3 ? 1152 : 576;
  return { len: Math.floor((spf / 8) * br / sr) + ((u[i + 2] >> 1) & 1), spf, sr, v, mono: (u[i + 3] >> 6) === 3 };
}
export function bersihkan(buf) {
  const u = new Uint8Array(buf); let i = 0, akhir = u.length;
  while (akhir - i > 10 && u[i] === 0x49 && u[i + 1] === 0x44 && u[i + 2] === 0x33) // ID3v2 (bisa berulang)
    i += 10 + (((u[i + 6] & 127) << 21) | ((u[i + 7] & 127) << 14) | ((u[i + 8] & 127) << 7) | (u[i + 9] & 127)) + (u[i + 5] & 0x10 ? 10 : 0);
  if (akhir - 128 >= i && u[akhir - 128] === 0x54 && u[akhir - 127] === 0x41 && u[akhir - 126] === 0x47) akhir -= 128; // ID3v1
  const potong = []; let sampel = 0, sr = 0, mulai = -1, pertama = true;
  const tutup = j => { if (mulai >= 0 && j > mulai) potong.push(u.subarray(mulai, j)); mulai = -1; };
  while (i + 4 <= akhir) {
    const f = bingkai(u, i);
    const sah = f && f.len > 4 && i + f.len <= akhir && (mulai >= 0 || i + f.len > akhir - 4 || bingkai(u, i + f.len));
    if (!sah) { tutup(i); i++; continue; }
    if (pertama) { // bingkai Xing/Info/VBRI (ringkasan durasi satu berkas) dibuang agar sambungan tidak dianggap berakhir
      pertama = false;
      const o = i + 4 + (f.v === 3 ? (f.mono ? 17 : 32) : (f.mono ? 9 : 17)), t = String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]), vb = String.fromCharCode(u[i + 36], u[i + 37], u[i + 38], u[i + 39]);
      if (t === "Xing" || t === "Info" || vb === "VBRI") { i += f.len; continue; }
    }
    if (mulai < 0) mulai = i;
    if (!sr) sr = f.sr;
    sampel += f.spf; i += f.len;
  }
  tutup(Math.min(i, akhir));
  if (!sampel || !sr) return null;
  return { blob: new Blob(potong, { type: "audio/mpeg" }), ms: Math.round((sampel / sr) * 1000), bytes: potong.reduce((t, p) => t + p.length, 0) };
}

// ---------- unduh ----------
const U = { q: "", jalan: false, total: 0, selesai: 0, byte: 0, pesan: "", galat: false, dari: 0, sampai: 0 };
let _batal = false, _kunciLayar = null, _tk = 0, _selesai = null;
function kabari() { try { dispatchEvent(new Event("mq-unduh")); } catch (e) { } }
const kabariJarang = () => { const t = Date.now(); if (t - _tk > 350) { _tk = t; kabari(); } };
export function useUnduh() {
  const [, setV] = useState(0);
  useEffect(() => { const f = () => setV(v => v + 1); addEventListener("mq-unduh", f); siapkan(); return () => removeEventListener("mq-unduh", f); }, []);
  return U;
}
export const statusUnduh = () => U;
async function kunciLayar(on) { // layar tetap menyala selama mengunduh (unduhan berhenti bila aplikasi ditutup/HP terkunci)
  try {
    if (on && !_kunciLayar && navigator.wakeLock) { _kunciLayar = await navigator.wakeLock.request("screen"); _kunciLayar.addEventListener("release", () => { _kunciLayar = null; }); }
    else if (!on && _kunciLayar) { const k = _kunciLayar; _kunciLayar = null; await k.release(); }
  } catch (e) { }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && U.jalan) kunciLayar(true); });
const tunda = ms => new Promise(r => setTimeout(r, ms));
const galat = (pesan, x) => Object.assign(new Error(pesan), x);
async function ambilSatu(src, n, coba = 3) {
  const [s, a] = sa(n), url = src.url(s, a, n);
  for (let k = 0; ; k++) {
    if (_batal) throw galat("batal", { batal: true });
    try {
      const r = await fetch(url, { mode: "cors", credentials: "omit" });
      if (r.status === 404 || r.status === 403) throw galat("tidak ada", { tetap: true });
      if (!r.ok) throw galat("http " + r.status);
      const h = bersihkan(await r.arrayBuffer());
      if (!h) throw galat("bukan mp3", { tetap: true });
      return h;
    } catch (e) {
      if (e.tetap || e.batal || k >= coba - 1) throw e;
      await tunda(1200 * (k + 1));
    }
  }
}
async function simpanAyat(q, n, h) { await tulis("ayat", st => st.put(h.blob, kunci(q, n))); const m = _meta[q]; m.d[n] = h.ms; m.b[n] = h.bytes; }
const penuh = e => e && (e.name === "QuotaExceededError" || /quota|space/i.test(e.message || ""));

// unduh ayat dari..sampai (nomor ayat global 1..6236) untuk qori q; basmalah (1:1) selalu ikut (pembuka surah lain)
export async function unduh(q, dari = 1, sampai = TOTAL) {
  if (U.jalan) return false;
  const m = await muatMeta(q), daftar = [];
  if (!m.d[1]) daftar.push(1);
  for (let n = Math.max(2, dari); n <= sampai; n++) if (!m.d[n]) daftar.push(n);
  Object.assign(U, { q, dari, sampai, total: daftar.length, selesai: 0, byte: 0, pesan: "", galat: false });
  if (!daftar.length) { kabari(); return true; }
  if (navigator.onLine === false) { Object.assign(U, { pesan: "Tidak ada internet. Sambungkan internet (sebaiknya Wi-Fi) lalu tekan Unduh.", galat: true }); kabari(); return false; }
  U.jalan = true; _batal = false; kabari();
  let beres; _selesai = new Promise(r => (beres = r));
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
  kunciLayar(true);
  try {
    let src = SUMBER_UNDUH[q].find(x => x.id === m.src);
    if (!src) { // pilih server yang mengizinkan unduhan dari aplikasi web (dicoba dengan ayat pertama)
      U.pesan = "Mencari server suara…"; kabari();
      for (const x of SUMBER_UNDUH[q]) {
        try { const h = await ambilSatu(x, daftar[0], 2); await simpanAyat(q, daftar[0], h); src = x; m.src = x.id; daftar.shift(); U.selesai++; U.byte += h.bytes; break; }
        catch (e) { if (e.batal || penuh(e)) throw e; }
      }
      if (!src) throw galat("tolak", { tolak: true });
      U.pesan = ""; await simpanMeta(q); kabari();
    }
    let idx = 0, salah = 0, simpanTerakhir = 0;
    const kerja = async () => {
      while (idx < daftar.length && !_batal) {
        const n = daftar[idx++];
        try { const h = await ambilSatu(src, n); await simpanAyat(q, n, h); U.selesai++; U.byte += h.bytes; salah = 0; }
        catch (e) {
          if (e.batal) return;
          if (penuh(e)) { _batal = true; Object.assign(U, { pesan: "Ruang penyimpanan HP penuh. Hapus sebagian suara atau berkas lain, lalu tekan Lanjutkan.", galat: true }); return; }
          if (e.tetap) { U.selesai++; continue; } // ayat itu tidak ada di server: dilewati
          if (++salah >= 6) { _batal = true; Object.assign(U, { pesan: navigator.onLine === false ? "Internet terputus. Tekan Lanjutkan saat sinyal kembali." : "Server suara sedang sibuk. Tekan Lanjutkan sebentar lagi.", galat: true }); return; }
          daftar.push(n); await tunda(2000); // ulangi ayat ini di akhir antrean
        }
        if (U.selesai - simpanTerakhir >= 30) { simpanTerakhir = U.selesai; simpanMeta(q); }
        kabariJarang();
      }
    };
    await Promise.all([kerja(), kerja(), kerja(), kerja()]);
  } catch (e) {
    U.galat = !e.batal;
    U.pesan = e.batal ? "" : penuh(e) ? "Ruang penyimpanan HP penuh. Hapus sebagian suara atau berkas lain, lalu tekan Lanjutkan."
      : e.tolak ? (navigator.onLine === false ? "Tidak ada internet." : "Server suara tidak mengizinkan unduhan dari aplikasi ini. Murottal tetap bisa diputar dengan internet.")
        : "Unduhan terhenti. Tekan Lanjutkan.";
  } finally {
    await simpanMeta(q); U.jalan = false; kunciLayar(false); kabari(); beres();
  }
  return !U.galat && !_batal; // false bila dijeda / gagal
}
export function jedaUnduh() { if (U.jalan) { _batal = true; U.pesan = "Menghentikan…"; kabari(); } }
async function cocokkan(q) { // meta ≠ isi (mis. penyimpanan dibersihkan sistem) → samakan dengan isi sebenarnya
  try {
    const ks = new Set(await req((await bukaDb()).transaction("ayat").objectStore("ayat").getAllKeys(rentang(q, 0, 9999)))), m = await muatMeta(q);
    for (let n = 1; n <= TOTAL; n++) if (m.d[n] && !ks.has(kunci(q, n))) { m.d[n] = 0; m.b[n] = 0; }
    await simpanMeta(q); kabari();
  } catch (e) { }
}
// hapus suara tersimpan; basmalah tetap disimpan selama masih ada ayat lain qori itu
export async function hapus(q, dari = 1, sampai = TOTAL) {
  if (U.jalan && U.q === q) { jedaUnduh(); await _selesai; }
  const m = await muatMeta(q);
  let sisa = 0; for (let n = 2; n <= TOTAL; n++) if (m.d[n] && (n < dari || n > sampai)) { sisa = 1; break; }
  const a = dari === 1 && sisa ? 2 : dari;
  try {
    await tulis("ayat", st => st.delete(rentang(q, a, sampai)));
    for (let n = a; n <= sampai; n++) { m.d[n] = 0; m.b[n] = 0; }
    if (!sisa && m.d[1]) { await tulis("ayat", st => st.delete(kunci(q, 1))); m.d[1] = m.b[1] = 0; }
    if (!hitung(q).n) { m.src = ""; await tulis("meta", st => st.delete(q)); } else await simpanMeta(q);
  } catch (e) { }
  kabari();
}

// ---------- putar dari HP: satu berkas gabungan + garis waktu ----------
// seg = [[surah, ayat (0 = basmalah), mulai_ms], ...] mulai dari awal surah s (bila ayat sebelumnya ada) sampai ayat tersimpan
// berurutan terakhir (menyeberang surah). Mengembalikan null bila ayat itu belum diunduh.
export async function garisLokal(q, s, a) {
  const m = await muatMeta(q), ada = n => m.d[n] > 0, bas = x => x !== 1 && x !== 9;
  if (!ada(no(s, a))) return null;
  let a0 = a; while (a0 > 1 && ada(no(s, a0 - 1))) a0--;
  const seg = []; let cs = s, ca = a0;
  if (ca === 1 && bas(cs) && ada(1)) seg.push([cs, 0, 1]);
  for (; ;) {
    seg.push([cs, ca, no(cs, ca)]);
    if (ca < SURAH[cs - 1][3]) { if (!ada(no(cs, ca + 1))) break; ca++; continue; }
    if (cs >= 114 || !ada(no(cs + 1, 1))) break;
    cs++; ca = 1; if (bas(cs) && ada(1)) seg.push([cs, 0, 1]);
  }
  const ayat = seg.filter(x => x[1] > 0), nA = ayat[0][2], nB = ayat[ayat.length - 1][2];
  let isi, b1;
  try {
    const st = (await bukaDb()).transaction("ayat").objectStore("ayat");
    [isi, b1] = await Promise.all([req(st.getAll(rentang(q, nA, nB))), seg.some(x => x[1] === 0) ? req(st.get(kunci(q, 1))) : null]);
  } catch (e) { return null; }
  if (!isi || isi.length !== nB - nA + 1 || isi.some(x => !(x instanceof Blob))) { cocokkan(q); return null; }
  const parts = [], waktu = []; let t = 0;
  for (const [ss, aa, n] of seg) { const b = aa === 0 ? b1 : isi[n - nA]; if (!b) continue; parts.push(b); waktu.push([ss, aa, t]); t += m.d[n]; }
  return { url: URL.createObjectURL(new Blob(parts, { type: "audio/mpeg" })), seg: waktu, ms: t, q };
}

/** satu ayat yang sudah diunduh (dipakai kuis); null bila belum ada */
export async function ayatLokal(q, s, a) { const m = await muatMeta(q), n = no(s, a); if (!m.d[n]) return null; const b = await req((await bukaDb()).transaction("ayat").objectStore("ayat").get(kunci(q, n))); return b instanceof Blob ? b : null; }

// ruang penyimpanan HP untuk aplikasi
export async function ruang() { try { const e = await navigator.storage.estimate(); return { pakai: e.usage || 0, kuota: e.quota || 0 }; } catch (e) { return null; } }
export const mb = b => (b >= 1e9 ? (b / 1e9).toFixed(1).replace(".", ",") + " GB" : Math.max(b ? 1 : 0, Math.round(b / 1e6)) + " MB");
