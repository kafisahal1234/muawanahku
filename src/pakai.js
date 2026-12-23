// v9.32 Catatan pemakaian aplikasi (permintaan pengguna: siapa dan berapa yang aktif, saat ini dan per jangka waktu).
//   mk_hadir/<uid HP>            = { pelaku, jenis staff|wali|tamu, on, sejak, ts, versi }: "sedang membuka aplikasi", diperbarui tiap 5 menit.
//   mk_pakai/<pelaku>_<yyyy-mm>  = { pelaku, jenis, bln, ts, h: {<tgl>: {d detik, b kali dibuka}}, mn: {<menu>: kali}, tanya, ai: {<model>: {n, i, o}} }
// Angka ditambahkan (increment), jadi beberapa HP satu akun terjumlah. Tamu = "t_<uid HP>". Hanya Admin yang membaca (src/pantauan_aplikasi.js).
// Dihitung hanya selama layar terlihat dan dipakai: 5 menit tanpa sentuhan = tidak aktif.
import { nav } from "./ui.js";
import { S } from "./store.js";
import { kini, ymdWib } from "./waktu.js";
import { VERSI } from "./s_system.js";
import { BANTUAN_LAYAR } from "./bantuan_layar.js";
import { tulisDoc, tambahDoc, uidPerangkat } from "./cloud.js";

export const LK_HADIR = "mq:hadir-lokal", LK_PAKAI = "mq:pakai-lokal", DENYUT = 5 * 60e3, BASI = 7 * 60e3;
const ANTRE = "mq:pakai-antre", TIK = 20e3, DIAM = 5 * 60e3, KIRIM = 15 * 60e3, BUKA_LAGI = 30 * 60e3;
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
// akun yang sedang memakai HP ini; null = belum bisa dicatat (layar masuk, belum tersambung)
function siapa() {
  const u = nav.user, uid = S.cloud ? uidPerangkat() : "lokal"; if (!u || !uid) return null;
  return u.kind === "tamu" ? { pelaku: "t_" + uid, jenis: "tamu", uid } : { pelaku: u.kind === "wali" ? "w_" + u.id : u.id, jenis: u.kind === "wali" ? "wali" : "staff", uid };
}
let tikAkhir = 0, sentuh = 0, terlihatAkhir = 0, hadirTs = 0, sejak = 0, kirimTs = 0, on = false, akun = "", ditolak = false;
const tolak = e => { if (e && e.code === "permission-denied") ditolak = true; }; // aturan database terbaru belum dipasang: berhenti sampai aplikasi dibuka lagi

// tambahkan angka ke antrean di HP; dikirim berkala supaya hemat tulisan
function catat(isi) {
  const s = siapa(); if (!s) return; const bln = ymdWib().slice(0, 7), id = s.pelaku + "_" + bln, l = baca(ANTRE, {}), o = l[id] || (l[id] = { pelaku: s.pelaku, jenis: s.jenis, bln, isi: {} });
  o.isi = jumlah(o.isi, isi); simpan(ANTRE, l);
}
export function jumlah(a, b) { const r = { ...a }; Object.entries(b).forEach(([k, v]) => { r[k] = typeof v === "number" ? (r[k] || 0) + v : jumlah(r[k] || {}, v); }); return r; }
export function kirimPakai() {
  const s = siapa(); if (!s || ditolak) return; const l = baca(ANTRE, {}), bln = ymdWib().slice(0, 7); let ubah = false;
  Object.entries(l).forEach(([id, o]) => {
    if (o.pelaku !== s.pelaku) { if (o.bln < bln) { delete l[id]; ubah = true; } return; } // milik akun lain di HP ini: menunggu akun itu dibuka lagi
    delete l[id]; ubah = true; const tetap = { pelaku: o.pelaku, jenis: o.jenis, bln: o.bln, ts: kini() };
    if (S.cloud) tambahDoc("pakai", id, tetap, o.isi).catch(tolak); // tanpa sinyal: Firestore menyimpannya di HP dan mengirim sendiri
    else { const d = baca(LK_PAKAI, {}); d[id] = { ...jumlah(d[id] ? { h: d[id].h || {}, mn: d[id].mn || {}, ai: d[id].ai || {}, tanya: d[id].tanya || 0 } : {}, o.isi), ...tetap }; simpan(LK_PAKAI, d); }
  });
  if (ubah) simpan(ANTRE, l); kirimTs = Date.now();
}
function tulisHadir(nyala) {
  const s = siapa(); if (!s || ditolak) return; const t = kini();
  if (nyala && !on) sejak = t; on = nyala; hadirTs = Date.now();
  const d = { pelaku: s.jenis === "tamu" ? "" : s.pelaku, jenis: s.jenis, on: nyala, sejak, ts: t, versi: VERSI };
  if (S.cloud) tulisDoc("hadir", s.uid, d).catch(tolak); else simpan(LK_HADIR, [{ id: s.uid, ...d }]);
}
// berpindah aplikasi sebentar-sebentar tidak ikut mengirim tiap kali: sisanya tetap di HP dan dikirim berikutnya
function berhenti() { terlihatAkhir = Date.now(); if (on) tulisHadir(false); tikAkhir = 0; if (Date.now() - kirimTs > 3 * 60e3) kirimPakai(); }
function tik() {
  const t = Date.now(), s = siapa(); if (document.hidden || !s) { tikAkhir = 0; return; }
  if (s.pelaku !== akun) { akun = s.pelaku; on = false; terlihatAkhir = 0; tikAkhir = 0; }
  if (t - sentuh > DIAM) { if (tikAkhir) berhenti(); return; }
  if (!tikAkhir) { if (t - terlihatAkhir > BUKA_LAGI || !terlihatAkhir) catat({ h: { [ymdWib().slice(8)]: { b: 1 } } }); }
  else catat({ h: { [ymdWib().slice(8)]: { d: Math.min(90, Math.round((t - tikAkhir) / 1000)) } } });
  tikAkhir = t; terlihatAkhir = t;
  if (!on || t - hadirTs >= DENYUT) tulisHadir(true);
  if (!kirimTs || t - kirimTs >= KIRIM) kirimPakai();
}
const catatMenu = l => { if (BANTUAN_LAYAR[l]) catat({ mn: { [l]: 1 } }); };
export const catatTanya = () => catat({ tanya: 1 });
// pemakaian AI dari jawaban Gemini: i = kata masuk, o = kata keluar (termasuk berpikir), dalam satuan token
export function catatAI(model, u) {
  try { if (!u) return; const i = (u.promptTokenCount || 0) + (u.toolUsePromptTokenCount || 0), o = Math.max(0, (u.totalTokenCount || 0) - i) || (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
    if (i || o) catat({ ai: { [model]: { n: 1, i, o } } }); } catch (e) { }
}
// dipanggil sebelum keluar akun, selagi sesinya masih berlaku
export function tutupPakai() { kirimPakai(); if (on) tulisHadir(false); akun = ""; }
let pasang = false;
export function pasangPakai() {
  if (pasang) return; pasang = true; sentuh = Date.now();
  ["pointerdown", "keydown", "scroll", "touchmove"].forEach(e => window.addEventListener(e, () => { sentuh = Date.now(); }, { passive: true, capture: true }));
  document.addEventListener("visibilitychange", () => { if (document.hidden) berhenti(); else { sentuh = Date.now(); setTimeout(tik, 800); } });
  window.addEventListener("pagehide", berhenti);
  const go = nav.go, tab = nav.setTab;
  nav.go = (...a) => { catatMenu(a[0]); return go.apply(nav, a); };
  nav.setTab = (...a) => { catatMenu(a[0]); return tab.apply(nav, a); };
  setTimeout(tik, 5000); setInterval(tik, TIK);
}
