// v19.9 Rekap untuk Mudir & Yayasan (permintaan pengguna 25 Des 2026: "Yayasan dan Mudir hanya menerima rekapan. Yang punya data detail ada di Wadir2").
// mk_rekapPimpinan/<pondok>_<YYYY-MM> berisi ANGKA saja, tanpa nama santri:
//   bap: { hari: { "YYYY-MM-DD": [ringan, sedang, berat, poin] }, asrama: { <aid>: [jumlah, poin] }, santri: jumlah santri ber-BAP }
//   akhir: { spDekat, p50 } = santri yang poinnya (BAP + MOTD) ≤ 10 dari batas surat peringatan berikutnya / ≥ 50 pada akhir bulan itu
//   sehat: { total, dicek, merah, kuning, tanda: { kode: n }, kat: { kode: n }, asrama: { <aid>: [dicek, total] } }
// Ditulis otomatis oleh akun yang memegang rincian (Admin, Wadir Kesantrian, wali asrama, Petugas Kesehatan) setiap kali BAP atau cek
// kesehatan berubah, dan dilengkapi sekali saat data dari server masuk. Mudir/Yayasan hanya membaca dokumen ini.
import { S, all, get, put, PERAN_KOL } from "./store.js";
import * as L from "./logic.js";
import * as SD from "./sehat_data.js";
import { AMBANG } from "./surat.js";

export const KOL_REKAP = "rekapPimpinan";
const peran = () => { try { return (typeof S.peranStaf === "function" && S.peranStaf()) || []; } catch (e) { return []; } };
const bisa = kol => peran().some(r => (PERAN_KOL[kol] || []).includes(r));
// akun ini memuat rincian BAP / cek kesehatan (sama dengan firestore.rules)
// v21.3 Admin tetap memuat datanya (menyusun rekap & arsip tahunan di latar) tetapi bukan pemegang rincian: layarnya mengikuti peran lain
const pegang = kol => peran().some(r => r !== "admin" && (PERAN_KOL[kol] || []).includes(r));
export const aksesBap = () => pegang("bap");
export const aksesSehat = () => pegang("cekSehat");
// penulis rekap = peran yang boleh MENULIS keduanya di rules (Admin, Wadir Kesantrian, wali asrama, Petugas Kesehatan)
const PENULIS = ["admin", "wadir_kesantrian", "musyrif", "petugas_kesehatan"];
const bolehTulis = () => peran().some(r => PENULIS.includes(r));

export const idRekap = (p, b) => `${p}_${b}`;
export const rekapOf = (p, b) => get(KOL_REKAP, idRekap(p, b)) || null;
const akhirBulan = b => { const [y, m] = b.split("-").map(Number); return `${b}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`; };
const bulanGeser = (b, n) => { const [y, m] = b.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const PONDOK = () => [...new Set(L.santriList().map(s => L.pondokOfSantri(s)).filter(Boolean))];

function ambangBerikut(poin) { const a = AMBANG.filter(([n]) => n > poin).sort((x, y) => x[0] - y[0])[0]; return a ? a[0] : null; }
function poinSampai(sid, t) { return all("bap").filter(b => b.santri === sid && (!b.tanggal || b.tanggal <= t)).reduce((n, b) => n + (b.poin || 0), 0) + L.motdCatatan(sid).filter(x => x.tanggal <= t).reduce((n, x) => n + x.poin, 0); }

// susun isi rekap satu pondok satu bulan dari data rinci yang dimuat akun ini
export function susunRekap(p, b) {
  const ss = L.santriList().filter(s => L.pondokOfSantri(s) === p), ids = new Set(ss.map(s => s.id)), asr = new Map(ss.map(s => [s.id, s.asrama || "-"]));
  const out = { pondok: p, bulan: b };
  if (bisa("bap")) {
    const hari = {}, asrama = {}, santri = new Set();
    all("bap").filter(x => ids.has(x.santri) && (x.tanggal || "").startsWith(b)).forEach(x => {
      const t = String(x.tingkat || "Sedang").toLowerCase(), i = t === "ringan" ? 0 : t === "berat" ? 2 : 1, h = hari[x.tanggal] || (hari[x.tanggal] = [0, 0, 0, 0]);
      h[i]++; h[3] += x.poin || 0; const a = asrama[asr.get(x.santri)] || (asrama[asr.get(x.santri)] = [0, 0]); a[0]++; a[1] += x.poin || 0; santri.add(x.santri);
    });
    out.bap = { hari, asrama, santri: santri.size };
    const t = [akhirBulan(b), L.today()].sort()[0]; let spDekat = 0, p50 = 0;
    if (b <= L.today().slice(0, 7)) ss.forEach(s => { const po = poinSampai(s.id, t), ab = po > 0 ? ambangBerikut(po) : null; if (ab && ab - po <= 10) spDekat++; if (po >= 50) p50++; });
    out.akhir = { spDekat, p50 };
  }
  if (bisa("cekSehat")) {
    const rk = SD.rekapBulan(ss, b), tanda = {}, kat = {}, asrama = {};
    Object.entries(rk.perTanda).forEach(([k, l]) => { if (l.length) tanda[k] = l.length; });
    Object.entries(rk.kategori).forEach(([k, n]) => { if (n) kat[k] = n; });
    rk.baris.forEach(x => { const a = asrama[x.s.asrama || "-"] || (asrama[x.s.asrama || "-"] = [0, 0]); a[1]++; if (x.r) a[0]++; });
    out.sehat = { total: rk.total, dicek: rk.dicek.length, merah: rk.ditandai.filter(x => x.nada === "merah").length, kuning: rk.ditandai.filter(x => x.nada === "kuning").length, tanda, kat, asrama };
  }
  return out;
}
const isiSama = (a, r) => !!r && ["bap", "akhir", "sehat"].every(k => a[k] === undefined || JSON.stringify(a[k]) === JSON.stringify(r[k]));
// tulis bila berbeda (gabung: bagian yang tidak dipegang akun ini tidak ikut terhapus)
async function tulis(p, b) {
  const isi = susunRekap(p, b); if (!isi.bap && !isi.sehat) return false;
  if (isiSama(isi, rekapOf(p, b))) return false;
  await put(KOL_REKAP, idRekap(p, b), { ...isi, ts: Date.now() }, { gabung: true }); return true;
}

// antrean pembaruan (bulan yang berubah + bulan sesudahnya sampai bulan ini, karena poin akhir bulan ikut bergeser)
const antre = new Set(); let tm = null;
function jadwal(p, b) {
  if (!p || !/^\d{4}-\d{2}$/.test(b || "")) return;
  const kini = L.today().slice(0, 7); for (let x = b, n = 0; x <= kini && n < 24; x = bulanGeser(x, 1), n++) antre.add(idRekap(p, x));
  clearTimeout(tm); tm = setTimeout(jalan, 1500);
}
async function jalan() { const l = [...antre]; antre.clear(); for (const k of l.slice(0, 30)) { const [p, b] = k.split("_"); try { await tulis(p, b); } catch (e) { console.error(e); } } }

// dipanggil store.js sesudah put/del (S.setelahUbah)
function setelahUbah(col, id, baru, lama) {
  if (!bolehTulis() || (col !== "bap" && col !== "cekSehat")) return;
  [baru, lama].filter(Boolean).forEach(r => { const s = L.santriById(r.santri); if (!s) return; jadwal(L.pondokOfSantri(s), col === "bap" ? (r.tanggal || "").slice(0, 7) : r.bulan || (id.split("_")[1] || "")); });
}
// dilengkapi sekali per sesi sesudah BAP / cek kesehatan dari server masuk: semua bulan yang punya data, plus bulan ini
let sudah = {};
function lengkapi(col) {
  if (!bolehTulis() || sudah[col]) return; sudah[col] = true;
  const bln = new Set([L.today().slice(0, 7)]); all(col).forEach(r => { const m = col === "bap" ? (r.tanggal || "").slice(0, 7) : r.bulan; if (m) bln.add(m); });
  PONDOK().forEach(p => [...bln].sort().forEach(b => antre.add(idRekap(p, b)))); clearTimeout(tm); tm = setTimeout(jalan, 5000);
}
S.setelahUbah = setelahUbah; S.setelahServer = c => { if (c === "bap" || c === "cekSehat") lengkapi(c); };

// ---------- dibaca Mudir / Yayasan ----------
// jumlah BAP dalam rentang {dari, sampai} untuk daftar pondok (kosong = semua): { ringan, sedang, berat, poin, n }
export function bapRentang(pd, rg) {
  const o = { ringan: 0, sedang: 0, berat: 0, poin: 0, n: 0 }; if (!rg || !rg.dari || rg.dari > rg.sampai) return o;
  const daftar = pd && pd.length ? pd : PONDOK();
  for (let b = rg.dari.slice(0, 7), n = 0; b <= rg.sampai.slice(0, 7) && n < 36; b = bulanGeser(b, 1), n++) daftar.forEach(p => {
    const r = rekapOf(p, b); if (!r || !r.bap) return;
    Object.entries(r.bap.hari || {}).forEach(([t, h]) => { if (t < rg.dari || t > rg.sampai) return; o.ringan += h[0]; o.sedang += h[1]; o.berat += h[2]; o.poin += h[3]; });
  });
  o.n = o.ringan + o.sedang + o.berat; return o;
}
// poin akhir bulan terakhir yang punya rekap di rentang
export function akhirRentang(pd, rg) {
  const daftar = pd && pd.length ? pd : PONDOK(), o = { spDekat: 0, p50: 0, ada: false };
  daftar.forEach(p => { for (let b = (rg.sampai || L.today()).slice(0, 7), n = 0; n < 3; b = bulanGeser(b, -1), n++) { const r = rekapOf(p, b); if (r && r.akhir) { o.spDekat += r.akhir.spDekat || 0; o.p50 += r.akhir.p50 || 0; o.ada = true; break; } } });
  return o;
}
export const sehatBulan = (pd, b) => { const daftar = pd && pd.length ? pd : PONDOK(), o = { total: 0, dicek: 0, merah: 0, kuning: 0, tanda: {}, kat: {}, ada: false };
  daftar.forEach(p => { const r = rekapOf(p, b); if (!r || !r.sehat) return; o.ada = true; ["total", "dicek", "merah", "kuning"].forEach(k => (o[k] += r.sehat[k] || 0));
    ["tanda", "kat"].forEach(k => Object.entries(r.sehat[k] || {}).forEach(([x, n]) => (o[k][x] = (o[k][x] || 0) + n))); });
  return o; };
