// v8.97 Laporan bulanan ananda dalam satu PDF (satu halaman A4 berkop pondok, bahasa orang tua, selalu Bahasa Indonesia).
// Isinya mengikuti rekap wali: tanpa kronologi/poin pelanggaran, tanpa H/S/I/A, tanpa nilai rapor. Halaman, bukan baris.
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { all } from "./store.js";
import { suratDoc, siapSurat, tglPanjang } from "./surat.js";
import { htmlKePdfVektor, unduhPdf } from "./pdf.js";
import { ringkasRekapWali } from "./s_rekap.js";
import { esc } from "./s_system.js";

const angka = n => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });
const kata = v => (v == null ? "Belum ada data" : v >= 90 ? "Sangat baik" : v >= 75 ? "Baik" : v >= 60 ? "Cukup" : "Perlu bimbingan");
const juzUrut = l => [...l].sort((a, b) => a - b).join(", ");
// angka satu bulan
export function bulanan(s, rg) {
  const t = L.tahfidzDalam(s.id, rg), m = L.mutPersen(s.id, rg), r = L.rentangHitung(rg);
  const izin = r.kosong ? 0 : all("izin").filter(i => i.santri === s.id && i.jenis !== "Skorsing" && i.keluar && L.tglWib(i.keluar) >= r.dari && L.tglWib(i.keluar) <= r.sampai).length;
  return { hal: t.zBaris / 15, hari: t.zHari, muro: t.muroHal, tasmi: t.tasmiLulus, hq: t.kh.pct, kls: L.kehadiranKelas(s.id, null, rg).pct, ibadah: m.ibadah, adab: m.adab, izin, kosong: r.kosong };
}
const CSS = `<style>
.la-h{font-size:15pt;font-weight:700;margin:0;line-height:1.25}.la-b{font-size:10.5pt;color:#3D6178;font-weight:600;margin:.6mm 0 4.4mm}
.la-id{display:grid;grid-template-columns:1fr 1fr;gap:1mm 8mm;margin-bottom:4.4mm;padding-bottom:3.6mm;border-bottom:.35mm solid #B9C4CC}
.la-id div{display:flex;font-size:9.6pt}.la-id span{width:27mm;flex:none;color:#3D6178}.la-id b{font-weight:700}
.la-v{background:#EAF4EF;border-radius:2mm;padding:2.6mm 4mm;font-size:10.4pt;font-weight:700;margin-bottom:4.6mm}
.la-j{font-size:11pt;font-weight:700;margin:0 0 1.8mm}
.la-p{text-align:left;margin:0 0 1.6mm;font-size:9.8pt;line-height:1.5}
.la-juz{display:grid;grid-template-columns:repeat(15,1fr);gap:1.4mm;margin:2.2mm 0 1.6mm}
.la-juz i{font-style:normal;height:7.2mm;border-radius:1.2mm;border:.3mm solid #AEBAC2;color:#5B6670;font-size:8pt;font-weight:600;display:flex;align-items:center;justify-content:center}
.la-juz i.ok{background:#0E6B45;border-color:#0E6B45;color:#fff}.la-juz i.kini{background:#F3D58A;border-color:#D9AE4B;color:#18191F}
.la-ket{font-size:8pt;color:#4F5966;margin:0 0 5mm;text-align:left}
.la-t{width:100%;border-collapse:collapse;margin-bottom:4.6mm}.la-t th{font-size:8.8pt;font-weight:700;color:#3D6178;text-align:left;padding:1.4mm 2mm;border-bottom:.35mm solid #8A97A4}
.la-t td{font-size:9.6pt;padding:1.7mm 2mm;border-bottom:.2mm solid #CBD3D9}.la-t td+td,.la-t th+th{width:42mm}.la-t td.k{font-weight:700}
.la-c{font-size:9.2pt;line-height:1.5;text-align:left;margin:0 0 1.6mm}.auto{display:none!important}</style>`;
function halaman(s, ref) {
  const rg = L.periodeRange("bulanan", ref), rl = L.periodeRange("bulanan", L.geserPeriode("bulanan", ref, -1)), r = ringkasRekapWali(s, rg), a = bulanan(s, rg), b = bulanan(s, rl);
  const T = L.today(), akhir = rg.sampai < T ? rg.sampai : T, h = L.hafalanPada(s, akhir), c = L.capaianJuz(s), asr = L.asramaAman(s.asrama), hq = L.halaqahSantri(s), nm = id => (L.staffById(id) || {}).nama || "";
  const lalu = f => (b.kosong ? "Belum ada data" : f(b)), berjalan = rg.sampai >= T, iq = L.tahsinStatus(s);
  const baris = (t, f) => `<tr><td>${t}</td><td class="k">${f(a)}</td><td>${lalu(f)}</td></tr>`;
  const posisi = h.khatam ? "Alhamdulillah, seluruh 30 juz sudah selesai dihafal." : h.baris ? `Sedang menghafal Juz ${h.aktif}, sudah ${angka(h.baris / 15)} dari ${L.juzPages(h.aktif)} halaman.` : `Berikutnya menghafal Juz ${h.aktif}.`;
  const tasmi = a.tasmi.length ? `Lulus tasmi' (ujian hafalan satu juz) bulan ini: Juz ${juzUrut(a.tasmi)}.` : "";
  return `${CSS}<h2 class="la-h">Laporan perkembangan ananda</h2><p class="la-b" style="text-align:left">${esc(rg.label)}${berjalan ? `, sampai ${tglPanjang(T, false)}` : ""}</p>
<div class="la-id"><div><span>Nama</span><b>${esc(s.nama)}</b></div><div><span>Asrama</span><b>${esc(asr.nama)}</b></div><div><span>NIS</span><b>${esc(s.nis || "-")}</b></div><div><span>Wali asrama</span><b>${esc(nm(asr.musyrif) || "-")}</b></div><div><span>Kelas</span><b>${esc(s.kelas)}, Pondok ${L.pondokOfSantri(s)}</b></div><div><span>Guru halaqah</span><b>${esc((hq && nm(hq.guru)) || "-")}</b></div></div>
<div class="la-v">${esc(r.v.t)}</div>
<h3 class="la-j">Hafalan Al-Qur'an</h3>
<p class="la-p"><b>${a.hal ? `Bertambah ${angka(a.hal)} halaman` : "Belum ada hafalan baru"}</b> bulan ini${b.kosong ? "" : `, bulan sebelumnya ${b.hal ? angka(b.hal) + " halaman" : "belum ada"}`}. ${posisi}${iq && !iq.quran && iq.jilid ? ` Belajar membaca di Iqro' jilid ${iq.jilid}.` : ""}</p>
${tasmi ? `<p class="la-p">${tasmi}</p>` : ""}
<div class="la-juz">${Array.from({ length: 30 }, (_, i) => i + 1).map(j => `<i class="${h.selesai.includes(j) ? "ok" : !h.khatam && j === h.aktif && h.baris ? "kini" : ""}">${j}</i>`).join("")}</div>
<p class="la-ket">Hijau: juz yang sudah dihafal. Kuning: sedang dihafal. Total hafalan ${L.fmtJumlah(h)}. Pencapaian semester ini ${angka(c.juz)} dari target ${c.target} juz.</p>
<h3 class="la-j">Keseharian di pondok</h3>
<table class="la-t"><tr><th>Bagian</th><th>Bulan ini</th><th>Bulan sebelumnya</th></tr>
${baris("Mengulang hafalan", x => (x.muro ? `${angka(x.muro)} halaman` : "Belum tercatat"))}${baris("Kehadiran di halaqah", x => kata(x.hq))}${baris("Kehadiran di kelas", x => kata(x.kls))}${baris("Ibadah harian", x => kata(x.ibadah))}${baris("Adab", x => kata(x.adab))}${baris("Izin keluar atau pulang", x => (x.izin ? `${x.izin} kali` : "Tidak ada"))}</table>
${r.catatan ? `<p class="la-c">Ada catatan dari pengasuhan pada bulan ini. Silakan tanyakan langsung kepada wali asrama agar penjelasannya lengkap.</p>` : ""}
<p class="la-c">Penjelasan lebih lengkap bisa ditanyakan kepada wali asrama atau guru halaqah. Nilai pelajaran disampaikan saat pembagian rapor.</p>
<p class="la-c" style="color:#4F5966">Metro, ${tglPanjang(T, false)}</p>`;
}
// satu santri atau satu asrama (tiap santri satu halaman)
export const unduhLaporanAnanda = (santri, ref, nama) => unduhPdf(nama || `Laporan ${santri[0].nama} ${L.periodeRange("bulanan", ref).label}`, async () => {
  await siapSurat(); const pg = [];
  for (const s of santri) { pg.push(halaman(s, ref)); await new Promise(r => setTimeout(r, 0)); }
  return htmlKePdfVektor(suratDoc("Laporan perkembangan ananda", pg), ".pg");
});
