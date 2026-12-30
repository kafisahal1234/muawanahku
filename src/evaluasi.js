// Mesin evaluasi: satu sumber angka untuk Laporan Berkala, semua layar Rekap, dan Asisten AI.
// Setiap fungsi ev*() mengembalikan bentuk yang sama:
//   { kunci, judul, ikon, ringkas: [{ k, label, v, teks, sat, lalu, naikBaik, nada }], kesimpulan: [teks],
//     perhatian: [{ id, jenis, nama, sub, isu: [teks], skor }], baik: [{ id, jenis, nama, sub, t }], rinci: { kol, rows }, catatan, kosong }
// Hanya membaca data (tidak menulis). Angka dihitung langsung dari data sehingga koreksi susulan ikut masuk.
import { all, get } from "./store.js";
import { DATA } from "./data.js";
import { ringkasSilabus } from "./silabus_hitung.js";
import * as L from "./logic.js";
import { rekapKhidmah } from "./s_khidmah.js";
import { AMBANG, tindakanById } from "./surat.js";
import { aksesBap, bapRentang, akhirRentang } from "./rekap_pimpinan.js";

export const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
export const rata = xs => { const v = xs.filter(x => x != null && !isNaN(x)); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const jml = (xs, f) => xs.reduce((n, x) => n + (f(x) || 0), 0);
const P = v => (v == null ? "—" : v + "%");
const hal = baris => L.fmtHal((baris || 0) / 15);
export const nadaPct = v => (v == null ? "mut" : v >= 90 ? "hijau" : v >= 75 ? "biru" : v >= 60 ? "emas" : "merah");
const dowJS = t => L.hariDari(t);
const nmPendek = n => String(n || "").split(" ").slice(0, 2).join(" ");
// ---------- penanggung jawab tindak lanjut (saran otomatis; bisa diganti di lembar tindak lanjut) ----------
// tiap butir "perlu tindak lanjut" membawa pj (id staf), pondok, dan wadir (peran Wadir yang membawahi butir itu)
const guruHalaqahSantri = s => (L.halaqahById(s.halaqah) || {}).guru || null;
const musyrifSantri = s => (L.asramaById(s.asrama) || {}).musyrif || null;
export const WADIR_BIDANG = { tahfidz: "wadir_tahfidz", mapel: "wadir_kurikulum", asrama: "wadir_kesantrian", kesantrian: "wadir_kesantrian" };
export function wadirUntuk(peran, pondok) {
  const l = L.staffAktif().filter(st => (st.roles || []).includes(peran));
  return (peran === "wadir_kesantrian" && pondok && l.find(st => st.pondok === pondok)) || l[0] || null;
}
const daftarNama = (xs, n = 3) => xs.slice(0, n).map(x => `${nmPendek(x.nama)} (${x.v})`).join(", ") + (xs.length > n ? `, dan ${xs.length - n} lainnya` : "");

// ---------- periode ----------
import { JENIS_LABEL } from "./terbit.js";
export { JENIS_LABEL };
export const LALU_LABEL = { harian: "kemarin", pekanan: "pekan lalu", bulanan: "bulan lalu", mid: "mid semester lalu", semester: "semester lalu", rentang: "rentang sebelumnya" };
const jarakHari = (a, b) => Math.round((L.parseYmd(b) - L.parseYmd(a)) / 864e5);
export function rgSebelum(jenis, rg) {
  if (!rg || jenis === "tahunan") return null;
  // v19.8 rentang tanggal bebas (Asisten AI): pembandingnya rentang sama panjang tepat sebelumnya
  if (jenis === "rentang") { const n = jarakHari(rg.dari, rg.sampai), sampai = L.addDays(rg.dari, -1), dari = L.addDays(sampai, -n), p = { dari, sampai, label: `${L.fmtShort(dari)} – ${L.fmtShort(sampai)}` }; return L.rentangHitung(p).kosong ? null : p; }
  const p = L.periodeRange(jenis, L.addDays(rg.dari, -1));
  if (!p || p.dari === rg.dari || L.rentangHitung(p).kosong) return null;
  return p;
}
// Seberapa jauh periode sudah berjalan (untuk target yang dibagi rata): hari aktif terhitung / hari aktif penuh
export function porsiBerjalan(rg, jenis = "halaqah", saring = () => true) {
  const ada = L.hariAktifDalam(rg, jenis).filter(saring).length;
  let penuh = 0; for (let t = rg.dari; t <= rg.sampai; t = L.addDays(t, 1)) if (L.hariAktif(t, jenis) && saring(t)) penuh++;
  return penuh ? Math.min(1, ada / penuh) : 0;
}

// ---------- pembanding dengan periode lalu ----------
// v19.8 angka JUMLAH (bukan persen) dibandingkan secara adil: selama periode ini masih berjalan, dibanding potongan periode lalu
// yang sama panjangnya (mis. 1–5 Des dibanding 1–5 Nov; mid/semester: jumlah hari yang sama dari awal). Angka persen tetap dibanding periode lalu utuh.
const JUMLAH = new Set(["zi", "tz", "mu", "iz", "tl", "pl", "po"]);
export function rgSebanding(rg, rl) {
  const t = L.today(); if (!rl || !rg || !(rg.sampai > t) || rg.dari > t) return null;
  const sampai = L.addDays(rl.dari, jarakHari(rg.dari, t)); if (sampai >= rl.sampai) return null;
  return { dari: rl.dari, sampai, label: `${L.fmtShort(rl.dari)} – ${L.fmtShort(sampai)}` };
}
// evPotong = false: potongan periode lalu jatuh sebelum aplikasi dipakai → angka jumlah tidak dibandingkan (daripada tidak adil)
function tempelLalu(ev, evLalu, evPotong, labelPotong) {
  if (!evLalu) return ev;
  const m = new Map(evLalu.ringkas.map(r => [r.k, r])), mp = evPotong ? new Map(evPotong.ringkas.map(r => [r.k, r])) : null;
  ev.ringkas.forEach(r => { const jumlah = r.sat !== "%" && JUMLAH.has(r.k); if (jumlah && evPotong === false) return;
    const potong = mp && jumlah, l = (potong ? mp : m).get(r.k);
    if (l && l.v != null && r.v != null) { r.lalu = l.v; if (potong) r.laluLabel = labelPotong; } });
  return ev;
}
export function selisihTeks(r, laluLabel = "periode lalu") {
  if (r.lalu == null || r.v == null) return null;
  if (r.laluLabel) laluLabel = r.laluLabel;
  const d = Math.round((r.v - r.lalu) * 10) / 10; if (!d) return `sama dengan ${laluLabel}`;
  const sat = r.sat === "%" ? " poin" : r.satLalu || "";
  return `${d > 0 ? "naik" : "turun"} ${Math.abs(d).toLocaleString("id-ID")}${sat} dari ${laluLabel}`;
}
export const selisihBaik = r => (r.lalu == null || r.v == null || r.v === r.lalu ? null : (r.v > r.lalu) === (r.naikBaik !== false));

// ================= TAHFIDZ =================
// Per santri: kehadiran halaqah, hari hadir tanpa setor ziyadah / murojaah, ziyadah vs target, diulang, tasmi'.
// Ziyadah & murojaah diharapkan Senin–Jumat (Sabtu khusus manzil). Hari santri tidak hadir/izin tidak dihitung "tidak setor".
function indeksTahsin() { const m = new Map(); all("tahsin").forEach(x => { if (x.jenis !== "baca") return; let s = m.get(x.santri); if (!s) m.set(x.santri, (s = new Set())); s.add(x.tanggal); }); return m; }
export function tahfidzSantri(s, rg, jenis, ctx = {}) {
  const x = L.tahfidzDalam(s.id, rg), iq = L.santriIqra(s), kh = x.kh;
  const ps = L.pondokOfSantri(s), hari = L.hariAktifDalam(rg, "halaqah", ps).filter(t => dowJS(t) !== 6);
  const set = L.setoranSantri(s.id), perHari = new Map();
  set.forEach(r => { if (r.tanggal < (hari[0] || "9") || r.tanggal > (hari[hari.length - 1] || "0")) return; let o = perHari.get(r.tanggal); if (!o) perHari.set(r.tanggal, (o = { z: 0, m: 0, ulang: 0 })); if (r.jenis === "ziyadah") { o.z++; if (!r.lulus) o.ulang++; } if (r.jenis === "murojaah") o.m++; });
  const th = (ctx.tahsin || indeksTahsin()).get(s.id) || new Set();
  let hadir = 0, tanpaZ = 0, tanpaM = 0, tanpaT = 0, ulang = 0; const tglTanpaZ = [];
  hari.forEach(t => {
    const st = L.sesiHari(t, ps).map(se => L.statusHalaqah(s, t, se));
    const o = perHari.get(t), adaSetor = o && (o.z || o.m);
    if (!st.includes("H") && !st.includes("T") && !adaSetor) return; // tidak hadir / izin / belum diabsen tanpa setoran
    hadir++; if (o) ulang += o.ulang;
    if (iq) { if (!th.has(t)) tanpaT++; return; }
    if (!o || !o.z) { tanpaZ++; tglTanpaZ.push(t); }
    if (!o || !o.m) tanpaM++;
  });
  // v19.8 satu aturan target: L.targetBaris (target semester dibagi rata ke hari halaqah aktif Senin–Jumat pondok santri)
  const tgO = ctx.tgBaris != null ? null : ctx.tg ? ctx.tg(ps) : L.targetBaris(rg, ps), tg = ctx.tgBaris != null ? ctx.tgBaris : tgO.baris;
  return { s, x, iq, kh, hadir, tanpaZ, tanpaM, tanpaT, ulang, tglTanpaZ, tg, tgHari: tgO ? tgO.hari : null, capai: !iq && tg > 0 && x.zBaris >= tg, pctTarget: !iq && tg ? Math.min(999, Math.round((x.zBaris / tg) * 100)) : null };
}
export function evTahfidz(list, rg, { jenis = "bulanan", judul = "Tahfidz", lalu = true, kinerjaHalaqah = null } = {}) {
  const tgMemo = new Map(), ctx = { tahsin: indeksTahsin(), tg: p => { let v = tgMemo.get(p); if (!v) tgMemo.set(p, (v = L.targetBaris(rg, p))); return v; } };
  const d = list.map(s => tahfidzSantri(s, rg, jenis, ctx)), q = d.filter(o => !o.iq), iqro = d.filter(o => o.iq);
  const pq = [...new Set(q.map(o => L.pondokOfSantri(o.s)))], tgTeks = pq.length === 1 ? L.teksTarget(ctx.tg(pq[0])) : pq.map(p => `Pondok ${p} ${L.teksTarget(ctx.tg(p))}`).join("; ");
  const kh = rata(d.map(o => o.kh.pct)), baris = jml(q, o => o.x.zBaris), capai = q.filter(o => o.capai).length;
  const tz = jml(q, o => o.tanpaZ), tm = jml(q, o => o.tanpaM), alpa = jml(d, o => o.kh.A), muro = jml(q, o => o.x.muroHal), tasmi = jml(d, o => o.x.tasmiLulus.length);
  const hqs = kinerjaHalaqah || [...new Set(list.map(s => s.halaqah).filter(Boolean))];
  const kin = hqs.map(h => L.kinerjaHalaqah(h, rg)), absenGuru = pct(jml(kin, k => k.isi), jml(kin, k => k.sesi)), lkKh = L.lengkapAbsen(kin, "sesi");
  const ev = { kunci: "tahfidz", judul, ikon: "book", kosong: !d.some(o => o.hadir || o.kh.tot),
    ringkas: [
      { k: "kh", label: "Kehadiran halaqah", rcn: { j: "halaqah", list, rg }, v: kh, teks: P(kh), sat: "%", ket: lkKh.teks || undefined, nada: nadaPct(kh) },
      q.length ? { k: "zi", label: "Ziyadah", v: Math.round(baris / 15 * 10) / 10, teks: hal(baris), satLalu: " hal", ket: `${capai}/${q.length} santri capai target` , nada: q.length && capai / q.length >= 0.75 ? "hijau" : capai ? "emas" : "merah" } : null,
      q.length ? { k: "tz", label: "Tidak setor ziyadah", v: tz, teks: `${tz}×`, satLalu: "×", naikBaik: false, ket: "hari hadir tanpa ziyadah", nada: tz ? "merah" : "hijau" } : null,
      q.length ? { k: "mu", label: "Murojaah", v: muro, teks: `${muro} hal`, satLalu: " hal", ket: `${tm}× hari tanpa murojaah`, nada: "biru" } : null,
      absenGuru != null ? { k: "ag", label: "Absen guru terisi", v: absenGuru, teks: P(absenGuru), sat: "%", nada: nadaPct(absenGuru) } : null,
    ].filter(Boolean), kesimpulan: [], perhatian: [], baik: [] };
  // perhatian per santri
  d.forEach(o => {
    const isu = [], tgH = L.fmtHal(o.tg / 15); let skor = 0;
    if (o.kh.A) { isu.push(`Alpa ${o.kh.A} sesi`); skor += o.kh.A * 3; }
    if (!o.iq) {
      if (o.tanpaZ >= 2 || (o.hadir >= 3 && o.tanpaZ / o.hadir >= 0.3)) { isu.push(`${o.tanpaZ}× tidak setor ziyadah`); skor += o.tanpaZ * 2; }
      if (o.tanpaM >= 2 && o.tanpaM / Math.max(1, o.hadir) >= 0.4) { isu.push(`${o.tanpaM}× tidak murojaah`); skor += o.tanpaM; }
      if (o.tg > 0 && o.x.zBaris < o.tg / 2) { isu.push(o.x.zBaris ? `Ziyadah ${hal(o.x.zBaris)} dari target ${tgH}` : `Belum ada ziyadah (target ${tgH})`); skor += 3; }
      if (o.ulang >= 2) { isu.push(`Ziyadah diulang ${o.ulang}×`); skor += o.ulang; }
    } else if (o.tanpaT >= 2) { isu.push(`${o.tanpaT}× tidak membaca Iqro'`); skor += o.tanpaT * 2; }
    if (isu.length) ev.perhatian.push({ id: o.s.id, jenis: "santri", nama: o.s.nama, sub: `Kelas ${o.s.kelas} · ${L.namaHalaqah(o.s)}`, isu, skor, pj: guruHalaqahSantri(o.s), pondok: L.pondokOfSantri(o.s) });
    const bk = [];
    if (o.capai) bk.push(`Ziyadah ${hal(o.x.zBaris)}, target tercapai`);
    if (o.x.tasmiLulus.length) bk.push(`Lulus tasmi' juz ${o.x.tasmiLulus.join(", ")}`);
    if (!o.iq && o.hadir >= 3 && !o.tanpaZ && !o.kh.A) bk.push("Setor ziyadah setiap hari hadir");
    if (bk.length) ev.baik.push({ id: o.s.id, jenis: "santri", nama: o.s.nama, sub: `Kelas ${o.s.kelas} · ${L.namaHalaqah(o.s)}`, t: bk.join(" · "), skor: bk.length * 10 + (o.x.zBaris || 0) / 15 });
  });
  ev.perhatian.sort((a, b) => b.skor - a.skor); ev.baik.sort((a, b) => b.skor - a.skor);
  // kesimpulan
  const K = ev.kesimpulan;
  if (ev.kosong) K.push("Belum ada absen maupun setoran yang tercatat pada periode ini.");
  else {
    K.push(`Kehadiran halaqah ${P(kh)}${alpa ? `, dengan ${alpa} sesi alpa` : ", tanpa alpa"}.`);
    if (q.length) K.push(`${capai} dari ${q.length} santri mencapai target ziyadah periode ini (${tgTeks}); total hafalan baru ${hal(baris)}.`);
    const tidakSetor = q.filter(o => o.tanpaZ >= 2).sort((a, b) => b.tanpaZ - a.tanpaZ).map(o => ({ nama: o.s.nama, v: o.tanpaZ + "×" }));
    if (tidakSetor.length) K.push(`${tidakSetor.length} santri tidak setor ziyadah 2 hari atau lebih: ${daftarNama(tidakSetor)}.`);
    else if (q.length) K.push("Tidak ada santri yang tidak setor ziyadah 2 hari atau lebih.");
    const tanpaMuro = q.filter(o => o.tanpaM >= 2 && o.tanpaM / Math.max(1, o.hadir) >= 0.4).length;
    if (tanpaMuro) K.push(`${tanpaMuro} santri jarang murojaah (lebih dari 40% hari hadir tanpa murojaah).`);
    if (iqro.length) K.push(`${iqro.length} santri masih Iqro'; ${iqro.filter(o => o.tanpaT >= 2).length} di antaranya tidak membaca 2 hari atau lebih.`);
    if (absenGuru != null && absenGuru < 90) K.push(`Absen halaqah oleh guru baru terisi ${absenGuru}% sesi (${lkKh.teks}). Sesi yang belum diabsen tidak ikut dihitung, jadi persen kehadiran santri hanya menggambarkan sesi yang sudah diabsen.`);
    if (tasmi) K.push(`Alhamdulillah, ${tasmi} juz lulus tasmi' pada periode ini.`);
  }
  ev.rinci = { kol: ["Santri", "Kelas", "Halaqah", "Hadir", "Alpa", "Ziyadah", "Target", "Tidak setor", "Tidak murojaah", "Murojaah", "Diulang", "Tasmi'"],
    rows: d.map(o => [o.s.nama, o.s.kelas, L.namaHalaqah(o.s), P(o.kh.pct), o.kh.A, o.iq ? "Iqro'" : hal(o.x.zBaris), o.iq ? "—" : L.fmtHal(o.tg / 15), o.iq ? `${o.tanpaT}× (Iqro')` : `${o.tanpaZ}×`, o.iq ? "—" : `${o.tanpaM}×`, o.iq ? "—" : `${o.x.muroHal} hal`, o.ulang, o.x.tasmiLulus.length ? "Juz " + o.x.tasmiLulus.join(", ") : "—"]) };
  ev.catatan = "Kehadiran = hadir dibagi sesi yang sudah diabsen (sesi yang belum diabsen tidak dihitung); jumlah sesi yang sudah diabsen ditulis di sampingnya, dan \"data belum lengkap\" bila kurang dari 80%. Tidak setor = hari halaqah Senin–Jumat ketika santri hadir tetapi tidak ada setoran ziyadah/murojaah. Hari santri sakit, izin, atau alpa tidak dihitung di sini (alpa dicatat tersendiri). Target = target semester dibagi rata ke hari halaqah aktif Senin–Jumat (libur tidak dihitung), sebanyak hari aktif yang sudah berjalan. 15 baris = 1 halaman; Juz 30 = 23 halaman, juz lain 20 halaman.";
  ev.data = d;
  return ev;
}

// ================= MUTABA'AH ASRAMA =================
export function mutSantri(s, rg) {
  const m = L.mutPersen(s.id, rg), { dinilai } = L.hariMutSantri(s.id, rg), luput = {};
  dinilai.forEach(t => { const doc = get("mutabaah", L.mutKey(s.id, t)); if (!doc) return;
    L.nilaiIbadah(s, t, doc).forEach(([nama, , b]) => { if (!b) luput[nama] = (luput[nama] || 0) + 1; }); });
  const sering = Object.entries(luput).sort((a, b) => b[1] - a[1]);
  return { s, m, sering, nilai: m.ibadah == null ? null : Math.round((m.ibadah + m.adab) / 2) };
}
const singkatIbadah = n => n.replace(/^Sholat /, "").replace(/ takbiratul ihram bersama imam/, " berjamaah").replace(/ 2 rakaat sebelum Shubuh/, "Qabliyah Shubuh");
export function evAsrama(list, rg, { judul = "Mutaba'ah asrama", asrama = null } = {}) {
  const d = list.map(s => mutSantri(s, rg)), ib = rata(d.map(o => o.m.ibadah)), ad = rata(d.map(o => o.m.adab));
  const asr = asrama || [...new Set(list.map(s => s.asrama))].map(L.asramaById).filter(Boolean);
  const ku = asr.map(a => L.kinerjaMut(a.id, rg)), terisi = pct(jml(ku, k => k.isi), jml(ku, k => k.target));
  const luput = {}; d.forEach(o => o.sering.forEach(([n, c]) => (luput[n] = (luput[n] || 0) + c)));
  // v19.8 mutaba'ah 2 pekan terakhir periode (14 hari sampai hari terakhir yang dihitung) di bawah 60%
  const rh = L.rentangHitung(rg), rg2 = rh.kosong ? null : { dari: L.addDays(rh.sampai, -13), sampai: rh.sampai }, dua = [];
  const hariIsi = jml(d, o => o.m.isi), seringAll = Object.entries(luput).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const ev = { kunci: "asrama", judul, ikon: "moon", kosong: !hariIsi,
    ringkas: [
      { k: "ib", label: "Ibadah", rcn: { j: "mut", list, rg }, v: ib, teks: P(ib), sat: "%", nada: nadaPct(ib) },
      { k: "ad", label: "Adab", rcn: { j: "mut", list, rg }, v: ad, teks: P(ad), sat: "%", nada: nadaPct(ad) },
      { k: "mt", label: "Mutaba'ah terisi", v: terisi, teks: P(terisi), sat: "%", nada: nadaPct(terisi) },
    ], kesimpulan: [], perhatian: [], baik: [] };
  d.forEach(o => {
    const isu = []; let skor = 0;
    if (o.m.ibadah != null && o.m.ibadah < 75) { isu.push(`Ibadah ${o.m.ibadah}%`); skor += (75 - o.m.ibadah) / 5; }
    if (o.m.adab != null && o.m.adab < 75) { isu.push(`Adab ${o.m.adab}%`); skor += (75 - o.m.adab) / 5; }
    const top = o.sering.filter(([, c]) => o.m.isi && c / o.m.isi >= 0.5).slice(0, 2);
    if (top.length) { isu.push("Sering terlewat: " + top.map(([n, c]) => `${singkatIbadah(n)} ${c}×`).join(", ")); skor += top.length; }
    if (rg2) { const m2 = L.mutPersen(o.s.id, rg2), n2 = rata([m2.ibadah, m2.adab]);
      if (m2.isi >= 3 && n2 != null && n2 < 60) { isu.push(`Mutaba'ah 2 pekan terakhir ${n2}%`); skor += 4; dua.push({ o, n2 }); } }
    if (isu.length) ev.perhatian.push({ id: o.s.id, jenis: "santri", nama: o.s.nama, sub: `Kelas ${o.s.kelas} · Asrama ${L.asramaAman(o.s.asrama).nama}`, isu, skor, pj: musyrifSantri(o.s), pondok: L.pondokOfSantri(o.s) });
    if (o.nilai != null && o.nilai >= 95 && o.m.isi >= 3) ev.baik.push({ id: o.s.id, jenis: "santri", nama: o.s.nama, sub: `Kelas ${o.s.kelas} · Asrama ${L.asramaAman(o.s.asrama).nama}`, t: `Ibadah ${o.m.ibadah}% · adab ${o.m.adab}%`, skor: o.nilai });
  });
  ev.perhatian.sort((a, b) => b.skor - a.skor); ev.baik.sort((a, b) => b.skor - a.skor);
  const K = ev.kesimpulan;
  if (ev.kosong) K.push("Belum ada mutaba'ah yang diisi pada periode ini.");
  else {
    K.push(`Rata-rata ibadah ${P(ib)} dan adab ${P(ad)} (${L.predikatMut(rata([ib, ad])).t.toLowerCase()}).`);
    if (seringAll.length) K.push(`Amalan yang paling sering terlewat: ${seringAll.map(([n, c]) => `${singkatIbadah(n)} (${c}×)`).join(", ")}.`);
    const rendah = d.filter(o => o.m.ibadah != null && o.m.ibadah < 75).length;
    K.push(rendah ? `${rendah} santri ibadahnya di bawah 75%.` : "Semua santri ibadahnya 75% ke atas.");
    if (dua.length) K.push(`${dua.length} santri mutaba'ahnya di bawah 60% selama 2 pekan terakhir: ${daftarNama(dua.map(({ o, n2 }) => ({ nama: o.s.nama, v: n2 + "%" })))}.`);
    if (terisi != null && terisi < 90) K.push(`Mutaba'ah baru terisi ${terisi}% dari hari yang harus diisi. Nilai dihitung dari hari yang diisi; bila hari terisi seorang santri kurang dari 80%, nilai ibadah dan adabnya dipotong sebanding (paling banyak 40%).`);
  }
  ev.rinci = { kol: ["Santri", "Kelas", "Asrama", "Ibadah", "Adab", "Hari diisi", "Hari kosong", "Sering terlewat"],
    rows: d.map(o => [o.s.nama, o.s.kelas, L.asramaAman(o.s.asrama).nama, P(o.m.ibadah), P(o.m.adab), o.m.isi, o.m.kosong, o.sering.slice(0, 2).map(([n, c]) => `${singkatIbadah(n)} ${c}×`).join(", ") || "—"]) };
  ev.catatan = "Mutaba'ah dinilai Senin–Jumat. Hari wali asrama berhalangan atau santri izin tidak dihitung. Sering terlewat = amalan yang tidak dicentang pada setengah atau lebih dari hari yang diisi.";
  ev.data = d;
  return ev;
}

// ================= KESANTRIAN (izin & pelanggaran) =================
// poin pelanggaran sampai tanggal t (BAP + MOTD), agar periode lalu dinilai dengan poin saat itu
function poinSampai(sid, t) { return all("bap").filter(b => b.santri === sid && (!b.tanggal || b.tanggal <= t)).reduce((n, b) => n + (b.poin || 0), 0) + L.motdCatatan(sid).filter(x => x.tanggal <= t).reduce((n, x) => n + x.poin, 0); }
// ambang SP berikutnya di atas poin sekarang (AMBANG di surat.js: 25/50/75/100)
function ambangBerikut(poin) { const a = AMBANG.filter(([n]) => n > poin).sort((x, y) => x[0] - y[0])[0]; return a ? { n: a[0], t: tindakanById(a[1]).pendek || tindakanById(a[1]).nama } : null; }
export function evKesantrian(list, rg, { judul = "Izin & pelanggaran", rinciBap = true } = {}) {
  const rh = L.rentangHitung(rg), kes = new Map();
  if (!rh.kosong) all("kesehatan").forEach(k => { if (!k.santri || !k.mulai || k.mulai > rh.sampai) return; let l = kes.get(k.santri); if (!l) kes.set(k.santri, (l = [])); l.push(k); });
  const tanpaBap = !aksesBap(); // v19.9 akun tanpa rincian BAP: BAP per santri tidak dipakai sama sekali (angkanya dari rekap di bawah)
  const d = list.map(s => { const pl = L.pelanggaranDalam(s.id, rg), iz = L.izinDalam(s.id, rg), ks = kes.get(s.id) || [];
    if (tanpaBap && pl.bap.length) { pl.bap.forEach(b => { const t = String(b.tingkat || "Sedang").toLowerCase(); if (t === "ringan") { pl.ringan--; pl.poinRingan -= b.poin || 0; } else { pl[t === "berat" ? "berat" : "sedang"]--; pl.poinSB -= b.poin || 0; } }); pl.bap = []; }
    // v19.8 sakit: kali sakit yang mulai dalam periode; sakit lebih dari 7 hari yang belum sembuh pada akhir periode
    const sakit = ks.filter(k => k.mulai >= rh.dari).length, lama = ks.filter(k => !k.sembuh || k.sembuh > rh.sampai).map(k => jarakHari(k.mulai, rh.sampai)).filter(h => h > 7);
    const total = L.poinSantri(s.id).total;
    return { s, pl, iz, n: pl.ringan + pl.sedang + pl.berat, poin: pl.poinRingan + pl.poinSB, total, poinAkhir: rh.kosong ? 0 : rh.sampai >= L.today() ? total : poinSampai(s.id, rh.sampai), sakit, sakitLama: lama.length ? Math.max(...lama) : 0 }; });
  const izin = jml(d, o => o.iz.n), telat = jml(d, o => o.iz.telat); let pel = jml(d, o => o.n), sb = jml(d, o => o.pl.sedang + o.pl.berat), poin = jml(d, o => o.poin);
  // v19.9 Mudir & Yayasan tidak memuat rincian BAP: angka BAP diambil dari rekap otomatis per pondok (tanpa nama santri)
  const pdList = [...new Set(list.map(s => L.pondokOfSantri(s)).filter(Boolean))];
  const rb = tanpaBap && !rh.kosong ? bapRentang(pdList, rh) : null, ra = tanpaBap && !rh.kosong ? akhirRentang(pdList, rh) : null;
  if (rb) { pel += rb.n; sb += rb.sedang + rb.berat; poin += rb.poin; }
  const aktif = L.izinAktif().filter(i => list.some(s => s.id === i.santri)), belumKembali = aktif.filter(L.terlambat);
  const nSakit = d.filter(o => o.sakit >= 3).length, nLama = d.filter(o => o.sakitLama).length, nSp = [];
  const ev = { kunci: "kesantrian", judul, ikon: "shield", kosong: !izin && !pel && !d.some(o => o.sakit || o.sakitLama),
    ringkas: [
      { k: "iz", label: "Izin keluar", v: izin, teks: `${izin}×`, satLalu: "×", naikBaik: false, nada: "biru" },
      { k: "tl", label: "Terlambat kembali", v: telat, teks: `${telat}×`, satLalu: "×", naikBaik: false, nada: telat ? "merah" : "hijau" },
      { k: "pl", label: "Pelanggaran", v: pel, teks: `${pel}`, satLalu: "", naikBaik: false, ket: sb ? `${sb} sedang/berat` : "semua ringan", nada: sb ? "merah" : pel ? "emas" : "hijau" },
      { k: "po", label: "Poin baru", v: poin, teks: String(poin), satLalu: " poin", naikBaik: false, nada: poin ? "merah" : "hijau" },
    ], kesimpulan: [], perhatian: [], baik: [] };
  d.forEach(o => {
    const isu = []; let skor = 0;
    if (o.iz.telat) { isu.push(o.iz.telat >= 2 ? `Terlambat kembali ${o.iz.telat}× (berulang)` : `Terlambat kembali ${o.iz.telat}×`); skor += o.iz.telat * 3 + (o.iz.telat >= 2 ? 4 : 0); }
    if (o.pl.berat) { isu.push(`${o.pl.berat} pelanggaran berat`); skor += o.pl.berat * 8; }
    if (o.pl.sedang) { isu.push(`${o.pl.sedang} pelanggaran sedang`); skor += o.pl.sedang * 4; }
    if (o.pl.ringan) { isu.push(`${o.pl.ringan} pelanggaran ringan`); skor += o.pl.ringan; }
    if (rinciBap && o.pl.bap.length) isu.push(o.pl.bap.map(b => b.pelanggaranNama || b.pelanggaran).filter(Boolean).slice(0, 3).join(", "));
    if (o.iz.n >= 3) { isu.push(`Izin ${o.iz.n}× dalam periode ini`); skor += 1; }
    if (!tanpaBap && o.total >= 50) { isu.push(`Total poin ${o.total}`); skor += 2; }
    const ab = !tanpaBap && o.poinAkhir > 0 ? ambangBerikut(o.poinAkhir) : null;
    if (ab && ab.n - o.poinAkhir <= 10) { isu.push(`Poin ${o.poinAkhir}, ${ab.n - o.poinAkhir} lagi menuju ${ab.t}`); skor += 3; nSp.push(o); }
    if (o.sakit >= 3) { isu.push(`Sakit ${o.sakit}× dalam periode ini`); skor += 3; }
    if (o.sakitLama) { isu.push(`Sakit ${o.sakitLama} hari, belum sembuh`); skor += 5; }
    if (isu.length) ev.perhatian.push({ id: o.s.id, jenis: "santri", nama: o.s.nama, sub: `Kelas ${o.s.kelas} · Asrama ${L.asramaAman(o.s.asrama).nama}`, isu, skor, pj: musyrifSantri(o.s), pondok: L.pondokOfSantri(o.s) });
  });
  ev.perhatian.sort((a, b) => b.skor - a.skor);
  const bersih = d.filter(o => !o.n && !o.iz.telat).length;
  if (d.length && bersih === d.length && !(rb && rb.n)) ev.baik.push({ id: null, jenis: "grup", nama: "Semua santri", sub: `${d.length} santri`, t: "Tidak ada pelanggaran maupun keterlambatan" });
  const K = ev.kesimpulan;
  K.push(`${izin} izin keluar${telat ? `, ${telat} di antaranya terlambat kembali` : ", semuanya kembali tepat waktu"}.`);
  K.push(pel ? `${pel} pelanggaran tercatat${tanpaBap ? "" : ` dari ${d.filter(o => o.n).length} santri`}${sb ? `, ${sb} di antaranya sedang/berat` : ""}.` : "Alhamdulillah, tidak ada pelanggaran tercatat.");
  if (belumKembali.length) K.push(`Saat ini ${belumKembali.length} santri melewati batas waktu izin dan belum kembali.`);
  if (aktif.length) K.push(`${aktif.length} santri sedang izin di luar pondok.`);
  if (ra && ra.spDekat) K.push(`${ra.spDekat} santri poinnya tinggal 10 atau kurang dari batas surat peringatan berikutnya. Namanya ada di akun Wadir Kesantrian.`);
  if (nSp.length) K.push(`${nSp.length} santri poinnya tinggal 10 atau kurang dari batas surat peringatan berikutnya: ${daftarNama(nSp.map(o => ({ nama: o.s.nama, v: o.poinAkhir + " poin" })))}.`);
  if (nSakit || nLama) K.push([nSakit ? `${nSakit} santri sakit 3 kali atau lebih pada periode ini` : "", nLama ? `${nLama} santri sakit lebih dari 7 hari dan belum sembuh` : ""].filter(Boolean).join("; ") + ".");
  ev.rinci = tanpaBap ? null : { kol: ["Santri", "Kelas", "Asrama", "Izin", "Terlambat", "Ringan", "Sedang", "Berat", "Poin periode", "Total poin"],
    rows: d.filter(o => o.n || o.iz.n || o.total).sort((a, b) => b.poin - a.poin || b.iz.n - a.iz.n).map(o => [o.s.nama, o.s.kelas, L.asramaAman(o.s.asrama).nama, o.iz.n, o.iz.telat, o.pl.ringan, o.pl.sedang, o.pl.berat, o.poin, o.total]) };
  ev.catatan = "Pelanggaran berasal dari BAP Kesantrian. Izin dihitung dari tanggal keluar. Total poin = akumulasi sejak awal pemakaian aplikasi. Batas surat peringatan: 25, 50, 75, dan 100 poin. Sakit dihitung dari catatan Kesehatan Santri (tanggal mulai sakit)." + (tanpaBap ? " Rincian BAP dan nama santri dipegang para Wadir; angka BAP di sini berasal dari rekap otomatis per pondok." : "");
  ev.data = d;
  return ev;
}

// ================= MAPEL (KBM & nilai) =================
const namaMp = mp => (L.mapelById(mp) || { nama: mp }).nama;
const pengampuDari = (mp, k) => (L.jadwalAll().find(j => j.mapel === mp && j.kelas === k) || {}).guru || ((L.pengampu(mp, k) || {}).id);
// nilai dibaca dari semester periode itu (v9.7), jadi laporan semester lalu tetap memuat nilainya
export const evMapel = (pairs, rg, o) => L.denganSemester(rg.sampai < L.today() ? rg.sampai : L.today(), () => evMapelDi(pairs, rg, o));
function evMapelDi(pairs, rg, { judul = "Mapel & KBM", nilai = false } = {}) {
  const per = pairs.map(([mp, k]) => { const g = pengampuDari(mp, k), kj = L.kinerjaMapel(g, rg, k); return { mp, k, g, kj, ss: L.santriKelas(k) }; });
  const santri = new Map(), khMemo = new Map(), khDari = (sid, mp) => { const k = sid + "|" + mp; let v = khMemo.get(k); if (!v) khMemo.set(k, (v = L.kehadiranKelas(sid, mp, rg))); return v; };
  const bawahPair = new Map(), belumPair = new Map(); // "mp|k" -> jumlah santri di bawah KKM / nilai belum lengkap (bahan tindak lanjut per kelas/mapel)
  const tambah = (m, key) => m.set(key, (m.get(key) || 0) + 1);
  per.forEach(p => p.ss.forEach(s => { const kh = khDari(s.id, p.mp), na = nilai ? L.nilaiAkhir(s.id, p.mp) : null, key = p.mp + "|" + p.k;
    // v19.8 hanya nilai yang LENGKAP (projek, UTS, UAS, minimal satu aspek) yang dihitung "di bawah KKM"; sisanya "belum lengkap"
    const lengkap = !!na && L.nilaiLengkap(s.id, p.mp);
    let o = santri.get(s.id); if (!o) santri.set(s.id, (o = { s, mps: [], alpa: [], kh: [], bawah: [], belum: [], pj: [] }));
    o.mps.push(p.mp); if (kh.A) { o.alpa.push([namaMp(p.mp), kh.A]); o.pj.push(p.g); } if (kh.pct != null) o.kh.push(kh);
    if (lengkap && na.akhir != null && na.akhir < L.KKM) { o.bawah.push([namaMp(p.mp), na.akhir]); o.pj.push(p.g); tambah(bawahPair, key); }
    if (na && !lengkap) { o.belum.push(namaMp(p.mp)); tambah(belumPair, key); } }));
  const sesi = jml(per, p => p.kj.sesi), absen = jml(per, p => p.kj.absen), jur = jml(per, p => p.kj.jurnal);
  const khAll = rata([...santri.values()].map(o => L.pctGabung(o.kh, rg))), alpa = jml([...santri.values()], o => jml(o.alpa, a => a[1]));
  const bawahN = jml([...santri.values()], o => o.bawah.length), belumN = jml([...santri.values()], o => o.belum.length), lkKh = L.lengkapAbsen(per.map(p => p.kj), "pertemuan");
  const tglSil = [rg.sampai, L.today()].sort()[0], sl = ringkasSilabus(pairs, tglSil), slDari = new Map(sl.rows.map(r => [r.mapel + "|" + r.kelas, r.p])); // kemajuan silabus sampai akhir periode
  const ev = { kunci: "mapel", judul, ikon: "clipboard", kosong: !absen, silabus: { pairs, tgl: tglSil },
    ringkas: [
      { k: "kh", label: "Kehadiran kelas", rcn: { j: "kelas", list: [...santri.values()].map(o => o.s), mapel: Object.fromEntries([...santri.values()].map(o => [o.s.id, o.mps])), rg }, v: khAll, teks: P(khAll), sat: "%", ket: lkKh.teks || undefined, nada: nadaPct(khAll) },
      { k: "tl", label: "Pertemuan terlaksana", v: pct(absen, sesi), teks: P(pct(absen, sesi)), sat: "%", ket: `${absen} dari ${sesi}`, nada: nadaPct(pct(absen, sesi)) },
      { k: "ju", label: "Jurnal terisi", v: pct(jur, sesi), teks: P(pct(jur, sesi)), sat: "%", nada: nadaPct(pct(jur, sesi)) },
      sl.pct != null ? { k: "sl", label: "Materi sesuai silabus", v: sl.pct, teks: P(sl.pct), sat: "%", ket: sl.telat ? `${sl.telat} materi tertinggal` : `${sl.rencana} materi tepat waktu`, nada: nadaPct(sl.pct) } : null,
      nilai ? { k: "kk", label: "Nilai di bawah KKM", v: bawahN, teks: String(bawahN), satLalu: "", naikBaik: false, ket: belumN ? `${belumN} nilai belum lengkap` : undefined, nada: bawahN ? "merah" : "hijau" } : null,
    ].filter(Boolean), kesimpulan: [], perhatian: [], baik: [] };
  santri.forEach(o => {
    const isu = []; let skor = 0;
    o.alpa.forEach(([m, n]) => { isu.push(`Alpa ${n}× di ${m}`); skor += n * 2; });
    o.bawah.forEach(([m, v]) => { isu.push(`${m} ${v} (di bawah KKM)`); skor += 3; });
    if (isu.length) ev.perhatian.push({ id: o.s.id, jenis: "santri", nama: o.s.nama, sub: `Kelas ${o.s.kelas}`, isu, skor, pj: o.pj.find(Boolean) || null, pondok: L.pondokOfSantri(o.s) });
  });
  // pertemuan yang belum diabsen / jurnal kosong / nilai banyak di bawah KKM, per kelas-mapel (bahan evaluasi & tindak lanjut pengampu)
  per.forEach(p => { const kurang = p.kj.sesi - p.kj.absen, jk = p.kj.absen - p.kj.jurnal, bw = bawahPair.get(p.mp + "|" + p.k) || 0, bl = belumPair.get(p.mp + "|" + p.k) || 0, isu = [];
    if (kurang > 0) isu.push(`${kurang} pertemuan belum diabsen`); if (jk > 0) isu.push(`${jk} jurnal kosong`);
    if (bw) isu.push(`${bw} dari ${p.ss.length} santri nilai akhir di bawah KKM ${L.KKM}`);
    if (bl) isu.push(`${bl} santri nilainya belum lengkap`);
    const sp = slDari.get(p.mp + "|" + p.k), ts = sp && sp.status === "disetujui" ? sp.tertinggal : 0; if (ts) isu.push(`${ts} materi silabus tertinggal dari rencana`);
    if (isu.length && (kurang >= 2 || jk >= 2 || bw >= 3 || ts >= 2)) ev.perhatian.push({ id: p.g, jenis: "kelas", subjek: `${p.mp}-${p.k}`, nama: `${namaMp(p.mp)} · Kelas ${p.k}`, sub: (L.staffById(p.g) || {}).nama || "Belum ada pengampu", isu, skor: kurang * 2 + jk + bw * 3 + ts, pj: p.g || null, pondok: L.pondokKelas(p.k) }); });
  ev.perhatian.sort((a, b) => b.skor - a.skor);
  per.filter(p => p.kj.sesi >= 2 && p.kj.absen === p.kj.sesi && p.kj.jurnal === p.kj.sesi).forEach(p => ev.baik.push({ id: p.g, jenis: "kelas", nama: `${namaMp(p.mp)} · Kelas ${p.k}`, sub: (L.staffById(p.g) || {}).nama || "", t: "Semua pertemuan terlaksana dan jurnal lengkap" }));
  const K = ev.kesimpulan;
  if (ev.kosong) K.push("Belum ada pertemuan yang diabsen pada periode ini.");
  else {
    K.push(`${absen} dari ${sesi} pertemuan terjadwal sudah terlaksana (${P(pct(absen, sesi))}); jurnal terisi ${P(pct(jur, sesi))}.`);
    K.push(`Kehadiran santri di kelas ${P(khAll)}${alpa ? `, dengan ${alpa} kali alpa` : ", tanpa alpa"}${lkKh.sesi ? ` (${lkKh.teks})` : ""}.`);
    const sering = [...santri.values()].map(o => ({ nama: o.s.nama, n: jml(o.alpa, a => a[1]) })).filter(x => x.n >= 2).sort((a, b) => b.n - a.n).map(x => ({ nama: x.nama, v: x.n + "×" }));
    if (sering.length) K.push(`Santri yang alpa 2 kali atau lebih: ${daftarNama(sering)}.`);
    if (sl.rows.some(r => r.p.total)) K.push(`Silabus: ${sl.setuju} dari ${sl.total} sudah disetujui${sl.belum ? `, ${sl.belum} belum disusun` : ""}${sl.telat ? `; ${sl.telat} materi tertinggal dari rencana` : ""}.`);
    if (nilai) { if (bawahN) { const top = [...bawahPair.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([key, n]) => { const [mp, k] = key.split("|"); return `${namaMp(mp)} Kelas ${k} (${n})`; });
        K.push(`${bawahN} nilai akhir yang sudah lengkap masih di bawah KKM ${L.KKM}, terbanyak di ${top.join(", ")}.`); } else K.push(`Semua nilai akhir yang sudah lengkap mencapai KKM ${L.KKM}.`);
      if (belumN) K.push(`${belumN} nilai belum lengkap (projek, UTS, UAS, atau aspek belum diisi), jadi belum dihitung di bawah KKM atau tidak.`); }
  }
  ev.rinci = { kol: ["Mapel", "Kelas", "Pengampu", "Terlaksana", "Jurnal", "Kehadiran santri", "Alpa", ...(nilai ? ["Di bawah KKM"] : [])],
    rows: per.map(p => { const ks = p.ss.map(s => khDari(s.id, p.mp)); const baris = [namaMp(p.mp), p.k, (L.staffById(p.g) || {}).nama || "—", `${p.kj.absen}/${p.kj.sesi}`, `${p.kj.jurnal}/${p.kj.sesi}`, P(rata(ks.map(x => x.pct))), jml(ks, x => x.A)];
      if (nilai) { const bl = belumPair.get(p.mp + "|" + p.k) || 0; baris.push(`${bawahPair.get(p.mp + "|" + p.k) || 0}/${p.ss.length}${bl ? ` (${bl} belum lengkap)` : ""}`); } return baris; }) };
  ev.catatan = `Terlaksana = pertemuan yang sudah diabsen dibanding jadwal pada hari KBM aktif. Kehadiran santri = hadir dibagi pertemuan yang sudah diabsen (pertemuan yang belum diabsen tidak dihitung); jumlah pertemuan yang sudah diabsen ditulis di sampingnya, dan "data belum lengkap" bila kurang dari 80%.${nilai ? ` Nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran; KKM ${L.KKM}. Hanya nilai yang lengkap (projek, UTS, UAS, dan minimal satu aspek) yang dihitung di bawah KKM; yang lain ditulis "belum lengkap".` : ""}`;
  return ev;
}

// ================= KINERJA GURU =================
// Untuk tiap guru: absen halaqah, KBM terlaksana, jurnal, mutaba'ah terisi, ceklis musyrif, izin.
export function kinerjaStaf(g, rg) {
  const tugas = [], hq = L.HALAQAH.filter(h => h.guru === g.id), asr = L.ASRAMA.filter(a => a.musyrif === g.id);
  // b = bidang Wadir yang membawahi tugas itu (untuk penanggung jawab tindak lanjut kinerja)
  hq.forEach(h => { const k = L.kinerjaHalaqah(h.id, rg); if (k.sesi) tugas.push({ t: `Absen ${h.nama}`, v: k.pct, ket: `${k.isi}/${k.sesi} sesi`, b: "wadir_tahfidz" }); });
  if ((g.ajar || []).length || L.jadwalAll().some(j => j.guru === g.id)) { const k = L.kinerjaMapel(g.id, rg); if (k.sesi) { tugas.push({ t: "KBM terlaksana", v: k.pct, ket: `${k.absen}/${k.sesi} pertemuan`, b: "wadir_kurikulum" }); tugas.push({ t: "Jurnal mengajar", v: k.pctJ, ket: `${k.jurnal}/${k.sesi}`, b: "wadir_kurikulum" }); } }
  asr.forEach(a => { const k = L.kinerjaMut(a.id, rg); if (k.target) tugas.push({ t: `Mutaba'ah ${a.nama}`, v: k.pct, ket: `${k.isi}/${k.target} santri-hari`, b: "wadir_kesantrian" });
    const c = rekapKhidmah(g.id, rg); if (c.pct != null) tugas.push({ t: "Ceklis musyrif", v: c.pct, ket: `${c.hariIsi}/${c.hari} hari`, b: "wadir_kesantrian" }); });
  const rh = L.rentangHitung(rg), izin = rh.kosong ? [] : all("izinGuru").filter(i => i.guru === g.id && i.tanggal >= rh.dari && i.tanggal <= rh.sampai);
  return { g, tugas, izin, skor: rata(tugas.map(x => x.v)) };
}
// v6.98: nilai Kinerja Ustadz (budaya kerja) dipasang oleh kinerja.js (tanpa impor melingkar); tampil pada laporan/rekap bulanan
let _nilaiKinerja = null;
export const pasangNilaiKinerja = f => (_nilaiKinerja = f);
export function evKinerja(staf, rg, { judul = "Kinerja guru" } = {}) {
  const d = staf.map(g => kinerjaStaf(g, rg)).filter(x => x.tugas.length || x.izin.length);
  const sk = rata(d.map(x => x.skor)), izin = jml(d, x => x.izin.length);
  const ev = { kunci: "kinerja", judul, ikon: "users", kosong: !d.length,
    ringkas: [
      { k: "sk", label: "Rata-rata tugas terisi", v: sk, teks: P(sk), sat: "%", nada: nadaPct(sk) },
      { k: "pn", label: "Guru 90% ke atas", v: d.filter(x => x.skor != null && x.skor >= 90).length, teks: `${d.filter(x => x.skor != null && x.skor >= 90).length}/${d.length}`, satLalu: " guru", nada: "hijau" },
      { k: "iz", label: "Izin guru", v: izin, teks: `${izin}×`, satLalu: "×", naikBaik: false, nada: "biru" },
    ], kesimpulan: [], perhatian: [], baik: [] };
  d.forEach(x => {
    const kurang = x.tugas.filter(t => t.v != null && t.v < 80);
    if (kurang.length) { const low = [...kurang].sort((a, b) => a.v - b.v)[0], pd = L.pondokStaff(x.g)[0] || null, w = low.b || "wadir_tahfidz";
      ev.perhatian.push({ id: x.g.id, jenis: "guru", nama: x.g.nama, sub: L.ROLE_LABEL ? (x.g.roles || []).map(r => L.ROLE_LABEL[r] || r).join(", ") : "", isu: kurang.map(t => `${t.t} ${t.v}% (${t.ket})`), skor: jml(kurang, t => 100 - t.v),
        pj: (wadirUntuk(w, pd) || {}).id || null, pondok: pd, wadir: w }); }
    if (x.tugas.length && x.tugas.every(t => t.v != null && t.v >= 95)) ev.baik.push({ id: x.g.id, jenis: "guru", nama: x.g.nama, sub: x.tugas.map(t => t.t).join(" · "), t: "Semua tugas terisi 95% ke atas", skor: x.skor });
  });
  ev.perhatian.sort((a, b) => b.skor - a.skor); ev.baik.sort((a, b) => b.skor - a.skor);
  const K = ev.kesimpulan;
  if (ev.kosong) K.push("Belum ada tugas guru yang bisa dinilai pada periode ini.");
  else {
    K.push(`Rata-rata tugas input guru terisi ${P(sk)}; ${ev.baik.length} guru menyelesaikan semua tugasnya 95% ke atas.`);
    if (ev.perhatian.length) K.push(`${ev.perhatian.length} guru masih di bawah 80% pada salah satu tugas: ${daftarNama(ev.perhatian.map(p => ({ nama: p.nama, v: p.isu[0].split(" (")[0].replace(/^.* (\d+%)$/, "$1") })))}.`);
    if (izin) K.push(`${izin} izin guru tercatat pada periode ini.`);
  }
  ev.rinci = { kol: ["Guru", "Tugas", "Terisi", "Keterangan", "Izin"], rows: d.flatMap(x => (x.tugas.length ? x.tugas : [{ t: "—", v: null, ket: "" }]).map((t, i) => [i ? "" : x.g.nama, t.t, P(t.v), t.ket, i ? "" : x.izin.length])) };
  const bulanan = rg.dari && rg.dari.slice(8) === "01" && rg.sampai && L.addDays(rg.sampai, 1).slice(8) === "01" && rg.dari.slice(0, 7) === rg.sampai.slice(0, 7);
  if (_nilaiKinerja && bulanan && d.length) {
    const nk = d.map(x => _nilaiKinerja(L.staffById(x.g.id) || x.g, rg.dari.slice(0, 7))).map(r => (r ? r.total : null)), rt = rata(nk);
    if (rt != null) { ev.ringkas.splice(1, 0, { k: "nk", label: "Nilai kinerja (budaya kerja)", v: rt, teks: String(rt), nada: rt >= 80 ? "hijau" : rt >= 65 ? "emas" : "merah" });
      K.push(`Rata-rata nilai kinerja budaya kerja ${rt} (rincian per ustadz di menu Kinerja).`);
      ev.rinci.kol.push("Nilai kinerja"); let i = -1; ev.rinci.rows.forEach(r => { if (r[0]) i++; r.push(r[0] && nk[i] != null ? nk[i] : ""); }); }
  }
  ev.catatan = "Terisi = input yang dikerjakan dibanding yang seharusnya pada hari aktif (absen halaqah per sesi, absen & jurnal per pertemuan, mutaba'ah per santri per hari, ceklis musyrif per hari).";
  return ev;
}

// ================= WALI SANTRI (satu ananda) =================
export function evAnanda(s, rg, { jenis = "pekanan" } = {}) {
  const t = tahfidzSantri(s, rg, jenis), m = mutSantri(s, rg), iz = L.izinDalam(s.id, rg), kk = L.kehadiranKelas(s.id, null, rg), h = L.hafalan(s);
  const ev = { kunci: "ananda", judul: "Perkembangan ananda", ikon: "heart", kosong: !t.hadir && !m.m.isi && !kk.tot,
    ringkas: [
      { k: "zi", label: "Hafalan baru", v: Math.round(t.x.zBaris / 15 * 10) / 10, teks: t.iq ? "Iqro'" : hal(t.x.zBaris), satLalu: " hal", ket: t.iq ? "" : `target ${L.fmtHal(t.tg / 15)}`, nada: t.capai ? "hijau" : "emas" },
      { k: "kh", label: "Hadir halaqah", rcn: { j: "halaqah", sid: s.id, rg }, v: t.kh.pct, teks: P(t.kh.pct), sat: "%", nada: nadaPct(t.kh.pct) },
      { k: "ib", label: "Ibadah", rcn: { j: "mut", sid: s.id, rg }, v: m.m.ibadah, teks: P(m.m.ibadah), sat: "%", nada: nadaPct(m.m.ibadah) },
      { k: "kk", label: "Hadir kelas", rcn: { j: "kelas", sid: s.id, rg }, v: kk.pct, teks: P(kk.pct), sat: "%", nada: nadaPct(kk.pct) },
    ], kesimpulan: [], perhatian: [], baik: [] };
  const nm = s.panggilan || s.nama.split(" ")[0], K = ev.kesimpulan;
  if (ev.kosong) K.push("Belum ada catatan pada periode ini.");
  else {
    K.push(t.iq ? `${nm} sedang belajar Iqro'. Total hafalan saat ini ${L.fmtJumlah(h)}.` : `${nm} menambah hafalan ${hal(t.x.zBaris)} (target ${L.fmtHal(t.tg / 15)}). Total hafalan saat ini ${L.fmtJumlah(h)}${h.khatam ? "" : `, sedang Juz ${h.aktif}`}.`);
    if (!t.iq && t.tanpaZ) K.push(`Ada ${t.tanpaZ} hari ${nm} hadir halaqah tetapi belum setor hafalan baru.`);
    if (m.m.ibadah != null) K.push(`Mutaba'ah ibadah ${P(m.m.ibadah)} dan adab ${P(m.m.adab)}.${m.sering[0] && m.m.isi && m.sering[0][1] / m.m.isi >= 0.5 ? ` Yang paling sering terlewat: ${singkatIbadah(m.sering[0][0])}.` : ""}`);
    if (iz.n) K.push(`${iz.n} kali izin keluar${iz.telat ? `, ${iz.telat} kali terlambat kembali` : ""}.`);
  }
  if (t.capai) ev.baik.push({ id: s.id, jenis: "santri", nama: nm, sub: "", t: "Target hafalan periode ini tercapai" });
  if (t.x.tasmiLulus.length) ev.baik.push({ id: s.id, jenis: "santri", nama: nm, sub: "", t: `Lulus tasmi' juz ${t.x.tasmiLulus.join(", ")}` });
  if (m.nilai != null && m.nilai >= 90) ev.baik.push({ id: s.id, jenis: "santri", nama: nm, sub: "", t: "Ibadah dan adab sangat baik" });
  const isu = [];
  if (t.kh.A) isu.push(`Tidak hadir halaqah tanpa keterangan ${t.kh.A} kali`);
  if (!t.iq && t.tg > 0 && t.x.zBaris < t.tg / 2) isu.push("Hafalan baru masih di bawah setengah target");
  if (m.m.ibadah != null && m.m.ibadah < 75) isu.push("Ibadah harian perlu dikuatkan");
  if (kk.A) isu.push(`Tidak hadir di kelas tanpa keterangan ${kk.A}×`);
  if (isu.length && !ev.kosong) ev.perhatian.push({ id: s.id, jenis: "santri", nama: nm, sub: "Mohon doa dan dukungan dari rumah", isu, skor: 1 });
  ev.labelPerhatian = "Perlu perhatian bersama"; ev.labelBaik = "Alhamdulillah";
  ev.catatan = "Ringkasan otomatis dari catatan ustadz di aplikasi. Untuk penjelasan lebih lanjut silakan menghubungi wali asrama.";
  return ev;
}

// ---------- pembungkus: hitung + bandingkan dengan periode lalu ----------
// v19.8 kunci periode untuk status tindak lanjut (mk_tindakLanjut): "<jenis>-<tanggal awal>", mis. "bulanan-2026-12-01"
export const kunciPeriode = (jenis, rg) => (rg && jenis && jenis !== "rentang" ? `${jenis}-${rg.dari}` : null);
export function denganLalu(fn, jenis, rg) {
  const ev = fn(rg), rl = rgSebelum(jenis, rg);
  ev.periode = { jenis, rg, kunci: kunciPeriode(jenis, rg) };
  if (rl) { try { const lb = LALU_LABEL[jenis] || "periode lalu", rs = rgSebanding(rg, rl), rh = rs && L.rentangHitung(rs), utuh = rs && !rh.kosong && rh.dari === rs.dari, evL = fn(rl);
    tempelLalu(ev, evL, rs ? (utuh ? fn(rs) : false) : null, rs ? `${rs.label} (${lb}, hari yang sama)` : null); ev.laluLabel = lb;
    // daftar "perlu tindak lanjut" periode lalu (untuk "Tindak lanjut bulan lalu: X selesai, Y belum")
    ev.perhatianLalu = { kunci: kunciPeriode(jenis, rl), label: lb, rg: rl, items: evL.perhatian || [] }; } catch (e) { } }
  return ev;
}
export { DATA };
