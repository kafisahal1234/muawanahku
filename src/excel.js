// v8.97 Unduh data ke Excel (.xlsx asli, beberapa lembar). Pustaka tersimpan di HP setelah dipakai sekali.
// Tidak pernah memuat kata sandi, kode akses wali, atau NIS + tanggal lahir sebagai kode masuk.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Hint } from "./ui.js";
import { all, get, toast, mintaLama, tungguLama, mintaLog } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { BIODATA } from "./biodata.js";
import { simpanFile } from "./pdf.js";
import { muatXLSXLokal } from "./berkas.js";
import { usePeriode } from "./s_rekap.js";
import { BIDANG, bidangCol, bolehLihat, bacaBeda } from "./jejak.js";
import { namaPelaku } from "./s_koreksi.js";

const namaLembar = (n, ada) => { const b = String(n || "Data").replace(/[\\/?*[\]:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 28) || "Data"; let x = b, i = 2; while (ada.has(x.toLowerCase())) x = `${b.slice(0, 25)} ${i++}`; ada.add(x.toLowerCase()); return x; };
const sel = v => (v == null || v === "—" ? "" : typeof v === "number" ? v : typeof v === "string" && /^\d{1,3}([.,]\d{1,2})?%$/.test(v) ? { t: "n", v: Number(v.slice(0, -1).replace(",", ".")) / 100, z: "0%" } : String(v));
// lembar: [{nama, judul?, kol: [...], rows: [[...]]}]
export async function buatExcel(lembar) {
  const X = await muatXLSXLokal(), wb = X.utils.book_new(), ada = new Set();
  lembar.forEach(b => {
    const atas = b.judul ? [[b.judul], []] : [], ws = X.utils.aoa_to_sheet([...atas, b.kol, ...b.rows.map(r => r.map(sel))]), n0 = atas.length;
    ws["!cols"] = b.kol.map((k, i) => ({ wch: Math.min(48, Math.max(6, String(k).length + 2, ...b.rows.slice(0, 300).map(r => String(r[i] ?? "").length + 1))) }));
    if (b.rows.length) ws["!autofilter"] = { ref: X.utils.encode_range({ s: { r: n0, c: 0 }, e: { r: n0 + b.rows.length, c: b.kol.length - 1 } }) };
    X.utils.book_append_sheet(wb, ws, namaLembar(b.nama, ada));
  });
  return new Blob([X.write(wb, { bookType: "xlsx", type: "array", compression: true })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
let sibuk = false;
export async function unduhExcel(nama, lembar) {
  if (sibuk) return; sibuk = true; toast("Menyiapkan file Excel…", "info");
  try { const l = typeof lembar === "function" ? await lembar() : lembar; await simpanFile(nama.replace(/[\\/:*?"<>|]/g, "-").trim() + ".xlsx", await buatExcel(l)); }
  catch (e) { toast(e && e.message && e.message.length < 120 ? e.message : "File Excel gagal dibuat. Coba lagi.", "err"); }
  finally { sibuk = false; }
}

// ---------------- layar Unduh data ----------------
const tglTs = ts => (ts ? L.ymd(new Date(ts)) : ""), jam = v => (v ? L.fmtDT(v) : ""), staf = id => (L.staffById(id) || {}).nama || "";
function lingkup() {
  const m = nav.user && nav.user.kind === "staff" ? me() : null; if (!m) return null;
  const r = m.roles, mp = L.mudirPondok(m), admin = r.includes("admin"), mudir = r.includes("mudir"), semua = admin || mudir;
  // v21.3 Admin: data santri, ustadz, alumni, riwayat (semua pondok). Lembar hafalan, nilai, dan kesantrian menurut peran Mudir/Wadir akun itu (pb = pondoknya).
  const pks = r.includes("wadir_kesantrian") && !mudir && !r.includes("wadir_tahfidz") && !r.includes("wadir_kurikulum") ? [m.pondok] : null;
  const pb = mudir && mp && mp.length ? mp : pks || ["29", "21"], ps = admin ? ["29", "21"] : pb;
  if (!semua && !r.some(x => ["wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].includes(x))) return null;
  return { m, semua, admin, ps, pb, tahfidz: mudir || r.includes("wadir_tahfidz"), mapel: mudir || r.includes("wadir_kurikulum"), santun: mudir || r.includes("wadir_kesantrian") };
}
export const bolehUnduhData = () => !!lingkup();
const santriKu = k => L.santriList().filter(s => k.ps.includes(L.pondokOfSantri(s))).sort((a, b) => String(a.kelas).localeCompare(String(b.kelas)) || a.nama.localeCompare(b.nama));
const santriBid = k => santriKu({ ps: k.pb });
const id3 = s => [s.nis || "", s.nama, s.kelas], K3 = ["NIS", "Nama", "Kelas"];
export const lembarAlumni = () => [{ nama: "Alumni", kol: ["Nama", "NIS", "Tahun lulus", "Kelas terakhir", "Hafalan saat lulus", "Studi / kegiatan", "Domisili", "No. WhatsApp", "Catatan"],
  rows: all("alumni").sort((a, b) => String(b.lulus).localeCompare(String(a.lulus)) || a.nama.localeCompare(b.nama)).map(a => [a.nama, a.nis, a.lulus, a.kelas, a.hafalan, a.lanjut, a.kota, a.hp, a.catatan]) }];
const JENIS = { ziyadah: "Ziyadah", murojaah: "Murojaah", manzil: "Manzil", tasmi: "Tasmi'", lewatiTasmi: "Tasmi' dilewati" };
// [kunci, ikon, warna, judul, keterangan, tampil?, berperiode?, isi(k, rg)]
const DAFTAR = [
  ["santri", "users", "green", "Data santri", "Identitas, kelas, asrama, halaqah, orang tua", () => true, 0, k => [{ nama: "Santri", kol: ["Nama", "Kelas", "Pondok", "Asrama", "Halaqah", ...BIODATA.map(b => b[1])],
    rows: santriKu(k).map(s => [s.nama, s.kelas, "Pondok " + L.pondokOfSantri(s), L.asramaAman(s.asrama).nama, (L.halaqahById(s.halaqah) || {}).nama || "", ...BIODATA.map(([b]) => s[b] ?? "")]) }]],
  ["ustadz", "user", "blue", "Data ustadz", "Nama, jabatan, dan tugas", k => k.semua, 0, () => [{ nama: "Ustadz", kol: ["Nama", "Jabatan", "Wali asrama", "Halaqah", "Mengajar"],
    rows: L.staffAktif().map(s => [s.nama, s.roles.map(r => L.ROLE_LABEL[r] || r).join(", "), (L.asramaOf(s.id) || {}).nama || "", (L.halaqahOf(s.id) || {}).nama || "", (s.ajar || []).map(([m, x]) => `${(L.mapelById(m) || {}).nama || m} ${x}`).join(", ")]) }]],
  ["hafalan", "bookopen", "green", "Hafalan & ujian tahfidz", "Total hafalan dan nilai ujian tiap santri", k => k.tahfidz, 0, k => [{ nama: "Hafalan", kol: [...K3, "Halaqah", "Total hafalan", "Jumlah juz", "Posisi", "Tasmi' lulus (juz)"],
    rows: santriBid(k).map(s => { const h = L.hafalan(s); return [...id3(s), (L.halaqahById(s.halaqah) || {}).nama || "", L.fmtJumlah(h), Math.round(h.jumlah * 100) / 100, h.aktif ? L.posLabel(h.aktif, h.baris) : "", L.juzTasmiLulus(h).join(", ")]; }) },
    ...["mid", "smt"].map(j => ({ nama: j === "mid" ? "Ujian tengah semester" : "Ujian akhir semester", kol: [...K3, "Materi", "Nilai"], rows: santriBid(k).flatMap(s => { const v = L.nilaiUjian(s.id)[j] || {}; return L.materiUjian(s, j).flatMap(m => m.items.filter(([x]) => v[x] !== "" && v[x] != null).map(([x, lab]) => [...id3(s), m.juz >= 29 ? `Juz ${m.juz}: ${lab}` : lab, Number(v[x])])); }) })).filter(x => x.rows.length)]],
  ["setoran", "check", "green", "Setoran hafalan", "Ziyadah, murojaah, manzil, dan tasmi'", k => k.tahfidz, 1, (k, rg) => { const ada = new Map(santriBid(k).map(s => [s.id, s]));
    return [{ nama: "Setoran", kol: ["Tanggal", "Sesi", ...K3, "Jenis", "Juz", "Dari", "Sampai", "Jumlah", "Kesalahan", "Nilai", "Lulus", "Guru"], rows: all("setoran").filter(r => ada.has(r.santri) && r.tanggal >= rg.dari && r.tanggal <= rg.sampai).sort((a, b) => a.tanggal.localeCompare(b.tanggal) || (a.ts || 0) - (b.ts || 0))
      .map(r => { const z = r.jenis === "ziyadah"; return [r.tanggal, r.sesi || "", ...id3(ada.get(r.santri)), JENIS[r.jenis] || r.jenis, r.juz ?? "", z ? `baris ${r.sebelum}` : r.halDari ?? r.dari ?? "", z ? `baris ${r.sesudah}` : r.halSampai ?? r.sampai ?? "", z ? `${Number(r.sesudah) - Number(r.sebelum)} baris` : "", r.salah ?? "", r.nilai ?? "", r.lulus == null ? "" : r.lulus ? "Ya" : "Belum", staf(r.guru)]; }) }]; }],
  ["hadir", "calendar", "orange", "Kehadiran santri", "Persentase halaqah dan kelas", k => k.tahfidz || k.mapel, 1, (k, rg) => [{ nama: "Kehadiran", kol: [...K3, "Halaqah: hadir", "Terlambat", "Sakit", "Izin", "Alpa", "Kehadiran halaqah", "Kehadiran kelas"],
    rows: santriBid(k).map(s => { const h = L.kehadiranHalaqah(s.id, rg), c = L.kehadiranKelas(s.id, null, rg); return [...id3(s), h.H, h.T, h.S, h.I, h.A, h.pct == null ? "" : h.pct + "%", c.pct == null ? "" : c.pct + "%"]; }) }]],
  ["nilai", "award", "gold", "Nilai mapel", "Nilai akhir tiap mapel dan komponennya", k => k.mapel, 0, k => { const kls = [...new Set(santriBid(k).map(s => s.kelas))], lb = [];
    kls.forEach(c => { const mp = L.mapelKelas(c); if (!mp.length) return; lb.push({ nama: `Kelas ${c}`, kol: [...K3, ...mp.map(m => L.mapelById(m).nama)], rows: santriBid(k).filter(s => s.kelas === c).map(s => [...id3(s), ...mp.map(m => (L.nilaiAkhir(s.id, m) || {}).akhir ?? "")]) }); });
    lb.push({ nama: "Rincian", kol: [...K3, "Mapel", "Projek", "UTS", "UAS", "PAS", "Kehadiran", "Nilai akhir"], rows: santriBid(k).flatMap(s => L.mapelKelas(s.kelas).map(m => { const n = L.nilaiAkhir(s.id, m) || {}; return [...id3(s), L.mapelById(m).nama, n.projek ?? "", n.pts ?? "", n.uas ?? "", n.pas ?? "", n.hadir == null ? "" : n.hadir + "%", n.akhir ?? ""]; })) }); return lb; }],
  ["mutabaah", "home", "orange", "Mutaba'ah asrama", "Ibadah dan adab tiap santri", k => k.santun, 1, (k, rg) => [{ nama: "Mutaba'ah", kol: [...K3, "Asrama", "Hari dinilai", "Hari diisi", "Ibadah", "Adab"], rows: santriBid(k).map(s => { const m = L.mutPersen(s.id, rg); return [...id3(s), L.asramaAman(s.asrama).nama, m.hari, m.isi, m.ibadah == null ? "" : m.ibadah + "%", m.adab == null ? "" : m.adab + "%"]; }) }]],
  ["izin", "pintu", "orange", "Izin & pelanggaran", "Surat izin dan catatan BAP", k => k.santun, 1, (k, rg) => { const ada = new Map(santriBid(k).map(s => [s.id, s])), dlm = t => t >= rg.dari && t <= rg.sampai;
    return [{ nama: "Izin", kol: [...K3, "Jenis", "Keluar", "Rencana kembali", "Kembali", "Terlambat", "Keperluan"], rows: all("izin").filter(i => ada.has(i.santri) && i.keluar && dlm(tglTs(i.keluar))).sort((a, b) => a.keluar.localeCompare(b.keluar)).map(i => [...id3(ada.get(i.santri)), i.jenis || "", jam(i.keluar), jam(i.kembali), jam(i.kembaliAktual), i.telat ? "Ya" : "", i.keperluan || L.karenaSurat(i, nav.user)]) },
      { nama: "Pelanggaran", kol: ["Tanggal", ...K3, "Pelanggaran", "Tingkat", "Poin", "Tindakan"], rows: all("bap").filter(b => ada.has(b.santri) && b.tanggal && dlm(b.tanggal)).sort((a, b) => a.tanggal.localeCompare(b.tanggal)).map(b => [b.tanggal, ...id3(ada.get(b.santri)), b.pelanggaranNama || "", b.tingkat || "", b.poin ?? "", Array.isArray(b.tindakan) ? b.tindakan.join(", ") : b.tindakan || ""]) }]; }],
  ["alumni", "award", "blue", "Data alumni", "Angkatan, studi lanjut, domisili, kontak", k => k.semua, 0, lembarAlumni],
  ["riwayat", "clipboard", "gold", "Riwayat perubahan data", "Siapa mengubah apa dan kapan", k => !L.adminAkunSaja(k.m), 1, (k, rg0) => { const boleh = bolehLihat(k.m), kini = L.periodeRange("semester", L.today()), rg = rg0.dari === kini.dari && rg0.sampai === kini.sampai && L.today() > kini.sampai ? { ...rg0, sampai: L.today() } : rg0; // libur setelah semester: perubahan sampai hari ini ikut
    return [{ nama: "Riwayat", kol: ["Waktu", "Oleh", "Perbuatan", "Bidang", "Data", "Rincian"], rows: all("log").filter(x => x.ts && boleh(x) && tglTs(x.ts) >= rg.dari && tglTs(x.ts) <= rg.sampai).sort((a, b) => b.ts - a.ts).map(x => [L.fmtDT(new Date(x.ts).toISOString()), namaPelaku(x.oleh), x.aksi || "", BIDANG[bidangCol(x.col)].n, x.ket || "", (x.beda || []).map(b => { const y = bacaBeda(x, b); return `${y.label}: ${y.dari} menjadi ${y.ke}`; }).join("; ").slice(0, 3000)]) }]; }],
];
export function UnduhData() {
  useApp(); const p = usePeriode("semester"), k = lingkup(), [proses, setProses] = useState("");
  if (!k) return html`<${SubHeader} title="Unduh ke Excel" /><div class="wrap"><${Card}><${Empty} t="Hanya untuk Admin, Mudir, dan Wadir." icon="lock" /></${Card}></div>`;
  const l = DAFTAR.filter(d => d[5](k)), ket = k.ps.length === 1 ? ` Pondok ${k.ps[0]}` : "";
  const unduh = async d => { if (proses) return; setProses(d[0]); await new Promise(r => setTimeout(r, 40));
    await unduhExcel(`${d[3]}${ket}${d[6] ? " - " + p.rg.label : ""}`, async () => { if (d[6]) { mintaLama(p.rg.dari); await tungguLama(); } if (d[0] === "riwayat") await mintaLog(p.rg.dari); const x = d[7](k, p.rg); if (!x.some(b => b.rows.length)) throw new Error("Belum ada data untuk diunduh."); return x; }); setProses(""); };
  const baris = d => html`<button type="button" class="menu-row" disabled=${!!proses} onClick=${() => unduh(d)}><span class=${"mr-ic " + d[2]}><${Icon} n=${d[1] === "pintu" ? "logout" : d[1]} s=${20} /></span><span class="mr-t">${d[3]}<small>${proses === d[0] ? "Menyiapkan file…" : d[4]}</small></span><${Icon} n="download" s=${18} /></button>`;
  return html`<${SubHeader} title="Unduh ke Excel" sub=${ket.trim() || "Semua pondok"} /><div class="wrap ud">
    <p class="akun-sec">Data saat ini</p><div class="group">${l.filter(d => !d[6]).map(baris)}</div>
    <p class="akun-sec">Catatan per periode</p>${p.bar}<div class="group mt8">${l.filter(d => d[6]).map(baris)}</div>
    <${Hint}>File berisi data pribadi santri. Simpan di tempat aman dan jangan dibagikan ke grup umum. Kata sandi tidak ikut diunduh.</${Hint}></div>`;
}
