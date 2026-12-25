// v19.8 Cek kesehatan bulanan santri: hitungan (tanpa tampilan) — IMT, kategori IMT menurut umur, tanda penyaringan, lingkup akun.
// mk_cekSehat/<santri>_<YYYY-MM> {santri, bulan, tanggal, asrama, pondok, bb (kg), tb (cm), tdSis, tdDia (mmHg), gds (mg/dL),
//   gdsJenis "sewaktu"|"puasa", keluhan [kode], keluhanLain (≤120), catatan (≤200, hanya staf), tanda [kode], oleh, ts, diubah?}
// `tanda` disimpan saat menyimpan, tetapi tampilan selalu menghitung ulang dari angka (tandaCek) agar tetap benar bila bulan lalu diubah.
// Tanda = hasil penyaringan sederhana, BUKAN diagnosis.
import { get } from "./store.js";
import * as L from "./logic.js";
import { LMS, TERVERIFIKASI } from "./imt_who.js";

export const KOL = "cekSehat";
// peran yang boleh membuka cek kesehatan (sama dengan pendengar mk_cekSehat di store.js; Admin penuh termasuk admin)
export const PERAN_SEHAT = ["admin", "wadir_kesantrian", "musyrif", "petugas_kesehatan"]; // v19.9 Mudir & Yayasan: rekap saja (rekap_pimpinan.js)
export const KELUHAN = [["pusing", "Pusing"], ["perut", "Sakit perut/maag"], ["batuk", "Batuk lebih dari 2 pekan"], ["sesak", "Sesak napas"], ["tidur", "Sulit tidur"], ["lelah", "Mudah lelah"], ["lain", "Lainnya"]];
export const namaKeluhan = k => (KELUHAN.find(x => x[0] === k) || [k, k])[1];
// [teks pendek, teks lengkap, nada]
export const TANDA = {
  bbTurun: ["Berat turun", "Berat badan turun dibanding bulan lalu", "merah"],
  imtSangatKurus: ["Sangat kurus", "IMT sangat kurus untuk umurnya", "merah"],
  imtKurus: ["Kurus", "IMT kurus untuk umurnya", "kuning"],
  imtGemuk: ["Gemuk", "IMT gemuk untuk umurnya (berisiko lebih)", "kuning"],
  imtObesitas: ["Obesitas", "IMT obesitas untuk umurnya", "merah"],
  tdSangatTinggi: ["Tensi tinggi", "Tekanan darah tinggi, segera periksa ke tenaga kesehatan", "merah"],
  tdTinggi: ["Tensi agak tinggi", "Tekanan darah agak tinggi, perlu dicek ulang", "kuning"],
  tdRendah: ["Tensi rendah", "Tekanan darah rendah, perlu dicek ulang", "kuning"],
  gdsTinggi: ["Gula tinggi", "Gula darah tinggi, segera periksa ke tenaga kesehatan", "merah"],
  gdsAgakTinggi: ["Gula agak tinggi", "Gula darah puasa agak tinggi, perlu dicek ulang", "kuning"],
  gdsRendah: ["Gula rendah", "Gula darah rendah, segera periksa ke tenaga kesehatan", "merah"],
  keluhanUlang: ["Keluhan berulang", "Keluhan yang sama 2 bulan berturut-turut", "kuning"],
};
export const URUT_TANDA = Object.keys(TANDA);
export const CATATAN_TANDA = "Tanda ini hasil penyaringan sederhana, bukan diagnosis. Keputusan tetap pada tenaga kesehatan.";

// ---------- bulan ----------
const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const bulanIni = () => L.today().slice(0, 7);
export function bulanGeser(b, n) { let [y, m] = b.split("-").map(Number); m += n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${String(m).padStart(2, "0")}`; }
export const akhirBulan = b => { const [y, m] = b.split("-").map(Number); return `${b}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`; };
export const labelBulan = b => { const [y, m] = b.split("-").map(Number); return `${BLN[m - 1]} ${y}`; };
export const idCek = (sid, b) => `${sid}_${b}`;
export const cekOf = (sid, b) => get(KOL, idCek(sid, b));
export const cekLalu = r => (r ? cekOf(r.santri, bulanGeser(r.bulan, -1)) : null);

// ---------- angka ----------
export const angka = v => { if (v == null || v === "") return null; const n = Number(String(v).trim().replace(",", ".")); return Number.isFinite(n) ? n : null; };
export const imtDari = (bb, tb) => (bb > 0 && tb > 0 ? bb / Math.pow(tb / 100, 2) : null);
export const imtCek = r => (r ? imtDari(angka(r.bb), angka(r.tb)) : null);
export const fmt1 = v => (v == null ? "—" : (Math.round(v * 10) / 10).toFixed(1).replace(".", ","));
export const fmtAngka = v => (v == null ? "—" : String(Math.round(v * 10) / 10).replace(".", ","));
export const teksTensi = r => (r && angka(r.tdSis) != null && angka(r.tdDia) != null ? `${angka(r.tdSis)}/${angka(r.tdDia)}` : "—");
export const teksGula = r => (r && angka(r.gds) != null ? `${fmtAngka(angka(r.gds))} mg/dL (${r.gdsJenis === "puasa" ? "puasa" : "sewaktu"})` : "—");

// ---------- IMT menurut umur (WHO 2007, z-skor LMS) ----------
// Pondok putra: santri yang jenis kelaminnya belum diisi dihitung sebagai laki-laki.
export const JK_BAWAAN = "L";
export function jkSantri(s) {
  const t = String((s && s.jk) || "").trim().toLowerCase();
  if (/^(perempuan|putri|wanita|akhwat|pr?$|p\b)/.test(t)) return "P";
  if (/^(laki|lk$|l$|l\b|putra|pria|ikhwan)/.test(t)) return "L";
  return JK_BAWAAN;
}
export const umurBulan = (lahir, tgl) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lahir || "") || !/^\d{4}-\d{2}-\d{2}$/.test(tgl || "")) return null;
  const hari = Math.round((L.parseYmd(tgl) - L.parseYmd(lahir)) / 864e5);
  return hari < 0 ? null : hari / 30.4375;
};
export const tabelSiap = () => !!TERVERIFIKASI && !!(LMS.L && LMS.L.length) && !!(LMS.P && LMS.P.length);
export function lmsPada(jk, bln, T = LMS) {
  const t = T[jk] || []; if (!t.length || bln == null || bln < t[0][0] || bln > t[t.length - 1][0]) return null;
  let i = 0; while (i < t.length - 1 && t[i + 1][0] <= bln) i++;
  const a = t[i], b = t[i + 1]; if (!b || a[0] === bln) return { L: a[1], M: a[2], S: a[3] };
  const f = (bln - a[0]) / (b[0] - a[0]), g = k => a[k] + (b[k] - a[k]) * f;
  return { L: g(1), M: g(2), S: g(3) };
}
export const zLms = (x, p) => (Math.abs(p.L) < 1e-9 ? Math.log(x / p.M) / p.S : (Math.pow(x / p.M, p.L) - 1) / (p.L * p.S));
export const KATEGORI_IMT = { sangatKurus: ["Sangat kurus", "merah"], kurus: ["Kurus", "kuning"], normal: ["Normal", "hijau"], gemuk: ["Gemuk (berisiko lebih)", "kuning"], obesitas: ["Obesitas", "merah"] };
export const URUT_KATEGORI = ["sangatKurus", "kurus", "normal", "gemuk", "obesitas"];
export const kodeKategori = z => (z < -3 ? "sangatKurus" : z < -2 ? "kurus" : z > 2 ? "obesitas" : z > 1 ? "gemuk" : "normal");
// { kode, z, label, nada } atau { kode: null, alasan }
export function kategoriImt(imt, s, tgl, T = null) {
  if (imt == null) return { kode: null, alasan: "IMT belum bisa dihitung" };
  if (!T && !tabelSiap()) return { kode: null, alasan: "kategori belum bisa dihitung" };
  const u = umurBulan(s && s.lahir, tgl);
  if (u == null) return { kode: null, alasan: "kategori belum bisa dihitung (tanggal lahir belum diisi)" };
  const p = lmsPada(jkSantri(s), u, T || LMS);
  if (!p) return { kode: null, alasan: "kategori belum bisa dihitung untuk umur ini" };
  const z = zLms(imt, p), kode = kodeKategori(z);
  return { kode, z, label: KATEGORI_IMT[kode][0], nada: KATEGORI_IMT[kode][1] };
}
export const kategoriCek = (r, s) => kategoriImt(imtCek(r), s || L.santriById(r.santri), r.tanggal || akhirBulan(r.bulan));

// ---------- tanda ----------
const TANDA_IMT = { sangatKurus: "imtSangatKurus", kurus: "imtKurus", gemuk: "imtGemuk", obesitas: "imtObesitas" };
const bersihKata = v => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
export function keluhanSama(r, lalu) {
  if (!r || !lalu) return false;
  const a = new Set((lalu.keluhan || []).filter(k => k !== "lain"));
  if ((r.keluhan || []).some(k => k !== "lain" && a.has(k))) return true;
  return (r.keluhan || []).includes("lain") && (lalu.keluhan || []).includes("lain") && !!bersihKata(r.keluhanLain) && bersihKata(r.keluhanLain) === bersihKata(lalu.keluhanLain);
}
// r = isian bulan ini, lalu = isian bulan sebelumnya (atau null), s = santri (untuk umur & jenis kelamin)
export function hitungTanda(r, lalu, s, T = null) {
  const out = []; if (!r) return out;
  const bb = angka(r.bb), bbL = lalu ? angka(lalu.bb) : null;
  if (bb != null && bbL != null && bbL > 0 && (bbL - bb >= 2 || (bbL - bb) / bbL >= 0.05)) out.push("bbTurun");
  const k = kategoriImt(imtDari(bb, angka(r.tb)), s, r.tanggal || akhirBulan(r.bulan), T);
  if (k.kode && TANDA_IMT[k.kode]) out.push(TANDA_IMT[k.kode]);
  const sis = angka(r.tdSis), dia = angka(r.tdDia), lebih = (x, n) => x != null && x >= n, kurang = (x, n) => x != null && x < n;
  if (lebih(sis, 140) || lebih(dia, 90)) out.push("tdSangatTinggi");
  else if (lebih(sis, 120) || lebih(dia, 80)) out.push("tdTinggi");
  else if (kurang(sis, 90) || kurang(dia, 60)) out.push("tdRendah");
  const g = angka(r.gds), puasa = r.gdsJenis === "puasa";
  if (g != null) { if (g < 70) out.push("gdsRendah"); else if (puasa ? g >= 126 : g >= 200) out.push("gdsTinggi"); else if (puasa && g >= 100) out.push("gdsAgakTinggi"); }
  if (keluhanSama(r, lalu)) out.push("keluhanUlang");
  return out;
}
export const tandaCek = r => (r ? hitungTanda(r, cekLalu(r), L.santriById(r.santri) || L.santriAman(r.santri)) : []);
export const nadaTanda = l => ((l || []).some(k => TANDA[k] && TANDA[k][2] === "merah") ? "merah" : (l || []).some(k => TANDA[k]) ? "kuning" : "");
export const skorTanda = l => (l || []).reduce((n, k) => n + (TANDA[k] ? (TANDA[k][2] === "merah" ? 3 : 1) : 0), 0);

// ---------- lingkup akun ----------
const peran = st => (st && st.roles) || [];
export const bolehLihatSehat = st => peran(st).some(r => PERAN_SEHAT.includes(r));
export function santriLingkupSehat(st) {
  const r = peran(st); if (!bolehLihatSehat(st)) return [];
  if (r.includes("admin") || r.includes("petugas_kesehatan") || (r.includes("wadir_kesantrian") && !st.pondok)) return L.santriList(); // Wadir Kesantrian tanpa pondok: semua santri
  const pd = new Set(r.includes("wadir_kesantrian") && st.pondok ? [st.pondok] : []); // v19.9 Mudir tidak memegang rincian
  const a = r.includes("musyrif") ? L.asramaOf(st.id) : null;
  return L.santriList().filter(s => pd.has(L.pondokOfSantri(s)) || (a && s.asrama === a.id));
}
// Mudir hanya memantau; yang mengisi: Admin, Petugas Kesehatan (semua santri), Wadir Kesantrian (pondoknya, atau semua bila tanpa pondok), Wali Asrama (asramanya)
export function bolehIsiSehat(st, s) {
  const r = peran(st); if (!st || !s) return false;
  if (r.includes("admin") || r.includes("petugas_kesehatan")) return true;
  if (r.includes("wadir_kesantrian") && (!st.pondok || L.pondokOfSantri(s) === st.pondok)) return true;
  const a = r.includes("musyrif") ? L.asramaOf(st.id) : null;
  return !!a && s.asrama === a.id;
}

// ---------- rekap ----------
// list = santri dalam lingkup, b = "YYYY-MM"
export function rekapBulan(list, b) {
  const baris = list.map(s => { const r = cekOf(s.id, b), t = r ? tandaCek(r) : [], k = r ? kategoriCek(r, s) : null; return { s, r, t, k, nada: nadaTanda(t) }; });
  const dicek = baris.filter(x => x.r), perTanda = {}, kategori = { tak: 0 };
  URUT_TANDA.forEach(k => (perTanda[k] = []));
  URUT_KATEGORI.forEach(k => (kategori[k] = 0));
  dicek.forEach(x => { x.t.forEach(k => perTanda[k].push(x)); if (x.k && x.k.kode) kategori[x.k.kode]++; else kategori.tak++; });
  return { b, total: list.length, baris, dicek, belum: baris.filter(x => !x.r), perTanda, kategori, ditandai: dicek.filter(x => x.t.length).sort((p, q) => skorTanda(q.t) - skorTanda(p.t) || p.s.nama.localeCompare(q.s.nama)) };
}

// v19.8 untuk evaluasi/tindak lanjut (dipasang lead nanti): santri bertanda pada pemeriksaan terakhir di dalam rentang rg {dari, sampai}
// pondok: "29" | "21" | "all"/kosong. Hanya terisi untuk akun yang memang memuat mk_cekSehat (peran di PERAN_SEHAT).
export function perhatianSehat(rg, pondok) {
  if (!rg || !rg.dari || !rg.sampai) return [];
  const bulan = []; for (let b = rg.dari.slice(0, 7), n = 0; b <= rg.sampai.slice(0, 7) && n < 36; b = bulanGeser(b, 1), n++) bulan.unshift(b);
  return L.santriList().filter(s => !pondok || pondok === "all" || L.pondokOfSantri(s) === pondok).map(s => {
    const r = bulan.map(b => cekOf(s.id, b)).find(Boolean); if (!r) return null;
    const t = tandaCek(r); if (!t.length) return null;
    return { id: s.id, sid: s.id, jenis: "santri", nama: s.nama, sub: `Kelas ${s.kelas || "—"} · cek ${labelBulan(r.bulan)}`, isu: t.map(k => TANDA[k][1]), skor: skorTanda(t) };
  }).filter(Boolean).sort((a, b) => b.skor - a.skor || a.nama.localeCompare(b.nama));
}
// ringkasan bulan berjalan untuk Hari Ini / Tugas hari ini: pd = daftar pondok (kosong = semua dalam lingkup)
export function ringkasSehat(st, pd) {
  const b = bulanIni(), list = santriLingkupSehat(st).filter(s => !pd || !pd.length || pd.includes(L.pondokOfSantri(s)));
  const rk = rekapBulan(list, b), sisaHari = Math.round((L.parseYmd(akhirBulan(b)) - L.parseYmd(L.today())) / 864e5);
  return { b, total: list.length, dicek: rk.dicek.length, belum: rk.belum.length, ditandai: rk.ditandai, merah: rk.ditandai.filter(x => x.nada === "merah"), sisaHari };
}
