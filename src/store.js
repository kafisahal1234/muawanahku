// Penyimpanan: db bersama Claude (artifact) → Firebase (bila dikonfigurasi) → localStorage browser.
import { FIREBASE_CONFIG, connectFirestore, bacaSesi, tulisSesi, hapusSesi, sudahTerkirim, tandaiBersih, bersihkanSimpanan, tertundaBersih, tundaBersih, dengarDoc, bacaDoc, HAPUS } from "./cloud.js";
import { KOL_ARSIP, bacaArsip, simpanArsip, buangArsip, hapusArsip } from "./arsip_hp.js";
export { HAPUS };
export const COLS = ["setoran", "absenHalaqah", "motd", "mutabaah", "izin", "bap", "absenKelas", "nilaiMapel", "nilaiTahfidz",
  "kesehatan", "sakit", "prestasi", "jadwal", "izinGuru", "pengumuman", "dataAwal", "santriEdit", "target", "akun", "hapusAkun", "raporCatatan", "kalender", "log", "staffEdit", "asramaEdit", "halaqahEdit", "profil", "ttd", "tahsin", "tahsinAwal", "mutLibur", "khidmah", "umpanAI", "kabarReaksi", "kabarKomen", "kabarAksi", "album", "albumFoto", "izinAju", "sorotan", "alumni", "sorotan", "story", "storyLihat", "komenSuka", "slide", "simakRumah", "santriRingkas", "hafalanTitik", "dokumen", "kinerjaApresiasi", "rencana", "saran", "survei", "surveiJawab", "alumniKabar", "arsip", "infaq", "infaqTampil", "infaqBukti", "infaqPakai", "pendaftar", "pendaftarBerkas", "cekSehat", "tindakLanjut", "rapat", "silabus", "rekapPimpinan", "server", "absenGuru", "absenGuruAtur"];
// fitur pelengkap: bila server menolak (rules belum di-Publish), fitur itu saja yang kosong — akun tidak dikeluarkan
const PELENGKAP = ["server", "absenGuruAtur", "rekapPimpinan", "silabus", "tindakLanjut", "rapat", "arsip", "infaq", "infaqTampil", "infaqBukti", "infaqPakai", "pendaftar", "pendaftarBerkas", "cekSehat", "kesehatan", "sakit", "bap", "prestasi", "saran", "survei", "surveiJawab", "alumniKabar", "rencana", "kinerjaNilai", "kinerjaApresiasi", "dokumen", "santriRingkas", "hafalanTitik", "ttd", "simakRumah", "slide", "kabarReaksi", "kabarKomen", "kabarAksi", "album", "albumFoto", "izinAju", "sorotan", "alumni", "story", "storyLihat", "komenSuka"];
const LSKEY = "muawanahku_demo_v1"; // nama lama sengaja dipertahankan (aplikasi kini MuawanahQu) agar data lokal & antrean tidak hilang
export const S = { ready: false, mode: "local", note: "", data: {}, ver: 0, readonly: false };
COLS.forEach(c => (S.data[c] = {}));
const subs = new Set(), subsDulu = new Set();
export function segarkanTampilan() { emit(); }
// dulu = true: dijalankan seketika (data turunan yang dipakai layar), tidak ikut dikumpulkan emitNanti
export function subscribe(fn, dulu) { const k = dulu ? subsDulu : subs; k.add(fn); return () => k.delete(fn); }
// v19.8 koleksi "ringan" (status tindak lanjut, catatan rapat): perubahannya tidak membuat hasil evaluasi dihitung ulang.
// verInti() = versi data tanpa perubahan koleksi ringan — dipakai sebagai kunci simpanan hasil evaluasi.
const RINGAN = new Set(["tindakLanjut", "rapat"]);
S.verRingan = 0;
const tandaRingan = c => { if (RINGAN.has(c)) S.verRingan++; };
export const verInti = () => S.ver - S.verRingan;
const panggil = k => k.forEach(f => { try { f(S.ver); } catch (e) { console.error(e); } });
let tEmit = 0;
function emit() { S.ver++; clearTimeout(tEmit); tEmit = 0; panggil(subsDulu); panggil(subs); }
// v26.3 kiriman data dari database: puluhan koleksi datang hampir bersamaan saat aplikasi dibuka, layar cukup digambar sekali untuk
// semuanya (dulu sekali per koleksi). Data dan S.ver tetap berubah seketika; hanya gambar ulangnya yang dikumpulkan sebentar.
function emitNanti() { S.ver++; panggil(subsDulu); if (!tEmit) tEmit = setTimeout(() => { tEmit = 0; panggil(subs); }, S.ready ? 60 : 160); }
let db = null;
const toastFns = new Set();
export function onToast(fn) { toastFns.add(fn); return () => toastFns.delete(fn); }
// batal: fungsi untuk tombol "Urungkan" pada perubahan yang hanya ada di HP ini
export function toast(msg, kind = "ok", batal = null) { toastFns.forEach(f => f(msg, kind, batal)); }

function loadLocal() {
  try { const raw = localStorage.getItem(LSKEY); if (raw) { const d = JSON.parse(raw); COLS.forEach(c => (S.data[c] = d[c] || {})); S.data.dm = d.dm || {}; } } catch (e) { }
}
// v5.66 "kerangka": data induk kecil (ustadz, santri, asrama, halaqah, kalender, jadwal) disimpan di HP akun yang sedang masuk,
// sehingga saat aplikasi dibuka lagi tampilan langsung jadi tepat setelah animasi sambutan (tanpa layar kosong menunggu database).
const KERANGKA = "mk_kerangka_v1", KOL_KERANGKA = ["staffEdit", "asramaEdit", "halaqahEdit", "santriEdit", "kalender", "jadwal", "target"];
let tKerangka = 0;
function simpanKerangka() { clearTimeout(tKerangka); tKerangka = setTimeout(() => { try { const d = {}; KOL_KERANGKA.forEach(c => { d[c] = S.data[c] || {}; }); localStorage.setItem(KERANGKA, JSON.stringify(d)); } catch (e) { } }, 1500); }
export function hapusKerangka() { try { localStorage.removeItem(KERANGKA); } catch (e) { } }
function muatKerangka() { try { if (!localStorage.getItem("mk_user")) return; const d = JSON.parse(localStorage.getItem(KERANGKA) || "null"); if (d) KOL_KERANGKA.forEach(c => { if (d[c]) S.data[c] = d[c]; }); } catch (e) { } }
const TANPA_CACHE = ["story"]; // foto story besar & hanya 24 jam: tidak disimpan di memori lokal saat memakai database bersama
function saveLocal() { const tulis = buang => { const d = { ...S.data }; if (buang) TANPA_CACHE.forEach(c => delete d[c]); localStorage.setItem(LSKEY, JSON.stringify(d)); };
  try { tulis(!!S.cloud); } catch (e) { try { tulis(true); } catch (e2) { } } }

// Versi online (situs pondok): data hanya dari database. Bila belum tersambung, input disimpan sementara
// di HP (antrean) dan dikirim otomatis begitu tersambung — tidak pernah diam-diam memakai data lokal/bawaan.
export const ONLINE = () => !!FIREBASE_CONFIG && /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const OUTBOX = "mk_antrean_v1";
const bacaAntrean = () => { try { return JSON.parse(localStorage.getItem(OUTBOX) || "[]"); } catch (e) { return []; } };
const tulisAntrean = l => { try { l.length ? localStorage.setItem(OUTBOX, JSON.stringify(l)) : localStorage.removeItem(OUTBOX); } catch (e) { } };
// v19.8 satu data: tulisan sebagian (put … {gabung: true}) — hanya kolom yang diubah dikirim (Firestore merge), kolom milik orang lain
// tidak tertimpa. Objek digabung per kunci (rekursif); nilai HAPUS membuang kolom itu; larik (array) selalu diganti utuh.
const objekPolos = v => !!v && typeof v === "object" && !Array.isArray(v);
export function gabungDalam(lama, tambal) {
  const o = objekPolos(lama) ? { ...lama } : {};
  Object.entries(tambal || {}).forEach(([k, v]) => { if (v === HAPUS) delete o[k]; else if (objekPolos(v) && Object.keys(v).length) o[k] = gabungDalam(o[k], v); else o[k] = v; });
  return o;
}
// dua tambalan berurutan → satu tambalan (penanda HAPUS dipertahankan)
const gabungTambal = (a, b) => { const o = { ...(a || {}) }; Object.entries(b || {}).forEach(([k, v]) => { o[k] = objekPolos(v) && Object.keys(v).length && objekPolos(o[k]) ? gabungTambal(o[k], v) : v; }); return o; };
// tambalan dari `awal` ke `kini`: hanya yang berubah; kunci yang hilang = HAPUS; kosong ("" / null / tidak ada) dianggap sama
const kosongNilai = v => v == null || v === "";
export function bedaTambal(awal, kini) {
  const a = objekPolos(awal) ? awal : {}, b = objekPolos(kini) ? kini : {}, o = {};
  new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => {
    const x = a[k], y = b[k];
    if (objekPolos(y) && (objekPolos(x) || kosongNilai(x))) { const t = bedaTambal(x, y); if (Object.keys(t).length) o[k] = t; return; }
    if (y === undefined) { if (!kosongNilai(x)) o[k] = HAPUS; return; }
    if ((kosongNilai(x) && kosongNilai(y)) || JSON.stringify(x) === JSON.stringify(y)) return;
    o[k] = y;
  });
  return o;
}
function antre(op) {
  const l = bacaAntrean(), i = l.findIndex(x => x.col === op.col && x.id === op.id);
  if (i >= 0 && op.gabung) { const p = l[i]; op = p.hapus ? { ...op, gabung: false, obj: gabungDalam({}, op.obj) } : p.gabung ? { ...op, obj: gabungTambal(p.obj, op.obj) } : { ...op, gabung: false, obj: gabungDalam(p.obj, op.obj) }; }
  const sisa = l.filter(x => !(x.col === op.col && x.id === op.id)); sisa.push(op); tulisAntrean(sisa); S.antrean = sisa.length;
}
// isi antrean HP ditempelkan ke data koleksi c (tulisan sebagian digabung ke dokumen yang ada)
function terapAntrean(c) {
  bacaAntrean().filter(x => !c || x.col === c).forEach(x => { const o = { ...S.data[x.col] };
    if (x.hapus) delete o[x.id]; else o[x.id] = x.gabung ? gabungDalam(o[x.id], x.obj) : x.obj; S.data[x.col] = o; });
}
async function kirimAntrean() {
  const l = bacaAntrean(); if (!l.length || !db) return;
  let ok = 0; const sisa = [];
  for (const x of l) { try { if (x.hapus) await db.collection("mk_" + x.col).doc(x.id).delete(); else if (x.gabung && S.cloud) await db.collection("mk_" + x.col).doc(x.id).set(x.obj, { merge: true }); else await db.collection("mk_" + x.col).doc(x.id).set(x.gabung ? gabungDalam((S.data[x.col] || {})[x.id], x.obj) : x.obj); ok++; } catch (e) { sisa.push(x); } }
  tulisAntrean(sisa); S.antrean = sisa.length; emit();
  if (ok) toast(`${ok} data yang tertunda sudah tersimpan ke database pondok`);
}
let mencoba = false;
export async function sambungUlang() {
  if (mencoba || S.mode === "db") return; mencoba = true; S.menyambung = true; emit();
  try { const got = await connectFirestore(FIREBASE_CONFIG); mulaiDb(got, true); S.terputus = false; S.cloudErr = ""; }
  catch (e) { S.cloudErr = String((e && (e.code || e.message)) || e).slice(0, 160); S.terputus = true; }
  mencoba = false; S.menyambung = false; emit();
  if (S.terputus) setTimeout(sambungUlang, navigator.onLine ? 20000 : 8000);
}
export async function initStore() {
  if (!ONLINE()) loadLocal();
  else { muatKerangka(); terapAntrean(); }
  S.antrean = bacaAntrean().length; emit();
  S.mode = "local"; S.note = "Data tersimpan di browser ini saja.";
  let got = null;
  try {
    // v5.66: menunggu penghubung artefak Claude hanya bila aplikasi tampil di dalam bingkai (bukan di situs pondok) — dulu selalu menunggu 2 detik
    const dalamBingkai = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
    for (let i = 0; i < 20 && (dalamBingkai || !ONLINE()) && !(window.claude && typeof window.claude.use === "function"); i++) await new Promise(r => setTimeout(r, 100));
    if (window.claude && typeof window.claude.use === "function") got = await window.claude.use("db");
  } catch (e) { got = null; }
  let cloud = false;
  // Uji lokal (localhost) tidak pernah tersambung ke data asli pondok
  if (!got && FIREBASE_CONFIG && /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) { try { got = await connectFirestore(FIREBASE_CONFIG); cloud = true; } catch (e) { got = null; S.cloudErr = String((e && (e.code || e.message)) || e).slice(0, 160); } }
  if (!got && ONLINE()) { S.terputus = true; S.ready = true; emit(); addEventListener("online", () => sambungUlang()); setTimeout(sambungUlang, 5000); return; }
  if (!got) { S.ready = true; emit(); return; }
  mulaiDb(got, cloud);
}
function mulaiDb(got, cloud) {
  db = got; S.mode = "db"; S.cloud = cloud; S.note = cloud ? "Data tersinkron antarperangkat (Firebase)." : "Data tersimpan bersama (semua akun demo melihat data yang sama).";
  setTimeout(kirimAntrean, 1500); addEventListener("online", () => setTimeout(kirimAntrean, 1500));
  if (!cloud) { dengar(null); return; }
  // Database pondok hanya terbuka untuk perangkat yang punya sesi masuk sah (lihat firestore.rules)
  S.ready = false; emit(); let sHP = null;
  bacaSesi(b => { // sesi di HP dipakai dulu; bila server menyatakan lain, menyusul diperbaiki
    if (!sHP || S.sesi !== sHP) return; if (!b) S.sesiHabis = true; else { S.sesi = b; if (b.jenis !== sHP.jenis) dengar(b.jenis); } emit();
  }).then(s => {
    sHP = s;
    S.sesi = s;
    if (s) dengar(s.jenis);
    else { COLS.forEach(c => (S.data[c] = {})); S.perluMasuk = true; S.ready = true; emit(); }
  });
}
// koleksi yang hanya boleh dibaca staf (sidik kata sandi, permintaan hapus akun)
const KHUSUS_STAF = ["akun", "hapusAkun", "umpanAI", "izinAju", "alumni", "simakRumah", "tindakLanjut", "rapat"]; // v19.8 tindak lanjut & rapat evaluasi: hanya staf // izinAju: wali memakai kueri tersaring (dengarAju)
// v8.97: didengar terpisah lewat dengarKhusus (kueri tersaring), hanya oleh akun yang berhak
const TERSARING = ["absenGuru", "infaq", "infaqTampil", "infaqBukti", "infaqPakai", "pendaftar", "pendaftarBerkas", "saran", "surveiJawab", "arsip"]; // tidak diunduh saat dibuka; dibaca lewat dengarKhusus
let unsubs = [];
const unsubKol = {}; // pendengar per koleksi (bisa dipasang ulang satu per satu)
// v5.91 hemat kuota: akun wali hanya mengunduh catatan milik ananda (bukan seluruh pondok); catatan kerja staf tidak diunduh sama sekali.
// Data di database tidak berubah/terhapus — hanya kueri pembacaannya yang disaring. Koleksi lain (master, Kabar, setoran untuk Kabar & peringkat) tetap penuh.
const TANPA_WALI = ["server", "absenGuruAtur", "rekapPimpinan", "sakit", "nilaiMapel", "rencana", "log", "khidmah", "ttd", "kinerjaNilai", "kinerjaApresiasi", "silabus", "hafalanTitik"]; // v28.7 hafalanTitik: setoran ananda selalu diunduh utuh, titik awal tidak perlu
// v5.93: santriRingkas = data ringkas santri untuk akun wali (staf membaca mk_santriEdit lengkap, tidak perlu ringkasan)
const KHUSUS_WALI = ["santriRingkas"]; // ttd = gambar tanda tangan pimpinan: wali tidak memerlukannya (rapor & surat dibuat staf)
const SARING_WALI = { setoran: "kabar", cekSehat: "santri", kesehatan: "santri", prestasi: "santri", mutabaah: "santri", izin: "santri", bap: "santri", raporCatatan: "santri", nilaiTahfidz: "santri", tahsin: "santri", absenHalaqah: "status", absenKelas: "status", motd: "status" };
// v19.8 koleksi yang hanya didengar staf berperan tertentu (aturan database menolak yang lain). Staf tanpa peran itu TIDAK
// memasang pendengar sama sekali. Peran dibaca dari mk_staffEdit akun yang masuk (S.peranStaf dari logic.js); Admin = "admin".
// Wali tetap lewat kueri tersaring ananda (SARING_WALI). Harus sama dengan firestore.rules.
// v19.9 (pengguna): "Yayasan dan Mudir hanya menerima rekapan. Yang punya data detail ada di Wadir2" → Mudir & Yayasan tidak memuat rincian
// BAP / cek kesehatan; mereka membaca mk_rekapPimpinan (angka per pondok per bulan, rekap_pimpinan.js).
const PERAN_SEHAT = ["admin", "wadir_kesantrian", "musyrif", "petugas_kesehatan"];
export const PERAN_KOL = { cekSehat: PERAN_SEHAT, kesehatan: PERAN_SEHAT,
  bap: ["admin", "wadir_kesantrian", "wadir_tahfidz", "wadir_kurikulum", "musyrif"],
  rekapPimpinan: ["admin", "mudir", "yayasan", "wadir_kesantrian", "wadir_tahfidz", "wadir_kurikulum", "musyrif", "petugas_kesehatan"] };
// v19.8 cermin catatan sakit tanpa rincian (keluhan/obat) untuk semua staf: absen otomatis "S" & mutaba'ah tidak dinilai
export const cerminSakit = r => ({ santri: r.santri || "", mulai: r.mulai || "", sembuh: r.sembuh || "", dicek: r.dicek || "", ts: r.ts || Date.now() });
const peranStaf = () => { try { return typeof S.peranStaf === "function" ? S.peranStaf() : null; } catch (e) { return null; } }; // null = belum diketahui
const bolehKolPeran = c => { const r = peranStaf(); return !!r && r.some(x => PERAN_KOL[c].includes(x)); };
// v28.7 setoran untuk akun wali: seluruh setoran ananda + yang tampil di Kabar saja (tasmi' dan selesai juz santri lain), bukan setoran semua santri.
// Tiga kueri digabung menjadi satu hasil; baru diteruskan setelah ketiganya terbaca supaya angka hafalan tidak berubah-ubah di layar. Sama dengan setoranKabar() di aplikasi HP.
const setoranWali = (kol, sid) => ({ onSnapshot: (cb, err) => {
  const q = [["santri", "==", sid], ["jenis", "==", "tasmi"], ["sesudah", ">=", 300]], isi = q.map(() => null); let pernah = false; // 300 = baris juz terpendek (L.juzLines)
  const un = q.map((k, i) => kol.where(...k).onSnapshot(snap => {
    isi[i] = snap; if (isi.some(x => !x)) return;
    const m = new Map(); isi.forEach(x => x.docs.forEach(d => m.set(d.id, d)));
    const berubah = !pernah || snap.berubah !== false; pernah = true;
    cb({ docs: [...m.values()], berubah, metadata: { fromCache: isi.some(x => x.metadata.fromCache) } });
  }, err));
  return () => un.forEach(f => { try { f(); } catch (e) { } });
} });
const DOK_WALI = ["santriEdit", "dataAwal"]; // wali: hanya dokumen ananda
const kueriWali = (kol, c, sid) => (SARING_WALI[c] === "kabar" ? setoranWali(kol, sid) : SARING_WALI[c] === "status" ? kol.where("status." + sid, "!=", null) : kol.where(SARING_WALI[c], "==", sid));
const sidWaliTersimpan = () => { try { const u = JSON.parse(localStorage.getItem("mk_user") || "null"); return u && u.kind === "wali" ? u.id : ""; } catch (e) { return ""; } };
let waliAktif = "";
// v5.97 hemat kuota tahap 2: catatan harian hanya diunduh sejak awal semester lalu (batas dari logic.js lewat S.hitungBatas;
// "" = tanpa batas, mis. sampai Juli 2027 karena aplikasi baru dipakai Nov 2026). Data lama tetap di database dan dimuat saat dibuka (mintaLama).
// Setoran hanya dibatasi bila titik awal hafalan dari server (mk_hafalanTitik) sudah ada — tanpa itu hitungan hafalan tidak lengkap.
// v19.8: BAP tidak dibatasi (dokumennya kecil) — poin pelanggaran & saran tindakan memakai akumulasi sejak awal, jadi semua BAP harus terunduh
const SARING_TGL = { setoran: "tanggal", absenHalaqah: "tanggal", absenKelas: "tanggal", motd: "tanggal", mutabaah: "tanggal", khidmah: "tanggal", izinGuru: "tanggal", mutLibur: "tanggal", izin: "ts" };
const nilaiBatas = (c, b) => (SARING_TGL[c] === "ts" ? new Date(b + "T00:00:00+07:00").getTime() : b);
let batasAktif = "", batasMuat = "", lamaJanji = null;
// v28.7 hemat bacaan tahap 3 (akun staf): catatan yang lebih tua dari sepekan disimpan di HP (arsip_hp.js), jadi tiap dibuka hanya 7 sampai 14 hari
// terakhir yang diunduh. Isi S.data tetap LENGKAP seperti sebelumnya, sehingga semua hitungan (hafalan, rekap, rapor) tidak berubah.
const HARI_BARU = 7; let arsip = {}, arsipMuat = {}, arsipKe = 0; // arsipMuat = semua yang tersimpan di HP; arsip = yang sedang dipakai (batas semesternya sama)
// // arsipKe: pendengar lama yang sudah diganti tidak boleh menulis
const ymdMundur = (n, ms = Date.now()) => new Date(ms + 7 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
const didengar = (c, d, sampai) => { const v = d && d[SARING_TGL[c]], b = nilaiBatas(c, sampai); return typeof v === typeof b && v >= b; }; // sama dengan saringan kueri ">="
// Riwayat perubahan (mk_log): hanya 7 hari terakhir yang didengar, selebihnya dimuat saat layarnya dibuka (mintaLog).
let logDari = "", logJanji = null; const logDiminta = new Set();
export function mintaLog(dari = "") { // dari = YYYY-MM-DD, "" = semua
  if (!db || !S.cloud || !logDari || dari >= logDari || (typeof navigator !== "undefined" && navigator.onLine === false)) return logJanji || Promise.resolve();
  if (logJanji) return logJanji.then(() => mintaLog(dari));
  const sampai = logDari, ke = arsipKe;
  return (logJanji = muatLog([...(dari ? [["ts", ">=", nilaiBatas("izin", dari)]] : []), ["ts", "<", nilaiBatas("izin", sampai)]]).then(ok => { if (ok && ke === arsipKe) logDari = dari || "0000-00-00"; logJanji = null; }));
}
export const mintaLogDari = (kolom, nilai) => { const k = kolom + "=" + nilai; if (!db || !S.cloud || !logDari || logDari === "0000-00-00" || !nilai || logDiminta.has(k)) return; logDiminta.add(k); muatLog([[kolom, "==", nilai]]).then(ok => { if (!ok) logDiminta.delete(k); }); };
async function muatLog(syarat) {
  const kol = db.collection("mk_log"), ke = arsipKe; if (typeof kol.cari !== "function") return false; S.memuatLog = (S.memuatLog || 0) + 1; emit(); let ok = false;
  try { const o = await kol.cari(syarat); if (ke === arsipKe) { S.lama.log = { ...(S.lama.log || {}), ...o }; S.data.log = { ...o, ...S.data.log }; ok = true; } }
  catch (e) { toast("Riwayat lama belum bisa dimuat. Periksa internet lalu buka lagi.", "err"); }
  S.memuatLog--; emit(); return ok;
}
const kolBatas = {}; // koleksi → batas yang dipakai pendengarnya ("" = penuh)
S.lama = {}; S.batasSetoran = ""; S.batasData = "";
const hitungBatas = () => { try { return S.cloud && typeof S.hitungBatas === "function" ? S.hitungBatas() || "" : ""; } catch (e) { return ""; } };
const titikSiap = b => !!b && Object.values(S.data.hafalanTitik || {}).some(d => d && d.titik && Object.keys(d.titik).some(k => k >= b));
const gabungLama = (c, o) => (S.lama[c] ? { ...S.lama[c], ...o } : o);
export const tungguLama = () => lamaJanji;
try { if (typeof self !== "undefined" && self.__MQ_EMU) { self.__mqUjiMinta = d => mintaLama(d); self.__mqUjiLog = d => mintaLog(d); self.__mqUjiKeluar = () => keluarSesi(); } } catch (e) { } // uji emulator saja
// Muat sekali catatan yang lebih tua dari batas unduh (rekap/laporan/riwayat periode lama, Asisten AI). Tidak membuat pendengar baru.
export function mintaLama(dari) {
  if (!db || !S.cloud || !batasMuat || !dari || dari >= batasMuat) return lamaJanji;
  if (lamaJanji) return lamaJanji;
  if (Date.now() - (S._gagalLama || 0) < 30000) return null; // baru saja gagal: jangan dicoba di setiap gambar ulang layar
  if (typeof navigator !== "undefined" && navigator.onLine === false) { S._gagalLama = Date.now(); if (!S._tLama || Date.now() - S._tLama > 60000) { S._tLama = Date.now(); toast("Catatan lama perlu internet untuk dimuat.", "err"); } return null; }
  const sampai = batasMuat;
  lamaJanji = (async () => {
    S.memuatLama = true; emit();
    try {
      for (const c of Object.keys(SARING_TGL)) {
        if (!kolBatas[c]) continue; const kol = db.collection("mk_" + c); if (typeof kol.cari !== "function") continue;
        const docs = await kol.cari([[SARING_TGL[c], ">=", nilaiBatas(c, dari)], [SARING_TGL[c], "<", nilaiBatas(c, sampai)]]);
        S.lama[c] = { ...(S.lama[c] || {}), ...docs }; S.data[c] = { ...docs, ...S.data[c] };
      }
      batasMuat = dari; S.batasData = batasMuat;
    } catch (e) { S.lamaGalat = String((e && (e.code || e.message)) || e); console.warn("Data lama belum bisa dimuat:", S.lamaGalat); S._gagalLama = Date.now();
      if (!S._tLama || Date.now() - S._tLama > 60000) { S._tLama = Date.now(); toast("Catatan lama belum bisa dimuat. Periksa internet lalu coba lagi.", "err"); } }
    S.memuatLama = false; lamaJanji = null; emit();
  })();
  return lamaJanji;
}
// v6.33: fitur pesan (DM) di Kabar dihapus — mk_dm tidak dibaca lagi (pesan lama dihapus server setelah 60 hari)
// v5.48 pengajuan izin milik ananda (wali): kueri tersaring santri — rules menolak kueri tanpa saringan
let ajuUnsub = null, ajuUntuk = "";
export function dengarAju(sid) {
  if (S.mode !== "db" || !db || !sid) return; const kol = db.collection("mk_izinAju"); if (S.cloud && typeof kol.where !== "function") return;
  if (ajuUntuk === sid && ajuUnsub) return; try { ajuUnsub && ajuUnsub(); } catch (e) { } ajuUntuk = sid;
  ajuUnsub = (S.cloud ? kol.where("santri", "==", sid) : kol).onSnapshot(snap => { if (snap.berubah === false) return; const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); S.data.izinAju = o; emit(); },
    err => { console.warn("Pengajuan izin belum bisa dibaca:", err && (err.code || err.message)); ajuUnsub = null; ajuUntuk = ""; });
}
// v5.90 simak hafalan di rumah (wali): kueri tersaring santri — rules menolak kueri tanpa saringan
let simakUnsub = null, simakUntuk = "";
export function dengarSimak(sid) {
  if (S.mode !== "db" || !db || !sid) return; const kol = db.collection("mk_simakRumah"); if (S.cloud && typeof kol.where !== "function") return;
  if (simakUntuk === sid && simakUnsub) return; try { simakUnsub && simakUnsub(); } catch (e) { } simakUntuk = sid;
  simakUnsub = (S.cloud ? kol.where("santri", "==", sid) : kol).onSnapshot(snap => { if (snap.berubah === false) return; const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); S.data.simakRumah = o; emit(); },
    err => { console.warn("Simak di rumah belum bisa dibaca:", err && (err.code || err.message)); simakUnsub = null; simakUntuk = ""; });
}
// v8.97 satu pendengar tersaring per koleksi (kotak saran, jawaban survei). saring = null (semua) atau [kolom, nilai].
// Aman dipanggil tiap tampilan digambar: hanya dipasang ulang bila saringannya berganti; setelah ditolak server menunggu 30 detik.
const khusus = {};
export function dengarKhusus(col, saring = null) {
  if (S.mode !== "db" || !db || !S.cloud) return; const kol = db.collection("mk_" + col); if (saring && typeof kol.where !== "function") return;
  const k = saring ? saring.join("=") : "*", x = khusus[col]; if (x && x.k === k && (x.un || Date.now() - x.galat < 30000)) return;
  if (x && x.un) try { x.un(); } catch (e) { }
  const y = khusus[col] = { k, galat: 0, un: null };
  y.un = (saring ? kol.where(saring[0], "==", saring[1]) : kol).onSnapshot(snap => { if (snap.berubah === false) return; const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); S.data[col] = o; y.siap = true; emitNanti(); },
    err => { console.warn("mk_" + col + " belum bisa dibaca:", err && (err.code || err.message)); y.un = null; y.galat = Date.now(); });
}
// seperti dengarKhusus, tetapi beberapa saringan sekaligus untuk satu koleksi; hasilnya digabung. Mengembalikan: sudah terbaca?
export function dengarGabung(col, saring) {
  if (S.mode !== "db" || !db || !S.cloud) return true; const kol = db.collection("mk_" + col), k = col + "|" + saring.join("="), x = khusus[k]; if (typeof kol.where !== "function") return true;
  if (x && (x.un || Date.now() - x.galat < 30000)) return !!x.siap;
  const y = khusus[k] = { galat: 0, un: null, isi: {}, siap: false };
  y.un = kol.where(saring[0], "==", saring[1]).onSnapshot(snap => { if (snap.berubah === false || khusus[k] !== y) return; y.isi = {}; snap.docs.forEach(d => { y.isi[d.id] = d.data(); }); y.siap = true;
    S.data[col] = Object.assign({}, ...Object.entries(khusus).filter(([q]) => q.startsWith(col + "|")).map(([, z]) => z.isi)); emitNanti(); },
    err => { console.warn("mk_" + col + " belum bisa dibaca:", err && (err.code || err.message)); y.un = null; y.galat = Date.now(); });
  return false;
}
// Tulisan yang harus dipastikan diterima server saat itu juga (absen guru): "ok", "tolak", atau "lama" (belum ada jawaban dalam 12 detik)
export async function putPasti(col, id, obj) {
  if (S.mode !== "db" || !db || !S.cloud) { if (ONLINE()) return "lama"; return (await put(col, id, obj)) ? "ok" : "tolak"; }
  if (navigator.onLine === false) return "lama";
  try { const r = await Promise.race([db.collection("mk_" + col).doc(id).setPasti(obj).then(() => "ok"), new Promise(r => setTimeout(() => r("lama"), 12000))]); if (r === "ok") { S.data[col] = { ...S.data[col], [id]: obj }; emit(); } return r; }
  catch (e) { return e && e.code === "unavailable" ? "lama" : "tolak"; }
}
// sudah terbaca? (mode lokal selalu siap) · galat = ditolak server
export const khususSiap = (col, saring) => S.mode !== "db" || !S.cloud || !!(khusus[col] && khusus[col].k === (saring ? saring.join("=") : "*") && khusus[col].siap);
export const khususGalat = col => !!(khusus[col] && khusus[col].galat);
function berhentiDengar() { Object.keys(khusus).forEach(c => { try { khusus[c].un && khusus[c].un(); } catch (e) { } delete khusus[c]; }); waliAktif = ""; S.santriKuSiap = ""; S.tungguSetoran = false; arsipKe++; arsip = {}; arsipMuat = {}; logDari = ""; logJanji = null; logDiminta.clear(); batasAktif = ""; batasMuat = ""; S.lama = {}; S.batasSetoran = ""; S.batasData = ""; Object.keys(kolBatas).forEach(c => delete kolBatas[c]); try { simakUnsub && simakUnsub(); } catch (e) { } simakUnsub = null; simakUntuk = ""; try { ajuUnsub && ajuUnsub(); } catch (e) { } ajuUnsub = null; ajuUntuk = ""; try { pesanUnsub && pesanUnsub(); } catch (e) { } pesanUnsub = null; pesanUntuk = ""; unsubs.forEach(f => { try { f(); } catch (e) { } }); unsubs = []; Object.keys(unsubKol).forEach(c => { try { unsubKol[c](); } catch (e) { } delete unsubKol[c]; }); }
const TITIK_OK = "mk_titik_ok"; // batas yang titik awal hafalannya sudah ada (diingat agar setoran langsung diunduh terbatas saat dibuka lagi)
function dengar(jenis) {
  berhentiDengar();
  const sidW = jenis === "wali" && S.cloud ? sidWaliTersimpan() : ""; waliAktif = sidW;
  // v5.93 wali: biodata hanya dokumen ananda (mk_santriEdit/<sid>); santri lain dari mk_santriRingkas
  const cols = (jenis === "wali" ? COLS.filter(c => !KHUSUS_STAF.includes(c) && !(S.cloud && TANPA_WALI.includes(c)) && !(S.cloud && SARING_WALI[c] && !sidW) && !(S.cloud && DOK_WALI.includes(c) && !sidW))
    : COLS.filter(c => !(S.cloud && KHUSUS_WALI.includes(c)) && !(S.cloud && PERAN_KOL[c]))).filter(c => !(S.cloud && TERSARING.includes(c)));
  const kolPeran = jenis !== "wali" && S.cloud ? Object.keys(PERAN_KOL) : []; // dipasang setelah peran akun terbaca (pasangPeran)
  COLS.forEach(c => (S.data[c] = {}));
  S.ready = false;
  const batasKini = () => (jenis === "wali" ? "" : hitungBatas()); // wali: catatannya sudah tersaring per ananda, tidak dibatasi tanggal
  const ke = arsipKe, pakaiArsip = jenis === "staff" && !!S.cloud, kolServer = new Set(); // kolServer: isi pendengar sudah dari server (bukan simpanan HP)
  let B = batasKini(); batasAktif = B; batasMuat = B; S.batasData = B;
  const kenaBatas = c => !!B && !!SARING_TGL[c];
  const titikOkTersimpan = () => { try { return localStorage.getItem(TITIK_OK) === B; } catch (e) { return false; } };
  let pending = new Set(cols), belumAda = new Set(cols), siapCepat = null, adaIsi = false, titikDariServer = false;
  const timer = setTimeout(() => { if (!S.ready) { S.ready = true; S.note = "Data bersama belum terjangkau, mungkin belum terbaru."; emit(); } }, 10000);
  // v5.60: semua koleksi sudah terbaca dari simpanan HP → tampilkan segera (tanpa sinyal: langsung; bersinyal: tunggu server paling lama 1,2 detik)
  const cekCepat = () => { if (S.ready || belumAda.size || siapCepat || !(adaIsi || navigator.onLine === false)) return; siapCepat = setTimeout(() => { if (!S.ready) { S.ready = true; clearTimeout(timer); emit(); } }, navigator.onLine === false ? 0 : 1200); };
  // gabungan v5.93 (wali: biodata hanya dokumen ananda) + v5.97 (hemat kuota: koleksi bertanggal dibatasi semester)
  const pasang = (c, qPakai) => {
    try { unsubKol[c] && unsubKol[c](); } catch (e) { } delete unsubKol[c];
    // wali hanya boleh membaca story untuk "semua" (aturan Firestore menolak kueri tanpa saringan ini)
    const kol = db.collection("mk_" + c), bisaSaring = typeof kol.where === "function";
    const b = !qPakai && bisaSaring && kenaBatas(c) && (c !== "setoran" || titikOkTersimpan()) ? B : ""; kolBatas[c] = b;
    if (c === "setoran") S.batasSetoran = b;
    kolServer.delete(c); let mulai = b; // mulai = tanggal awal yang didengar
    if (arsip[c]) { delete arsip[c]; delete S.lama[c]; }
    if (arsipMuat[c] && arsipMuat[c].b === b && bisaSaring && !qPakai) { arsip[c] = arsipMuat[c]; mulai = arsip[c].sampai; S.lama[c] = { ...arsip[c].isi }; adaIsi = true; }
    if (c === "log" && pakaiArsip && bisaSaring && !qPakai) { mulai = logDari = ymdMundur(HARI_BARU); }
    const q = qPakai || (jenis === "wali" && (c === "story" || c === "dokumen") && bisaSaring ? kol.where("untuk", "==", "semua")
      : sidW && DOK_WALI.includes(c) && S.cloud && kol.doc(sidW).onSnapshot ? kol.doc(sidW)
      : sidW && SARING_WALI[c] && bisaSaring ? kueriWali(kol, c, sidW) : mulai ? kol.where(SARING_TGL[c] || "ts", ">=", c === "log" ? nilaiBatas("izin", mulai) : nilaiBatas(c, mulai)) : kol);
    const u = q.onSnapshot(snap => {
      const siapDulu = S.ready, ubah = snap.berubah !== false; // false = isinya sama, hanya keterangan simpan/kirim yang berganti: layar tidak digambar ulang
      if (ubah) { const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); S.data[c] = gabungLama(c, o); tandaRingan(c); if (snap.docs.length) adaIsi = true; }
      if (c === "santriEdit" && sidW) S.santriKuSiap = sidW; // biodata ananda sudah terbaca (sebelum ini akun wali jangan dianggap hilang)
      if (!snap.metadata.fromCache) { pending.delete(c); kolServer.add(c); }
      belumAda.delete(c); cekCepat();
      if (S.cloud && KOL_KERANGKA.includes(c) && !snap.metadata.fromCache) simpanKerangka();
      if (ubah) terapAntrean(c);
      if (pending.size === 0 && !S.ready) { S.ready = true; clearTimeout(timer); }
      if (c === "hafalanTitik" && !snap.metadata.fromCache) { titikDariServer = true; if (B) cekTitik(); }
      if (c === "kalender" && !snap.metadata.fromCache && batasKini() !== batasAktif) gantiBatas();
      if (c === "staffEdit" && kolPeran.length) pasangPeran();
      if (jenis !== "wali" && !snap.metadata.fromCache && S.setelahServer) { try { S.setelahServer(c); } catch (e) { console.error(e); } } // v19.9 rekap pimpinan
      if (c === "kesehatan" && jenis !== "wali" && S.cloud && !snap.metadata.fromCache) { clearTimeout(S._tCermin); S._tCermin = setTimeout(cerminSemua, 4000); }
      if (S.ready !== siapDulu) emit(); else if (ubah) emitNanti();
    }, err => {
      // v5.93: sidik sandi hanya untuk Admin & pemiliknya — akun staf biasa cukup mendengarkan dokumen akunnya sendiri
      if (err && err.code === "permission-denied" && c === "akun" && jenis === "staff" && S.sesi && S.sesi.u && !q._satu) { const k = db.collection("mk_akun").doc(S.sesi.u); if (typeof k.onSnapshot === "function") { k._satu = true; pasang(c, k); return; } }
      pending.delete(c); belumAda.delete(c); cekCepat();
      if (pending.size === 0) { S.ready = true; clearTimeout(timer); }
      if (c === "hafalanTitik" && B) cekTitik();
      // koleksi pelengkap (fitur Kabar/Story) yang ditolak server — mis. rules terbaru belum di-Publish — cukup dikosongkan, JANGAN dianggap sesi habis
      if (err && err.code === "permission-denied" && PELENGKAP.includes(c)) { S.data[c] = {}; console.warn("Akses ditolak untuk mk_" + c + " (rules belum diperbarui?)"); emit(); return; }
      if (err && err.code === "revoked") S.readonly = true;
      if (err) S.cloudErr = String(err.code || err.message || err).slice(0, 160);
      if (err && err.code === "permission-denied") { if (S.cloud && S.sesi && Date.now() - (S.jedaSesi || 0) < 30000) S.dengarUlang = true; else if (S.cloud && S.sesi) S.sesiHabis = true; else S.note = "Database menolak akses. Periksa aturan Firestore."; }
      emit();
    });
    if (typeof u === "function") unsubKol[c] = u;
  };
  // v19.8 lengkapi cermin mk_sakit dari catatan sakit lengkap (dijalankan akun pengurus kesehatan; data lama sebelum v19.8 belum bercermin)
  function cerminSemua() { const kes = S.data.kesehatan || {}, sk = S.data.sakit || {}, sama = (a, b) => !!b && ["santri", "mulai", "sembuh", "dicek"].every(k => (a[k] || "") === (b[k] || ""));
    let n = 0; Object.entries(kes).forEach(([id, r]) => { if (n < 40 && !sama(cerminSakit(r), sk[id])) { n++; put("sakit", id, cerminSakit(r)); } });
    if (unsubKol.kesehatan) Object.keys(sk).forEach(id => { if (!kes[id] && n < 40) { n++; del("sakit", id); } }); }
  // v19.8 pendengar per peran: dipasang bila peran akun mengizinkan, dilepas (dan datanya dikosongkan) bila peran itu dicabut
  function pasangPeran() { kolPeran.forEach(c => {
    const r = peranStaf(); if (!r) return;
    if (bolehKolPeran(c)) { if (!unsubKol[c]) pasang(c); }
    else if (unsubKol[c]) { try { unsubKol[c](); } catch (e) { } delete unsubKol[c]; S.data[c] = {}; }
  }); }
  // titik awal hafalan: ada → diingat untuk pembukaan berikutnya; tidak ada padahal setoran sudah dibatasi → unduh setoran penuh (hitungan hafalan harus benar)
  const cekTitik = () => {
    const ok = titikSiap(B);
    try { ok ? localStorage.setItem(TITIK_OK, B) : localStorage.removeItem(TITIK_OK); } catch (e) { }
    if (!ok && kolBatas.setoran && cols.includes("setoran")) pasang("setoran");
  };
  // tanggal semester di Kalender berubah (atau masuk pertama kali tanpa kerangka: batas awal dihitung dari setelan bawaan)
  // → hanya pendengar koleksi bertanggal yang dipasang ulang; data lain tidak dikosongkan (akun tetap dikenali)
  const gantiBatas = () => { const nb = batasKini(); if (nb === batasAktif) return; S.lama = {}; B = nb; batasAktif = nb; batasMuat = nb; S.batasData = nb;
    cols.filter(c => SARING_TGL[c]).forEach(c => pasang(c)); if (B && titikDariServer) cekTitik(); };
  if (!pakaiArsip) { cols.forEach(c => pasang(c)); return; }
  cols.filter(c => !KOL_ARSIP.includes(c)).forEach(c => pasang(c));
  // ---- catatan lama di HP (v28.7) ----
  const akunKu = (S.sesi && S.sesi.u) || "", kolArsip = cols.filter(c => KOL_ARSIP.includes(c)), hidup = () => ke === arsipKe;
  const unduhPenuh = kol => { if (kol.length) kol.forEach(c => { delete arsipMuat[c]; buangArsip(c); pasang(c); }); }; // ragu sedikit saja → unduh seperti biasa
  const sudahUbah = new Map(); let unUbah = null;
  const bacaUbah = async snap => { // catatan lama yang berubah di server: dibaca ulang satu per satu
    const l = snap.docs.map(d => ({ k: d.id, ...d.data() })).filter(x => arsipMuat[x.kol] && x.ts > arsipMuat[x.kol].cek && sudahUbah.get(x.k) !== x.ts);
    if (l.length > 300) { unduhPenuh([...new Set(l.map(x => x.kol))]); return; }
    const gagal = new Set(), berubah = new Set();
    await Promise.all(l.map(async x => { try { const a = arsipMuat[x.kol], d = await bacaDoc(x.kol, x.id, true); if (!hidup() || arsipMuat[x.kol] !== a) return;
      if (d && !didengar(x.kol, d, a.sampai)) a.isi = { ...a.isi, [x.id]: d }; else { const o = { ...a.isi }; delete o[x.id]; a.isi = o; }
      sudahUbah.set(x.k, x.ts); berubah.add(x.kol); if (arsip[x.kol] !== a) return; // batas semester sedang berganti: tampilan memakai unduhan biasa
      S.lama[x.kol] = { ...(S.lama[x.kol] || {}) }; const n = { ...S.data[x.kol] }; if (d) n[x.id] = d; else delete n[x.id];
      if (a.isi[x.id]) S.lama[x.kol][x.id] = d; else delete S.lama[x.kol][x.id];
      S.data[x.kol] = n; tandaRingan(x.kol); } catch (e) { gagal.add(x.kol); } }));
    if (!hidup() || snap.metadata.fromCache) return;
    if (gagal.size && navigator.onLine !== false) unduhPenuh([...gagal]);
    // memakai jam server (bukan jam HP), dimundurkan sejam karena penanda bisa datang sedikit terlambat
    const sampai = Math.max(0, ...snap.docs.map(d => Number(d.data().ts) || 0)) - 3600e3; for (const c of Object.keys(arsipMuat)) if (!gagal.has(c) && (berubah.has(c) || sampai - arsipMuat[c].cek > 12 * 3600e3)) { if (sampai > arsipMuat[c].cek) arsipMuat[c].cek = sampai; simpanArsip(arsipMuat[c]); }
    if (berubah.size) emitNanti();
  };
  const dengarUbah = () => { const cek = Math.min(...Object.values(arsipMuat).map(a => a.cek)); if (!Number.isFinite(cek)) { pending.delete("ubahLama"); return; }
    const beres = () => { pending.delete("ubahLama"); if (pending.size === 0 && !S.ready) { S.ready = true; clearTimeout(timer); emit(); } };
    unUbah = db.collection("mk_ubahLama").where("ts", ">", cek).onSnapshot(snap => { if (!hidup() || snap.berubah === false) { if (!snap.metadata.fromCache) beres(); return; } const sv = !snap.metadata.fromCache; bacaUbah(snap).then(() => { if (sv && hidup()) beres(); }); },
      () => { if (!hidup()) return; unduhPenuh(Object.keys(arsipMuat)); beres(); });
    unsubs.push(unUbah); };
  // sesudah semuanya terbaca dari server: catatan yang sudah lewat sepekan dipindah ke simpanan HP (dari yang baru diunduh, tanpa membaca lagi)
  const rawat = async () => { if (!hidup() || S.antrean > 0 || navigator.onLine === false || !kolArsip.every(c => kolServer.has(c))) return;
    const perlu = kolArsip.filter(c => !arsip[c] || arsip[c].sampai <= ymdMundur(HARI_BARU * 2)); if (!perlu.length) return;
    let aktif = null; try { aktif = await bacaDoc("ubahLama", "_aktif", true); } catch (e) { return; }
    if (!aktif || Date.now() - aktif.ts > 30 * 864e5) return; // pemicu di server belum terbukti berjalan: jangan menyimpan
    const kini = Math.min(Date.now() - 3600e3, aktif.ts), T = ymdMundur(HARI_BARU, kini); // jam server: jam HP yang terlalu maju tidak boleh ikut menyimpan catatan yang masih baru
    for (const c of perlu) { if (!hidup()) return; const a = arsip[c]; if (a && a.sampai >= T) continue; const b = kolBatas[c] || "", isi = a ? { ...a.isi } : {};
      for (const [id, d] of Object.entries(S.data[c] || {})) { if (didengar(c, d, T) || (a ? !didengar(c, d, a.sampai) : b && !didengar(c, d, b))) continue; isi[id] = d; }
      // yang didengar tetap sejak tanggal semula; batas baru dipakai saat aplikasi dibuka berikutnya
      await simpanArsip({ kol: c, akun: akunKu, b, sampai: T, cek: a ? a.cek : kini - 3600e3, buat: a ? a.buat : Date.now(), isi }); } };
  pending.add("ubahLama");
  const mulaiArsip = l => { if (!hidup()) return; arsipMuat = l; kolArsip.forEach(c => pasang(c)); dengarUbah(); };
  bacaArsip(akunKu).then(mulaiArsip, () => mulaiArsip({}));
  const tRawat = setInterval(() => { if (!hidup()) { clearInterval(tRawat); return; } if (S.ready && kolArsip.every(c => kolServer.has(c))) { clearInterval(tRawat); setTimeout(rawat, self.__MQ_EMU ? 0 : 15000); } }, 2000);
}
// v5.93 Admin: sesi awal belum memuat sid sehingga daftar akun sempat ditolak; setelah sid tercatat, pasang pendengar semua akun
export function dengarAkunPenuh() {
  if (!S.cloud || S.mode !== "db" || !db || !S.sesi || S.sesi.jenis !== "staff") return;
  const u = db.collection("mk_akun").onSnapshot(snap => { if (snap.berubah === false) return; const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); S.data.akun = o; emit(); },
    err => console.warn("Daftar akun belum bisa dibaca:", err && (err.code || err.message)));
  if (typeof u === "function") unsubs.push(u);
}
// v5.91 dipanggil saat akun wali dikenali (masuk pertama kali): pasang kueri tersaring ananda untuk koleksi yang belum didengar
export function dengarWali(sid) {
  if (!S.cloud || S.mode !== "db" || !db || !sid || !S.sesi || S.sesi.jenis !== "wali" || waliAktif === sid) return;
  if (waliAktif) { dengar("wali"); return; } // ganti ananda (jarang): pasang ulang semuanya
  waliAktif = sid;
  // biodata ananda saja (aturan menolak membaca biodata santri lain)
  { const k = db.collection("mk_santriEdit").doc(sid); if (typeof k.onSnapshot === "function") { const u = k.onSnapshot(snap => { const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); S.data.santriEdit = o; S.santriKuSiap = sid; emit(); },
      err => { console.warn("Biodata ananda belum bisa dibaca:", err && (err.code || err.message)); }); if (typeof u === "function") unsubs.push(u); } }
  // setoran ananda ditunggu sebentar sebelum Beranda tampil: angka hafalan langsung benar, tidak mulai dari nol
  S.tungguSetoran = true; const sudahSetoran = () => { if (S.tungguSetoran) { S.tungguSetoran = false; emit(); } }; setTimeout(sudahSetoran, 6000);
  [...Object.keys(SARING_WALI), "dataAwal"].forEach(c => { const kol = db.collection("mk_" + c); if (typeof kol.where !== "function") return;
    const u = (DOK_WALI.includes(c) ? kol.doc(sid) : kueriWali(kol, c, sid)).onSnapshot(snap => { if (snap.berubah === false) return; const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); S.data[c] = o;
      terapAntrean(c); if (c === "setoran") sudahSetoran(); emitNanti(); },
      err => { if (c === "setoran") sudahSetoran(); console.warn("Catatan ananda belum bisa dibaca (" + c + "):", err && (err.code || err.message)); });
    if (typeof u === "function") unsubs.push(u); });
}
const tungguSiap = async (ms = 25000) => { for (let i = 0; i < ms / 250 && !S.ready; i++) await new Promise(r => setTimeout(r, 250)); };
const tungguDb = async (ms = 20000) => { for (let i = 0; i < ms / 250 && !(S.mode === "db" && db); i++) await new Promise(r => setTimeout(r, 250)); return S.mode === "db" && !!db; };
// Dipakai saat masuk: buat sesi di server (ditolak bila sandi/kode salah), lalu muat data pondok
export async function masukSesi(data) {
  if (!(await tungguDb())) throw Object.assign(new Error("Belum tersambung ke database pondok. Periksa internet lalu coba lagi."), { code: "offline" });
  if (tertundaBersih() && !(S.antrean > 0) && await sudahTerkirim()) await bersihkanSimpanan(); // v24.7 akun sebelumnya keluar saat luring
  await tulisSesi(data); tandaiBersih(false);
  S.sesi = data; S.perluMasuk = false; S.sesiHabis = false; dengar(data.jenis); emit();
  await tungguSiap();
}
// v9.45 masuk dengan Face ID / sidik jari: sesinya sudah ditulis server, tinggal dibaca lalu data dimuat
export const siapDb = () => tungguDb();
export async function pakaiSesiServer() {
  const s = await bacaSesi(); if (!s) throw new Error("sesi kosong"); tandaiBersih(false);
  S.sesi = s; S.perluMasuk = false; S.sesiHabis = false; dengar(s.jenis); emit(); await tungguSiap(); return s;
}
// sesudah sandi sendiri diganti: sesi diperbarui lalu data didengar ulang (pendengar lama sempat ditolak server)
export function dengarUlang() { if (S.cloud && S.sesi) { S.dengarUlang = false; dengar(S.sesi.jenis); } }
export async function perbaruiSesi(extra) { if (!S.cloud || !S.sesi) return; const d = { ...S.sesi, ...extra }; await tulisSesi(d); S.sesi = d; }
export const sebelumKeluar = new Set(); // dijalankan selagi sesi masih sah (mis. melepas notifikasi HP ini)
export async function keluarSesi() {
  if (!S.cloud) return;
  for (const f of sebelumKeluar) { try { await Promise.race([f(), new Promise(r => setTimeout(r, 4000))]); } catch (e) { } }
  const sisa = S.antrean > 0 || !(await sudahTerkirim()); berhentiDengar(); await hapusArsip(); await hapusSesi(); hapusKerangka();
  if (sisa) tundaBersih(); else if (!(await bersihkanSimpanan())) tandaiBersih(true);
  S.sesi = null; S.perluMasuk = true; S.sesiHabis = false; COLS.forEach(c => (S.data[c] = {})); try { pesanUnsub && pesanUnsub(); } catch (e) { } pesanUnsub = null; pesanUntuk = ""; S.data.dm = {}; S.ready = true; emit();
}
export const pakaiSesi = () => S.mode === "db" && !!S.cloud;

// v6.50 (laporan pengguna: aplikasi berat): hasil all() disimpan sementara per isi koleksi (objek koleksi diganti setiap ada
// perubahan, jadi simpanan otomatis basi). Dulu tiap panggilan menyalin ribuan setoran → Beranda/menu terasa berat.
const _all = new Map();
export function all(col) { const src = S.data[col] || {}; let c = _all.get(col); if (!c || c.src !== src) { c = { src, l: Object.entries(src).map(([id, v]) => ({ id, ...v })) }; _all.set(col, c); } return c.l.slice(); }
export function get(col, id) { const v = (S.data[col] || {})[id]; return v ? { id, ...v } : null; }

// v5.92 penolakan server yang datang setelah tombol simpan selesai (lihat tulisCepat di cloud.js)
try { window.addEventListener("mq-gagal-tulis", e => toast(e.detail === "permission-denied" ? "Ada data yang ditolak server (hak akses). Muat ulang aplikasi lalu coba lagi." : "Ada data yang gagal tersimpan ke server. Coba simpan lagi.", "err")); } catch (e) { }
// v9.8 Urungkan: isian harian yang baru disimpan/dihapus bisa dikembalikan dari pemberitahuan "tersimpan". Tulisan yang berurutan
// (mis. satu asrama) dianggap satu simpanan. Koleksi di luar daftar (akun, data master, log, penanda otomatis) tidak ikut.
const BISA_URUNG = new Set(["setoran", "absenHalaqah", "absenKelas", "motd", "mutabaah", "izin", "izinGuru", "bap", "nilaiMapel", "nilaiTahfidz", "raporCatatan", "tahsin", "kesehatan", "cekSehat", "prestasi", "rencana", "pengumuman", "kalender", "jadwal"]);
let _ur = null, _sedangUrung = false;
function catatUrung(col, id, baru) {
  if (_sedangUrung) return; const t = Date.now();
  if (!BISA_URUNG.has(col) || id === "setelan") return;
  if (!_ur || _ur.pakai || t - _ur.ts > 4000) _ur = { l: [] };
  _ur.ts = t; const ada = _ur.l.find(x => x.col === col && x.id === id); if (ada) ada.baru = baru; else _ur.l.push({ col, id, lama: (S.data[col] || {})[id] || null, baru });
}
export function ambilUrung() { const u = _ur; if (!u || u.pakai || Date.now() - u.ts > 6000 || u.l.length > 80) return null; u.pakai = true; return u; }
export async function urungkan(u) {
  let n = 0, lewat = 0; _sedangUrung = S.sedangUrung = true; // jejak.js mencatatnya sebagai "Diurungkan"
  try { for (const x of [...u.l].reverse()) {
    if (JSON.stringify((S.data[x.col] || {})[x.id] || null) !== JSON.stringify(x.baru)) { lewat++; continue; } // sudah diubah lagi sesudahnya: jangan ditimpa
    if (x.lama) await put(x.col, x.id, x.lama); else await del(x.col, x.id); n++;
  }
  } finally { _sedangUrung = S.sedangUrung = false; }
  toast(lewat ? "Sebagian sudah diubah lagi, jadi tidak dikembalikan." : "Dikembalikan seperti semula", lewat ? "err" : "info");
}
// opsi.gabung: hanya kolom di `obj` yang ditulis (digabung ke dokumen di server); nilai HAPUS membuang kolom.
// Dipakai bila beberapa orang mengisi bagian berbeda dari dokumen yang sama (absen per santri, nilai per kotak, izin).
export async function put(col, id, obj, opsi) {
  const gabung = !!(opsi && opsi.gabung), tambal = JSON.parse(JSON.stringify(obj)), sblm = (S.data[col] || {})[id]; delete tambal.id;
  const clean = gabung ? gabungDalam(sblm, tambal) : tambal; catatUrung(col, id, clean); tandaRingan(col);
  const catat = () => { try { if (S.jejak) S.jejak(sblm ? "ubah" : "tambah", col, id, sblm, clean); } catch (e) { console.error(e); } try { if (S.setelahUbah) S.setelahUbah(col, id, clean, sblm); } catch (e) { console.error(e); } return true; }; // v8.97 jejak perubahan otomatis (jejak.js)
  S.data[col] = { ...S.data[col], [id]: clean }; if (S.lama[col] && S.lama[col][id]) S.lama[col] = { ...S.lama[col], [id]: clean }; emit();
  if (S.mode !== "db" && ONLINE()) { antre(gabung ? { col, id, obj: tambal, gabung: true, ts: Date.now() } : { col, id, obj: clean, ts: Date.now() }); tandaRingan(col); emit(); if (!S._peringatan) { S._peringatan = true; toast("Belum tersambung ke database. Data disimpan sementara di HP dan dikirim otomatis saat tersambung.", "err"); } sambungUlang(); return catat(); }
  if (S.mode === "db" && db) {
    // db Claude (artefak) tidak mengenal merge: dokumen hasil gabungan di HP ditulis utuh
    const tulis = () => (gabung && S.cloud ? db.collection("mk_" + col).doc(id).set(tambal, { merge: true }) : db.collection("mk_" + col).doc(id).set(clean));
    try { await tulis(); }
    catch (e) {
      if (e && e.code === "unavailable") { try { await new Promise(r => setTimeout(r, 600 + Math.random() * 600)); await tulis(); return catat(); } catch (e2) { } }
      if (e && e.code === "quota_exceeded") toast("Penyimpanan demo penuh. Hapus data demo lewat menu Akun.", "err");
      else if (e && e.code === "invalid_argument") { S.readonly = true; toast("Akun Anda hanya bisa melihat, tidak bisa menyimpan.", "err"); }
      else toast("Gagal menyimpan ke server. Coba lagi.", "err");
      return false;
    }
  } else saveLocal();
  if (col === "kesehatan" && S.cloud) put("sakit", id, cerminSakit(clean)); // v19.8 cermin tanpa rincian
  return catat();
}
export async function del(col, id) {
  const sblm = (S.data[col] || {})[id]; try { if (S.jejak && sblm) S.jejak("hapus", col, id, sblm, null); } catch (e) { console.error(e); }
  try { if (S.setelahUbah && sblm) S.setelahUbah(col, id, null, sblm); } catch (e) { console.error(e); } // v19.9 rekap pimpinan
  catatUrung(col, id, null); tandaRingan(col);
  const o = { ...S.data[col] }; delete o[id]; S.data[col] = o; if (S.lama[col] && S.lama[col][id]) { const l = { ...S.lama[col] }; delete l[id]; S.lama[col] = l; } emit();
  if (S.mode !== "db" && ONLINE()) { antre({ col, id, hapus: true, ts: Date.now() }); tandaRingan(col); emit(); sambungUlang(); return true; }
  if (S.mode === "db" && db) { try { await db.collection("mk_" + col).doc(id).delete(); } catch (e) { toast("Gagal menghapus.", "err"); return false; } }
  else saveLocal();
  if (col === "kesehatan" && S.cloud && (S.data.sakit || {})[id]) del("sakit", id); // v19.8 cermin ikut terhapus
  return true;
}
export async function resetAll() {
  for (const c of COLS) {
    const ids = Object.keys(S.data[c] || {});
    for (const id of ids) {
      if (S.mode === "db" && db) { try { await db.collection("mk_" + c).doc(id).delete(); } catch (e) { } }
    }
    S.data[c] = {};
  }
  saveLocal(); emit();
}
export function uid(p = "r") { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
// Tulis/hapus satu dokumen langsung ke server tanpa ikut disimpan di data aplikasi (mis. alamat notifikasi HP)
export async function tulisLangsung(col, id, obj) { if (!(S.mode === "db" && db)) throw new Error("Notifikasi hanya bisa diaktifkan di versi online."); await db.collection("mk_" + col).doc(id).set(obj); }
// v6.5 baca satu dokumen sekali (mis. berkas PDF dokumen pondok) tanpa disimpan di data aplikasi
export function bacaSekali(col, id) {
  if (!(S.mode === "db" && db)) return Promise.resolve(get(col, id));
  return new Promise(res => { let lepas = null, selesai = false; const t = setTimeout(() => { if (!selesai) { selesai = true; lepas && lepas(); res(null); } }, 15000);
    lepas = dengarDoc(col, id, (d, e) => { if (selesai) return; selesai = true; clearTimeout(t); setTimeout(() => lepas && lepas(), 0); res(e ? null : d); }); });
}
export async function hapusLangsung(col, id) { if (S.mode === "db" && db) { try { await db.collection("mk_" + col).doc(id).delete(); } catch (e) { } } }
