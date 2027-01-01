// Alat (function calling) Asisten AI: AI boleh mencari sendiri ke database aplikasi, lintas modul & lintas akun.
// Hak baca (keputusan pengguna):
//   - Semua ustadz: data santri mana pun lintas modul (hafalan, setoran, absen, mutaba'ah, kelas, nilai, izin, jumlah pelanggaran).
//   - Kinerja guru lain & rincian BAP: hanya pimpinan (Wadir, Mudir, Yayasan, Admin). Wali asrama boleh rincian BAP santri asramanya.
//   - Wali santri: hanya ananda sendiri.
// Semua alat hanya MEMBACA. Hasil dipotong agar ringkas.
import { bolehLihat, lihatSemua, bacaBeda } from "./jejak.js";
import { namaPelaku } from "./s_koreksi.js";
import { all, get, tungguLama, mintaLog } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { nav } from "./ui.js";
import { me } from "./common.js";
import { aksesBap } from "./rekap_pimpinan.js";
import { evTahfidz, evAsrama, evKesantrian, evMapel, evKinerja, evAnanda, denganLalu, mutSantri, tahfidzSantri } from "./evaluasi.js";
import { daftarTerbit, susunLaporan, teksLaporan } from "./laporan.js";
import { dokumenUntukAI } from "./dokumen.js";

const PIMPINAN = ["wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "mudir", "yayasan"]; // v21.3 tanpa Admin
const wali = () => nav.user && nav.user.kind === "wali";
const pimpinan = () => { const m = me(); return !!m && (m.roles || []).some(r => PIMPINAN.includes(r)); };
// v19.8 batas per peran (sama dengan layar): akun Yayasan saja = angka per pondok tanpa nama santri/guru; Mudir satu pondok = pondoknya saja
// untuk evaluasi & kinerja; biodata (No. HP orang tua, alamat) hanya pimpinan & wali asrama santri itu.
const yayasanSaja = () => { const m = me(); return !!m && (m.roles || []).includes("yayasan") && (m.roles || []).every(r => r === "yayasan"); };
const ALAT_YAYASAN = ["ringkasan_pondok", "struktur_pondok", "kalender", "pengumuman", "pengetahuan_pondok", "laporan_berkala", "jadwal"];
const pondokMudir = () => { const m = me(); return m && (m.roles || []).includes("mudir") && !(m.roles || []).some(r => /^wadir_(tahfidz|kurikulum)$/.test(r)) ? L.mudirPondok(m) : null; };
const bioBoleh = s => { if (wali()) return s && s.id === nav.user.id; const m = me(); if (!m) return false; if ((m.roles || []).some(r => r === "admin" || (r !== "yayasan" && PIMPINAN.includes(r)))) return true; return L.ASRAMA.some(a => a.musyrif === m.id && a.id === s.asrama); };
const norm = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const P = v => (v == null ? null : v + "%");

// ---------- periode ----------
export function bacaPeriode(p) {
  const t = L.today(), s = String(p || "bulan_ini").trim().toLowerCase();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})\s*(?:\.\.|s\/d|sampai|-|–)\s*(\d{4}-\d{2}-\d{2})$/);
  // v19.8 rentang tanggal bebas punya jenis sendiri: target ziyadah lewat L.targetBaris, pembanding = rentang sama panjang tepat sebelumnya
  if (m) return { jenis: "rentang", rg: { dari: m[1], sampai: m[2], label: `${L.fmtShort(m[1])} – ${L.fmtShort(m[2])}` } };
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { jenis: "harian", rg: L.periodeRange("harian", s) };
  if (/^\d{4}-\d{2}$/.test(s)) return { jenis: "bulanan", rg: L.periodeRange("bulanan", s + "-01") };
  const peta = { hari_ini: ["harian", t], kemarin: ["harian", L.addDays(t, -1)], pekan_ini: ["pekanan", t], pekan_lalu: ["pekanan", L.addDays(t, -7)], bulan_ini: ["bulanan", t],
    bulan_lalu: ["bulanan", L.addDays(L.periodeRange("bulanan", t).dari, -1)], mid: ["mid", t], semester: ["semester", t], tahun: ["tahunan", t], tahunan: ["tahunan", t] };
  const [jenis, ref] = peta[s] || peta.bulan_ini;
  return { jenis, rg: L.periodeRange(jenis, ref) };
}
const labelRg = rg => { const rh = L.rentangHitung(rg); return `${rg.label}${rh.kosong ? " (belum ada hari yang dihitung)" : ` (${rh.dari} s/d ${rh.sampai})`}`; };

// ---------- pencarian santri / guru ----------
function cariSantriNama(q) {
  const list = L.santriList();
  if (!q) return [];
  const byId = list.find(s => s.id === q || s.nis === q); if (byId) return [byId];
  const n = norm(q), kata = n.split(" ").filter(Boolean);
  const pas = list.filter(s => norm(s.nama) === n || norm(s.panggilan) === n);
  if (pas.length) return pas;
  return list.filter(s => { const h = norm(`${s.nama} ${s.panggilan || ""}`); return kata.every(k => h.includes(k)); });
}
function satuSantri(q) {
  if (wali()) { const s = L.santriById(nav.user.id); return { s }; }
  const h = cariSantriNama(q);
  if (!h.length) return { galat: `Santri "${q}" tidak ditemukan. Pakai cari_santri untuk mencari dengan kata lain.` };
  if (h.length > 1) return { galat: "Ada beberapa santri yang cocok; sebutkan yang mana.", kandidat: h.slice(0, 12).map(ringkasSantri) };
  return { s: h[0] };
}
function cariStaf(q) {
  const n = norm(q).replace(/^(ust|ustadz|ustadzah|ustdzh|ustz)\s+/, ""); if (!n) return [];
  return L.staffAktif().filter(st => st.id !== "admin" && norm(`${st.nama} ${st.pendek || ""} ${st.id}`).includes(n));
}
const ringkasSantri = s => { const h = L.hafalan(s); return { id: s.id, nama: s.nama, panggilan: s.panggilan || null, kelas: s.kelas, pondok: L.pondokOfSantri(s), asrama: L.asramaAman(s.asrama).nama, halaqah: L.namaHalaqah(s), total_hafalan: L.fmtJumlah(h), juz_aktif: h.khatam ? "khatam" : h.aktif }; };
const jabatan = st => (st.roles || []).map(r => L.ROLE_LABEL[r] || r).join(", ");

// ---------- evaluasi ringkas untuk AI ----------
const kemas = (ev, maks = 30) => ({ judul: ev.judul, periode_lalu: ev.laluLabel || null,
  angka: ev.ringkas.map(r => ({ aspek: r.label, nilai: r.teks, periode_lalu: r.lalu ?? null, ...(r.laluLabel ? { dibanding: r.laluLabel } : {}), keterangan: r.ket || null })), kesimpulan: ev.kesimpulan,
  perlu_tindak_lanjut: ev.perhatian.slice(0, maks).map(p => ({ nama: p.nama, keterangan: p.sub, masalah: p.isu })), jumlah_perlu_tindak_lanjut: ev.perhatian.length,
  kabar_baik: ev.baik.slice(0, 15).map(p => ({ nama: p.nama, capaian: p.t })), cara_hitung: ev.catatan });

function lingkupSantri(a) {
  let l = L.santriList();
  if (a.pondok) l = l.filter(s => L.pondokOfSantri(s) === String(a.pondok));
  if (a.kelas) l = l.filter(s => norm(s.kelas) === norm(a.kelas));
  if (a.halaqah) { const n = norm(a.halaqah).replace(/^halaqah /, ""); const hq = L.HALAQAH.filter(h => norm(h.nama).includes(n) || norm((L.staffById(h.guru) || {}).nama).includes(n)); l = l.filter(s => hq.some(h => h.id === s.halaqah)); }
  if (a.asrama) { const n = norm(a.asrama).replace(/^asrama /, ""); const as = L.ASRAMA.filter(x => norm(x.nama).includes(n) || norm((L.staffById(x.musyrif) || {}).nama).includes(n)); l = l.filter(s => as.some(x => x.id === s.asrama)); }
  return l;
}
// v19.9 Mudir & Yayasan: rekap saja (rincian BAP hanya akun yang memuatnya)
const bapBoleh = s => { if (!aksesBap()) return false; if (pimpinan() && !yayasanSaja()) return true; const m = me(); return !!m && L.ASRAMA.some(a => a.musyrif === m.id && a.id === s.asrama); };

// ---------- pelaksana ----------
const ALAT = {
  ulang_tahun(a) {
    if (wali()) return { galat: "Tidak tersedia untuk akun wali." };
    const n = Math.min(Math.max(Number(a.hari) || 30, 1), 366), T = L.today(), hasil = [];
    const jarak = tgl => { if (!tgl || !/^\d{4}-\d{2}-\d{2}/.test(tgl)) return null; for (let i = 0; i <= n; i++) { const d = L.addDays(T, i); if (d.slice(5, 10) === String(tgl).slice(5, 10)) return { i, d }; } return null; };
    const umurPada = (tgl, d) => Number(d.slice(0, 4)) - Number(String(tgl).slice(0, 4));
    if (a.siapa !== "guru") L.santriList().forEach(s => { const lh = L.lahirSantri(s); if (lh.contoh) return; const j = jarak(lh.tgl); if (j) hasil.push({ nama: s.nama, status: `santri kelas ${s.kelas}`, tanggal: L.fmtTgl(j.d, false), hari_lagi: j.i, usia_ke: umurPada(lh.tgl, j.d) }); });
    if (a.siapa !== "santri") L.STAFF.forEach(st => { const lh = (get("profil", st.id) || {}).tglLahir || st.tglLahir || st.lahir; const j = jarak(lh); if (j) hasil.push({ nama: st.nama, status: "ustadz/staf", tanggal: L.fmtTgl(j.d, false), hari_lagi: j.i, usia_ke: umurPada(lh, j.d) }); });
    hasil.sort((x, y) => x.hari_lagi - y.hari_lagi);
    return { rentang: `hari ini s.d. ${n} hari ke depan`, jumlah: hasil.length, milad: hasil.slice(0, 80), catatan: "hari_lagi 0 = hari ini. Ustadz yang belum mengisi tanggal lahir di Profil tidak ikut terhitung." };
  },
  cari_santri(a) {
    if (wali()) return { santri: [ringkasSantri(L.santriById(nav.user.id))] };
    const ok = new Set(lingkupSantri(a).map(s => s.id)); let l = (a.kata ? cariSantriNama(a.kata) : L.santriList()).filter(s => ok.has(s.id));
    return { jumlah: l.length, santri: l.slice(0, 60).map(ringkasSantri), dipotong: l.length > 60 };
  },
  rincian_santri(a) {
    const r = satuSantri(a.santri); if (!r.s) return r; const s = r.s, { jenis, rg } = bacaPeriode(a.periode);
    const t = tahfidzSantri(s, rg, jenis), m = mutSantri(s, rg), iz = L.izinDalam(s.id, rg), pl = L.pelanggaranDalam(s.id, rg), h = L.hafalan(s), c = L.capaianJuz(s), ts = L.tahsinStatus(s);
    const kelas = DATA.mapel.map(mp => { const k = L.kehadiranKelas(s.id, mp.id, rg), n = L.nilaiAkhir(s.id, mp.id) || {}; return { mapel: mp.nama, kehadiran: P(k.pct), alpa: k.A, pertemuan_diabsen: k.tot, nilai_akhir: n.akhir ?? null, uts: n.uts ?? null, uas: n.uas ?? null, pas: n.pas ?? null }; }).filter(x => x.pertemuan_diabsen || x.nilai_akhir != null);
    const setoran = L.setoranSantri(s.id).slice(-12).reverse().map(x => ({ tanggal: x.tanggal, jenis: x.jenis, juz: x.juz || null, baris: x.jenis === "ziyadah" ? Math.max(0, (x.sesudah || 0) - (x.sebelum || 0)) : null, halaman: x.jenis === "murojaah" ? `${x.halDari}-${x.halSampai}` : null, nilai: x.nilai ?? null, lulus: x.lulus !== false }));
    return { santri: ringkasSantri(s), periode: labelRg(rg),
      tahfidz: { tahsin: ts ? ts.label : null, capaian_target_semester: `${c.juz} dari ${c.target} juz (${c.pct}%)`, kehadiran_halaqah: P(t.kh.pct), hadir: t.kh.H, terlambat: t.kh.T, sakit: t.kh.S, izin: t.kh.I, alpa: t.kh.A, sesi_belum_diabsen: t.kh.kosong,
        ziyadah_periode: L.fmtHal(t.x.zBaris / 15), target_periode: t.iq ? null : `${L.fmtHal(t.tg / 15)}${t.tgHari != null ? ` (${t.tgHari} hari aktif)` : ""}`, hari_hadir: t.hadir, hari_tidak_setor_ziyadah: t.iq ? null : t.tanpaZ, tanggal_tidak_setor: t.tglTanpaZ.slice(-10),
        hari_tanpa_murojaah: t.iq ? null : t.tanpaM, murojaah_halaman: t.x.muroHal, ziyadah_diulang: t.ulang, manzil: t.x.manzil, tasmi_lulus_juz: t.x.tasmiLulus, setoran_terakhir: setoran },
      mutabaah: { ibadah: P(m.m.ibadah), adab: P(m.m.adab), hari_diisi: m.m.isi, hari_kosong: m.m.kosong, sering_terlewat: m.sering.slice(0, 5).map(([n, k]) => `${n} (${k}x)`) },
      kelas, kesantrian: { izin_keluar: iz.n, terlambat_kembali: iz.telat, sedang_izin: L.sedangIzin(s.id), pelanggaran: { ringan: pl.ringan, sedang: pl.sedang, berat: pl.berat, poin_periode: pl.poinRingan + pl.poinSB, total_poin: L.poinSantri(s.id).total },
        rincian_bap: !wali() && bapBoleh(s) ? pl.bap.map(b => ({ tanggal: b.tanggal, pelanggaran: b.pelanggaranNama || b.pelanggaran, tingkat: b.tingkat || null, poin: b.poin || 0, tindakan: b.tindakan || null })) : "hanya untuk pimpinan / wali asrama santri ini" },
      total_hafalan: L.fmtJumlah(h) };
  },
  evaluasi(a) {
    const pm = pondokMudir(); if (pm && pm.length === 1) a = { ...a, pondok: pm[0] }; // v19.8 Mudir satu pondok
    const { jenis, rg } = bacaPeriode(a.periode), b = a.bidang;
    if (wali()) { const s = L.santriById(nav.user.id); return { periode: labelRg(rg), ...kemas(denganLalu(x => evAnanda(s, x, { jenis }), jenis, rg)) }; }
    const ss = lingkupSantri(a);
    let ev;
    if (b === "tahfidz") ev = denganLalu(x => evTahfidz(ss, x, { jenis }), jenis, rg);
    else if (b === "mutabaah") ev = denganLalu(x => evAsrama(ss, x), jenis, rg);
    else if (b === "kesantrian") ev = denganLalu(x => evKesantrian(ss, x, { rinciBap: pimpinan() }), jenis, rg);
    else if (b === "kbm") {
      let pairs = [...new Map(L.jadwalAll().map(j => [`${j.mapel}|${j.kelas}`, [j.mapel, j.kelas]])).values()];
      if (a.kelas) pairs = pairs.filter(([, k]) => norm(k) === norm(a.kelas)); if (a.pondok) pairs = pairs.filter(([, k]) => L.pondokKelas(k) === String(a.pondok));
      if (a.mapel) { const n = norm(a.mapel); pairs = pairs.filter(([mp]) => norm((L.mapelById(mp) || {}).nama).includes(n)); }
      ev = denganLalu(x => evMapel(pairs, x, { nilai: ["mid", "semester", "tahunan"].includes(jenis) || !!a.dengan_nilai }), jenis, rg);
    } else if (b === "kinerja_guru") {
      let st = L.staffAktif().filter(x => x.id !== "admin");
      if (!pimpinan()) st = st.filter(x => x.id === (me() || {}).id);
      if (a.guru) st = st.filter(x => cariStaf(a.guru).includes(x));
      if (a.pondok) st = st.filter(x => L.pondokStaff(x).includes(String(a.pondok)));
      ev = denganLalu(x => evKinerja(st, x), jenis, rg);
      if (!pimpinan()) ev.catatan_akses = "Akun ini hanya boleh melihat kinerjanya sendiri.";
    } else return { galat: "bidang harus salah satu: tahfidz, mutabaah, kesantrian, kbm, kinerja_guru" };
    return { periode: labelRg(rg), lingkup: { santri: ss.length, pondok: a.pondok || "semua", kelas: a.kelas || null, halaqah: a.halaqah || null, asrama: a.asrama || null }, ...kemas(ev, a.maks || 30), ...(ev.catatan_akses ? { catatan_akses: ev.catatan_akses } : {}) };
  },
  riwayat_setoran(a) {
    const { rg } = bacaPeriode(a.periode || "pekan_ini"), rh = L.rentangHitung(rg);
    let ss = wali() ? [L.santriById(nav.user.id)] : a.santri ? cariSantriNama(a.santri) : lingkupSantri(a);
    const ids = new Set(ss.map(s => s.id));
    const l = all("setoran").filter(x => ids.has(x.santri) && x.tanggal >= rh.dari && x.tanggal <= rh.sampai && (!a.jenis || x.jenis === a.jenis)).sort((x, y) => (y.tanggal || "").localeCompare(x.tanggal || ""));
    return { periode: labelRg(rg), jumlah: l.length, dipotong: l.length > 150, setoran: l.slice(0, 150).map(x => ({ santri: L.santriAman(x.santri).nama, tanggal: x.tanggal, sesi: x.sesi || null, jenis: x.jenis, juz: x.juz || null, baris: x.jenis === "ziyadah" ? Math.max(0, (x.sesudah || 0) - (x.sebelum || 0)) : null, halaman: x.jenis === "murojaah" ? `${x.halDari}-${x.halSampai}` : null, nilai: x.nilai ?? null, lulus: x.lulus !== false, guru: (L.staffById(x.guru) || {}).nama || null })) };
  },
  absensi(a) {
    const { rg } = bacaPeriode(a.periode || "pekan_ini"), rh = L.rentangHitung(rg); if (rh.kosong) return { galat: "Periode belum berjalan." };
    let ss = wali() ? [L.santriById(nav.user.id)] : a.santri ? cariSantriNama(a.santri) : lingkupSantri(a); ss = ss.slice(0, 40);
    const jenis = a.jenis || "halaqah", hari = L.hariRentang(rh.dari, rh.sampai);
    if (jenis === "kelas") return { periode: labelRg(rg), absen: ss.map(s => ({ santri: s.nama, kelas: s.kelas, catatan: hari.flatMap(t => L.jadwalHari(t).filter(j => j.kelas === s.kelas).map(j => { const v = L.statusKelas(s.id, j, t); return v && v !== "H" ? `${t} ${(L.mapelById(j.mapel) || {}).nama}: ${v}` : null; })).filter(Boolean) })), kode: "T=terlambat (tetap masuk), S=sakit, I=izin, A=alpa (hanya yang bukan hadir tepat waktu ditampilkan)" };
    return { periode: labelRg(rg), absen: ss.map(s => ({ santri: s.nama, halaqah: L.namaHalaqah(s), catatan: hari.flatMap(t => L.sesiAktif(t, L.pondokOfSantri(s)).map(se => { const v = L.statusHalaqah(s, t, se), d = v || get("absenHalaqah", L.halaqahKey(s.halaqah, t, se)); return d ? (v && v !== "H" ? `${t} ${se}: ${v}` : null) : `${t} ${se}: belum diabsen guru`; })).filter(Boolean) })), kode: "T=terlambat (tetap ikut halaqah), S=sakit, I=izin, A=alpa (hanya sesi yang bukan hadir tepat waktu / belum diabsen yang ditampilkan)" };
  },
  data_guru(a) {
    if (wali()) return { galat: "Tidak tersedia untuk akun wali." };
    const l = a.nama ? cariStaf(a.nama) : L.staffAktif().filter(x => x.id !== "admin");
    return { jumlah: l.length, guru: l.slice(0, 60).map(st => ({ nama: st.nama, jabatan: jabatan(st), pondok: L.pondokStaff(st).join(", ") || null, halaqah: L.HALAQAH.filter(h => h.guru === st.id).map(h => `${h.nama} (${L.santriHalaqah(h.id).length} santri)`), asrama_binaan: L.ASRAMA.filter(x => x.musyrif === st.id).map(x => x.nama), mengajar: (st.ajar || []).map(([mp, k]) => `${(L.mapelById(mp) || {}).nama} ${k}`) })),
      catatan: pimpinan() ? "Untuk kinerja pakai evaluasi bidang kinerja_guru." : "Kinerja guru lain hanya bisa dilihat pimpinan." };
  },
  jadwal(a) {
    if (wali()) a = { hari: a.hari, kelas: anak().kelas };
    let l = L.jadwalAll(); if (a.hari) l = l.filter(j => norm(j.hari) === norm(a.hari)); if (a.kelas) l = l.filter(j => norm(j.kelas) === norm(a.kelas)); if (a.guru) { const g = cariStaf(a.guru).map(x => x.id); l = l.filter(j => g.includes(j.guru)); }
    return { jumlah: l.length, jadwal: l.slice(0, 120).map(j => ({ hari: j.hari, jam: (L.jamById(j.jam) || {}).nama, mapel: (L.mapelById(j.mapel) || {}).nama, kelas: j.kelas, guru: L.staffAman(j.guru).nama })) };
  },
  nilai(a) {
    if (wali()) { const s = L.santriById(nav.user.id); return { nilai: DATA.mapel.map(mp => ({ mapel: mp.nama, ...(L.nilaiAkhir(s.id, mp.id) || {}) })) }; }
    const ss = L.santriList().filter(s => !a.kelas || norm(s.kelas) === norm(a.kelas)), mps = DATA.mapel.filter(mp => !a.mapel || norm(mp.nama).includes(norm(a.mapel)));
    return { kkm: L.KKM, rumus: "PAS = 30% projek + 30% UTS + 40% UAS; nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran", nilai: ss.slice(0, 60).map(s => ({ santri: s.nama, kelas: s.kelas, mapel: Object.fromEntries(mps.map(mp => { const n = L.nilaiAkhir(s.id, mp.id) || {}; return [mp.nama, { uts: n.uts ?? null, uas: n.uas ?? null, pas: n.pas ?? null, aspek: n.rataAspek ?? null, hadir: n.hadir ?? null, akhir: n.akhir ?? null }]; })) })) };
  },
  izin_pelanggaran(a) {
    const { rg } = bacaPeriode(a.periode || "bulan_ini"), rh = L.rentangHitung(rg);
    let ss = wali() ? [L.santriById(nav.user.id)] : a.santri ? cariSantriNama(a.santri) : lingkupSantri(a); const ids = new Set(ss.map(s => s.id));
    const izin = all("izin").filter(i => ids.has(i.santri) && i.keluar && L.tglWib(i.keluar) >= rh.dari && L.tglWib(i.keluar) <= rh.sampai).map(i => ({ santri: L.santriAman(i.santri).nama, jenis: i.jenis, keluar: L.fmtDT(i.keluar), kembali: L.fmtDT(i.kembali), status: i.status, terlambat: !!(i.telat || L.terlambat(i)), alasan: L.karenaSurat(i, nav.user) }));
    const bap = all("bap").filter(b => ids.has(b.santri) && b.tanggal >= rh.dari && b.tanggal <= rh.sampai);
    const bapOut = bap.map(b => { const s = L.santriById(b.santri); return s && bapBoleh(s) && !wali() ? { santri: s.nama, tanggal: b.tanggal, pelanggaran: b.pelanggaranNama || b.pelanggaran, tingkat: b.tingkat || null, poin: b.poin || 0 } : { santri: L.santriAman(b.santri).nama, tanggal: b.tanggal, tingkat: b.tingkat || null, catatan: "rincian hanya untuk pimpinan / wali asrama" }; });
    return { periode: labelRg(rg), izin_aktif_sekarang: L.izinAktif().filter(i => ids.has(i.santri)).length, izin, pelanggaran: bapOut };
  },
  laporan_berkala(a) {
    const l = daftarTerbit().filter(x => !a.jenis || x.jenis === a.jenis);
    const x = l[Math.min(l.length - 1, Math.max(0, Number(a.ke) || 0))]; if (!x) return { galat: "Belum ada laporan yang terbit." };
    return { laporan: teksLaporan(x, susunLaporan(x.jenis, x.rg)).slice(0, 20000), tersedia: l.slice(0, 8).map(y => `${y.jenis}: ${y.label}`) };
  },
};

// ---------- alat tambahan (v5.14): pencarian bebas, peringkat, biodata, struktur, kalender, dll. ----------
const umurTh = t => { if (!t || !/^\d{4}-\d{2}-\d{2}/.test(t)) return null; const [y, m, d] = String(t).split("-").map(Number), n = L.sekarangWib(); let u = n.getFullYear() - y; if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) u--; return u; };
const anak = () => L.santriById(nav.user.id);
const BIO_KUNCI = ["panggilan", "nis", "nisn", "jk", "tempatLahir", "lahir", "anakKe", "asalSekolah", "ayah", "pekerjaanAyah", "hpAyah", "ibu", "pekerjaanIbu", "hpIbu", "namaWali", "hpWali", "alamat", "hobi", "cita"];
const bioSantri = s => { const o = {}; BIO_KUNCI.forEach(k => { if (s[k]) o[k] = s[k]; }); Object.entries(s.tambahan || {}).forEach(([k, v]) => { if (v) o[k] = v; }); return o; };
const juzAngka = h => Math.round((h.jumlah || 0) * 100) / 100;
const pengetahuan = () => { const p = L.setelan().pengetahuan || {}; return { umum: String(p.umum || "").trim(), staf: String(p.staf || "").trim(), diubah: p.ts ? L.fmtDT(new Date(p.ts).toISOString()) : null }; };
const tahsinTeks = s => { const t = L.tahsinStatus(s); return t ? t.label || (t.tingkat === "quran" ? "Al-Qur'an" : `Iqro' ${t.jilid || "?"} hal. ${t.hal || 0}`) : null; };

Object.assign(ALAT, {
  cari_data(a) {
    let l = wali() ? [anak()] : lingkupSantri(a);
    const has = k => a[k] !== undefined && a[k] !== null && a[k] !== "";
    if (has("nama_berisi")) { const n = norm(a.nama_berisi); l = l.filter(s => norm(`${s.nama} ${s.panggilan || ""}`).includes(n)); }
    if (has("jk")) l = l.filter(s => norm(s.jk).startsWith(norm(a.jk).slice(0, 1)));
    if (has("bulan_lahir")) l = l.filter(s => { const t = L.lahirSantri(s); return !t.contoh && Number(String(t.tgl).slice(5, 7)) === Number(a.bulan_lahir); });
    if (has("umur_min") || has("umur_max")) l = l.filter(s => { const t = L.lahirSantri(s), u = t.contoh ? null : umurTh(t.tgl); return u != null && (!has("umur_min") || u >= a.umur_min) && (!has("umur_max") || u <= a.umur_max); });
    if (has("hafalan_min")) l = l.filter(s => juzAngka(L.hafalan(s)) >= Number(a.hafalan_min));
    if (has("hafalan_max")) l = l.filter(s => juzAngka(L.hafalan(s)) <= Number(a.hafalan_max));
    if (has("khatam")) l = l.filter(s => !!L.hafalan(s).khatam === !!a.khatam);
    if (has("masih_tahsin")) l = l.filter(s => { const t = L.tahsinStatus(s); return !!(t && !t.quran) === !!a.masih_tahsin; });
    if (has("sedang_izin")) l = l.filter(s => L.sedangIzin(s.id) === !!a.sedang_izin);
    if (has("poin_min")) l = l.filter(s => L.poinSantri(s.id).total >= Number(a.poin_min));
    if (has("teks_biodata")) { const n = norm(a.teks_biodata); l = l.filter(s => bioBoleh(s) && norm(Object.values(bioSantri(s)).join(" ")).includes(n)); }
    const nilaiUrut = { hafalan: s => juzAngka(L.hafalan(s)), poin: s => L.poinSantri(s.id).total, umur: s => { const t = L.lahirSantri(s); return t.contoh ? -1 : -Date.parse(t.tgl); }, nama: s => s.nama, kelas: s => s.kelas + s.nama };
    const f = nilaiUrut[a.urut] || nilaiUrut.nama, turun = a.arah ? a.arah === "turun" : ["hafalan", "poin", "umur"].includes(a.urut);
    l = [...l].sort((x, y) => { const p = f(x), q = f(y); return (p > q ? 1 : p < q ? -1 : 0) * (turun ? -1 : 1); });
    const kol = String(a.kolom || "").split(/[,\s]+/).filter(Boolean), maks = Math.min(Number(a.maks) || 60, 200);
    return { jumlah: l.length, dipotong: l.length > maks, santri: l.slice(0, maks).map(s => { const o = ringkasSantri(s); delete o.id; const t = L.lahirSantri(s);
      o.jenis_kelamin = s.jk || null; o.tanggal_lahir = t.contoh ? null : t.tgl; o.umur = t.contoh ? null : umurTh(t.tgl); o.hafalan_juz = juzAngka(L.hafalan(s)); o.poin_pelanggaran = L.poinSantri(s.id).total; o.sedang_izin = L.sedangIzin(s.id);
      if (kol.length && bioBoleh(s)) { const b = bioSantri(s); kol.forEach(k => { if (k === "tahsin") o.tahsin = tahsinTeks(s); else if (b[k] != null) o[k] = b[k]; }); }
      return o; }), kolom_biodata_tersedia: BIO_KUNCI.concat("tahsin").join(", ") };
  },
  peringkat(a) {
    if (wali()) return { galat: "Tidak tersedia untuk akun wali." };
    const { jenis, rg } = bacaPeriode(a.periode || "bulan_ini"), ss = lingkupSantri(a), uk = a.ukuran || "ziyadah";
    const fn = {
      ziyadah: s => { const t = tahfidzSantri(s, rg, jenis); return t.iq ? null : Math.round(t.x.zBaris / 15 * 10) / 10; },
      murojaah: s => { const t = tahfidzSantri(s, rg, jenis); return t.iq ? null : t.x.muroHal; },
      hafalan_total: s => juzAngka(L.hafalan(s)),
      kehadiran_halaqah: s => tahfidzSantri(s, rg, jenis).kh.pct,
      alpa_halaqah: s => tahfidzSantri(s, rg, jenis).kh.A,
      hari_tidak_setor: s => { const t = tahfidzSantri(s, rg, jenis); return t.iq ? null : t.tanpaZ; },
      ibadah: s => mutSantri(s, rg).m.ibadah, adab: s => mutSantri(s, rg).m.adab,
      poin_pelanggaran: s => { const p = L.pelanggaranDalam(s.id, rg); return p.poinRingan + p.poinSB; },
      izin_keluar: s => L.izinDalam(s.id, rg).n,
      nilai_mapel: s => { const mps = DATA.mapel.filter(mp => !a.mapel || norm(mp.nama).includes(norm(a.mapel))); const v = mps.map(mp => (L.nilaiAkhir(s.id, mp.id) || {}).akhir).filter(x => x != null); return v.length ? Math.round(v.reduce((p, q) => p + q, 0) / v.length * 10) / 10 : null; },
      kehadiran_kelas: s => { const mps = DATA.mapel.filter(mp => !a.mapel || norm(mp.nama).includes(norm(a.mapel))); const v = mps.map(mp => L.kehadiranKelas(s.id, mp.id, rg).pct).filter(x => x != null); return v.length ? Math.round(v.reduce((p, q) => p + q, 0) / v.length) : null; },
    }[uk];
    if (!fn) return { galat: "ukuran: ziyadah, murojaah, hafalan_total, kehadiran_halaqah, alpa_halaqah, hari_tidak_setor, ibadah, adab, poin_pelanggaran, izin_keluar, nilai_mapel, kehadiran_kelas" };
    const turun = a.arah ? a.arah !== "naik" : true, maks = Math.min(Number(a.maks) || 20, 100);
    const r = ss.map(s => ({ s, v: fn(s) })).filter(x => x.v != null).sort((x, y) => (turun ? y.v - x.v : x.v - y.v));
    const sat = { ziyadah: "halaman", murojaah: "halaman", hafalan_total: "juz", kehadiran_halaqah: "%", alpa_halaqah: "sesi", hari_tidak_setor: "hari", ibadah: "%", adab: "%", poin_pelanggaran: "poin", izin_keluar: "kali", nilai_mapel: "nilai", kehadiran_kelas: "%" }[uk];
    const rata = r.length ? Math.round(r.reduce((p, x) => p + x.v, 0) / r.length * 10) / 10 : null;
    return { ukuran: uk, satuan: sat, periode: labelRg(rg), urutan: turun ? "terbesar dulu" : "terkecil dulu", jumlah_dinilai: r.length, rata_rata: rata,
      peringkat: r.slice(0, maks).map((x, i) => ({ no: i + 1, nama: x.s.nama, kelas: x.s.kelas, halaqah: L.namaHalaqah(x.s), asrama: L.asramaAman(x.s.asrama).nama, nilai: x.v })) };
  },
  biodata_santri(a) {
    const r = satuSantri(a.santri); if (!r.s) return r; const s = r.s, t = L.lahirSantri(s);
    const ujian = L.nilaiUjian(s.id); const uj = {}; Object.entries(ujian).forEach(([k, v]) => { if (!["santri", "ts", "sem"].includes(k)) uj[k] = v; });
    const cat = all("raporCatatan").filter(c => c.santri === s.id).map(c => ({ periode: c.periode, catatan: c.teks, oleh: L.staffAman(c.oleh).nama }));
    return { santri: ringkasSantri(s), biodata: bioBoleh(s) ? bioSantri(s) : "Biodata (No. HP orang tua, alamat) hanya untuk pimpinan dan wali asrama santri ini.", umur: t.contoh ? null : umurTh(t.tgl), tanggal_lahir_belum_diisi: !!t.contoh,
      wali_asrama: (L.staffById((L.asramaById(s.asrama) || {}).musyrif) || {}).nama || null, guru_halaqah: (L.staffById((L.HALAQAH.find(h => h.id === s.halaqah) || {}).guru) || {}).nama || null,
      tahsin: tahsinTeks(s), nilai_ujian_tahfidz: Object.keys(uj).length ? uj : null, catatan_rapor: cat };
  },
  mutabaah_harian(a) {
    const r = satuSantri(a.santri); if (!r.s) return r; const s = r.s, { rg } = bacaPeriode(a.periode || "pekan_ini"), rh = L.rentangHitung(rg); if (rh.kosong) return { galat: "Periode belum berjalan." };
    const { semua } = L.hariMutSantri(s.id, rg);
    return { santri: s.nama, periode: labelRg(rg), hari: semua.slice(-31).map(tg => { const d = get("mutabaah", L.mutKey(s.id, tg)); if (!d) return { tanggal: tg, status: "belum diisi" };
      const ad = new Set(d.adab || []);
      return { tanggal: tg, ibadah_terlewat: L.nilaiIbadah(s, tg, d).filter(x => !x[2]).map(([n]) => n), adab_terlewat: DATA.adab.filter((_, i) => !ad.has(i)), menyusul: !!d.menyusul }; }) };
  },
  tahsin(a) {
    const ss = wali() ? [anak()] : a.santri ? cariSantriNama(a.santri) : lingkupSantri(a);
    const l = ss.map(s => ({ s, t: L.tahsinStatus(s) })).filter(x => x.t);
    return { jumlah_santri_tahsin: l.filter(x => !x.t.quran).length, santri: l.slice(0, 80).map(({ s, t }) => ({ nama: s.nama, kelas: s.kelas, posisi: tahsinTeks(s), tingkat: t.quran ? "Al-Qur'an" : "Iqro'", siap_ujian: !!t.siapUjian, terakhir: t.terakhir ? t.terakhir.tanggal || null : null })) };
  },
  ringkasan_pondok() {
    if (wali()) return { galat: "Tidak tersedia untuk akun wali." };
    const ss = L.santriList(), hj = ss.map(s => juzAngka(L.hafalan(s))), grup = (f) => { const o = {}; ss.forEach(s => { const k = f(s) || "—"; o[k] = (o[k] || 0) + 1; }); return o; };
    const st = L.staffAktif().filter(x => x.id !== "admin"), peran = {}; st.forEach(x => (x.roles || []).forEach(r => { const n = L.ROLE_LABEL[r] || r; peran[n] = (peran[n] || 0) + 1; }));
    const smt = L.semesterKini(), hari = L.today();
    return { tanggal: L.fmtTgl(hari), jumlah_santri: ss.length, per_pondok: grup(s => "Pondok " + L.pondokOfSantri(s)), per_kelas: grup(s => "Kelas " + s.kelas), per_asrama: grup(s => L.asramaAman(s.asrama).nama), per_halaqah: grup(s => L.namaHalaqah(s)),
      hafalan: { rata_rata_juz: hj.length ? Math.round(hj.reduce((p, q) => p + q, 0) / hj.length * 100) / 100 : 0, tertinggi_juz: Math.max(0, ...hj), khatam: ss.filter(s => L.hafalan(s).khatam).length, masih_tahsin: ss.filter(s => { const t = L.tahsinStatus(s); return t && !t.quran; }).length, target_semester_juz: L.targetSemester() },
      sedang_izin_sekarang: L.izinAktif().map(i => L.santriAman(i.santri).nama), jumlah_ustadz_staf: st.length, per_jabatan: peran,
      semester: { nama: smt.nama, mulai: smt.mulai, mid: smt.mid, selesai: smt.selesai }, libur_hari_ini: L.liburPada(hari).map(l => l.nama) };
  },
  struktur_pondok() {
    if (wali()) return { galat: "Tidak tersedia untuk akun wali." };
    const st = L.setelan();
    return { pondok: { "29": "kelas 7–8", "21": "kelas 9A–9B" },
      halaqah: L.HALAQAH.map(h => ({ nama: h.nama, guru: L.staffAman(h.guru).nama, pondok: h.pondok, jumlah_santri: L.santriHalaqah(h.id).length })),
      asrama: L.ASRAMA.map(x => ({ nama: x.nama, wali_asrama: L.staffAman(x.musyrif).nama, pondok: x.pondok, jumlah_santri: L.santriList().filter(s => s.asrama === x.id).length })),
      kelas: DATA.kelas.map(k => k.nama), mapel: DATA.mapel.map(m => ({ nama: m.nama, aspek: m.aspek })), jam_kbm: L.JAM.map(j => `${j.nama} ${j.mulai}–${j.selesai}`),
      jam_halaqah: st.jamHalaqah, jam_isi_mutabaah: st.jamMutabaah, hari_halaqah: DATA.hariHalaqah, kkm: L.KKM, target_hafalan_semester_juz: L.targetSemester(),
      butir_ibadah_mutabaah: DATA.ibadah, butir_adab_mutabaah: DATA.adab, daftar_pelanggaran: DATA.pelanggaran.map(p => ({ nama: p.nama, tingkat: p.tingkat, poin: p.poin })) };
  },
  kalender(a) {
    const { rg } = bacaPeriode(a.periode || "bulan_ini"), dari = rg.dari, sampai = L.addDays(rg.sampai > L.today() ? rg.sampai : L.today(), Number(a.tambah_hari) || 0);
    const hari = L.hariRentang(dari, sampai), out = [];
    hari.forEach(t => { const l = L.liburPada(t); if (l.length) out.push({ tanggal: L.fmtTgl(t), libur: l.map(x => x.jenis === "atur" ? `${x.nama} (${L.teksLiburSebagian(x)})` : `${x.nama}${x.jenis === "kbm" ? " (KBM saja)" : ""}`) }); });
    const smt = L.semesterKini();
    return { rentang: `${dari} s/d ${sampai}`, hari_libur_atau_jadwal_khusus: out, semester: { nama: smt.nama, mulai: smt.mulai, mid: smt.mid, selesai: smt.selesai },
      catatan: "Sabtu setelah 10.00 dan Ahad bebas (tanpa mutaba'ah & ceklis musyrif); Sabtu pagi tetap halaqah Shubuh (manzil)." };
  },
  pengumuman(a) {
    const l = all("pengumuman").filter(p => !p.hapus).sort((x, y) => (y.ts || 0) - (x.ts || 0)).slice(0, Math.min(Number(a.maks) || 10, 30));
    return { pengumuman: l.map(p => ({ judul: p.judul, isi: String(p.isi || "").slice(0, 1500), tanggal: p.ts ? L.fmtDT(new Date(p.ts).toISOString()) : null, oleh: L.staffAman(p.oleh).nama })) };
  },
  izin_ustadz(a) {
    if (wali()) return { galat: "Tidak tersedia untuk akun wali." };
    const { rg } = bacaPeriode(a.periode || "bulan_ini"), rh = L.rentangHitung(rg), m = me();
    let l = all("izinGuru").filter(i => !i.hapus && i.tanggal >= rg.dari && i.tanggal <= (rh.kosong ? rg.sampai : rg.sampai));
    if (!pimpinan()) l = l.filter(i => m && i.guru === m.id);
    if (a.guru) { const g = cariStaf(a.guru).map(x => x.id); l = l.filter(i => g.includes(i.guru)); }
    return { periode: labelRg(rg), jumlah: l.length, izin: l.sort((x, y) => x.tanggal.localeCompare(y.tanggal)).map(i => ({ ustadz: L.staffAman(i.guru).nama, tanggal: i.tanggal, jenis: i.jenis, alasan: i.alasan || null })), ...(pimpinan() ? {} : { catatan_akses: "Hanya izin milik akun ini." }) };
  },
  ceklis_musyrif(a) {
    if (wali()) return { galat: "Tidak tersedia untuk akun wali." };
    const { rg } = bacaPeriode(a.periode || "pekan_ini"), rh = L.rentangHitung(rg); if (rh.kosong) return { galat: "Periode belum berjalan." };
    const hari = L.hariRentang(rh.dari, rh.sampai).filter(t => L.hariAktif(t, "mutabaah")), m = me();
    let as = L.ASRAMA.filter(x => x.musyrif); if (!pimpinan()) as = as.filter(x => m && x.musyrif === m.id);
    const kh = all("khidmah");
    return { periode: labelRg(rg), hari_wajib: hari.length, asrama: as.map(x => { const isi = hari.filter(t => kh.some(k => k.musyrif === x.musyrif && k.tanggal === t)); return { asrama: x.nama, wali_asrama: L.staffAman(x.musyrif).nama, hari_diisi: isi.length, tanggal_kosong: hari.filter(t => !isi.includes(t)) }; }) };
  },
  async riwayat_perubahan(a) {
    if (!lihatSemua(me())) return { galat: "Hanya untuk Admin dan pimpinan." };
    const { rg } = bacaPeriode(a.periode || "pekan_ini"), n = a.kata ? norm(a.kata) : ""; await mintaLog(rg.dari);
    const boleh = bolehLihat(me()), l = all("log").filter(x => { if (!boleh(x)) return false; const t = x.ts ? L.ymd(new Date(x.ts)) : ""; return t >= rg.dari && t <= rg.sampai && (!n || norm(`${x.ket || ""} ${x.col || ""}`).includes(n)); }).sort((x, y) => (y.ts || 0) - (x.ts || 0));
    return { periode: labelRg(rg), jumlah: l.length, perubahan: l.slice(0, 80).map(x => ({ waktu: L.fmtDT(new Date(x.ts).toISOString()), oleh: namaPelaku(x.oleh), aksi: x.aksi || null, keterangan: x.ket || null, ...(x.beda && x.beda.length ? { rincian: x.beda.slice(0, 8).map(b => { const y = bacaBeda(x, b); return `${y.label}: ${y.dari} → ${y.ke}`; }) } : {}) })) };
  },
  pengetahuan_pondok(a = {}) {
    // v6.5: ikut membaca Dokumen Pondok (wali hanya dokumen "Untuk santri & wali")
    const p = pengetahuan(), teks = [p.umum, wali() ? "" : p.staf].filter(Boolean).join("\n\n"), dk = dokumenUntukAI(wali() ? "wali" : "staff", a.cari);
    if (!teks && !dk.daftar.length) return { galat: "Belum ada Pengetahuan Pondok maupun Dokumen Pondok yang diisi." };
    return { isi: teks ? teks.slice(0, 20000) : null, terakhir_diubah: teks ? p.diubah : null, daftar_dokumen: dk.daftar.slice(0, 40), dokumen: dk.dokumen };
  },
});

// ---------- deklarasi untuk Gemini ----------
const PERIODE_KET = "Periode: hari_ini, kemarin, pekan_ini, pekan_lalu, bulan_ini, bulan_lalu, mid, semester, tahun, YYYY-MM (satu bulan), YYYY-MM-DD, atau YYYY-MM-DD..YYYY-MM-DD.";
export function deklarasiAlat(ai) {
  const S = ai.Schema, str = d => S.string({ description: d }), num = d => S.number({ description: d });
  const ob = (props, wajib = []) => S.object({ properties: props, optionalProperties: Object.keys(props).filter(k => !wajib.includes(k)) });
  const saring = { pondok: str('"29" (kelas 7–8) atau "21" (kelas 9A–9B)'), kelas: str("7, 8, 9A, atau 9B"), halaqah: str("nama halaqah atau nama guru halaqah"), asrama: str("nama asrama atau nama wali asrama") };
  const d = [
    ["cari_santri", "Mencari santri berdasarkan nama/panggilan/NIS dan/atau saringan pondok, kelas, halaqah, asrama. Mengembalikan daftar santri dengan total hafalan.", ob({ kata: str("nama, panggilan, atau NIS"), ...saring })],
    ["rincian_santri", "Rincian lengkap SATU santri lintas modul: hafalan & capaian target, kehadiran halaqah (hadir/sakit/izin/alpa), hari tidak setor ziyadah, murojaah, setoran terakhir, mutaba'ah (ibadah, adab, amalan sering terlewat), kehadiran & nilai tiap mapel, izin, pelanggaran.", ob({ santri: str("nama atau NIS santri"), periode: str(PERIODE_KET) }, ["santri"])],
    ["evaluasi", "Evaluasi siap pakai (angka, perbandingan dengan periode lalu, kesimpulan, daftar perlu tindak lanjut, kabar baik) untuk satu bidang dan lingkup. bidang: tahfidz | mutabaah | kesantrian | kbm | kinerja_guru.", ob({ bidang: str("tahfidz, mutabaah, kesantrian, kbm, atau kinerja_guru"), periode: str(PERIODE_KET), ...saring, mapel: str("nama mapel (untuk kbm)"), guru: str("nama guru (untuk kinerja_guru)"), dengan_nilai: S.boolean({ description: "sertakan nilai akhir (kbm)" }), maks: num("jumlah maksimal daftar perlu tindak lanjut, bawaan 30") }, ["bidang"])],
    ["riwayat_setoran", "Daftar setoran hafalan (ziyadah, murojaah, manzil, tasmi) dalam periode, untuk satu santri atau satu lingkup.", ob({ santri: str("nama santri"), jenis: str("ziyadah, murojaah, manzil, atau tasmi"), periode: str(PERIODE_KET), ...saring })],
    ["absensi", "Catatan ketidakhadiran per sesi (halaqah) atau per pertemuan (kelas) beserta tanggalnya, termasuk sesi yang belum diabsen guru.", ob({ jenis: str("halaqah atau kelas"), santri: str("nama santri"), periode: str(PERIODE_KET), ...saring })],
    ["data_guru", "Daftar ustadz/guru: jabatan, pondok, halaqah, asrama binaan, mapel yang diajar.", ob({ nama: str("nama guru (opsional)") })],
    ["jadwal", "Jadwal mengajar (KBM) per hari/kelas/guru.", ob({ hari: str("Senin..Jumat"), kelas: str("7, 8, 9A, 9B"), guru: str("nama guru") })],
    ["nilai", "Nilai mapel per santri (UTS, UAS, PAS, rata aspek, kehadiran, nilai akhir).", ob({ kelas: str("7, 8, 9A, 9B"), mapel: str("nama mapel") })],
    ["izin_pelanggaran", "Daftar izin keluar dan pelanggaran (BAP) dalam periode.", ob({ santri: str("nama santri"), periode: str(PERIODE_KET), ...saring })],
    ["ulang_tahun", "Siapa yang milad/ulang tahun hari ini dan dalam beberapa hari ke depan (santri dan ustadz/staf), urut dari yang terdekat. Satu kali panggil sudah lengkap.", ob({ hari: num("berapa hari ke depan, bawaan 30"), siapa: str("santri, guru, atau semua (bawaan)") })],
    ["cari_data", "PENCARIAN BEBAS santri dengan saringan apa saja lalu diurutkan: lingkup (pondok/kelas/halaqah/asrama), nama, jenis kelamin, bulan lahir, rentang umur, rentang hafalan (juz), khatam, masih tahsin/iqro, sedang izin, poin pelanggaran minimal, kata di biodata (alamat, asal sekolah, pekerjaan orang tua, hobi, cita-cita). Bisa menambah kolom biodata. Pakai untuk pertanyaan yang tidak cocok dengan alat lain.", ob({ ...saring, nama_berisi: str("potongan nama"), jk: str("L atau P"), bulan_lahir: num("1-12"), umur_min: num("umur minimal (tahun)"), umur_max: num("umur maksimal"), hafalan_min: num("hafalan minimal (juz, boleh desimal)"), hafalan_max: num("hafalan maksimal (juz)"), khatam: S.boolean({ description: "true = sudah khatam 30 juz" }), masih_tahsin: S.boolean({ description: "true = masih Iqro'/tahsin" }), sedang_izin: S.boolean({ description: "true = sedang izin keluar sekarang" }), poin_min: num("total poin pelanggaran minimal"), teks_biodata: str("kata yang dicari di biodata, mis. nama kota, sekolah, pekerjaan"), kolom: str("kolom biodata tambahan dipisah koma, mis. alamat,ayah,hpWali,asalSekolah,cita,tahsin"), urut: str("hafalan, poin, umur, nama, atau kelas"), arah: str("naik atau turun"), maks: num("jumlah maksimal baris, bawaan 60") })],
    ["peringkat", "Peringkat/ranking santri dalam satu lingkup dan periode menurut satu ukuran (terbaik atau terendah), beserta rata-ratanya. ukuran: ziyadah, murojaah, hafalan_total, kehadiran_halaqah, alpa_halaqah, hari_tidak_setor, ibadah, adab, poin_pelanggaran, izin_keluar, nilai_mapel, kehadiran_kelas.", ob({ ukuran: str("ukuran yang diperingkat"), periode: str(PERIODE_KET), ...saring, mapel: str("nama mapel (untuk nilai_mapel/kehadiran_kelas)"), arah: str("turun = terbesar dulu (bawaan), naik = terkecil dulu"), maks: num("bawaan 20") }, ["ukuran"])],
    ["biodata_santri", "Biodata lengkap satu santri: NIS/NISN, jenis kelamin, tempat & tanggal lahir, umur, anak ke-, asal sekolah, orang tua & pekerjaan, nomor HP, alamat, hobi, cita-cita, wali asrama, guru halaqah, posisi tahsin, nilai ujian tahfidz, catatan rapor.", ob({ santri: str("nama atau NIS santri") }, ["santri"])],
    ["mutabaah_harian", "Mutaba'ah per hari satu santri: tanggal belum diisi, butir ibadah dan adab yang terlewat tiap hari.", ob({ santri: str("nama santri"), periode: str(PERIODE_KET) }, ["santri"])],
    ["tahsin", "Posisi tahsin/Iqro' santri (jilid, halaman, siap ujian) untuk satu santri atau satu lingkup.", ob({ santri: str("nama santri"), ...saring })],
    ["ringkasan_pondok", "Gambaran umum pondok saat ini: jumlah santri per pondok/kelas/asrama/halaqah, rata-rata & tertinggi hafalan, jumlah khatam & masih tahsin, santri yang sedang izin, jumlah ustadz per jabatan, semester berjalan, libur hari ini.", ob({})],
    ["struktur_pondok", "Struktur & aturan baku aplikasi: daftar halaqah (guru, jumlah santri), asrama (wali asrama), kelas, mapel & aspek nilai, jam KBM, jam halaqah & mutaba'ah, KKM, target hafalan, butir ibadah & adab mutaba'ah, daftar pelanggaran beserta poinnya.", ob({})],
    ["kalender", "Hari libur & jadwal khusus (libur nasional, libur pondok, libur KBM, libur sebagian halaqah) dalam periode, plus tanggal semester/mid.", ob({ periode: str(PERIODE_KET), tambah_hari: num("tambahan hari ke depan setelah periode, mis. 30") })],
    ["pengumuman", "Pengumuman pondok terbaru.", ob({ maks: num("bawaan 10") })],
    ["izin_ustadz", "Izin/ketidakhadiran ustadz (sakit, izin, dinas) dalam periode.", ob({ guru: str("nama ustadz (opsional)"), periode: str(PERIODE_KET) })],
    ["ceklis_musyrif", "Kelengkapan ceklis harian wali asrama (khidmah) per asrama dalam periode: hari terisi dan tanggal yang kosong.", ob({ periode: str(PERIODE_KET) })],
    ["riwayat_perubahan", "Catatan siapa mengubah/menghapus data apa (log aplikasi) dalam periode.", ob({ periode: str(PERIODE_KET), kata: str("kata kunci (opsional)") })],
    ["pengetahuan_pondok", "Pengetahuan pondok yang ditulis Admin + Dokumen Pondok (tata tertib santri, SOP, surat keputusan, kurikulum, formulir): profil & sejarah pondok, kontak, kebijakan, informasi umum. WAJIB dipanggil untuk pertanyaan tentang aturan, prosedur, biaya, profil pondok, isi dokumen, atau hal yang tidak ada di data santri.", ob({ cari: str("Kata kunci topik/judul dokumen yang dicari, mis. 'tata tertib HP' (boleh kosong)") })],
    ["laporan_berkala", "Isi Laporan Berkala yang sudah terbit untuk akun ini (pekanan tiap Sabtu 10.00, bulanan tgl 29, mid, semester, tahunan).", ob({ jenis: str("pekanan, bulanan, mid, semester, atau tahunan"), ke: num("0 = terbaru, 1 = sebelumnya, dst.") })],
  ];
  const boleh = wali() ? ["rincian_santri", "evaluasi", "riwayat_setoran", "absensi", "nilai", "izin_pelanggaran", "laporan_berkala", "biodata_santri", "mutabaah_harian", "tahsin", "jadwal", "kalender", "pengumuman", "pengetahuan_pondok"] : d.map(x => x[0]);
  return [{ functionDeclarations: d.filter(x => boleh.includes(x[0])).map(([name, description, parameters]) => ({ name, description, parameters })) }];
}
export const TAHAP_ALAT = { cari_data: "Mencari di database…", peringkat: "Menyusun peringkat…", biodata_santri: "Membaca biodata…", mutabaah_harian: "Membaca mutaba'ah harian…", tahsin: "Membaca data tahsin…", ringkasan_pondok: "Menghitung ringkasan pondok…", struktur_pondok: "Membaca struktur pondok…", kalender: "Membaca kalender…", pengumuman: "Membaca pengumuman…", izin_ustadz: "Membaca izin ustadz…", ceklis_musyrif: "Membaca ceklis wali asrama…", riwayat_perubahan: "Membaca riwayat perubahan…", pengetahuan_pondok: "Membaca pengetahuan pondok…", ulang_tahun: "Membaca tanggal milad…", cari_santri: "Mencari santri…", rincian_santri: "Membaca catatan santri…", evaluasi: "Menghitung evaluasi…", riwayat_setoran: "Membaca riwayat setoran…", absensi: "Membaca absensi…", data_guru: "Membaca data ustadz…", jadwal: "Membaca jadwal…", nilai: "Membaca nilai…", izin_pelanggaran: "Membaca izin & pelanggaran…", laporan_berkala: "Membuka laporan berkala…" };
// v6.4: hasil alat yang sangat panjang dipangkas (daftar maks. 60 → 30 baris) agar jawaban AI tidak lambat; AI diberi tahu jumlah aslinya
function pangkas(o) {
  const ukur = x => { try { return JSON.stringify(x).length; } catch (e) { return 0; } };
  if (ukur(o) <= 8000) return o; /* v6.6: lebih ringkas = hemat kuota token */
  const potong = (x, n) => Array.isArray(x) ? (x.length > n ? [...x.slice(0, n).map(y => potong(y, n)), { _catatan: `${x.length - n} baris lainnya tidak ditampilkan; persempit pertanyaan (kelas/halaqah/periode) bila perlu` }] : x.map(y => potong(y, n)))
    : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, potong(v, n)])) : x;
  let r = potong(o, 40); if (ukur(r) > 8000) r = potong(o, 20);
  return r;
}
export async function jalankanAlat(nama, args) {
  const f = ALAT[nama]; if (!f) return { galat: "Alat tidak dikenal." };
  if (!wali() && yayasanSaja() && !ALAT_YAYASAN.includes(nama)) return { galat: "Untuk akun Yayasan, Asisten AI hanya memberi angka per pondok tanpa nama santri atau ustadz. Pakai ringkasan_pondok atau laporan_berkala." };
  try { let r = await f(args || {}); const lama = tungguLama(); if (lama) { await lama; r = await f(args || {}); } // v5.97: periode lama → tunggu data lama dimuat lalu hitung ulang
    return pangkas(JSON.parse(JSON.stringify(r))); } catch (e) { console.warn("alat AI", nama, e); return { galat: "Gagal membaca data: " + (e && e.message ? e.message : e) }; }
}
export const ATURAN_ALAT = `Supaya cepat: bila konteks sudah cukup, jawab langsung tanpa alat; bila butuh beberapa data, panggil SEMUA alat yang diperlukan sekaligus dalam satu giliran (jangan satu per satu). Kamu punya ALAT untuk membaca database aplikasi secara langsung (lintas modul dan lintas akun sesuai hak akses). Gunakan alat bila: data di konteks tidak cukup, ditanya santri/halaqah/asrama/kelas/guru lain, periode lain (pekan lalu, bulan lalu, mid, semester, tanggal tertentu), atau butuh rincian (tanggal tidak setor, sesi alpa, nilai per mapel, isi laporan berkala). Boleh memanggil beberapa alat berturut-turut. Jangan mengarang: bila alat mengembalikan galat atau kosong, katakan apa adanya. Saat menyajikan evaluasi: mulai dari kesimpulan, lalu tabel ringkas, lalu saran tindak lanjut yang konkret (siapa, apa, kapan). Sebut periode dan cara hitung bila penting. Jangan menampilkan ID internal. HEMAT PANGGILAN: jangan memanggil alat berulang untuk tiap santri satu per satu; pakai alat yang bekerja untuk satu lingkup sekaligus (cari_data, peringkat, evaluasi, ulang_tahun). Untuk pertanyaan yang tidak biasa, gabungkan cari_data / peringkat / struktur_pondok / ringkasan_pondok lalu hitung sendiri. Untuk aturan, SOP, profil pondok, biaya, atau hal umum lain, panggil pengetahuan_pondok dulu.`;
