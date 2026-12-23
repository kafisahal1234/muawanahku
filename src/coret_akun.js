// v9.21 Stabilo, coretan pena, tanda halaman, dan catatan di pembaca kitab IKUT AKUN (permintaan pengguna: "hilang kalau ganti HP").
// - Tetap ditulis ke HP dulu (langsung tampil, jalan tanpa sinyal), lalu dikirim ke mk_coretan/<pelaku>/kitab/<kitab> beberapa detik kemudian.
// - Kunci di HP memakai akhiran akun ("mq:mk-stb:riyadh@<pelaku>") supaya dua akun di satu HP tidak tercampur; tamu tanpa akhiran.
//   Coretan lama (tanpa akhiran) menjadi milik akun pertama yang membuka kitabnya.
// - Dua HP digabung per halaman (coret_gabung.js). Aturan database yang belum memuat mk_coretan menolak → coretan tetap di HP saja.
import { S } from "./store.js";
import { transaksiDoc } from "./cloud.js";
import { LS, pelakuSaya } from "./maktabah_coret.js";
import { BIDANG, gabung, samaIsi, sidikSemua, tahapKitab, geserKunci } from "./coret_gabung.js";

const JEDA = 4000, SEGAR = 5 * 60e3, MAKS = 900000; // kirim 4 detik setelah coretan terakhir; dibaca ulang paling cepat tiap 5 menit; batas satu dokumen database 1 MB
const akhiran = p => (p ? "@" + p : "");
export const kunciCoret = (f, k, p = pelakuSaya()) => "mq:mk-" + f + ":" + k + akhiran(p);
const kunciTunggu = p => "mq:mk-tunggu" + akhiran(p);

let GESER = [];
// dipanggil sekali saat aplikasi dimuat: semua coretan yang ada di HP ini (akun mana pun) disesuaikan dengan nomor halaman terbaru
export function pasangGeser(daftar) {
  GESER = daftar; const g = LS.baca("mq:mk-geser", {}), perlu = [...new Set(daftar.map(x => x[0]))].filter(k => (g[k] || 0) < tahapKitab(daftar, k));
  if (!perlu.length) return;
  let semua = []; try { semua = Object.keys(localStorage); } catch (e) { }
  perlu.forEach(k => {
    const sejak = g[k] || 0, pindah = o => geserKunci(daftar, k, sejak, o);
    semua.forEach(kk => { const m = kk.match(/^mq:mk-(stb|pena|tanda|catat|dasar|lapor):([^@]+)(@.*)?$/); if (!m || m[2] !== k) return; const o = LS.baca(kk, null); if (!o) return;
      if (m[1] === "lapor") { if (Array.isArray(o)) LS.tulis(kk, o.map(r => ({ ...r, i: +Object.keys(pindah({ [r.i]: 1 }))[0] }))); }
      else if (m[1] === "dasar") LS.tulis(kk, Object.fromEntries(Object.keys(o).map(f => [f, pindah(o[f])])));
      else if (!Array.isArray(o)) LS.tulis(kk, pindah(o)); });
    g[k] = tahapKitab(daftar, k);
  });
  LS.tulis("mq:mk-geser", g);
}

// coretan yang dibuat sebelum ikut akun → milik akun yang sedang masuk (hanya bila akun ini belum punya)
export function siapkanCoret(k) {
  const p = pelakuSaya(); if (!p) return;
  let ada = false;
  try { [...BIDANG, "stabilo"].forEach(f => { const lama = "mq:mk-" + f + ":" + k, v = localStorage.getItem(lama); if (v == null || localStorage.getItem(lama + akhiran(p)) != null) return;
    localStorage.setItem(lama + akhiran(p), v); localStorage.removeItem(lama); if (v !== "{}") ada = true; }); } catch (e) { }
  if (ada) tandaiTunggu(p, k, true);
}
function tandaiTunggu(p, k, ya) { const o = LS.baca(kunciTunggu(p), {}); if (!!o[k] === ya) return; if (ya) o[k] = 1; else delete o[k]; LS.tulis(kunciTunggu(p), o); }

// ---------- pengiriman ----------
const keadaan = {}, pendengar = new Set(); // keadaan["<kitab>@<pelaku>"] = {t: terakhir sama, jalan, ulang, jam}
let ditolak = "";
const kabari = (k, isiBerubah) => pendengar.forEach(f => f(k, isiBerubah));
export function pantauCoret(f) { pendengar.add(f); return () => pendengar.delete(f); }
const ke = (k, p) => keadaan[k + "@" + p] || (keadaan[k + "@" + p] = { t: 0 });
const bisa = p => !!(p && S.cloud && S.sesi && ditolak !== p);
const urai = t => { try { return JSON.parse(t) || {}; } catch (e) { return {}; } };
const bacaHP = (k, p) => Object.fromEntries(BIDANG.map(f => [f, LS.baca(kunciCoret(f, k, p), {})]));

async function kirim(k, p) {
  const x = ke(k, p), v = tahapKitab(GESER, k), kd = kunciCoret("dasar", k, p);
  let hasil = null, awal = null, lewat = false, penaPenuh = false;
  await transaksiDoc("coretan", p + "/kitab/" + k, d => {
    hasil = null; lewat = penaPenuh = false;
    if (d && (d.v || 0) > v) { lewat = true; return null; } // ditulis aplikasi versi lebih baru (nomor halaman berbeda): tunggu HP ini diperbarui
    const akun = Object.fromEntries(BIDANG.map(f => [f, d ? geserKunci(GESER, k, d.v || 0, urai(d[f])) : {}]));
    awal = bacaHP(k, p); hasil = gabung(awal, LS.baca(kd, null), akun);
    if (samaIsi(hasil, akun) && (!d || (d.v || 0) === v)) return null;
    const kemas = pena => { const o = { v, ts: Date.now() }; BIDANG.forEach(f => { o[f] = JSON.stringify(f === "pena" ? pena : hasil[f]); }); return o; };
    let o = kemas(hasil.pena);
    if (new Blob(BIDANG.map(f => o[f])).size > MAKS) { penaPenuh = true; if (samaIsi({ ...hasil, pena: akun.pena }, akun)) return null; o = kemas(akun.pena); }
    return o;
  });
  if (lewat) return false;
  // selama menunggu server pengguna bisa saja mencoret lagi → isi di HP digabung sekali lagi dengan hasil yang sudah terkirim
  const kini = bacaHP(k, p), akhir = samaIsi(kini, awal) ? hasil : gabung(kini, sidikSemua(awal), hasil), berubah = !samaIsi(akhir, kini);
  if (berubah) BIDANG.forEach(f => LS.tulis(kunciCoret(f, k, p), akhir[f]));
  const dasar = sidikSemua(hasil); if (penaPenuh) dasar.pena = (LS.baca(kd, null) || {}).pena || {};
  LS.tulis(kd, dasar); x.pena = penaPenuh; x.t = Date.now();
  const belum = !samaIsi(akhir, hasil); tandaiTunggu(p, k, belum); if (belum) x.ulang = true;
  kabari(k, berubah); return true;
}
async function sinkron(k, p) {
  const x = ke(k, p); clearTimeout(x.jam); x.jam = 0;
  if (!bisa(p) || navigator.onLine === false) return;
  if (x.jalan) { x.ulang = true; return x.jalan; }
  x.jalan = kirim(k, p).catch(e => { if (e && e.code === "permission-denied") ditolak = p; }).then(() => { x.jalan = null; kabari(k, false); if (x.ulang) { x.ulang = false; x.jam = setTimeout(() => sinkron(k, p), JEDA); } });
  return x.jalan;
}
// dipanggil setiap kali stabilo, pena, tanda, atau catatan berubah
export function coretBerubah(k) { const p = pelakuSaya(); if (!p) return; tandaiTunggu(p, k, true); const x = ke(k, p); clearTimeout(x.jam); x.jam = setTimeout(() => sinkron(k, p), JEDA); }
// saat kitab dibuka: ambil coretan dari HP lain (hemat kuota: tidak diulang dalam 5 menit)
export function bukaCoret(k) { const p = pelakuSaya(), x = ke(k, p); if (LS.baca(kunciTunggu(p), {})[k] || Date.now() - x.t > SEGAR) sinkron(k, p); }
// saat kitab ditutup / aplikasi disembunyikan: jangan menunggu jeda
export function tutupCoret(k) { const p = pelakuSaya(); if (p && ke(k, p).jam) sinkron(k, p); }
// yang belum sempat terkirim (tanpa sinyal, aplikasi tertutup) menyusul saat aplikasi dibuka / sinyal kembali
export async function susulkanCoret() { const p = pelakuSaya(); if (!bisa(p)) return; for (const k of Object.keys(LS.baca(kunciTunggu(p), {}))) if (p === pelakuSaya()) await sinkron(k, p); }
if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("online", () => setTimeout(susulkanCoret, 3000));

// v9.23 mode belajar: di HP baru, target dan kemajuan belajar semua kitab diambil sekali tanpa menunggu kitabnya dibuka
export async function tarikCoret(l) {
  const p = pelakuSaya(), kk = "mq:mk-tarik" + akhiran(p); if (!bisa(p) || LS.baca(kk, 0)) return; let lengkap = true;
  for (const k of l) { if (p !== pelakuSaya() || !bisa(p)) return; siapkanCoret(k); await sinkron(k, p); if (!ke(k, p).t) lengkap = false; }
  if (lengkap) LS.tulis(kk, 1);
}

// satu kalimat jujur tentang tempat penyimpanan
export function ketCoret(k) {
  const p = pelakuSaya(); if (!p) return "Tersimpan di perangkat ini saja. Masuk dengan akun pondok supaya tetap ada saat ganti HP.";
  const x = ke(k, p); if (!S.cloud || ditolak === p) return "Tersimpan di perangkat ini.";
  if (x.pena) return "Coretan pena di kitab ini sudah terlalu banyak untuk akun, jadi hanya tersimpan di perangkat ini. Stabilo, tanda, dan catatan tetap ikut akun Anda.";
  return x.t && !LS.baca(kunciTunggu(p), {})[k] ? "Coretan, catatan, dan kemajuan belajar tersimpan di akun Anda, jadi tetap ada saat ganti HP." : "Tersimpan di perangkat ini, dan dikirim ke akun Anda saat ada sinyal.";
}
