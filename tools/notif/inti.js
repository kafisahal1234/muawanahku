// Inti pengirim notifikasi (dibundel esbuild untuk Node, memakai aturan yang SAMA dengan aplikasi: logic.js).
// Tidak membaca/menulis database sendiri: runner (kirim.mjs) mengisi data lalu memanggil acara(now).
import { S, segarkanTampilan, all, get } from "../../src/store.js";
import * as L from "../../src/logic.js";
import { daftarTerbit } from "../../src/terbit.js";
import { jadwalMenit, LOKASI_PONDOK, WAJIB, fmtMenit } from "../../src/sholat.js";
import * as KJ from "../../src/kinerja_data.js";

export function isiData(cols) { Object.entries(cols).forEach(([c, v]) => (S.data[c] = v || {})); S.mode = "db"; segarkanTampilan(); }
export const setelan = () => L.setelan();
export const hariIni = () => L.today();
const menit = j => { const m = String(j || "").match(/(\d{1,2})[.:](\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const sekarang = d => d.getHours() * 60 + d.getMinutes();
const dalam = (n, a, b) => n >= a && n <= b;
const guruIzin = (gid, T) => all("izinGuru").some(i => i.guru === gid && i.tanggal === T);
// v9.4 yang diingatkan: gurunya sendiri, atau penggantinya saat ia izin; "" = izin tanpa pengganti (tidak ada pengingat)
const petugas = (gid, T) => { const i = all("izinGuru").filter(x => x.guru === gid && x.tanggal === T); return !i.length ? gid : (i.find(x => x.pengganti) || {}).pengganti || ""; };
const pendekMapel = mp => (L.mapelById(mp) || { nama: mp }).nama;
// Butuh data santri? (mutaba'ah, izin terlambat, kabar harian wali) — supaya tidak membaca data santri tiap 5 menit
export function perluSantri(now) {
  const st = L.setelan(), n = sekarang(now), mt = menit(st.jamMutabaah);
  const zy = menit(st.jamHalaqah.Dhuha) + 75;
  return (mt != null && dalam(n, mt - 5, mt + 130)) || dalam(n, menit("20.45"), menit("22.00")) || dalam(n, menit("06.00"), menit("06.45")) || dalam(n, zy, zy + 40) || L.izinAktif().some(L.lewatBatas);
}
export const jendelaKinerja = now => { const n = sekarang(now), T = L.today();
  return { nilai: false }; }; // v8.31 penilaian manual dihapus
export const perluProfil = now => dalam(sekarang(now), menit("06.00"), menit("21.59"));
// daftar akun untuk kotak notifikasi: staf (id) dan wali (w_<id santri>)
export const semuaAkun = () => ({ staff: L.STAFF.filter(g => !g.hapus && !g.nonaktif).map(g => g.id), wali: L.santriList().map(s => "w_" + s.id) });
export const namaAkun = (jenis, uid) => { if (jenis === "wali") { const s = L.santriById(uid); return s ? "Wali " + (s.panggilan || s.nama.split(" ")[0]) : "Wali"; } const g = L.staffById(uid); return g ? g.pendek || g.nama : uid; };
export const perluSetoran = now => { const n = sekarang(now), zy = menit(L.setelan().jamHalaqah.Dhuha) + 75; return dalam(n, menit("20.45"), menit("21.45")) || dalam(n, zy, zy + 40); };

// v9.48 notifikasi untuk Admin: galat baru di HP pengguna dan tagihan yang mendekati anggaran
const penerimaAdmin = () => L.STAFF.filter(g => !g.hapus && !g.nonaktif && (g.roles || []).includes("admin")).map(g => ({ jenis: "staff", uid: g.id }));
export function acaraBiaya(lewat, biaya, batas, uang, now) {
  const rp = n => (uang === "IDR" || !uang ? "Rp" : uang + " ") + Math.round(n).toLocaleString("id-ID"), ke = penerimaAdmin(); if (!ke.length) return [];
  return [{ kunci: `biaya:${L.ymd(now).slice(0, 7)}:${lewat}`, kat: "info", penerima: ke, judul: lewat >= 100 ? "Tagihan Google melewati anggaran" : `Tagihan Google sudah ${lewat}% dari anggaran`, isi: `${rp(biaya)} dari anggaran ${rp(batas)} bulan ini.`, buka: { s: "pantauanAplikasi", p: { tab: "biaya" } } }];
}
// cols.galat = semua catatan untuk jenis galat yang baru muncul; satu notifikasi per jenis galat per hari, paling banyak 3 sekaligus.
// Layar lambat perlu 3 HP dan galat khusus tamu 2 HP dulu, supaya masalah satu HP tidak mengganggu. Malam hari ditunda sampai pukul 06.00.
export function acaraGalat(now, T) {
  const n = sekarang(now), ke = penerimaAdmin(); if (!ke.length || !dalam(n, menit("06.00"), menit("21.59"))) return [];
  const g = {}; all("galat").forEach(d => (g[d.id.split("_")[0]] = g[d.id.split("_")[0]] || []).push(d));
  return Object.entries(g).map(([sig, l]) => ({ sig, l, hp: new Set(l.map(d => d.id)).size, baru: Math.max(...l.map(d => d.ts || 0)) }))
    .filter(x => x.hp >= (/^Layar lambat/.test(x.l[0].pesan) ? 3 : x.l.every(d => d.jenis === "tamu" || d.jenis === "masuk") ? 2 : 1)).sort((a, b) => b.hp - a.hp || b.baru - a.baru).slice(0, 3)
    .map(x => ({ kunci: `galat:${x.sig}:${T}`, kat: "info", penerima: ke, judul: `Galat aplikasi di ${x.hp} HP`, isi: String(x.l[0].pesan || "").slice(0, 140), buka: { s: "pantauanAplikasi", p: { tab: "galat" } } }));
}

// Semua notifikasi yang SEHARUSNYA terkirim pada saat ini. Runner menyaring yang sudah pernah terkirim (kunci).
// penerima: [{ jenis: "staff"|"wali", uid }] atau { semua: "staff" | "wali" }
export function acara(now = new Date()) {
  const T = L.today(), n = sekarang(now), st = L.setelan(), out = [];
  const tambah = (kunci, kat, penerima, judul, isi, buka) => out.push({ kunci, kat, penerima, judul, isi, buka: buka || null });
  out.push(...acaraGalat(now, T));
  // 1) Halaqah: saat mulai (bila belum diabsen) dan pengingat kedua 75 menit kemudian
  // v5.86: libur boleh khusus satu pondok → sesi dihitung per pondok halaqah
  L.SESI.forEach(se => {
    const t0 = menit(st.jamHalaqah[se]); if (t0 == null) return;
    L.HALAQAH.forEach(h => {
      const ph = L.pondokHalaqah(h) || undefined; if (!L.hariAktif(T, "halaqah", ph) || !L.sesiHari(T, ph).includes(se)) return;
      const pt = h.guru && petugas(h.guru, T); if (!pt || get("absenHalaqah", L.halaqahKey(h.id, T, se))) return;
      const ke = [{ jenis: "staff", uid: pt }], buka = { s: "absenHalaqah", p: { sesi: se, ...(pt === h.guru ? {} : { ganti: h.id }) } };
      if (dalam(n, t0 - 5, t0 + 30)) tambah(`hq:${h.id}:${T}:${se}`, "kbm", ke, `Halaqah ${se} · ${st.jamHalaqah[se]}`, `Bismillah, saatnya halaqah ${se}. Jangan lupa absen dan catat setoran santri.`, buka);
      else if (dalam(n, t0 + 75, t0 + 120)) tambah(`hq2:${h.id}:${T}:${se}`, "kbm", ke, `Absen halaqah ${se} belum diisi`, `${h.nama}: absen ${se} hari ini belum tercatat. Isi sekarang agar rekap santri tidak berkurang.`, buka);
    });
  });
  // 2) KBM: X menit setelah jam masuk bila kelas belum diabsen; setelah jam selesai bila jurnal kosong
  if (L.hariAktif(T, "kbm")) L.jadwalHari(T).forEach(j => {
    const jm = L.jamById(j.jam); const pt = j.guru && petugas(j.guru, T); if (!jm || !pt) return;
    const mulai = menit(jm.mulai), selesai = menit(jm.selesai), tunda = Number(st.kbmTunda) || 15, ab = get("absenKelas", L.absenKelasKey(j.id, T)), ke = [{ jenis: "staff", uid: pt }];
    const p = { jid: j.id, kelas: j.kelas, mapel: j.mapel }, nama = `${pendekMapel(j.mapel)} · Kelas ${j.kelas}`;
    if (!ab && dalam(n, mulai + tunda, mulai + tunda + 35)) tambah(`kb:${j.id}:${T}`, "kbm", ke, `${nama} belum diabsen`, `${jm.nama} sudah berjalan ${tunda} menit (${jm.mulai}). Yuk absen kelas sekarang.`, { s: "absenKelas", p });
    if (selesai != null && dalam(n, selesai, selesai + 50) && (!ab || !ab.materi)) tambah(`kj:${j.id}:${T}`, "kbm", ke, ab ? `Jurnal ${nama}` : `${nama}: pertemuan belum diabsen`,
      ab ? `${jm.nama} sudah selesai. Isi jurnal mengajar (materi & target) selagi ingat.` : `${jm.nama} sudah selesai tetapi absen dan jurnal belum diisi.`, ab ? { s: "jurnalKelas", p } : { s: "absenKelas", p });
  });
  // 3) Mutaba'ah asrama (Senin–Jumat)
  const mt = menit(st.jamMutabaah);
  if (mt != null && L.hariAktif(T, "mutabaah") && (dalam(n, mt - 5, mt + 40) || dalam(n, mt + 90, mt + 130))) L.ASRAMA.forEach(a => {
    if (!a.musyrif || guruIzin(a.musyrif, T) || !L.hariAktif(T, "mutabaah", a.pondok) || L.mutTidakDinilai(a.id, T)) return;
    const belum = L.santriAsrama(a.id).filter(s => !get("mutabaah", L.mutKey(s.id, T)) && !L.alasanTidakDinilai(s.id, T)).length; if (!belum) return;
    const kedua = n > mt + 60;
    tambah(`${kedua ? "mt2" : "mt"}:${a.id}:${T}`, "kbm", [{ jenis: "staff", uid: a.musyrif }], kedua ? `Mutaba'ah masih ${belum} santri` : `Mutaba'ah Asrama ${a.nama}`,
      kedua ? `Masih ada ${belum} santri yang mutaba'ahnya belum diisi hari ini.` : `Saatnya mengisi mutaba'ah. ${belum} santri belum diisi hari ini.`, { s: "mutabaah" });
  });
  // 4) Santri melewati batas izin (sekali per izin)
  L.izinAktif().filter(L.lewatBatas).forEach(i => {
    const s = L.santriById(i.santri); if (!s) return; const p = L.pondokOfSantri(s), a = L.asramaById(s.asrama);
    const ke = L.STAFF.filter(g => (a && a.musyrif === g.id) || ((g.roles || []).includes("wadir_kesantrian") && (!g.pondok || g.pondok === p)) || ((L.mudirPondok(g) || []).includes(p))).map(g => ({ jenis: "staff", uid: g.id }));
    if (ke.length) tambah(`iz:${i.id}${(i.perpanjang || []).length ? ":" + i.perpanjang.length : ""}`, "izin", ke, "Santri belum dicatat kembali", `${s.nama} (Kelas ${s.kelas}${a ? ", Asrama " + a.nama : ""}), batas izin ${L.fmtDT(i.kembali)}. Bila sudah tiba, mohon dicatat di Catat Kembali.`, { s: "izinView", p: { id: i.id } });
  });
  // 5) Pengumuman baru (6 jam terakhir)
  // v6.33: notifikasi pesan (DM) dihapus bersama fitur pesan di Kabar
  all("pengumuman").filter(x => x.ts && now.getTime() - x.ts < 6 * 3600e3 && now.getTime() >= x.ts).forEach(x =>
    tambah(`pg:${x.id}`, "info", [{ semua: "staff" }, { semua: "wali" }], `Pengumuman: ${x.judul || "Info pondok"}`, String(x.isi || "").replace(/\s+/g, " ").slice(0, 160), { s: "pengumuman" }));
  // 6) Laporan terbit (3 jam setelah jam terbit)
  daftarTerbit(now).filter(x => now - x.terbit < 3 * 3600e3).forEach(x =>
    tambah(`lp:${x.id}`, "laporan", [{ semua: "staff" }], `${x.judul} sudah terbit`, `${x.label}. Ketuk untuk melihat hasil evaluasi.`, { s: "laporanBaca", p: { id: x.id } }));
  // 6b) Masuk waktu sholat (v5.23, jadwal Kemenag lokasi pondok): ke semua akun, dikirim di putaran 5 menit pertama sejak masuk waktu
  { const T2 = L.today(), j = jadwalMenit(T2, LOKASI_PONDOK), n = sekarang(now);
    WAJIB.forEach(k => { if (n >= j[k] && n < j[k] + 15) tambah(`sholat:${T2}:${k}`, "sholat", [{ semua: "staff" }, { semua: "wali" }], `Waktu ${k} telah tiba`, `${k} ${fmtMenit(j[k]).replace(":", ".")} WIB · Metro dan sekitarnya. Mari tunaikan sholat tepat waktu.`, { s: "sholat" }); }); }
  // 7) Kabar harian untuk wali (20.45–21.45)
  if (dalam(n, menit("20.45"), menit("21.45")) && (L.hariAktif(T, "halaqah") || L.hariAktif(T, "kbm"))) L.santriList().forEach(s => {
    const ps = L.pondokOfSantri(s); if (!L.hariAktif(T, "halaqah", ps) && !L.hariAktif(T, "kbm", ps)) return;
    const k = kabarHarian(s, T); // v5.52: ringkasan pekanan hanya untuk guru/musyrif (Laporan Pekanan), tidak untuk wali
    if (k) tambah(`kw:${s.id}:${T}`, "harian", [{ jenis: "wali", uid: s.id }], `Kabar ${s.panggilan || s.nama.split(" ")[0]} hari ini`, k, null);
  });
  // 7b) v6.5 Ringkasan bulanan wali: tanggal 1 pukul 07.00 (dihitung di HP wali saat dibuka)
  if (T.slice(8, 10) === "01" && dalam(n, menit("07.00"), menit("08.30"))) {
    const d = L.parseYmd(T), lalu = new Date(d.getFullYear(), d.getMonth() - 1, 1), bln = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][lalu.getMonth()] + " " + lalu.getFullYear();
    tambah(`rb:${T.slice(0, 7)}`, "harian", [{ semua: "wali" }], `Ringkasan ${bln} sudah siap`, `Lihat perkembangan ananda selama ${bln}: hafalan, kehadiran, ibadah & adab. Bisa dibagikan ke keluarga.`, { s: "ringkasBulan" });
  }
  // 8) Ziyadah: setelah halaqah Dhuha, santri yang belum setor hafalan baru hari ini (Senin–Jumat)
  const zy = menit(st.jamHalaqah.Dhuha) + 75;
  if (L.hariAktif(T, "halaqah") && L.parseYmd(T).getDay() !== 6 && dalam(n, zy, zy + 40)) L.HALAQAH.forEach(h => {
    if (!h.guru || guruIzin(h.guru, T) || !L.hariAktif(T, "halaqah", L.pondokHalaqah(h) || undefined)) return;
    const ss = L.santriHalaqah(h.id).filter(s => !L.santriIqra(s) && !L.izinPadaTgl(s.id, T)), belum = ss.filter(s => !L.setoranSantri(s.id).some(x => x.tanggal === T && x.jenis === "ziyadah"));
    if (belum.length) tambah(`zy:${h.id}:${T}`, "kbm", [{ jenis: "staff", uid: h.guru }], `${belum.length} santri belum setor ziyadah`, `${belum.slice(0, 4).map(s => s.nama.split(" ").slice(0, 2).join(" ")).join(", ")}${belum.length > 4 ? `, dan ${belum.length - 4} lainnya` : ""} belum setor hafalan baru hari ini.`, { s: "setorList", p: { jenis: "ziyadah" } });
  });
  // 9) Kejadian baru (sejak pemeriksaan sebelumnya): izin keluar, santri kembali, BAP, izin guru, lulus tasmi'
  const sejak = now.getTime() - 20 * 60e3, baru = x => x && x.ts && x.ts >= sejak && x.ts <= now.getTime() + 60e3;
  const panggil = s => s.panggilan || s.nama.split(" ")[0];
  const pengurusSantri = (s, peran) => { const p = L.pondokOfSantri(s), a = L.asramaById(s.asrama);
    return L.STAFF.filter(g => (a && a.musyrif === g.id) || ((g.roles || []).includes("wadir_kesantrian") && (!g.pondok || g.pondok === p)) || ((L.mudirPondok(g) || []).includes(p)) || (peran && (g.roles || []).includes(peran))).map(g => ({ jenis: "staff", uid: g.id })); };
  all("izin").forEach(i => { const s = L.santriById(i.santri); if (!s) return;
    if (baru(i) && i.status === "aktif") {
      tambah(`izb:${i.id}`, "info", [{ jenis: "wali", uid: s.id }], `Izin ${String(i.jenis || "keluar").toLowerCase()} ananda`, `${panggil(s)} izin ${String(i.jenis || "keluar").toLowerCase()} mulai ${L.fmtDT(i.keluar)}, kembali paling lambat ${L.fmtDT(i.kembali)}.`, null);
      tambah(`izs:${i.id}`, "izin", pengurusSantri(s).filter(x => x.uid !== i.oleh), "Izin santri baru", `${s.nama} (Kelas ${s.kelas}) izin ${String(i.jenis || "keluar").toLowerCase()} sampai ${L.fmtDT(i.kembali)}.`, { s: "izinView", p: { id: i.id } });
    }
    // v19.8 jam tiba bisa diisi mundur: waktu pencatatan (kembaliTs) yang dipakai bila ada
    if (i.status === "kembali" && i.kembaliAktual && (i.kembaliTs || new Date(i.kembaliAktual).getTime()) >= sejak)
      tambah(`izk:${i.id}`, "info", [{ jenis: "wali", uid: s.id }], "Ananda sudah kembali", `Alhamdulillah, ${panggil(s)} sudah kembali ke pondok ${L.fmtDT(i.kembaliAktual)}${i.telat ? " (melewati batas waktu)" : ""}.`, null);
  });
  // v19.8 pengajuan izin wali lewat aplikasi: pengajuan baru → Wadir Kesantrian pondok santri & Mudir; jawaban → wali
  // (disetujui dengan surat izin cukup memakai pemberitahuan "Izin … ananda" dari surat izinnya)
  all("izinAju").forEach(a => { const s = L.santriById(a.santri); if (!s) return; const p = L.pondokOfSantri(s);
    if (baru(a) && a.status === "menunggu") tambah(`aju:${a.id}`, "izin", L.STAFF.filter(g => ((g.roles || []).includes("wadir_kesantrian") && (!g.pondok || g.pondok === p)) || (L.mudirPondok(g) || []).includes(p)).map(g => ({ jenis: "staff", uid: g.id })),
      "Pengajuan izin dari wali", `${s.nama} (Kelas ${s.kelas}): ${String(a.jenis || "izin").toLowerCase()} ${L.fmtDT(a.keluar)}. Ketuk untuk menjawab.`, { s: "izinAjuan" });
    if (a.putusan && (a.putusan.ts || 0) >= sejak && (a.status === "ditolak" || (a.status === "disetujui" && !a.izin)))
      tambah(`ajw:${a.id}:${a.status}`, "info", [{ jenis: "wali", uid: s.id }], a.status === "disetujui" ? "Pengajuan izin disetujui" : "Pengajuan izin belum disetujui",
        `Pengajuan ${String(a.jenis || "izin").toLowerCase()} untuk ${panggil(s)} ${a.status === "disetujui" ? "disetujui" : "belum disetujui"}${a.putusan.catatan ? ": " + a.putusan.catatan : "."}`, null); });
  all("bap").filter(baru).forEach(b => { const s = L.santriById(b.santri); if (!s) return;
    tambah(`bap:${b.id}`, "izin", pengurusSantri(s).filter(x => x.uid !== b.oleh), `Ada BAP baru · Asrama ${L.asramaAman(s.asrama).nama}`, `Kelas ${s.kelas}. Buka aplikasi untuk melihat nama dan rinciannya.`, { s: "bapView", p: { id: b.id } });
    tambah(`bapw:${b.id}`, "info", [{ jenis: "wali", uid: s.id }], "Catatan kedisiplinan ananda", `Ada catatan kedisiplinan untuk ${panggil(s)}. Silakan buka aplikasi atau hubungi wali asrama untuk penjelasan.`, null);
  });
  all("izinGuru").filter(baru).forEach(i => { const g = L.staffById(i.guru); if (!g) return;
    const halaqah = L.HALAQAH.some(h => h.guru === g.id), mapel = (g.ajar || []).length || L.jadwalAll().some(j => j.guru === g.id), asr = L.ASRAMA.some(a => a.musyrif === g.id), pk = L.pondokStaff(g);
    const ke = L.STAFF.filter(x => x.id !== g.id && ((x.roles || []).includes("mudir") && (L.mudirPondok(x) || []).some(p => !pk.length || pk.includes(p)) || (halaqah && (x.roles || []).includes("wadir_tahfidz")) || (mapel && (x.roles || []).includes("wadir_kurikulum")) || (asr && (x.roles || []).includes("wadir_kesantrian") && (!x.pondok || pk.includes(x.pondok))))).map(x => ({ jenis: "staff", uid: x.id }));
    tambah(`izg:${i.id}`, "info", ke, `${g.nama} izin`, `${i.jenis || "Izin"} · ${L.fmtTgl(i.tanggal)}${i.alasan ? ` · ${i.alasan}` : ""}.`, { s: "rekapIzinGuru" });
  });
  all("izinGuru").filter(i => i.pengganti && i.pengganti !== i.guru && (i.penggantiTs || 0) >= sejak && i.tanggal >= T).forEach(i => { const g = L.staffById(i.guru); if (!g) return;
    tambah(`igp:${i.id}:${i.pengganti}`, "info", [{ jenis: "staff", uid: i.pengganti }], `Anda menggantikan ${g.pendek || g.nama}`, `${L.fmtTgl(i.tanggal)}. Tugas halaqah dan kelasnya muncul di Beranda Anda pada hari itu.`, null); });
  all("setoran").filter(x => baru(x) && x.jenis === "tasmi" && x.lulus).forEach(x => { const s = L.santriById(x.santri); if (!s) return;
    // Tasmi' yang lulus adalah kabar prestasi publik: satu notifikasi untuk seluruh akun, tanpa membuka setoran rutin.
    tambah(`kabar-tasmi:${x.id}`, "kabar", [{ semua: "staff" }, { semua: "wali" }], `MasyaAllah! ${s.nama} lulus Tasmi' Juz ${x.juz}`, `Kabar gembira dari Kampung Qur'an Al Mu'awanah. ${s.nama} dinyatakan lulus Tasmi' Juz ${x.juz}${x.nilai != null ? ` dengan nilai ${x.nilai}` : ""}. Barakallahu fiik.`, { s: "kabar", p: { id: "tasmi-" + x.id } });
  });
  // 9b) v5.63 Kabar Pondok hidup: selesai juz, posting album, story baru, balasan & ❤ komentar, Barakallah/komentar untuk kabar ananda
  const SEMUA = [{ semua: "staff" }, { semua: "wali" }], akunDari = p => (String(p || "").startsWith("w_") ? { jenis: "wali", uid: String(p).slice(2) } : p ? { jenis: "staff", uid: p } : null);
  const namaPelaku = p => { const a = akunDari(p); return !a ? "Seseorang" : a.jenis === "wali" ? (() => { const s = L.santriById(a.uid); return "Wali " + (s ? panggil(s) : "santri"); })() : ((L.staffById(a.uid) || {}).pendek || "Ustadz"); };
  const jam3 = Math.floor(now.getTime() / (3 * 3600e3)), jam1 = Math.floor(now.getTime() / 3600e3);
  all("setoran").filter(x => baru(x) && x.jenis === "ziyadah" && x.juz && Number(x.sesudah) >= L.juzLines(x.juz) && Number(x.sebelum) < L.juzLines(x.juz)).forEach(x => { const s = L.santriById(x.santri); if (!s) return;
    tambah(`kabar-juz:${x.id}`, "kabar", SEMUA, `Alhamdulillah! ${s.nama} selesai menghafal Juz ${x.juz}`, `Kelas ${s.kelas}. Ikut doakan dan beri Barakallah di Kabar Pondok.`, { s: "kabar", p: { id: "khatam-" + x.id } }); });
  // v5.90 Kabar setoran langsung: begitu ustadz mencatat setoran (ziyadah/murojaah/manzil), wali ananda langsung diberi kabar.
  // Beberapa setoran santri yang sama dalam satu putaran digabung jadi satu notifikasi.
  { const per = new Map();
    all("setoran").filter(x => baru(x) && ["ziyadah", "murojaah", "manzil"].includes(x.jenis)).sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach(x => { const l = per.get(x.santri) || []; l.push(x); per.set(x.santri, l); });
    per.forEach((l, sid) => { const s = L.santriById(sid); if (!s) return;
      const teks = l.map(x => { const b = Math.max(0, (Number(x.sesudah) || 0) - (Number(x.sebelum) || 0));
        if (x.jenis === "ziyadah") return `menyetor hafalan baru ${b ? L.rangeLabel(x.juz, (Number(x.sebelum) || 0) + 1, Number(x.sesudah)) + " (" + L.fmtBaris(b) + ")" : "Juz " + x.juz}${x.lulus ? "" : ", diulang besok"}`;
        if (x.jenis === "murojaah") return `murojaah Juz ${x.juz} hal. ${x.halDari}${x.halSampai && x.halSampai !== x.halDari ? "–" + x.halSampai : ""}`;
        return `manzil Juz ${x.juz}`; });
      const z = l.some(x => x.jenis === "ziyadah" && x.lulus);
      tambah(`setor:${sid}:${l.map(x => x.id).join(",").slice(0, 120)}`, "harian", [{ jenis: "wali", uid: sid }], z ? `Alhamdulillah, ${panggil(s)} setor hafalan baru` : `${panggil(s)} baru saja setoran`,
        `Hari ini ${panggil(s)} ${teks.join("; ")}. Ketuk untuk melihat catatan setoran.`, { s: "tab", p: { tab: "hafalan" } }); }); }
  all("album").filter(baru).forEach(a => { const t = String(a.teks || "").trim(), b1 = t.split("\n")[0].slice(0, 80);
    tambah(`kabar-album:${a.id}`, "kabar", SEMUA, `Kabar Pondok: ${b1 || "Foto kegiatan baru"}`, `${a.n > 1 ? a.n + " foto kegiatan" : "Foto kegiatan"} baru dari Kampung Qur'an Al Mu'awanah. Ketuk untuk melihat.`, { s: "kabar", p: { id: "album-" + a.id } }); });
  // story: paling banyak satu notifikasi per pengunggah tiap 3 jam (tidak membanjiri)
  const storyPer = {}; all("story").filter(x => baru(x) && x.oleh && (x.exp || 0) > now.getTime()).forEach(x => { const k = x.oleh + "|" + (x.untuk === "staf" ? "staf" : "semua"); storyPer[k] = (storyPer[k] || 0) + 1; });
  Object.entries(storyPer).forEach(([k, n]) => { const [oleh, untuk] = k.split("|"), nama = namaPelaku(oleh);
    tambah(`kabar-story:${oleh}:${untuk}:${jam3}`, "kabar", (untuk === "staf" ? [{ semua: "staff" }] : SEMUA), `${nama} membagikan story baru`, n > 1 ? `${n} story baru. Lihat sebelum hilang dalam 24 jam.` : "Lihat sebelum hilang dalam 24 jam.", { s: "story", p: { oleh } }); });
  // v5.90 Momen Ananda: santri ditandai di story (untuk semua) / posting album → wali santri itu diberi kabar
  [...all("story").filter(x => baru(x) && x.untuk === "semua" && (x.exp || 0) > now.getTime()).map(x => ["story", x]), ...all("album").filter(baru).map(x => ["album", x])].forEach(([j, x]) => {
    (Array.isArray(x.santri) ? x.santri : []).slice(0, 10).forEach(sid => { const s = L.santriById(sid); if (!s) return;
      tambah(`momen:${j}:${x.id}:${sid}`, "kabar", [{ jenis: "wali", uid: sid }], `Ada foto ${panggil(s)} hari ini 📸`,
        j === "story" ? `${namaPelaku(x.oleh)} menandai ${panggil(s)} di story. Lihat sebelum hilang dalam 24 jam.` : `${panggil(s)} ada di foto kegiatan Kabar Pondok. Ketuk untuk melihat.`,
        j === "story" ? { s: "story", p: { oleh: x.oleh } } : { s: "kabar", p: { id: "album-" + x.id } }); }); });
  // v5.90 simak hafalan di rumah → guru halaqah & wali asrama santri itu
  all("simakRumah").filter(baru).forEach(x => { const s = L.santriById(x.santri); if (!s) return;
    const pen = [...new Set([(L.guruHalaqah(s) || {}).id, (L.asramaAman ? (L.asramaAman(s.asrama) || {}).musyrif : null)].filter(Boolean))].map(uid => ({ jenis: "staff", uid })); if (!pen.length) return;
    const hs = { lancar: "lancar", ragu: "masih ragu", ulang: "perlu diulang" }[x.hasil] || "";
    tambah(`simak:${x.id}`, "harian", pen, `Wali ${s.nama} menyimak hafalan di rumah`, `Juz ${x.juz} hal. ${x.dari}${x.sampai !== x.dari ? "–" + x.sampai : ""} · ${hs}${x.catatan ? " · “" + String(x.catatan).slice(0, 80) + "”" : ""}`, { s: "santri", p: { sid: s.id } }); });
  // v8.97 kotak saran & survei wali: saran baru → Admin & Mudir pondok santri; tanggapan → wali; survei baru → wali pondok terkait
  all("saran").forEach(x => { const s = L.santriById(x.santri); if (!s) return;
    if (baru(x)) { const p = L.pondokOfSantri(s), ke = L.STAFF.filter(g => (g.roles || []).includes("admin") || ((g.roles || []).includes("mudir") && (L.mudirPondok(g) || []).includes(p))).map(g => ({ jenis: "staff", uid: g.id }));
      tambah(`saran:${x.id}`, "info", ke, "Saran baru dari wali santri", `${x.kat ? x.kat + ": " : ""}${String(x.teks || "").replace(/\s+/g, " ").slice(0, 120)}`, { s: "saranWali" }); }
    if (x.balas && baru(x.balas)) tambah(`saranb:${x.id}`, "info", [{ jenis: "wali", uid: s.id }], "Pondok menanggapi saran Anda", String(x.balas.teks || "").replace(/\s+/g, " ").slice(0, 140), { s: "saran" }); });
  // v9.31 komentar/story dilaporkan → Admin & Mudir (satu notifikasi per isi)
  all("laporIsi").filter(baru).forEach(x => tambah(`lapor:${x.jenis}_${x.target}`, "info", L.STAFF.filter(g => (g.roles || []).some(r => r === "admin" || r === "mudir")).map(g => ({ jenis: "staff", uid: g.id })), x.jenis === "story" ? "Ada story yang dilaporkan" : "Ada komentar yang dilaporkan", `${x.alasan}. Mohon diputuskan dalam 24 jam.`, { s: "laporanIsi" }));
  all("survei").filter(v => baru(v) && !v.tutup).forEach(v => {
    tambah(`survei:${v.id}`, "info", v.pondok ? L.santriList().filter(s => L.pondokOfSantri(s) === v.pondok).map(s => ({ jenis: "wali", uid: s.id })) : [{ semua: "wali" }], `Survei singkat: ${v.judul}`, `${(v.soal || []).length} pertanyaan dari pondok. Jawaban Ayah/Bunda membantu kami memperbaiki layanan.`, { s: "surveiIsi", p: { id: v.id } }); });
  // balasan komentar → pemilik komentar yang dibalas
  all("kabarKomen").filter(c => baru(c) && c.balas).forEach(c => { const induk = get("kabarKomen", c.balas); if (!induk || induk.oleh === c.oleh) return; const ke = akunDari(induk.oleh); if (!ke) return;
    tambah(`kabar-balas:${c.id}`, "kabar", [ke], `${namaPelaku(c.oleh)} membalas komentar Anda`, String(c.teks || "").replace(/\s+/g, " ").slice(0, 140), { s: "kabar", p: { id: c.kabar, komen: true } }); });
  // ❤ pada komentar → pemilik komentar (digabung per jam)
  const sukaPer = {}; all("komenSuka").filter(baru).forEach(x => { const k = get("kabarKomen", x.komen); if (!k || k.oleh === x.oleh) return; (sukaPer[x.komen] = sukaPer[x.komen] || { k, oleh: [] }).oleh.push(x.oleh); });
  Object.entries(sukaPer).forEach(([id, { k, oleh }]) => { const ke = akunDari(k.oleh); if (!ke) return;
    tambah(`kabar-sukakomen:${id}:${jam1}`, "kabar", [ke], oleh.length > 1 ? `${namaPelaku(oleh[0])} dan ${oleh.length - 1} lainnya menyukai komentar Anda` : `${namaPelaku(oleh[0])} menyukai komentar Anda`, `"${String(k.teks || "").replace(/\s+/g, " ").slice(0, 100)}"`, { s: "kabar", p: { id: k.kabar, komen: true } }); });
  // Barakallah & komentar pada kabar tentang ananda (tasmi'/selesai juz) → wali santri itu (digabung per jam)
  const santriKabar = id => { const m = String(id || "").match(/^(tasmi|khatam)-(.+)$/); const r = m && get("setoran", m[2]); return r ? L.santriById(r.santri) : null; };
  const untukWali = {}; const catat = (kabar, oleh, jenis) => { const s = santriKabar(kabar); if (!s || oleh === "w_" + s.id) return; const o = (untukWali[kabar] = untukWali[kabar] || { s, suka: [], komen: [] }); o[jenis].push(oleh); };
  all("kabarReaksi").filter(baru).forEach(x => catat(x.kabar, x.oleh, "suka"));
  all("kabarKomen").filter(c => baru(c) && !c.balas).forEach(c => catat(c.kabar, c.oleh, "komen"));
  Object.entries(untukWali).forEach(([kabar, { s, suka, komen }]) => { const bag = [];
    if (suka.length) bag.push(`${suka.length} orang memberi Barakallah`); if (komen.length) bag.push(`${komen.length} komentar baru`);
    tambah(`kabar-ananda:${kabar}:${jam1}`, "kabar", [{ jenis: "wali", uid: s.id }], `Kabar ${panggil(s)} mendapat doa & ucapan`, `${bag.join(" dan ")} untuk kabar prestasi ${panggil(s)}. MasyaAllah, ketuk untuk melihat.`, { s: "kabar", p: { id: kabar, komen: komen.length > 0 } }); });
  // 10) Pemberitahuan libur baru/diubah (segera) + pengingat libur besok (19.00)
  const rentangT = (a, b) => (a === b ? L.fmtTgl(a) : `${L.fmtTgl(a, false)} – ${L.fmtTgl(b, false)}`);
  const isiLibur = l => (l.jenis === "atur" ? L.teksLiburSebagian(l) : l.jenis === "kbm" ? "KBM mapel libur; halaqah & asrama tetap berjalan" : "Semua kegiatan libur");
  // v5.86: libur khusus satu pondok → wali pondok itu saja (+ semua ustadz), judul menyebut pondoknya
  const keLibur = q => (q ? [{ semua: "staff" }, ...L.santriList().filter(s => L.pondokOfSantri(s) === q).map(s => ({ jenis: "wali", uid: s.id }))] : [{ semua: "staff" }, { semua: "wali" }]);
  L.liburPondok().filter(l => l.ts && l.ts >= sejak && l.selesai >= T).forEach(l =>
    tambah(`lbr:${l.id}:${l.ts}`, "info", keLibur(l.pondok), `Pemberitahuan${l.pondok ? ` Pondok ${l.pondok}` : ""}: ${l.nama}`, `${rentangT(l.mulai, l.selesai)}${(l.hari || []).length ? ` (${l.hari.map(d => ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][d]).join(", ")})` : ""}. ${isiLibur(l)}.`, { s: "kalender" }));
  // v6.73: "Besok: …" hanya untuk libur yang BARU dimulai besok (libur panjang tidak diumumkan tiap malam)
  const besok = L.addDays(T, 1), kLb = l => l.id || l.nama, kHi = new Set(L.liburPada(T).map(kLb)), lb = L.liburPada(besok).filter(l => !kHi.has(kLb(l)));
  if (dalam(n, menit("19.00"), menit("19.40")) && lb.length) tambah(`lb:${besok}`, "info", [{ semua: "staff" }, { semua: "wali" }], `Besok: ${lb.map(l => l.nama).join(", ")}`, lb.map(l => (l.jenis === "nasional" || l.jenis === "cuti" ? "Libur nasional" : isiLibur(l))).join(". ") + ".", { s: "kalender" });
  if (dalam(n, menit("19.00"), menit("19.40"))) ["29", "21"].forEach(q => { const hq = new Set(L.liburPada(T, q).map(kLb)), lq = L.liburPada(besok, q).filter(l => l.pondok === q && !hq.has(kLb(l)));
    if (lq.length) tambah(`lb${q}:${besok}`, "info", keLibur(q), `Besok Pondok ${q}: ${lq.map(l => l.nama).join(", ")}`, lq.map(isiLibur).join(". ") + ".", { s: "kalender" }); });
  // 11) Ringkasan harian untuk pimpinan (21.30, Senin–Jumat)
  // Sabtu setelah 10.00 & Ahad bebas tugas: ringkasan hanya Senin–Jumat
  if (dalam(n, menit("21.30"), menit("21.59")) && L.parseYmd(T).getDay() >= 1 && L.parseYmd(T).getDay() <= 5 && (L.hariAktif(T, "halaqah") || L.hariAktif(T, "kbm"))) L.STAFF.filter(g => (g.roles || []).some(r => ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "yayasan"].includes(r))).forEach(g => {
    const pk = L.mudirPondok(g) || ((g.roles || []).includes("wadir_kesantrian") && g.pondok ? [g.pondok] : ["29", "21"]), bag = [];
    if (L.hariAktif(T, "halaqah")) { const hq = L.HALAQAH.filter(h => pk.includes(L.pondokHalaqah(h))), ses = L.sesiHari(T); const isi = hq.reduce((a, h) => a + ses.filter(se => get("absenHalaqah", L.halaqahKey(h.id, T, se))).length, 0); bag.push(`halaqah diabsen ${isi}/${hq.length * ses.length} sesi`); }
    if (L.hariAktif(T, "kbm")) { const jd = L.jadwalHari(T).filter(j => pk.includes(L.pondokKelas(j.kelas))), ab = jd.filter(j => get("absenKelas", L.absenKelasKey(j.id, T))); bag.push(`KBM terlaksana ${ab.length}/${jd.length}`, `jurnal ${ab.filter(j => (get("absenKelas", L.absenKelasKey(j.id, T)) || {}).materi).length}/${jd.length}`); }
    if (L.hariAktif(T, "mutabaah")) { const ss = L.santriList().filter(s => pk.includes(L.pondokOfSantri(s))); bag.push(`mutaba'ah ${ss.filter(s => get("mutabaah", L.mutKey(s.id, T))).length}/${ss.length} santri`); }
    const luar = L.izinAktif().filter(i => { const s = L.santriById(i.santri); return s && pk.includes(L.pondokOfSantri(s)); }).length; if (luar) bag.push(`${luar} santri sedang izin`);
    if (bag.length) tambah(`rh:${g.id}:${T}`, "laporan", [{ jenis: "staff", uid: g.id }], `Ringkasan hari ini${pk.length === 1 ? " · Pondok " + pk[0] : ""}`, bag.join(" · ") + ".", { s: "laporan" });
  });
  // 12) Milad: hanya diumumkan pada tanggal hari H, sekali per akun dan tanggal.
  if (dalam(n, menit("06.00"), menit("21.59"))) {
    const semua = [{ semua: "staff" }, { semua: "wali" }], md = T.slice(5);
    L.santriList().forEach(s => { const lh = s.lahir; if (!lh || String(lh).slice(5, 10) !== md) return;
      tambah(`ml:${s.id}:${T}`, "info", semua, `🎉 Hari ini milad ${s.nama}`, `Kelas ${s.kelas}${L.asramaById(s.asrama) ? ", Asrama " + L.asramaById(s.asrama).nama : ""}. Barakallahu fii umrik, semoga menjadi hafidz yang shalih dan bermanfaat.`, null); });
    const prof = S.data.profil || {};
    L.STAFF.forEach(g => { const lh = (prof[g.id] || {}).tglLahir || g.tglLahir || g.lahir; if (!lh) return; const m = String(lh).slice(5, 10), nm = g.nama;
      if (m === md) tambah(`mg:${g.id}:${T}`, "info", semua, `🎉 Hari ini milad ${nm}`, `Barakallahu fii umrik, semoga senantiasa diberi kesehatan, keberkahan ilmu, dan keistiqamahan dalam mendidik.`, { s: "profilAkun", p: { jenis: "guru", id: g.id } }); });
  }
  // 13) v6.98 Kinerja: apresiasi baru → ustadz penerima (v8.31: pengingat penilaian atasan dihapus — kinerja otomatis)
  all("kinerjaApresiasi").filter(a => a.ts && now.getTime() - a.ts < 20 * 60e3 && a.ke).forEach(a => { const dr = L.staffById(a.dari), p = KJ.perilakuById(a.p);
    tambah(`kja:${a.id}`, "info", [{ jenis: "staff", uid: a.ke }], `Jazakallah khairan${dr ? " dari " + (dr.pendek || dr.nama) : ""}`, `${p ? p.n + ": " : ""}${String(a.teks || "Terima kasih atas kerja baiknya.").slice(0, 150)}`, { s: "kinerja" }); });
  return out;
}
const halTeks = baris => { const h = Math.round((baris / 15) * 10) / 10; return h >= 1 ? `${h.toLocaleString("id-ID")} halaman` : `${baris} baris`; };
// v5.48 ringkasan pekanan wali (Jumat malam): hafalan baru Senin–Jumat + ajakan melihat rekap; tanpa rincian absen/poin
export function ringkasPekan(s, T) {
  const d = L.parseYmd(T), senin = L.ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
  const set = L.setoranSantri(s.id).filter(x => x.tanggal >= senin && x.tanggal <= T);
  if (!set.length && !L.sesiHari(T, L.pondokOfSantri(s)).some(se => get("absenHalaqah", L.halaqahKey(s.halaqah, T, se)))) return null;
  const baris = L.jumlahBarisBaru(set.filter(x => x.jenis === "ziyadah" && x.lulus));
  return baris ? `Alhamdulillah, pekan ini hafalan ananda bertambah ${halTeks(baris)}. Ketuk untuk melihat perkembangan ananda.`
    : "Pekan ini belum ada tambahan hafalan baru yang tercatat. Ketuk untuk melihat perkembangan ananda, atau tanyakan kepada ustadz.";
}
export function kabarHarian(s, T) {
  const ps = L.pondokOfSantri(s), hadir = L.sesiHari(T, ps).map(se => { const d = get("absenHalaqah", L.halaqahKey(s.halaqah, T, se)); return [se, d && d.status ? d.status[s.id] : null]; }).filter(([, v]) => v);
  const set = L.setoranSantri(s.id).filter(x => x.tanggal === T), z = set.filter(x => x.jenis === "ziyadah" && x.lulus), m = set.filter(x => x.jenis === "murojaah");
  if (!hadir.length && !set.length) return null;
  const bag = [], H = hadir.filter(([, v]) => v === "H").map(([se]) => se), tidak = hadir.filter(([, v]) => v !== "H");
  if (H.length) bag.push(`hadir halaqah ${H.join(", ")}`);
  if (tidak.length) bag.push(`tidak hadir halaqah ${tidak.map(([se, v]) => `${se} (${{ S: "sakit", I: "izin", A: "tanpa keterangan" }[v] || v})`).join(", ")}`);
  const baris = L.jumlahBarisBaru(z);
  if (z.length) bag.push(`setor hafalan baru ${halTeks(baris)}${z[0].juz ? ` (Juz ${z[0].juz})` : ""}`);
  else if (H.length && L.hariAktif(T, "halaqah", ps) && L.parseYmd(T).getDay() !== 6) bag.push("belum setor hafalan baru");
  if (m.length) bag.push(`murojaah ${m.reduce((a, x) => a + Math.max(1, (Number(x.halSampai) || 0) - (Number(x.halDari) || 0) + 1), 0)} halaman`);
  return bag.length ? `Alhamdulillah, hari ini ananda ${bag.join("; ")}.` : null;
}

// v5.97 hemat kuota tahap 2: titik awal hafalan per santri (posisi hafalan dari seluruh setoran sebelum tanggal titik).
// Aplikasi mengunduh setoran sejak awal semester lalu saja lalu melanjutkan hitungan dari titik ini (hasil sama dengan hitungan penuh).
export const tanggalTitik = () => L.tanggalTitik();
export const idSantri = () => L.santriList().map(s => s.id);
export function titikSemua(tg) {
  const o = {};
  L.santriList().forEach(s => { const t = {}; tg.forEach(b => { t[b] = JSON.parse(JSON.stringify(L.hitungTitik(s, b))); }); o[s.id] = t; });
  return o;
}
