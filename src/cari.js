// v8.97 Pencarian satu kotak untuk seluruh aplikasi. Hasil dikelompokkan; tiap akun hanya menemukan yang memang boleh dibukanya:
// ustadz/staf = semua kelompok; wali = tanpa data santri, ustadz, dan alumni; tamu = menu umum & bacaan. Tidak mengubah data apa pun.
import { infaqTampil } from "./infaq.js";
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, SearchBox, Empty, Card } from "./ui.js";
import { S, all } from "./store.js";
import * as L from "./logic.js";
import { me, FotoAv, fotoSantri, fotoUser } from "./common.js";
import { SURAH } from "./quran_meta.js";
import { menuBeranda, PINTAS_WALI, bukaSurah } from "./s_home.js";
import { MENU as MENU_TAMU } from "./publik.js";
import { kabarItems } from "./kabar.js";
import { dokumenTerlihat } from "./dokumen.js";
import { daftarArtikel, bukaArtikel } from "./artikel.js";
import { daftarVideo } from "./video.js";
import { cariTanya, cocokDekat } from "./tanya_kitab.js";
import { cariMateri } from "./tajwid_cari.js";
import { muatDzikir } from "./dzikir.js";
import { muatKitab } from "./kitab_baca.js";
import { KITAB, PENGARANG } from "./maktabah_data.js";
import { Ikon, adaIkon } from "./ikon.js";
import { bolehSaran } from "./saran.js";
import { pengurusKabar } from "./lapor_isi.js";
import { bolehUnduhData } from "./excel.js";
import { TEMA, bukaJuara } from "./kuis_level.js";

const rapi = t => String(t || "").toLowerCase().replace(/['’`ʼ]/g, "").replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();
const punya = (t, kata) => { const x = rapi(t), y = x.replace(/ /g, ""); return kata.every(w => x.includes(w) || y.includes(w)); };
// ejaan nama surah sering berbeda: kahfi = Al-Kahf, waqiah = Al-Waqi'ah, yasin = Ya Sin
const ejaan = t => rapi(t).replace(/ /g, "").replace(/dz|dh|zh/g, "z").replace(/sy|sh|ts/g, "s").replace(/kh/g, "h").replace(/(.)\1+/g, "$1").replace(/(?<=.{3})[iuh]$/, "");
const lgk = (s, p) => () => nav.go(s, p || {}), tab = k => () => nav.setTab(k);

// pondok yang boleh dilihat akun ini (kosong = semua)
const pd = () => { const m = me(), mp = L.mudirPondok(m); return { pondok: m.roles.includes("mudir") ? (Array.isArray(mp) ? mp[0] : mp) || undefined : m.pondok }; };
// halaman yang ada di dalam menu lain: [judul, kata lain, letak, buka, untuk siapa]
const st = (...r) => m => !!m && r.some(x => m.roles.includes(x)), tun = m => !!m && m.roles.includes("wadir_kesantrian");
const umum = m => !L.hanyaPengurus(m); // akun Server dan Admin tanpa rangkapan: tanpa menu umum
const HALAMAN = () => [
  ["Profil saya", "biodata foto profil", "Akun", lgk("profil"), m => !!m], ["Ganti kata sandi", "password sandi username keamanan", "Akun", lgk("keamanan"), m => !!m],
  ["Pengaturan notifikasi", "pemberitahuan pengingat lonceng", "Lonceng", lgk("notifikasi"), 1], ["Cara nilai dihitung", "penjelasan aturan bobot kehadiran izin sakit terlambat alpa mutabaah rapor ranking", "Bantuan", lgk("caraNilai"), 1], ["Kotak notifikasi", "notifikasi riwayat pemberitahuan", "Beranda", lgk("kotakNotif"), 1],
  ["Tema gelap dan terang", "mode malam warna tampilan", "Akun", tab("akun"), 1], ["Ukuran huruf", "tulisan besar kecil", "Akun", tab("akun"), 1], ["Bahasa", "english arab language", "Akun", tab("akun"), 1],
  ["Tanda tangan", "ttd paraf", "Akun", lgk("tandaTangan"), m => !!m && m.roles.some(r => L.TTD_ROLES.includes(r))], ["Riwayat input saya", "koreksi salah isi ubah hapus", "Akun", lgk("riwayatSaya"), m => !!m],
  ["Riwayat perubahan data", "siapa mengubah log jejak", "Akun", lgk("logUbah"), m => !L.adminAkunSaja(m)], ["Unduh ke Excel", "xlsx spreadsheet ekspor data", "Akun", lgk("unduhData"), () => bolehUnduhData()],
  ["Saran & survei wali", "kotak saran masukan", "Akun", lgk("saranWali"), () => bolehSaran()], ["Laporan konten", "komentar story dilaporkan tidak pantas kasar", "Kabar", lgk("laporanIsi"), () => pengurusKabar()], ["Saran untuk pondok", "kotak saran masukan keluhan", "Akun", lgk("saran"), "wali"],
  ["Hubungi ustadz", "kontak whatsapp wa nomor mudir wadir musyrif", "Akun", lgk("kontakUstadz"), "wali"], ["Biodata ananda", "profil santri foto", "Akun", lgk("waliProfil"), "wali"], ["Hafalan ananda", "setoran juz lencana simak", "Tab Hafalan", tab("hafalan"), "wali"],
  ["Rekap ananda", "perkembangan kehadiran ibadah adab", "Tab Ananda", tab("ananda"), "wali"], ["Laporan bulanan ananda", "pdf ringkasan bulan", "Ananda", lgk("ringkasBulan"), "wali"], ["Ajukan izin", "pulang keluar jenguk", "Izin", lgk("waliIzin"), "wali"],
  ["Absen halaqah", "hadir terlambat telat sakit izin alpa", "Tahfidz", lgk("absenHalaqah"), st("guru_tahfidz")], ["Setoran ziyadah", "hafalan baru", "Tahfidz", lgk("setorList", { jenis: "ziyadah" }), st("guru_tahfidz")], ["Nilai ujian tahfidz", "mid semester", "Tahfidz", lgk("ujianList"), st("guru_tahfidz")],
  ["Izin ustadz", "tidak mengajar cuti", "Tahfidz dan Mapel", lgk("izinGuru"), st("guru_tahfidz", "guru_mapel")], ["Mutaba'ah", "ibadah adab harian", "Asrama Saya", lgk("mutabaah"), st("musyrif")], ["Ceklis musyrif", "khidmah tugas harian", "Asrama Saya", lgk("khidmah"), st("musyrif")],
  ["Biodata santri asrama", "lengkapi foto kode wali", "Asrama Saya", lgk("biodataAsrama"), st("musyrif")], ["Ringkasan ke wali", "kirim laporan bulanan pdf", "Asrama Saya", lgk("kirimRingkas"), st("musyrif")],
  ["Cek kesehatan bulanan", "berat tinggi badan imt tensi tekanan darah gula keluhan", "Kesantrian", lgk("cekSehat"), st("mudir", "wadir_kesantrian", "musyrif", "petugas_kesehatan")], ["Santri alpa berturut-turut", "tidak hadir absen", "Kesantrian", lgk("alpaBeruntun"), m => tun(m) || st("musyrif", "mudir")(m)],
  ["Buat surat izin", "pulang keluar", "Kesantrian", lgk("suratIzin"), tun], ["Catat santri kembali", "izin selesai", "Kesantrian", lgk("catatKembali"), tun], ["Berita acara pelanggaran", "bap poin hukuman", "Kesantrian", lgk("formBap"), tun],
  ["Rekap izin santri", "pulang keluar terlambat", "Kesantrian", () => nav.go("rekapIzin", pd()), m => tun(m) || st("mudir")(m)], ["Rekap pelanggaran santri", "bap poin kedisiplinan", "Kesantrian", () => nav.go("rekapPelanggaran", pd()), m => tun(m) || st("mudir")(m)],
  ["Rapat evaluasi bulanan", "notulen keputusan tindak lanjut", "Laporan", lgk("rapatEvaluasi"), st("mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian")], ["Ranking prestasi", "peringkat juara", "Kurikulum", lgk("rankingPrestasi"), st("mudir", "wadir_kurikulum")], ["Rekap nilai", "kkm mapel", "Kurikulum", lgk("rekapNilai"), st("mudir", "wadir_kurikulum")], ["Kalender dan libur", "tambah libur semester hijriah", "Kurikulum", lgk("kalender"), m => st("mudir", "wadir_kurikulum", "admin")(m) && !L.adminAkunSaja(m)],
  ["Tulis pengumuman", "kabar informasi", "Beranda", lgk("pengumuman"), st("mudir", "admin")], ["Pendaftar santri baru", "psb ppdb pendaftaran formulir calon santri bukti transfer", "Data Master", lgk("pendaftarAdmin"), st("admin")], ["Kenaikan kelas", "naik lulus tahun ajaran", "Data Master", lgk("naikKelas"), st("admin")], ["Tutup tahun pelajaran", "akhir tahun ajaran arsip simpan nilai", "Data Master", lgk("tutupTahun"), st("admin")], ["Arsip santri", "lulus pindah keluar berhenti tahun lalu alumni", "Data Master", lgk("arsipSantri"), st("admin", "mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian")], ["Data santri", "tambah pindah kelas", "Data Master", lgk("santriAdmin"), st("admin")], ["Guru dan akun", "tambah ustadz jabatan peran reset sandi", "Data Master", lgk("akunAdmin"), L.akunTinggi],
  ["Absen guru saya", "hadir mengajar lokasi gps terlambat", "Mapel", lgk("absenGuru"), st("guru_mapel")], ["Absen guru", "kehadiran guru mapel rekap hadir terlambat", "Kurikulum", lgk("absenGuruRekap"), st("mudir", "wadir_kurikulum")], ["Lokasi absen guru", "gps titik jarak saklar", "Akun Server", lgk("absenGuruAtur"), L.bolehKonten],
  ["Suara adzan", "adzan azan muadzin rekaman suara sholat subuh", "Data Master", lgk("aturAdzan"), L.bolehKonten], ["Pengguna aplikasi", "pantauan aktif online statistik tamu", "Pantauan & Riwayat", lgk("pantauPengguna"), L.bolehKonten], ["Galat aplikasi", "pantauan error kesalahan rusak", "Pantauan & Riwayat", lgk("laporanGalat"), L.bolehKonten], ["Biaya aplikasi", "pantauan tagihan google firebase database ai", "Pantauan & Riwayat", lgk("pantauBiaya"), L.bolehKonten], ["Daftar akun", "semua akun guru wali cara masuk", "Data Master", lgk("daftarAkun"), st("admin")], ["Pemakaian akun", "hp masuk keluarkan perangkat lama tidak dibuka", "Data Master", lgk("pemakaianAkun"), st("admin")], ["Impor data", "excel word pdf", "Data Master", lgk("impor"), st("admin")], ["Poster tamu", "slide banner psb", "Data Master", lgk("berandaAtur"), L.bolehKonten], ["Data infaq", "infaq donasi pendapatan pemberi qris", "Data Master", lgk("infaqAdmin"), L.bolehKonten], ["Pemakaian dana infaq", "catat rincian biaya server laporan", "Data Master", lgk("infaqPakai"), L.bolehKonten], ["Kabar terbaru infaq", "laporan pemakaian dana donasi", "Akun", lgk("infaqKabar"), m => umum(m) && infaqTampil()], ["Daftar tamu", "pengunjung nama umur email tanpa akun", "Data Master", lgk("daftarTamu"), L.bolehKonten], ["Data awal hafalan", "hafalan sebelum masuk", "Pengelolaan Tahfidz", lgk("dataAwal"), st("wadir_tahfidz")], ["Target hafalan", "juz semester", "Pengelolaan Tahfidz", lgk("targetHafalan"), st("wadir_tahfidz")],
  ["Kamus Bahasa", "kosakata mufrodat kata arti terjemah bahasa arab inggris indonesia vocabulary", "Beranda", lgk("kamusBahasa"), umum],
  ["Peta hukum tajwid", "bagan gambar nun mati sukun tanwin mim mad alif lam qalqalah ra idgham izhar ikhfa iqlab", "Tajwid", lgk("tajwidPeta"), umum],
  ["Notifikasi waktu sholat", "adzan pengingat imsak subuh terbit dhuha zuhur ashar maghrib isya mati suara", "Jadwal Sholat", lgk("sholatNotif"), umum], ["Pengaturan waktu sholat", "lokasi gps koordinat ketinggian koreksi menit metode hitungan kemenag", "Jadwal Sholat", lgk("sholatAtur"), umum],
  ["Tasbih digital", "hitung dzikir", "Dzikir & Doa", lgk("tasbih"), umum], ["Belajar kitab tiap hari", "target baca kuis safinah jazariyah maktabah santri", "Kitab", lgk("belajarKitab"), umum], ["Unduh suara murottal", "qori offline", "Al-Qur'an", lgk("quranUnduh"), umum], ["Pengaturan Al-Qur'an", "huruf mushaf tajwid warna", "Al-Qur'an", lgk("quranAtur"), umum],
  ["Infaq pengembangan MuawanahQu", "donasi sedekah qris gopay bantu", "Akun", lgk("infaq"), m => umum(m) && infaqTampil()], ["Kinerja", "kinerja ustadz nilai bulanan budaya kerja amanah kolaboratif bertumbuh", "Laporan", lgk("kinerja"), m => m && !L.adminAkunSaja(m) && (m.roles || []).some(r => r !== "petugas_kesehatan" && r !== "server")], ["Keadaan pondok hari ini", "hari ini keadaan pondok pimpinan perlu ditindak", "Beranda", lgk("hariIni"), st("mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian")], ["Penyimpanan HP", "ruang memori penuh kosongkan hapus gambar suara", "Akun", lgk("penyimpanan"), "akun"], ["Face ID dan sidik jari", "masuk cepat wajah touch id kunci aplikasi tanpa kata sandi", "Akun", lgk("sidikJari"), "akun"], ["Akun Google", "gmail email tautkan", "Akun", lgk("akunGoogle"), "akun"], ["Bantuan", "panduan cara pakai tim it", "Akun", lgk("bantuan"), "akun"], ["Yang baru di aplikasi", "versi pembaruan", "Akun", lgk("yangBaru"), "akun"], ["Pasang aplikasi", "instal layar utama iphone android", "Info", lgk("pasangAplikasi"), 1], ["Beri penilaian", "ulasan bintang", "Info", lgk("ulasan"), 1], ["Kebijakan privasi", "data pribadi", "Info", lgk("privasi"), 1],
];
const TAMU_TANPA = new Set(["Cara nilai dihitung", "Pengaturan notifikasi", "Kotak notifikasi", "Bahasa", "Riwayat perubahan data"]);

function kelompok(q, dz) {
  const kata = rapi(q).split(" ").filter(Boolean); if (!kata.length || kata.join("").length < 2) return [];
  const u = nav.user || { kind: "tamu" }, m = u.kind === "staff" ? me() : null, wali = u.kind === "wali", tamu = !m && !wali, out = [], add = (k, n, l) => { if (l.length) out.push({ k, n, l }); };
  // menu & halaman
  const menu = m ? menuBeranda(m).semua.map(t => ({ ...t })) : wali ? PINTAS_WALI().map(([icon, label, color, go]) => ({ icon, label, color, go })) : MENU_TAMU().flatMap(x => x[1]).map(([icon, label, ke, p]) => ({ icon, label, color: "teal", go: lgk(ke, p) }));
  const cocokMenu = menu.filter(t => punya(t.label + (ALIAS_MENU[t.label] || ""), kata)).map(t => ({ t: t.label, s: "Menu", go: t.go, ik: t }));
  const hal = HALAMAN().filter(([j, a, , , siapa]) => punya(j + " " + a, kata) && (typeof siapa === "function" ? siapa(m) : siapa === "wali" ? wali : siapa === "akun" ? !tamu : !tamu || !TAMU_TANPA.has(j)) && !cocokMenu.some(x => rapi(x.t) === rapi(j)))
    .sort((a, b) => punya(b[0], kata) - punya(a[0], kata)).map(([t, , s, go]) => ({ t, s: tamu && s === "Akun" ? "Pengaturan" : s, go, ic: "right" }));
  add("menu", "Menu", [...cocokMenu, ...hal]);
  if (m && !L.akunSistem(m)) {
    add("santri", "Santri", L.santriList().filter(s => punya(`${s.nama} ${s.panggilan || ""} ${s.nis || ""}`, kata)).sort((a, b) => a.nama.localeCompare(b.nama)).map(s => ({ t: s.nama, s: `Kelas ${s.kelas}, ${L.asramaAman(s.asrama).nama}`, foto: fotoSantri(s.id) || "", kn: L.fmtJumlah(L.hafalan(s)).replace(" (khatam)", ""), go: lgk("profilAkun", { jenis: "santri", id: s.id }) })));
    add("ustadz", "Ustadz", L.staffAktif().filter(s => punya(`${s.nama} ${s.pendek || ""} ${s.roles.map(r => L.ROLE_LABEL[r]).join(" ")}`, kata)).map(s => ({ t: s.nama, s: s.roles.map(r => L.ROLE_LABEL[r]).join(", "), foto: fotoUser({ kind: "staff", id: s.id }) || "", go: lgk("profilAkun", { jenis: "guru", id: s.id }) })));
    add("alumni", "Alumni", all("alumni").filter(a => punya(`${a.nama} ${a.nis || ""} ${a.lanjut || ""} ${a.kota || ""}`, kata)).map(a => ({ t: a.nama, s: [`Lulus ${a.lulus}`, a.lanjut, a.kota].filter(Boolean).join(", "), foto: "", go: lgk("alumni", { q: a.nama }) })));
  }
  if (!tamu) {
    add("info", "Kabar & info", [...dokumenTerlihat().filter(d => punya(d.judul + " " + d.kategori, kata)).map(d => ({ t: d.judul, s: "Info Pondok, " + d.kategori, ic: "file", go: lgk("dokumenBaca", { id: d.id }) })),
      ...kabarItems().filter(x => x.tipe !== "pengingat" && x.tipe !== "milad" && punya(x.judul + " " + (x.pengumuman || x.alumniKabar ? x.isi : ""), kata)).slice(0, 40).map(x => ({ t: x.judul, s: `${x.label}, ${L.fmtShort(L.ymd(new Date(x.waktu)))}`, ic: "kabar", go: lgk("kabar", { id: x.id }) })),
      ...dokumenTerlihat().filter(d => !punya(d.judul + " " + d.kategori, kata) && punya(d.isi, kata)).slice(0, 8).map(d => ({ t: d.judul, s: "Disebut di Info Pondok", ic: "file", go: lgk("dokumenBaca", { id: d.id }) }))]);
  }
  if (!umum(m)) return out;
  add("surah", "Al-Qur'an", SURAH.map((x, i) => ({ x, i })).filter(({ x }) => punya(`${x[0]} ${x[2]}`, kata) || (ejaan(q).length > 2 && ejaan(x[0]).includes(ejaan(q.replace(/^\s*(surah|surat|qs)\b\.?/i, ""))))).slice(0, 12).map(({ x, i }) => ({ t: x[0], s: `${x[2]}, ${x[3]} ayat`, no: i + 1, go: () => bukaSurah(i) })));
  // v9.38 terhubung ke Kuis: surah → Sambung Ayat, tema → kebunnya, papan juara
  add("kuis", "Kuis & hafalan", [
    ...SURAH.map((x, i) => ({ x, i })).filter(({ x }) => punya(`${x[0]} ${x[2]}`, kata)).slice(0, 4).map(({ x, i }) => ({ t: x[0], s: "Hafalkan di Sambung Ayat", ic: "play", go: lgk("kuisSambung", { k: `${i + 1}.0`, m: 0 }) })),
    ...[["Games Lari, Ketapel, Gelembung, Menara", "lari ketapel gelembung balon menara susun game games islami permainan seru main", "kuis", "Empat permainan yang soalnya selalu berganti"], ["Film pendek anak", "film video kartun animasi kupu-kupu hujan pelangi anak game games islami", "kuis", "Film bergambar yang dibacakan"], ["Mewarnai dan menggambar", "warna gambar menulis angka hijaiyah komik cerita kaligrafi anak game games islami", "kuis", "Papan gambar, mewarnai, komik, menulis"], ["Karyaku", "hasil gambar karya anak komik cerita pdf buku simpan unduh games islami", "giKarya", "Hasil menggambar dan menulis, bisa jadi PDF"], ["Puzzle dan teka-teki", "puzzle labirin sudoku kartu kembar tebak kata warung uang lebah otak game games islami", "kuis", "Permainan berpikir, mudah sampai sulit"], ["Petualangan", "peta perjalanan belajar rukun islam iman wudhu sholat puasa adab game games permainan islami kuis", "kuisPeta", "14 perhentian yang dipandu"], ["Cerita Pilihan", "kisah cerita akhlak anak game games permainan islami", "kuisCerita", "Kamu menentukan akhirnya"], ["Pilah Kartu", "batal wudhu puasa najis suci keranjang game games permainan islami", "kuisPilah", "Seret kartu ke keranjang"], ["Belajar", "belajar materi video soal", "kuis", "Materi dan video"], ["Tangga Juara", "tangga tantangan level babak mudah sulit juara pangkat rank", "kuis", "Dari termudah sampai tersulit"], ["Kuis bertingkat", "kuis level tema fiqih tajwid adab", "kuisRak", "Tema dan level"], ["Permainan", "sambung ayat game simulasi praktik", "kuisPermainan", "Sambung ayat, simulasi, dan lainnya"], ["Main bergambar", "anak kecil adik gambar huruf hewan surah kuis", "kuisBalita", "Huruf kembar, hewan, dan surah"], ["Main bersama keluarga", "keluarga ayah ibu kakak adik bergantian kuis", "kuisKeluarga", "2 sampai 4 orang bergantian"]].filter(x => punya(x[0] + " " + x[1], kata)).map(x => ({ t: x[0], s: x[3], ic: "play", go: lgk(x[2], {}) })),
    ...TEMA.filter(t => punya("kuis " + t.n, kata)).map(t => ({ t: "Kuis " + t.n, s: "5 level", ic: "star", go: lgk("kuisTema", { t: t.id }) })),
    ...(punya("papan juara peringkat leaderboard kuis", kata) ? [{ t: "Papan juara", s: "Peringkat kuis", ic: "star", go: bukaJuara }] : [])]);
  if (dz) { const l = [], ada = new Set(); dz.koleksi.forEach(ko => (ko.sub ? ko.sub.map(s => [s.id, s.isi, s.judul]) : [[undefined, ko.isi || [], ko.judul]]).forEach(([s, isi, jd]) => isi.forEach((it, i) => { const j = ko.id === "asmaul-husna" ? `${it.latin}${it.arti ? ", " + it.arti : ""}` : it.judul || ""; if (!j || ada.has(j) || !punya(`${j} ${it.kunci || ""} ${ko.id === "arbain" ? "hadits" : ko.id === "kalam" ? "kalam nasihat" : ""}`, kata)) return; ada.add(j); l.push({ t: j, s: ko.sub ? `${ko.judul}, ${jd}` : ko.judul, ic: "bookopen", go: lgk("dzikirBaca", { k: ko.id, s, i }) }); })));
    add("doa", "Doa & hadits", l.slice(0, 40)); }
  const frasa = kata.filter(w => w.length > 2).length ? cariTanya(q, 12).filter(cocokDekat) : [];
  add("tanya", "Tanya jawab", frasa.map(x => ({ t: x.m.t, s: x.m.sub || "Kitab", ic: "chat", go: lgk("fiqihMasalah", { id: x.m.id }) })));
  add("tajwid", "Tajwid", cariMateri(q).slice(0, 10).map(o => ({ t: o.m.judul, s: o.b.judul, ic: "book", go: lgk("tajwidMateri", { bab: o.b.id, i: o.i }) })));
  add("kitab", "Kitab", KITAB.filter(k => k.status !== "segera" && k.status !== "rujukan" && !(tamu && k.src === "pdf") && punya(`${k.judul} ${k.jl || ""} ${(PENGARANG[k.pg] || {}).nama || ""}`, kata)).map(k => ({ t: k.judul, s: (PENGARANG[k.pg] || {}).nama || k.jenis, ic: "book", go: lgk("maktabahKitab", { k: k.k }) })));
  add("artikel", "Artikel", daftarArtikel().filter(a => punya(a.j, kata)).slice(0, 40).map(a => ({ t: a.j, s: "Artikel Islami", ic: "file", go: () => bukaArtikel(a) })));
  add("video", "Video", daftarVideo().filter(v => punya(v.j, kata)).slice(0, 40).map(v => ({ t: v.j, s: "Video Islami", ic: "video", go: lgk("videoTonton", { i: v.i }) })));
  return out;
}
const Hasil = ({ x }) => html`<button type="button" class="cr-b" onClick=${x.go}>${x.foto != null ? html`<${FotoAv} src=${x.foto || null} nama=${x.t} size=${40} />` : html`<span class="cr-ic">${x.no ? html`<em>${x.no}</em>` : x.ik && adaIkon(x.ik.icon) ? html`<${Ikon} n=${x.ik.icon} warna=${x.ik.color} s=${24} />` : html`<${Icon} n=${x.ik ? x.ik.icon : x.ic || "search"} s=${19} />`}</span>`}
  <span class="cr-t"><b data-asli>${x.t}</b><small>${x.s}</small></span>${x.kn ? html`<i>${x.kn}</i>` : null}<${Icon} n="right" s=${17} /></button>`;
const AWAL = { menu: 5, santri: 6 };
// v28.5 isi yang digabung ke satu menu tetap ditemukan lewat nama lamanya
const ALIAS_MENU = { Kitab: " fiqih hadits tanya maktabah", Tajwid: " iqra iqro" };
export function CariHasil({ q }) {
  useApp(); const [qq, setQq] = useState(q), [pilih, setPilih] = useState(""), [dz, setDz] = useState(null), [siap, setSiap] = useState(0);
  useEffect(() => { const t = setTimeout(() => setQq(q), 140); return () => clearTimeout(t); }, [q]);
  useEffect(() => { let h = 1; muatDzikir().then(d => h && setDz(d)).catch(() => 0); muatKitab().then(() => h && setSiap(1)).catch(() => 0); return () => { h = 0; }; }, []);
  const g = useMemo(() => kelompok(qq, dz), [qq, dz, siap, S.ver]), kini = g.find(x => x.k === pilih), n = g.reduce((a, x) => a + x.l.length, 0), staf = nav.user && nav.user.kind !== "tamu";
  if (rapi(qq).replace(/ /g, "").length < 2) return html`<${Card}><${Empty} t="Ketik minimal 2 huruf." icon="search" /></${Card}>`;
  if (!g.length) return html`<${Card}><${Empty} t=${`Tidak ada hasil untuk "${qq.trim()}". Coba kata yang lebih pendek${staf ? " atau tanyakan ke Tanya Kitab" : ""}.`} icon="search" /></${Card}>`;
  return html`${g.length > 1 ? html`<div class="chips cr-chips" role="group" aria-label="Saring hasil"><button type="button" class=${kini ? "" : "on"} onClick=${() => setPilih("")}>Semua ${n}</button>${g.map(x => html`<button type="button" class=${kini === x ? "on" : ""} aria-pressed=${kini === x} onClick=${() => setPilih(kini === x ? "" : x.k)}>${x.n} ${x.l.length}</button>`)}</div>` : null}
    ${(kini ? [kini] : g).map(x => { const maks = kini ? 200 : AWAL[x.k] || 3; return html`<section class="cr-g" key=${x.k}><p class="akun-sec">${x.n}</p><div class="akun-list cr-l">${x.l.slice(0, maks).map((y, i) => html`<${Hasil} key=${x.k + i + y.t} x=${y} />`)}${x.l.length > maks ? html`<button type="button" class="cr-lagi" onClick=${() => { setPilih(x.k); scrollTo(0, 0); }}>Lihat semua ${x.l.length}</button>` : null}</div></section>`; })}`;
}
// layar pencarian untuk wali & tamu (ustadz/staf memakai tab Cari)
export function CariSemua() {
  useApp(); const [q, setQ] = useState(() => (CariSemua.q && Date.now() - CariSemua.t < 600000 ? CariSemua.q : "")), wali = nav.user && nav.user.kind === "wali";
  useEffect(() => { CariSemua.q = q; CariSemua.t = Date.now(); }, [q]);
  const contoh = wali ? ["Hafalan", "Izin", "Laporan bulanan", "Doa untuk anak", "Al-Kahfi"] : ["Al-Kahfi", "Doa safar", "Pembatal wudhu", "Ikhfa", "Arba'in"];
  return html`<${SubHeader} title="Cari" sub=${wali ? "Menu, kabar, doa, kitab, dan lainnya" : "Al-Qur'an, doa, kitab, video, dan lainnya"} /><div class="wrap akun-wrap cr"><${SearchBox} value=${q} onInput=${setQ} ph="Ketik yang ingin dicari" />
    ${q.trim() ? html`<${CariHasil} q=${q} />` : html`<div class="chips cr-chips lipat">${contoh.map(c => html`<button type="button" onClick=${() => setQ(c)}>${c}</button>`)}</div>`}</div>`;
}
