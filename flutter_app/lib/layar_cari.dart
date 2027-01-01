// Satu kotak pencarian untuk seluruh aplikasi (src/cari.js). Tiap akun hanya menemukan yang memang boleh dibukanya.
import 'dart:async';

import 'package:flutter_svg/flutter_svg.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'belajar_tajwid.dart';
import 'data.dart';
import 'data_web.dart';
import 'dzikir.dart';
import 'fiqih.dart';
import 'beranda.dart' show pondokSantri;
import 'gaya.dart';
import 'kajian.dart';
import 'layar_bahasa.dart' show LayarBahasa;
import 'layar_absen.dart' show LayarAbsen;
import 'layar_akun.dart';
import 'layar_artikel.dart' show LayarArtikel, bukaArtikel;
import 'layar_atur_adzan.dart' show LayarAturAdzan;
import 'layar_bantuan.dart';
import 'layar_belajar_kitab.dart' show LayarPilihBelajar;
import 'layar_ceklis.dart' show LayarCeklis;
import 'layar_dzikir.dart' show LayarBacaDzikir, LayarTasbih;
import 'layar_fiqih.dart' show LayarSoalFiqih;
import 'layar_hari_ini.dart' show LayarHariIni;
import 'layar_info.dart';
import 'layar_izin_guru.dart' show LayarIzinGuru;
import 'layar_kalender.dart' show LayarKalender;
import 'layar_kesantrian.dart';
import 'kabar.dart' show KabarData;
import 'layar_kabar.dart' show LayarKabarSatu;
import 'layar_kitab.dart' show LayarInfoKitab, LayarKoreksiKitab;
import 'layar_kuis.dart';
import 'layar_kurikulum.dart' show LayarRanking, LayarRekapNilai;
import 'layar_rapat.dart';
import 'layar_master.dart';
import 'layar_biodata_asrama.dart' show LayarBiodataAsrama, LayarKirimRingkas;
import 'layar_mutabaah.dart' show LayarMutabaah;
import 'layar_notif.dart' show LayarKotak;
import 'layar_pendaftar.dart';
import 'layar_pengelolaan.dart' show LayarDataAwal, LayarTargetHafalan;
import 'layar_profil.dart';
import 'layar_quran.dart' show LayarAturQuran, bukaBacaan;
import 'layar_santri.dart' show LayarAlpa;
import 'layar_saran.dart';
import 'layar_sehat.dart' show LayarCekSehat;
import 'layar_bap.dart' show LayarFormBap;
import 'layar_pemakaian.dart';
import 'layar_situs.dart';
import 'layar_suara.dart' show LayarSuaraHp;
import 'layar_tahun.dart';
import 'layar_tamu.dart' show bukaGames;
import 'layar_tajwid.dart' show LayarBabTajwid, LayarPetaTajwid;
import 'layar_ttd.dart';
import 'layar_unduh.dart';
import 'layar_ujian.dart' show LayarUjianTahfidz;
import 'layar_video.dart' show bukaVideo;
import 'layar_wali.dart';
import 'infaq_kabar.dart' show LayarInfaq;
import 'maktabah.dart';
import 'layar_kinerja.dart';
import 'material.dart';
import 'layar_cara_nilai.dart';
import 'menu.dart';
import 'peran.dart';
import 'quran_meta.dart';
import 'tamu.dart';
import 'tanya.dart';
import 'tema.dart';

String rapiCari(Object? t) => '${t ?? ''}'.toLowerCase().replaceAll(RegExp("['’`ʼ]"), '').replaceAll(RegExp('[^a-z0-9\u0600-\u06ff]+'), ' ').trim();
bool punyaKata(Object? t, List<String> kata) {
  final x = rapiCari(t), y = x.replaceAll(' ', '');
  return kata.every((w) => x.contains(w) || y.contains(w));
}

/// Ejaan nama surah sering berbeda: kahfi = Al-Kahf, waqiah = Al-Waqi'ah, yasin = Ya Sin.
String ejaanSurah(String t) => rapiCari(t)
    .replaceAll(' ', '')
    .replaceAll(RegExp('dz|dh|zh'), 'z')
    .replaceAll(RegExp('sy|sh|ts'), 's')
    .replaceAll('kh', 'h')
    .replaceAllMapped(RegExp(r'(.)\1+'), (m) => m[1]!)
    .replaceFirst(RegExp(r'(?<=.{3})[iuh]$'), '');

class HasilCari {
  const HasilCari(this.judul, this.ket, this.ketuk, {this.ikon = Icons.chevron_right, this.menu, this.foto, this.kanan, this.nomor});
  final String judul, ket;
  final void Function(BuildContext) ketuk;
  final IconData ikon;
  final Menu? menu;
  final (String, String)? foto; // id foto, nama
  final String? kanan;
  final int? nomor;
}

/// Tanpa akun: hanya menu umum, tanpa data santri dan ustadz.
/// Isi yang digabung ke satu menu tetap ditemukan lewat nama lamanya (web v28.3).
const _alias = {'Kitab': ' fiqih hadits tanya maktabah', 'Tajwid': ' iqra iqro'};

final _tamu = Pengguna(wali: true, nama: 'Tamu', keterangan: '', menu: menuTamu, tab: const []);
const _halTamu = {'Peta hukum tajwid', 'Tasbih digital', 'Games Islami', 'Kuis bertingkat', 'Papan juara', 'Belajar kitab tiap hari', 'Unduh suara murottal', "Pengaturan Al-Qur'an", 'Infaq pengembangan MuawanahQu', 'Penyimpanan HP', 'Beri penilaian', 'Kebijakan privasi'};

typedef _Hal = (String, String, String, Widget Function(), bool Function());

/// Halaman yang ada di dalam menu lain: judul, kata lain, letak, layar, untuk siapa.
List<_Hal> _halaman() {
  final p = Data.aktif ?? _tamu, r = p.peran, hq = L.halaqahDari(p.id)?['id'];
  bool wali() => p.wali;
  bool staf() => !p.wali;
  bool semua() => true;
  bool umum() => p.umum;
  bool konten() => p.konten;
  bool tinggi() => !p.wali && akunTinggi(r);
  bool Function() st(List<String> x) => () => !p.wali && x.any(r.contains);
  final kes = st(const ['wadir_kesantrian']), kesPantau = st(const ['wadir_kesantrian', 'mudir']), kesAsrama = st(const ['wadir_kesantrian', 'mudir', 'musyrif']), admin = st(const ['admin']), wadir = st(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian']);
  final pd = r.contains('mudir') ? (switch (L.mudirPondok(r, p.mudirPondok)) { [final x] => x, _ => null }) : p.pondok;
  return [
    ('Profil saya', 'biodata foto profil', 'Akun', () => const LayarProfilSaya(), staf),
    ('Ganti kata sandi', 'password sandi username keamanan', 'Akun', () => const LayarKeamanan(), staf),
    ('Cara nilai dihitung', 'penjelasan aturan bobot kehadiran izin sakit terlambat alpa mutabaah rapor ranking', 'Bantuan', () => const LayarCaraNilai(), semua),
    ('Kotak notifikasi', 'riwayat pemberitahuan pengingat lonceng', 'Beranda', () => const LayarKotak(), semua),
    ('Tanda tangan', 'ttd paraf', 'Akun', () => const LayarTtd(), () => !p.wali && punyaTtd),
    ('Riwayat input saya', 'koreksi salah isi ubah hapus', 'Akun', () => const LayarRiwayatSaya(), staf),
    ('Unduh ke Excel', 'xlsx spreadsheet ekspor data', 'Akun', () => const LayarUnduhData(), bolehUnduhData),
    ('Riwayat perubahan data', 'siapa mengubah log jejak', 'Akun', () => const LayarLogPerubahan(), () => !p.wali && !p.akunSaja),
    ('Saran & survei wali', 'kotak saran masukan', 'Beranda', () => const LayarSaranPimpinan(), () => bolehSaran),
    ('Laporan konten', 'komentar story dilaporkan tidak pantas kasar', 'Kabar', () => const LayarLaporanKonten(), () => KabarData.pengurus),
    ('Saran untuk pondok', 'kotak saran masukan keluhan', 'Akun', () => const LayarSaran(), wali),
    ('Hubungi ustadz', 'kontak whatsapp wa nomor mudir wadir musyrif', 'Akun', () => const LayarKontakUstadz(), wali),
    ('Biodata ananda', 'profil santri foto', 'Akun', () => const LayarBiodataAnanda(), wali),
    ('Hafalan ananda', 'setoran juz lencana simak', 'Tab Hafalan', () => const LayarHafalanAnanda(), wali),
    ('Rekap ananda', 'perkembangan kehadiran ibadah adab', 'Tab Ananda', () => const LayarAnanda(), wali),
    ('Laporan bulanan ananda', 'ringkasan bulan', 'Ananda', () => const LayarRingkasBulan(), wali),
    ('Ajukan izin', 'pulang keluar jenguk', 'Izin', () => const LayarIzinWali(), wali),
    ('Absen halaqah', 'hadir sakit izin alpa', 'Tahfidz', () => LayarAbsen(idGuru: p.id, namaGuru: p.nama), () => st(const ['guru_tahfidz'])() && hq != null),
    ('Nilai ujian tahfidz', 'mid semester', 'Tahfidz', () => LayarUjianTahfidz(halaqah: '$hq'), () => st(const ['guru_tahfidz'])() && hq != null),
    ('Izin ustadz', 'tidak mengajar cuti', 'Tahfidz dan Mapel', () => const LayarIzinGuru(), st(const ['guru_tahfidz', 'guru_mapel'])),
    ("Mutaba'ah", 'ibadah adab harian', 'Asrama Saya', () => const LayarMutabaah(), st(const ['musyrif'])),
    ('Biodata santri asrama', 'lengkapi foto kode wali', 'Asrama Saya', () => const LayarBiodataAsrama(), st(const ['musyrif'])),
    ('Ringkasan ke wali', 'kirim laporan bulanan whatsapp', 'Asrama Saya', () => const LayarKirimRingkas(), st(const ['musyrif'])),
    ('Ceklis musyrif', 'khidmah tugas harian', 'Asrama Saya', () => const LayarCeklis(), st(const ['musyrif'])),
    ('Cek kesehatan bulanan', 'berat tinggi badan imt tensi tekanan darah gula keluhan', 'Kesantrian', () => const LayarCekSehat(), st(const ['mudir', 'wadir_kesantrian', 'musyrif', 'petugas_kesehatan'])),
    ('Santri alpa berturut-turut', 'tidak hadir absen', 'Kesantrian', () => const LayarAlpa(), kesAsrama),
    ('Buat surat izin', 'pulang keluar', 'Kesantrian', () => const LayarSuratIzin(), kes),
    ('Catat santri kembali', 'izin selesai', 'Kesantrian', () => const LayarCatatKembali(), kes),
    ('Berita acara pelanggaran', 'bap poin hukuman', 'Kesantrian', () => const LayarFormBap(), kes),
    ('Rekap izin santri', 'pulang keluar terlambat', 'Kesantrian', () => LayarRekapIzin(pondok: pd), kesPantau),
    ('Rekap pelanggaran santri', 'bap poin kedisiplinan', 'Kesantrian', () => LayarRekapPelanggaran(pondok: pd), kesPantau),
    ('Rapat evaluasi bulanan', 'notulen keputusan tindak lanjut', 'Laporan', () => const LayarRapat(), st(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'])),
    ('Ranking prestasi', 'peringkat juara', 'Kurikulum', () => const LayarRanking(), st(const ['mudir', 'wadir_kurikulum'])),
    ('Rekap nilai', 'kkm mapel', 'Kurikulum', () => const LayarRekapNilai(), st(const ['mudir', 'wadir_kurikulum'])),
    ('Kalender dan libur', 'tambah libur semester hijriah', 'Kurikulum', () => const LayarKalender(), () => !p.akunSaja && st(const ['mudir', 'wadir_kurikulum', 'admin', 'yayasan'])()),
    ('Tulis pengumuman', 'kabar informasi', 'Akun', () => const LayarPengumuman(), () => bolehPengumuman),
    ('Pengumuman pondok', 'kabar informasi', 'Akun', () => const LayarPengumuman(), () => !bolehPengumuman),
    ('Pendaftar santri baru', 'psb ppdb pendaftaran formulir calon santri bukti transfer', 'Data Master', () => const LayarPendaftar(), tinggi),
    ('Kenaikan kelas', 'naik lulus tahun ajaran', 'Data Master', () => const LayarNaikKelas(), admin),
    ('Tutup tahun pelajaran', 'akhir tahun ajaran arsip simpan nilai', 'Data Master', () => const LayarTutupTahun(), admin),
    ('Arsip santri', 'lulus pindah keluar berhenti tahun lalu alumni', 'Data Master', () => const LayarArsip(), () => bolehBacaArsip),
    ('Data santri', 'tambah pindah kelas', 'Data Master', () => const LayarSantriAdmin(), admin),
    ('Guru dan akun', 'tambah ustadz jabatan peran reset sandi', 'Data Master', () => const LayarAkunAdmin(), tinggi),
    ('Pengguna aplikasi', 'pantauan aktif online statistik tamu', 'Pantauan & Riwayat', () => const LayarPantauPengguna(), konten),
    ('Galat aplikasi', 'pantauan error kesalahan rusak', 'Pantauan & Riwayat', () => const LayarPantauGalat(), konten),
    ('Biaya aplikasi', 'pantauan tagihan google firebase database ai', 'Pantauan & Riwayat', () => const LayarPantauBiaya(), konten),
    ('Pemakaian akun', 'hp perangkat masuk keluarkan hilang terakhir dibuka sandi awal', 'Data Master', () => const LayarPemakaianAkun(), admin),
    ('Daftar akun', 'semua akun guru wali cara masuk', 'Data Master', () => const LayarDaftarAkun(), admin),
    ('Suara adzan', 'azan muadzin rekaman sholat subuh', 'Data Master', () => const LayarAturAdzan(), konten),
    ('Koreksi kitab', 'laporan salah ketik harakat', 'Data Master', () => const LayarKoreksiKitab(), konten),
    ('Kelola artikel', 'tambah hapus tautan artikel', 'Data Master', () => const LayarArtikel(), () => p.konten && !p.umum),
    ('Poster', 'tamu slide banner psb', 'Data Master', () => const LayarPosterTamu(), konten),
    ('Data infaq', 'infaq donasi pendapatan pemberi qris', 'Data Master', () => const LayarInfaqAdmin(), konten),
    ('Daftar tamu', 'pengunjung nama umur email tanpa akun', 'Data Master', () => const LayarTamu(), konten),
    ('Data awal hafalan', 'hafalan sebelum masuk', 'Data Master', () => const LayarDataAwal(), st(const ['admin', 'wadir_tahfidz'])),
    ('Target hafalan', 'juz semester', 'Data Master', () => const LayarTargetHafalan(), st(const ['admin', 'wadir_tahfidz'])),
    ('Kamus Bahasa', 'kosakata mufrodat kata arti terjemah bahasa arab inggris indonesia vocabulary', 'Beranda', () => const LayarBahasa(), umum),
    ('Peta hukum tajwid', 'bagan gambar nun mati sukun tanwin mim mad alif lam qalqalah ra idgham izhar ikhfa iqlab', 'Tajwid', () => const LayarPetaTajwid(), umum),
    ('Tasbih digital', 'hitung dzikir', 'Dzikir & Doa', () => const LayarTasbih(), umum),
    ('Games Islami', 'kuis permainan main soal anak balita remaja', 'Beranda', () => const LayarKuis(), umum),
    ('Kuis bersama', 'kuis islami soal baru senin rabu jumat skor', 'Games Islami', () => const LayarKuisBersama(), umum),
    ('Kuis bertingkat', 'level tema fiqih tajwid berhitung hewan bahasa inggris', 'Games Islami', () => const LayarRakKuis(), umum),
    ('Papan juara', 'peringkat poin pangkat lencana kuis', 'Games Islami', () => const LayarKuis(tab: 'juara'), umum),
    ('Belajar kitab tiap hari', 'target baca kuis safinah jazariyah maktabah santri', 'Kitab', () => const LayarPilihBelajar(), umum),
    ('Unduh suara murottal', 'qori offline', "Al-Qur'an", () => const LayarSuaraHp(), umum),
    ("Pengaturan Al-Qur'an", 'huruf mushaf tajwid warna', "Al-Qur'an", () => const LayarAturQuran(), umum),
    ('Infaq pengembangan MuawanahQu', 'donasi sedekah qris gopay bantu', 'Akun', () => LayarInfaq(wali: p.wali && Data.aktif != null), umum),
    ('Kinerja', 'kinerja ustadz nilai bulanan budaya kerja amanah kolaboratif bertumbuh', 'Laporan', () => const LayarKinerja(), () => !p.wali && r.any((x) => !const ['admin', 'server', 'petugas_kesehatan'].contains(x))),
    ('Keadaan pondok hari ini', 'hari ini keadaan pondok pimpinan perlu ditindak', 'Beranda', () => const LayarHariIni(), wadir),
    ('Penyimpanan HP', 'ruang memori penuh kosongkan hapus gambar suara', 'Akun', () => const LayarPenyimpanan(), semua),
    ('Kunci aplikasi', 'face id sidik jari masuk cepat wajah touch id tanpa kata sandi', 'Akun', () => const LayarKunci(), semua),
    ('Bantuan', 'panduan cara pakai tim it', 'Akun', () => const LayarBantuan(), semua),
    ('Yang baru di aplikasi', 'versi pembaruan', 'Akun', () => const LayarYangBaru(), semua),
    ('Beri penilaian', 'ulasan bintang', 'Akun', () => const LayarUlasan(), semua),
    ('Kebijakan privasi', 'data pribadi', 'Akun', () => const LayarPrivasi(), semua),
  ];
}

typedef KelompokCari = ({String k, String nama, List<HasilCari> isi});

/// Hasil dikelompokkan. [bukaMenu] membuka menu Beranda menurut namanya.
List<KelompokCari> cariSemua(String q, void Function(String) bukaMenu) {
  final kata = rapiCari(q).split(' ').where((w) => w.isNotEmpty).toList(), out = <KelompokCari>[];
  if (kata.join().length < 2) return out;
  void add(String k, String n, List<HasilCari> l) {
    if (l.isNotEmpty) out.add((k: k, nama: n, isi: l));
  }

  void Function(BuildContext) ke(Widget Function() w) => (c) => buka<void>(c, w());
  final p = Data.aktif ?? _tamu;
  final menu = [for (final m in p.menu) if (punyaKata('${m.label}${_alias[m.label] ?? ''}', kata)) HasilCari(m.label, 'Menu', (_) => bukaMenu(m.label), menu: m)];
  final hal = [for (final h in _halaman()) if (punyaKata('${h.$1} ${h.$2}', kata) && (Data.aktif == null ? _halTamu.contains(h.$1) : h.$5()) && !menu.any((m) => rapiCari(m.judul) == rapiCari(h.$1))) h];
  add('menu', 'Menu', [
    ...menu,
    for (final utama in const [true, false])
      for (final h in hal)
        if (punyaKata(h.$1, kata) == utama) HasilCari(h.$1, h.$3, h.$3 == 'Games Islami' || h.$1 == 'Games Islami' ? (c) => bukaGames(c, h.$4()) : ke(h.$4), ikon: Icons.subdirectory_arrow_right),
  ]);
  if (!p.wali && !p.sistem) {
    add('santri', 'Santri', [
      for (final s in [for (final s in L.daftarSantri) if (punyaKata('${s['nama']} ${s['panggilan'] ?? ''} ${s['nis'] ?? ''}', kata)) s]..sort((a, b) => '${a['nama']}'.compareTo('${b['nama']}')))
        HasilCari('${s['nama']}', 'Kelas ${s['kelas']}, ${L.asrama(s['asrama'])?['nama'] ?? 'belum ada asrama'}', ke(() => LayarProfilSantri(id: '${s['id']}')), foto: ('s_${s['id']}', '${s['nama']}')),
    ]);
    String jabatan(Dok s) => [for (final r in L.peran(s)) namaPeran[r] ?? r].join(', ');
    add('ustadz', 'Ustadz', [
      for (final s in L.daftarStaf)
        if (s['nonaktif'] != true && s['id'] != 'admin' && punyaKata('${s['nama']} ${s['pendek'] ?? ''} ${jabatan(s)}', kata)) HasilCari('${s['nama']}', jabatan(s), ke(() => LayarProfilStaf(id: '${s['id']}')), foto: ('${s['id']}', '${s['nama']}')),
    ]);
    add('alumni', 'Alumni', [
      for (final a in L.all('alumni'))
        if (punyaKata('${a['nama']} ${a['nis'] ?? ''} ${a['lanjut'] ?? ''} ${a['kota'] ?? ''}', kata))
          HasilCari('${a['nama']}', ['Lulus ${a['lulus']}', if (ada(a['lanjut'])) '${a['lanjut']}', if (ada(a['kota'])) '${a['kota']}'].join(', '), ke(() => LayarAlumni(q: '${a['nama']}')), foto: ('', '${a['nama']}')),
    ]);
  }
  final dok = dokumenTerlihat();
  bool judulDok(Dok d) => punyaKata('${d['judul']} ${d['kategori']}', kata);
  add('info', 'Kabar & info', [
    for (final d in dok) if (judulDok(d)) HasilCari('${d['judul']}', 'Info Pondok, ${d['kategori']}', ke(() => LayarBacaDokumen(id: '${d['id']}')), ikon: Icons.description_outlined),
    for (final x in L.all('pengumuman')) if (x['hapus'] != true && punyaKata('${x['judul']} ${x['isi'] ?? ''}', kata)) HasilCari('${x['judul']}', 'Pengumuman, ${L.fmtShort(L.tglWib(x['ts']))}', ke(() => LayarKabarSatu(id: 'peng-${x['id']}')), ikon: Icons.campaign_outlined),
    for (final d in [for (final d in dok) if (!judulDok(d) && punyaKata(d['isi'], kata)) d].take(8)) HasilCari('${d['judul']}', 'Disebut di Info Pondok', ke(() => LayarBacaDokumen(id: '${d['id']}')), ikon: Icons.description_outlined),
  ]);
  if (!p.umum) return out;
  final ej = ejaanSurah(q), ejs = ejaanSurah(q.replaceFirst(RegExp(r'^\s*(surah|surat|qs)\b\.?', caseSensitive: false), ''));
  add('surah', "Al-Qur'an", [
    for (final (i, s) in daftarSurah.indexed)
      if (punyaKata('${s.nama} ${s.arti}', kata) || (ej.length > 2 && ejs.isNotEmpty && ejaanSurah(s.nama).contains(ejs))) HasilCari(s.nama, '${s.arti}, ${s.ayat} ayat', (c) => bukaBacaan(c, i + 1), nomor: i + 1),
  ].take(12).toList());
  if (Dzikir.siap) {
    final l = <HasilCari>[], sudah = <String>{};
    for (final x in Dzikir.semua()) {
      final j = Dzikir.judul(x.it, x.k).replaceAll(' · ', ', ');
      if (j.isEmpty || !punyaKata('$j ${x.it['kunci'] ?? ''} ${x.k == 'arbain' ? 'hadits' : x.k == 'kalam' ? 'kalam nasihat' : ''}', kata) || !sudah.add(j)) continue;
      l.add(HasilCari(j, x.grup, ke(() => LayarBacaDzikir(k: x.k, s: x.s, i: x.i)), ikon: Icons.volunteer_activism_outlined));
    }
    add('doa', 'Doa & hadits', l.take(40).toList());
  }
  if (Fiqih.siap && Tanya.siap && kata.any((w) => w.length > 2)) {
    add('tanya', 'Tanya jawab', [for (final x in Tanya.cari(q, maks: 12)) if (Tanya.dekat(x)) if (Fiqih.cari(x.id) case final s?) HasilCari(s.tanya, s.sub.isEmpty ? 'Kitab' : s.sub, ke(() => LayarSoalFiqih(id: s.id)), ikon: Icons.question_answer_outlined)]);
  }
  if (Tajwid.siap) add('tajwid', 'Tajwid', [for (final o in Tajwid.cariMateri(q).take(10)) HasilCari(o.b.materi[o.i].judul, o.b.judul, ke(() => LayarBabTajwid(id: o.b.id, materi: o.i)), ikon: Icons.menu_book_outlined)]);
  add('kitab', 'Kitab', [
    for (final k in Maktabah.kitab)
      if (k.bisaDibaca && punyaKata('${k.k} ${k.judul} ${k.lengkapLatin} ${Maktabah.namaPengarang(k.pengarang)}', kata)) HasilCari(k.judul, Maktabah.namaPengarang(k.pengarang), ke(() => LayarInfoKitab(k: k.k)), ikon: Icons.auto_stories_outlined),
  ]);
  add('artikel', 'Artikel', [for (final a in ArtikelIslami.semua) if (punyaKata(a.judul, kata)) HasilCari(a.judul, 'Artikel Islami', (c) => bukaArtikel(c, a), ikon: Icons.article_outlined)].take(40).toList());
  add('video', 'Video', [for (final v in VideoIslami.semua) if (punyaKata(v.judul, kata)) HasilCari(v.judul, 'Video Islami', (c) => bukaVideo(c, v), ikon: Icons.play_circle_outline)].take(40).toList());
  return out;
}

class LayarCari extends StatefulWidget {
  const LayarCari({super.key, required this.bukaMenu});
  final void Function(String) bukaMenu;

  /// Kata terakhir tetap ada selama 10 menit, supaya kembali dari sebuah hasil tidak mengetik ulang.
  static (String, DateTime, String)? terakhir;

  @override
  State<LayarCari> createState() => _LayarCariState();
}

class _LayarCariState extends State<LayarCari> {
  late final _c = TextEditingController(text: switch (LayarCari.terakhir) { (final q, final t, final u) when u == (Data.aktif?.id ?? idTamu) && DateTime.now().difference(t).inMinutes < 10 => q, _ => '' });
  String pilih = '';
  bool memuat = false;
  Timer? tunda;

  @override
  void initState() {
    super.initState();
    if (_c.text.trim().length > 1) _muatIsi();
  }

  @override
  void dispose() {
    tunda?.cancel();
    _c.dispose();
    super.dispose();
  }

  /// Daftar doa, tajwid, tanya jawab, dan kitab diambil sekali saat mulai mencari; tanpa internet hasil lain tetap muncul.
  Future<void> _muatIsi() async {
    if (memuat) return;
    memuat = true;
    for (final f in [Dzikir.muat, Fiqih.muat, Tajwid.muat, Tanya.muat]) {
      try {
        await f();
      } catch (e) {
        debugPrint('cari: $e');
      }
      if (!mounted) return;
      setState(() {});
    }
  }

  List<Dok>? _urut;
  bool _hafalan = false;

  /// Kotak masih kosong: semua santri per pondok, sama dengan web. Barisnya terpisah supaya yang jauh di bawah belum digambar.
  List<Widget> _santri(BuildContext context) {
    if (!_hafalan) {
      _hafalan = true;
      Toko.i.siapkan(const ['setoran', 'dataAwal']).catchError((Object e) => debugPrint('cari santri: $e')); // angka juz menyusul
    }
    final l = _urut ??= [...L.daftarSantri]..sort((a, b) => '${a['kelas']}'.compareTo('${b['kelas']}') != 0 ? '${a['kelas']}'.compareTo('${b['kelas']}') : '${a['nama']}'.compareTo('${b['nama']}'));
    if (l.isEmpty) return const [Keadaan('Belum ada santri.', ikon: Icons.groups_outlined)];
    final semua = Data.aktif!.peran.any(const {'admin', 'yayasan', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'}.contains);
    final siap = Toko.i.sudahSiap('setoran') && Toko.i.sudahSiap('dataAwal');
    return [
      for (final (id, nama) in const [('29', 'Pondok 29'), ('21', 'Pondok 21')])
        if ([for (final s in l) if (pondokSantri(s) == id) s] case final g when g.isNotEmpty) ...[
          LabelBagian(nama, ket: '${id == '29' ? 'Kelas 7, 8' : 'Kelas 9A, 9B'} (${g.length})'),
          for (final (i, s) in g.indexed)
            Container(
              margin: EdgeInsets.only(bottom: i == g.length - 1 ? 14 : 0),
              decoration: BoxDecoration(color: Warna.kartu, boxShadow: const [BoxShadow(color: Color(0x0F0E281A), blurRadius: 6, offset: Offset(0, 2))], borderRadius: BorderRadius.vertical(top: Radius.circular(i == 0 ? 18 : 0), bottom: Radius.circular(i == g.length - 1 ? 18 : 0))),
              foregroundDecoration: BoxDecoration(border: i == g.length - 1 ? null : const Border(bottom: BorderSide(color: Warna.garisTipis))),
              child: Material(
                type: MaterialType.transparency,
                child: InkWell(
                  key: Key('santri-${s['id']}'),
                  onTap: () => buka<void>(context, LayarProfilSantri(id: '${s['id']}')),
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(10, 9, 12, 9),
                    child: Row(children: [
                      FotoAkun(id: 's_${s['id']}', nama: '${s['nama']}', ukuran: 46, cincin: const Color(0x590E8F52)),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text('${s['nama']}', style: const TextStyle(fontSize: 15, height: 1.3, fontWeight: FontWeight.w700)),
                          Text('Kelas ${s['kelas']} · ${L.asrama(s['asrama'])?['nama'] ?? 'Belum ada asrama'}', style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
                        ]),
                      ),
                      // guru hanya mengunduh setoran santri bimbingannya; yang datanya tidak ada di HP ini tidak ditulis 0 juz
                      if (siap && (semua || L.setoranSantri(s['id']).isNotEmpty))
                        ConstrainedBox(
                          constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .28),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                            decoration: BoxDecoration(color: Warna.hijauMuda, borderRadius: BorderRadius.circular(99)),
                            child: Text(L.hafal(s).jumlah.replaceFirst(' (khatam)', ''), textAlign: TextAlign.center, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Warna.hijau)),
                          ),
                        ),
                      const SizedBox(width: 10),
                      const Icon(Icons.chevron_right, size: 18, color: Wt(0xFF9AB0A5)),
                    ]),
                  ),
                ),
              ),
            ),
        ],
    ];
  }

  void _ketik(String v) {
    LayarCari.terakhir = (v, DateTime.now(), Data.aktif?.id ?? idTamu);
    if (v.trim().length > 1) _muatIsi();
    tunda?.cancel();
    tunda = Timer(const Duration(milliseconds: 140), () => mounted ? setState(() => pilih = '') : null);
  }

  Widget _baris(HasilCari x) => BarisDaftar(
        depan: x.menu != null
            ? SizedBox(width: 40, height: 40, child: Center(child: SvgPicture.string(ikonSvg['${x.menu!.ikon}:${x.menu!.warna}']!, width: 28, height: 28)))
            : x.foto != null
                ? FotoAkun(id: x.foto!.$1, nama: x.foto!.$2, ukuran: 40)
                : Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(color: Warna.hijauMuda, borderRadius: BorderRadius.circular(12)),
                    alignment: Alignment.center,
                    child: x.nomor != null ? Text('${x.nomor}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Warna.hijau)) : Icon(x.ikon, size: 20, color: Warna.hijau)),
        judul: x.judul,
        ket: x.ket,
        ketuk: () => x.ketuk(context),
      );

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Cari',
        sub: () => Data.aktif?.sistem == true ? 'Menu, kabar, dan info pondok' : (Data.aktif ?? _tamu).wali ? 'Menu, kabar, doa, kitab, dan lainnya' : 'Santri, ustadz, menu, kabar, kitab, dan lainnya',
        kol: Data.aktif == null ? const ['artikel', 'video'] : ['santriEdit', 'staffEdit', 'asramaEdit', 'halaqahEdit', 'dokumen', 'pengumuman', 'artikel', 'video', if (!Data.aktif!.wali) ...['alumni', 'dataAwal']],
        isi: (context) {
          final q = _c.text, kosong = q.trim().isEmpty, g = kosong ? const <KelompokCari>[] : cariSemua(q, widget.bukaMenu), kini = g.where((x) => x.k == pilih).firstOrNull;
          final contoh = Data.aktif?.wali == true ? const ['Hafalan', 'Izin', 'Laporan bulanan', 'Doa untuk anak', 'Al-Kahfi'] : const ['Al-Kahfi', 'Doa safar', 'Pembatal wudhu', 'Ikhfa', "Arba'in"];
          return [
            TextField(
              key: const Key('cari-semua'),
              controller: _c,
              autofocus: kosong && !DalamTab.ya(context),
              textInputAction: TextInputAction.search,
              onChanged: _ketik,
              decoration: hiasIsian('Cari apa saja di aplikasi').copyWith(
                prefixIcon: const Icon(Icons.search, color: Warna.redup),
                suffixIcon: kosong
                    ? null
                    : IconButton(
                        tooltip: 'Kosongkan',
                        icon: const Icon(Icons.close),
                        onPressed: () {
                          _c.clear();
                          _ketik('');
                          setState(() {});
                        }),
              ),
            ),
            const SizedBox(height: 12),
            if (kosong && Data.aktif?.sistem == true)
              const Keadaan('Ketik nama menu, kabar, atau info pondok.', ikon: Icons.search)
            else if (kosong && !(Data.aktif ?? _tamu).wali)
              ..._santri(context)
            else if (kosong)
              Wrap(spacing: 8, runSpacing: 4, children: [
                for (final c in contoh)
                  ActionChip(
                    label: Text(c),
                    onPressed: () {
                      _c.text = c;
                      _ketik(c);
                      setState(() {});
                    },
                  ),
              ])
            else if (rapiCari(q).replaceAll(' ', '').length < 2)
              const Keadaan('Ketik minimal 2 huruf.', ikon: Icons.search)
            else if (g.isEmpty)
              Keadaan('Tidak ada hasil untuk "${q.trim()}". Coba kata yang lebih pendek atau tanyakan ke Tanya Kitab.', ikon: Icons.search)
            else ...[
              if (g.length > 1)
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(children: [
                    for (final (k, n) in [('', 'Semua ${g.fold<int>(0, (a, x) => a + x.isi.length)}'), for (final x in g) (x.k, '${x.nama} ${x.isi.length}')])
                      Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(label: Text(n), selected: pilih == k, onSelected: (_) => setState(() => pilih = pilih == k ? '' : k))),
                  ]),
                ),
              const SizedBox(height: 10),
              for (final x in kini == null ? g : [kini])
                if (kini != null ? 200 : const {'menu': 5, 'santri': 6}[x.k] ?? 3 case final maks)
                  ...[LabelBagian(x.nama), GrupBaris([
                    for (final y in x.isi.take(maks)) Padding(padding: const EdgeInsets.symmetric(horizontal: 10), child: _baris(y)),
                    if (x.isi.length > maks) TextButton(onPressed: () => setState(() => pilih = x.k), child: Text('Lihat semua ${x.isi.length}')),
                  ])],
            ],
          ];
        },
      );
}
