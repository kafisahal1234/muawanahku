// Rekap perolehan hafalan per bulan (guru tahfidz / wali asrama; Wadir Tahfidz & Mudir: semua halaqah) + unduh PDF
import { useState } from "preact/hooks";
import { html, nav, useApp, Card, SubHeader, Row, Pill, Btn, Empty, Hint, Stat } from "./ui.js";
import { all, get } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { unduhPdf, tabelKePdf, laporanZiyadahPdf } from "./pdf.js";
import { ttdUntukPdf } from "./s_ttd.js";

const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const namaBulan = b => { const [y, m] = b.split("-"); return `${BLN[+m - 1]} ${y}`; };
const dk = (n, d) => n.toFixed(d).replace(".", ",");
export function perolehanBulan(sid, bulan) {
  const recs = L.setoranSantri(sid).filter(r => r.tanggal && r.tanggal.startsWith(bulan));
  const bb = r => (r.lulus ? L.barisBaru(r) : Number(r.baris) || 0); // v17.0 setoran ganda tidak dihitung dua kali
  const z = recs.filter(r => r.jenis === "ziyadah" && r.lulus !== false), baris = z.reduce((n, r) => n + bb(r), 0);
  // v17.0 juz dihitung per juz (Juz 30 = 345 baris, juz lain 300 baris)
  return { baris, hal: baris / 15, juz: z.reduce((n, r) => n + bb(r) / L.juzLines(Number(r.juz) || 1), 0), hari: new Set(z.map(r => r.tanggal)).size, muro: recs.filter(r => r.jenis === "murojaah").length,
    tasmi: recs.filter(r => r.jenis === "tasmi" && r.lulus).map(r => r.juz) };
}
const hqLap = () => { const m = me(), r = m.roles; return r.includes("mudir") || r.includes("wadir_tahfidz") ? L.HALAQAH : L.halaqahOf(m.id) ? [L.halaqahOf(m.id)] : []; };
function kelompok() {
  const m = me(), r = m.roles, hq = L.halaqahOf(m.id), a = L.asramaOf(m.id);
  const semua = r.includes("mudir") || r.includes("wadir_tahfidz");
  const g = (semua ? L.HALAQAH : hq ? [hq] : []).map(h => ({ nama: h.nama, sub: "Guru tahfidz", list: L.santriHalaqah(h.id) }));
  if (a && !semua) { const ids = new Set(g.flatMap(x => x.list.map(s => s.id))), la = L.santriAsrama(a.id); if (la.some(s => !ids.has(s.id))) g.push({ nama: "Asrama " + a.nama, sub: "Wali asrama", list: la }); }
  return g.filter(x => x.list.length);
}
export function RekapHafalanBulan() {
  useApp();
  const now = L.sekarangWib(), bulanList = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); return `${d.getFullYear()}-${L.pad(d.getMonth() + 1)}`; });
  const [bulan, setBulan] = useState(bulanList[0]);
  const grup = kelompok();
  if (!grup.length) return html`<${SubHeader} title="Perolehan Hafalan" /><div class="wrap"><${Card}><${Empty} t="Akun ini belum memegang halaqah atau asrama." icon="bookopen" /></${Card}></div>`;
  const data = grup.map(g => ({ ...g, rows: g.list.map(s => ({ s, p: perolehanBulan(s.id, bulan) })).sort((x, y) => y.p.baris - x.p.baris) }));
  // v17.0 satu aturan target (L.targetBaris): target semester dibagi rata ke hari halaqah aktif Senin–Jumat pondok santri, dalam bulan ini
  const rgB = L.periodeRange("bulanan", bulan + "-01"), tgM = new Map(), tgP = p => { let v = tgM.get(p); if (!v) tgM.set(p, (v = L.targetBaris(rgB, p))); return v; }, tgS = s => tgP(L.pondokOfSantri(s)).baris;
  const semuaRows = data.flatMap(g => g.rows), tot = semuaRows.reduce((n, x) => n + x.p.baris, 0), aktif = semuaRows.filter(x => x.p.baris > 0).length;
  const pd = [...new Set(semuaRows.map(x => L.pondokOfSantri(x.s)))].sort().reverse(), tgT = pd.length === 1 ? L.teksTarget(tgP(pd[0])) : pd.map(p => `Pondok ${p} ${L.teksTarget(tgP(p))}`).join(", ");
  const caraTarget = `Target per santri: ${tgT} — dari target ${L.targetSemester().toLocaleString("id-ID")} juz per semester dibagi rata ke hari halaqah aktif Senin–Jumat (libur tidak dihitung).`;
  const unduh = () => unduhPdf(`Perolehan Hafalan ${namaBulan(bulan)}`, () => tabelKePdf({
    judul: "Rekap Perolehan Hafalan", sub: `${namaBulan(bulan)} · ${data.length > 2 ? data.length + " kelompok · " + semuaRows.length + " santri" : data.map(g => g.nama).join(", ")}`,
    catatan: `${caraTarget} Perolehan = ziyadah yang lulus dalam bulan ini. 15 baris = 1 halaman; Juz 30 = 23 halaman, juz lain 20 halaman.`,
    oleh: `Dicetak oleh ${me().nama}, ${L.fmtTgl(L.today())} · MuawanahQu`, ttd: ttdUntukPdf((me().roles.includes("musyrif") && !me().roles.some(r => ["guru_tahfidz", "wadir_tahfidz", "mudir"].includes(r))) ? "asrama" : "tahfidz"),
    bagian: data.map(g => ({ judul: `${g.nama} · ${g.rows.length} santri`, kol: ["No", "Nama santri", "Baris", "Halaman", "Juz", "Setara", "Hari setor", "Murojaah", "Tasmi' lulus", "Total hafalan"],
      rows: g.rows.map(({ s, p }, i) => [i + 1, s.nama, p.baris, dk(p.hal, 1), dk(p.juz, 2), L.fmtBaris(p.baris), p.hari, p.muro, p.tasmi.length ? "Juz " + p.tasmi.join(", ") : "—", L.fmtJumlah(L.hafalan(s))]) })),
  }));
  return html`<${SubHeader} title="Perolehan Hafalan" sub="Rekap per bulan · baris, halaman, juz">
      <select class="in rk-bulan" value=${bulan} onChange=${e => setBulan(e.target.value)} aria-label="Pilih bulan">${bulanList.map(b => html`<option value=${b}>${namaBulan(b)}</option>`)}</select></${SubHeader}>
    <div class="wrap">
      <${Card}><div class="stats"><${Stat} label="Total baris" value=${tot} /><${Stat} label="Setara" value=${tot ? L.fmtBaris(tot) : "—"} tone="blue" /><${Stat} label="Capai target" value=${`${semuaRows.filter(x => x.p.baris >= tgS(x.s)).length}/${semuaRows.length}`} tone="gold" /></div></${Card}>
      ${data.map(g => html`<${Card} title=${g.nama} right=${html`<small>${g.rows.length} santri</small>`}><div class="list">${g.rows.map(({ s, p }) => html`<${Row} name=${s.nama}
          sub=${p.baris ? `${p.baris} baris · ${dk(p.hal, 1)} hal · ${dk(p.juz, 2)} juz · ${p.hari} hari setor` : "Belum ada ziyadah bulan ini"}
          right=${html`<${Pill} t=${p.baris ? L.fmtBaris(p.baris) + (p.baris >= tgS(s) ? " ✓" : "") : "0"} tone=${p.baris >= tgS(s) ? "green" : p.baris >= tgS(s) / 2 ? "gold" : p.baris ? "red" : "muted"} />`} />`)}</div></${Card}>`)}
      <${Hint}>${caraTarget} Perolehan dihitung dari ziyadah yang lulus pada ${namaBulan(bulan)}. 15 baris = 1 halaman; Juz 30 = 23 halaman, juz lain 20 halaman.</${Hint}>
      <div class="sticky-act btn-row">${hqLap().length ? html`<${Btn} icon="download" onClick=${() => unduhLaporanZiyadah(hqLap(), L.periodeRange("bulanan", bulan + "-01"), "bulanan")}>Laporan ziyadah</${Btn}>` : null}<${Btn} kind="ghost" icon="download" onClick=${unduh}>Rekap PDF</${Btn}></div></div>`;
}

// ================= Laporan Ziyadah Hafalan Al-Qur'an (bulanan / tengah semester / semester) =================
// Satu lembar per halaqah. Dari–sampai dihitung dari posisi baris setoran ziyadah yang lulus (mushaf 15 baris).
const jumlahTeks = baris => { if (!baris) return "—"; const h = Math.floor(baris / 15), b = baris % 15; return [h ? `${h} Halaman` : "", b ? `${b} Baris` : ""].filter(Boolean).join(" "); };
const titikAyat = (juz, baris) => { const [s, a] = L.ayahAtBaris(juz, Math.max(1, baris)); return `${L.surahName(s)} : ${a}`; };
export function ziyadahLaporan(s, dari, sampai, tgBaris) {
  const dlm = r => r.tanggal >= dari && r.tanggal <= sampai, rec = L.setoranSantri(s.id).filter(dlm);
  const z = rec.filter(r => r.jenis === "ziyadah" && r.lulus && (r.sesudah || 0) > (r.sebelum || 0)).sort((a, b) => (a.tanggal + String(a.ts || 0)).localeCompare(b.tanggal + String(b.ts || 0)));
  const tasmi = rec.filter(r => r.jenis === "tasmi" && r.lulus).map(r => r.juz);
  const ket = [];
  if (L.santriIqra(s)) {
    const t = L.tahsinStatus(s), th = all("tahsin").filter(r => r.santri === s.id && dlm(r) && r.jenis === "baca");
    const hal = th.reduce((n, r) => n + (r.dari != null ? Math.max(1, r.sampai - r.dari + 1) : 0), 0);
    return { juz: "Tahsin", jumlah: hal ? `${hal} Halaman Iqro'` : "—", dari: "—", sampai: "—", ket: t && t.jilid ? `Tahsin Iqro' ${t.jilid}${t.hal ? " hal. " + t.hal : ""}` : "Tahsin", baris: 0 };
  }
  if (!z.length) {
    if (tasmi.length) ket.push(`Lulus tasmi' Juz ${tasmi.join(", ")}`);
    else if (L.hafalan(s).siapTasmi) ket.push("Siap ujian kenaikan juz");
    return { juz: "—", jumlah: "—", dari: "—", sampai: "—", ket: ket.join(" · ") || "Belum ada ziyadah", baris: 0 };
  }
  const baris = L.jumlahBarisBaru(z), juzs = [...new Set(z.map(r => r.juz))];
  const a = z[0], b = z[z.length - 1];
  if (tasmi.length) ket.push(`Lulus tasmi' Juz ${tasmi.join(", ")}`);
  else if (L.hafalan(s).siapTasmi) ket.push("Siap ujian kenaikan juz");
  if (tgBaris && baris >= tgBaris) ket.push("Target tercapai");
  return { juz: juzs.map(j => "Juz " + j).join(", "), jumlah: jumlahTeks(baris), dari: titikAyat(a.juz, (a.sebelum || 0) + 1), sampai: titikAyat(b.juz, b.sesudah), ket: ket.join(" · "), baris };
}
export async function unduhLaporanZiyadah(hqs, rg, jenis) {
  // v17.0 satu aturan target (L.targetBaris) per pondok halaqah
  const rh = L.rentangHitung(rg), tgM = new Map(), tgP = p => { let v = tgM.get(p); if (!v) tgM.set(p, (v = L.targetBaris(rg, p))); return v; };
  const wadir = L.STAFF.find(st => (st.roles || []).includes("wadir_tahfidz"));
  const ttdDari = st => (st && L.ttdData(st.id)) || {};
  const BL = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const akhir = rh.kosong ? L.today() : rh.sampai, d = L.parseYmd(akhir);
  const periode = jenis === "bulanan" ? rg.label : jenis === "mid" ? `Tengah Semester ${L.semesterKini(rg.dari).nama} ${L.setelan().tp}` : `Semester ${L.semesterKini(rg.dari).nama} ${L.setelan().tp}`;
  const lembar = hqs.map(h => {
    const g = L.staffById(h.guru) || {}, list = [...L.santriHalaqah(h.id)].sort((x, y) => x.nama.localeCompare(y.nama)), tgO = tgP(L.pondokHalaqah(h) || (list[0] ? L.pondokOfSantri(list[0]) : undefined)), tg = tgO.baris;
    const data = list.map(s => ({ s, z: rh.kosong ? { juz: "—", jumlah: "—", dari: "—", sampai: "—", ket: "", baris: 0 } : ziyadahLaporan(s, rh.dari, rh.sampai, tg) }));
    const quran = data.filter(x => x.z.juz !== "Tahsin"), tot = quran.reduce((n, x) => n + x.z.baris, 0), capai = quran.filter(x => x.z.baris >= tg).length;
    return {
      info: [["Pengampu", g.nama || "—"], ["Periode", periode], ["Halaqah", h.nama.replace(/^Halaqah\s*/, "")], ["Jumlah santri", `${list.length} santri`]],
      rows: data.map((x, i) => [i + 1, x.s.nama, x.z.juz, x.z.jumlah, x.z.dari, x.z.sampai, x.z.ket]),
      ringkas: quran.length ? `Total ziyadah: ${jumlahTeks(tot)} · rata-rata ${(tot / 15 / Math.max(1, quran.length)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} halaman per santri · ${L.teksTarget(tgO)} per santri, tercapai oleh ${capai} dari ${quran.length} santri.` : "",
      kiri: wadir && wadir.id !== g.id ? { atas: "Mengetahui,", jabatan: "Wadir Tahfidz", nama: wadir.nama, ...ttdDari(wadir) } : null,
      kanan: { jabatan: "Pengampu Halaqah", nama: g.nama, ...ttdDari(g) },
    };
  });
  const judul = jenis === "bulanan" ? "Laporan Bulanan Ziyadah Hafalan Al-Qur'an" : jenis === "mid" ? "Laporan Tengah Semester Ziyadah Hafalan Al-Qur'an" : "Laporan Semester Ziyadah Hafalan Al-Qur'an";
  const nama = `${judul} - ${hqs.length === 1 ? hqs[0].nama + " - " : ""}${periode}`.replace(/[\/:]/g, "-");
  await unduhPdf(nama, () => laporanZiyadahPdf({ judul, lembar, tempatTgl: `Metro, ${d.getDate()} ${BL[d.getMonth()]} ${d.getFullYear()}` }));
}
