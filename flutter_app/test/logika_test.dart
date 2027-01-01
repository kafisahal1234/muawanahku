import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/mutabaah.dart';
import 'package:muawanahqu/absen.dart';
import 'package:muawanahqu/beranda.dart';
import 'package:muawanahqu/data_web.dart';
import 'package:muawanahqu/harian.dart';
import 'package:muawanahqu/koreksi.dart';
import 'package:muawanahqu/tahfidz.dart';
import 'package:muawanahqu/logika.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/peran.dart';
import 'package:muawanahqu/rencana.dart';
import 'package:muawanahqu/waktu.dart';

import 'acuan_web.dart';

void main() {
  test('sidik sama dengan web', () => expect(sidik('123'), 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3'));

  test('sandi wali dinormalkan', () {
    expect(normSandi('Fulan 01012012'), 'fulan010112');
    expect(normSandi('fulan010112'), 'fulan010112');
  });

  test('jenis isian', () {
    expect(jenisMasuk('2600001', 'x'), Jenis.nis);
    expect(jenisMasuk('fulan010112384', ''), Jenis.kode);
    expect(jenisMasuk('ridho', 'ridho-uji'), Jenis.staf);
  });

  test('jadwal sholat sama dengan web', () {
    acuanSholat.forEach((tgl, menit) => expect(jadwalSholat(DateTime.parse('${tgl}T00:00:00Z')), menit, reason: tgl));
  });

  test('tanggal Hijriah sama dengan web', () {
    acuanHijriah.forEach((tgl, h) => expect(fmtHijriah(DateTime.parse('${tgl}T00:00:00Z')), h, reason: tgl));
  });

  test('menu dan tab mengikuti peran', () {
    final guru = menuStaf(['guru_mapel'], true).map((m) => m.label);
    expect(guru, contains('Rapor'));
    expect(guru, isNot(contains('Data Master')));
    expect(guru, contains('Infaq')); // sama dengan web (permintaan Kafi 30 Des 2026)
    expect(menuWali().map((m) => m.label), contains('Infaq'));
    expect(tabStaf(['wadir_kesantrian', 'guru_tahfidz'], true), ['Beranda', 'Cari', 'Kabar', 'Riwayat', 'Akun']);
  });

  group('absen halaqah', () {
    DateTime t(String s) => DateTime.parse('${s}T00:00:00Z');
    test('sesi menurut hari dan libur', () {
      expect(sesiAktif(t('2027-01-11'), '29', {}).sesi, sesiHalaqah); // Senin
      expect(sesiAktif(t('2027-01-09'), '29', {}).sesi, ['Shubuh']); // Sabtu
      expect(sesiAktif(t('2027-01-10'), '29', {}).sesi, isEmpty); // Ahad
      expect(sesiAktif(t('2027-01-05'), '29', {}).sesi, isEmpty); // libur nasional
      final libur = {'x': <String, dynamic>{'nama': 'UAS', 'jenis': 'atur', 'mulai': '2027-01-11', 'selesai': '2027-01-12', 'halaqah': ['Dhuha'], 'pondok': '21'}};
      expect(sesiAktif(t('2027-01-11'), '21', libur).sesi, ['Shubuh', 'Malam']);
      expect(sesiAktif(t('2027-01-11'), '29', libur).sesi, sesiHalaqah);
      final penuh = {'y': <String, dynamic>{'nama': 'Pulang', 'mulai': '2027-01-11', 'selesai': '2027-01-11'}};
      expect(sesiAktif(t('2027-01-11'), '29', penuh).sesi, isEmpty);
    });
    test('santri dan izin', () {
      final halaqah = gabungMaster(halaqahBawaan, {});
      final asrama = gabungMaster(asramaBawaan, {});
      final santri = santriHalaqah('h1', {
        'a': {'nama': 'Zaid', 'halaqah': 'h1'},
        'b': {'nama': 'Ali', 'asrama': 'a1'},
        'c': {'nama': 'Umar', 'halaqah': 'h1', 'hapus': true},
      }, halaqah, asrama);
      expect(santri.map((s) => s.nama), ['Ali', 'Zaid']);
      // surat izin mengisi dan mengunci absen sejak 4 Jan 2027, dari jam keluar sampai dicatat kembali
      final z = SuratIzin({
        'x': {'santri': 'a', 'status': 'aktif', 'keluar': '2027-01-10T08:00:00+07:00', 'kembali': '2027-01-12T17:00:00+07:00'},
        'y': {'santri': 'b', 'status': 'kembali', 'sebab': 'sakit', 'keluar': '2027-01-11T10:00:00+07:00', 'kembaliAktual': '2027-01-11T19:00:00+07:00'},
      });
      expect(z.awal('a', '2027-01-20', '05.00'), 'I');
      expect([for (final j in ['05.00', '13.00', '19.30']) z.awal('b', '2027-01-11', j)], ['H', 'S', 'H']);
      expect(z.status({'status': {'b': 'H'}}, 'b', '2027-01-11', '13.00'), 'S');
      expect(z.status(null, 'b', '2027-01-11', '13.00'), isNull);
      expect(z.pada('a', '2027-01-03', '05.00'), isNull);
      final sm = statusSimpan({'p': 'T', 'q': 'A'});
      expect(sm.status, {'p': 'H', 'q': 'A'});
      expect(sm.telat, {'p': true});
      expect(statusMentah({'status': {'p': 'H'}, 'telat': {'p': true}}, 'p'), 'T');
    });
  });

  group('setoran', () {
    Map<String, dynamic> z(int ts, String tgl, int sebelum, int sesudah, {bool lulus = true}) =>
        {'jenis': 'ziyadah', 'ts': ts, 'tanggal': tgl, 'juz': 1, 'sebelum': sebelum, 'sesudah': sesudah, 'lulus': lulus};
    const awal = {'selesai': [30, 29], 'aktif': 1, 'baris': 275};
    test('ayat sama dengan web', () {
      for (final e in acuanAyat.entries) {
        final p = e.key.split(':').map(int.parse).toList();
        final (su, ay) = ayatPadaBaris(p[0], p[1]);
        expect('${namaSurah[su - 1]} $ay', e.value, reason: e.key);
      }
    });
    test('hafalan, tasmi\', lewati', () {
      expect(hafalan(awal, []).baris, 275);
      final penuh = hafalan(awal, [z(1, '2027-01-04', 275, 300)]);
      expect(penuh.siapTasmi, isTrue);
      final lulus = hafalan(awal, [z(1, '2027-01-04', 275, 300), {'jenis': 'tasmi', 'ts': 2, 'juz': 1, 'lulus': true}]);
      expect((lulus.aktif, lulus.baris, lulus.selesai.length), (2, 0, 3));
      final lewat = hafalan(awal, [z(1, '2027-01-04', 275, 300), {'jenis': 'lewatiTasmi', 'ts': 2, 'juz': 1}]);
      expect(lewat.aktif, 2);
      expect(lewat.belumTasmi, [1]);
      expect(hafalan({...awal, 'ts': 10}, [z(1, '2027-01-04', 275, 290)]).baris, 275); // data awal lebih baru
    });
    test('manzil dan kunci ziyadah', () {
      final s = [z(1, '2027-01-04', 100, 110), z(2, '2027-01-06', 110, 125)];
      final m = manzilPekan(s, '2027-01-04')!;
      expect((m.dari, m.sampai, m.baris, m.hari, m.lulus), (101, 125, 25, 2, false));
      expect(kunciZiyadah(hafalan(awal, []), s, '2027-01-11', '2027-01-11')!.alasan, 'Manzil pekan lalu belum lulus');
      final ok = [...s, {'jenis': 'manzil', 'ts': 3, 'pekan': '2027-01-04', 'lulus': true, 'nilai': 100}];
      expect(kunciZiyadah(hafalan(awal, []), ok, '2027-01-11', '2027-01-11'), isNull);
      expect(kunciZiyadah(hafalan(awal, []), [z(4, '2027-01-11', 275, 280)], '2027-01-11', '2027-01-11')!.sudah, isTrue);
    });
    test('tanggal ziyadah: hari ini dan susulan', () {
      expect(tanggalZiyadah('2027-01-12', '29', {}), ['2027-01-12', '2027-01-11']); // Ahad dilewati
      expect(tanggalZiyadah('2027-01-11', '29', {}), ['2027-01-11']); // kemarin Ahad, lusa Sabtu
      expect(tanggalZiyadah('2027-01-11', '29', {'x': {'mulai': '2027-01-11', 'selesai': '2027-01-11'}}), isEmpty);
    });
  });

  test('semua menu punya ikon', () {
    final semua = [
      ...menuStaf(['admin', 'musyrif', 'petugas_kesehatan', 'guru_tahfidz', 'wadir_kesantrian'], true),
      ...menuStaf(['yayasan'], false),
      ...menuWali(),
      const Menu('Lainnya', 'lainnya', 'emerald'),
    ];
    for (final m in semua) {
      expect(ikonSvg, contains('${m.ikon}:${m.warna}'));
      expect(warnaMuda, contains(m.warna));
    }
  });

  test('Admin hanya administrasi; peran lain yang dipegang tetap mendapat menunya', () {
    List<String> m(List<String> r) => [for (final x in menuStaf(r, false)) x.label];
    const wadir = ['Pantauan Santri', 'Tahfidz', 'Pengelolaan Tahfidz', 'Kurikulum', 'Kesantrian', 'Ujian Iqro\'', 'Rapor', 'Hari Ini', 'Laporan', 'Kinerja', 'Cek Kesehatan'];
    for (final x in const ['Kinerja', 'Hari Ini', "Ujian Iqro'"]) {
      expect(m(['mudir', 'wadir_tahfidz', 'guru_mapel']), isNot(contains(x)), reason: 'dibuka dari Laporan, kartu tugas, dan Pengelolaan Tahfidz');
    }
    final admin = m(['admin']);
    expect(admin, containsAll(['Data Master', 'Kalender', 'Infaq', 'Tim', 'Data Alumni', 'Info Pondok']));
    expect(admin.where(wadir.contains), isEmpty);
    expect(tabStaf(['admin'], false), ['Beranda', 'Data Master', 'Kabar', 'Cari', 'Akun']);
    expect(m(['admin', 'wadir_kurikulum']), containsAll(['Data Master', 'Kurikulum', 'Laporan']));
    expect(m(['admin', 'wadir_kurikulum']), isNot(contains('Kesantrian')));
    for (final x in const ["Al-Qur'an", 'Kamus Bahasa', 'Artikel Islami', 'Games Islami']) {
      expect(admin, isNot(contains(x)), reason: 'Admin tanpa menu umum');
      expect(m(['admin', 'musyrif']), contains(x));
    }
  });

  test('Akun Server memegang isi aplikasi; Admin kehilangan Infaq sejak Server aktif', () {
    List<String> m(List<String> r) => [for (final x in menuStaf(r, false)) x.label];
    addTearDown(() => serverAktif = false);
    expect(m(['server']), ['Poster & Slogan', 'Suara Adzan', 'Artikel Islami', 'Video Islami', 'Tamu & Ulasan', 'Koreksi Kitab', 'Akun Admin', 'Infaq']);
    expect(tabStaf(['server'], false), containsAll(['Beranda', 'Pantauan', 'Akun']));
    expect(tabStaf(['server'], false), isNot(contains('Data Master')));
    expect((bolehKonten(['admin']), bolehKonten(['server']), bolehKonten(['mudir'])), (true, true, false));
    serverAktif = true;
    expect(bolehKonten(['admin']), isFalse);
    expect(m(['admin']), isNot(anyOf(contains('Infaq'), contains('Kalender'))));
    expect(m(['admin']), contains('Data Master'));
    expect(m(['server']), contains('Infaq'));
    // sandi Server disimpan sebagai sidik dari sidiknya, akun lain tetap
    expect(sidikCocok(sidik('a:b'), true), sidik(sidik('a:b')));
    expect(sidikCocok(sidik('a:b'), false), sidik('a:b'));
  });

  test('menu yang dilepas atau digabung (web v21.4) tidak muncul lagi', () {
    final semua = {for (final r in namaPeran.keys) for (final x in menuStaf([r], true, mapel: ['fiqih'])) x.label};
    for (final x in const ['Prestasi & Lomba', 'Pantau Hafalan', 'Pantauan Santri', 'Rapat Evaluasi']) {
      expect(semua, isNot(contains(x)));
    }
    expect(tabStaf(['mudir'], false), contains('Pantauan'));
    expect(semua, containsAll(['Terjemah & Tafsir', 'Jadwal Sholat'])); // baru usulan, tidak dilepas
  });

  test("Mutaba'ah: Halaqah Malam sejak 31 Des 2026, catatan lama tidak turun nilainya", () {
    final kal = {'setelan': <String, dynamic>{}};
    List<int> ix(String t, [Dok? d]) => [for (final (_, i) in ibadahHari(t, '21', kal, catatan: d)) i];
    expect(ibMalam, 20);
    expect(butirIbadah.length, 21);
    final baru = ibadahHari('2027-01-11', '21', kal);
    expect(baru[baru.indexWhere((x) => x.$2 == 20) - 1].$1, "Sholat Ba'diyah Isya");
    expect(ix('2026-12-30'), isNot(contains(20)));
    expect(ix('2027-01-11', {'ibadah': [0, 1]}), isNot(contains(20)));
    expect(ix('2027-01-11', {'ibadah': [0, 1], 'butir': 21}), contains(20));
    expect(ix('2027-01-11', {'ibadah': [0, 20]}), contains(20));
    expect(butirRapor(List<int?>.filled(21, 90)..[20] = null).length, 20);
    expect(butirRapor(List<int?>.filled(21, 90)).length, 21);
    expect(mutOtomatis((s) => s == 'Malam' ? 'H' : null, (s) => s == 'Malam')[20], isTrue);
  });

  test('Beranda: butir ceklis Senin, laporan baru, tugas guru tanpa data', () {
    expect(butirCeklis('2027-01-11', ['Shubuh', 'Dhuha', 'Malam'], true).length, 26);
    // sejak 31 Des 2026: Takbiratul ihram lima waktu, tanpa baris santri; hari sebelumnya tetap
    List<String> shalat(String t) => [for (final k in butirCeklis(t, ['Shubuh'], true).keys) if (k.startsWith('santri:') || k.startsWith('takbir:')) k];
    expect(shalat('2026-12-31'), ['takbir:Shubuh', 'takbir:Dhuhur', 'takbir:Ashar', 'takbir:Maghrib', 'takbir:Isya']);
    expect(shalat('2026-12-30').length, 9);
    final l = laporanBaru(DateTime.utc(2027, 1, 11, 5, 30), {});
    expect(l.length, 4);
    expect((l.first.judul, l.first.label), ('Laporan Pekanan', 'Pekan 4 Jan – 10 Jan'));
    final b = BahanBeranda()
      ..id = 'g'
      ..peran = ['guru_tahfidz']
      ..kini = DateTime.utc(2027, 1, 11, 9)
      ..halaqah = [{'id': 'h', 'guru': 'g'}]
      ..santri = {'s': {'nama': 'Contoh', 'kelas': '8', 'halaqah': 'h'}};
    final i = susunBeranda(b);
    expect(i.tugas.map((t) => (t.t, t.jam, t.ok)), [
      ('Absen halaqah Shubuh', '05.15', false),
      ('Absen halaqah Dhuha', '08.45', false),
      ('Setoran ziyadah', '08.45', false),
      ('Absen halaqah Malam', '20.15', false),
    ]);
    expect(i.lencana['Tahfidz'], 1);
  });

  test('Beranda: tugas ustadz yang digantikan membuka halaqah dan kelasnya', () {
    final b = BahanBeranda()
      ..id = 'g'
      ..peran = ['guru_tahfidz']
      ..kini = DateTime.utc(2027, 1, 11, 9)
      ..halaqah = [{'id': 'h', 'guru': 'g'}, {'id': 'h2', 'guru': 'x'}]
      ..santri = {'s': {'nama': 'Contoh', 'kelas': '8', 'halaqah': 'h2'}}
      ..izinGuru = {'i': {'guru': 'x', 'pengganti': 'g', 'tanggal': '2027-01-11'}, 'lama': {'guru': 'x', 'pengganti': 'g', 'tanggal': '2027-01-10'}};
    List<String> tuju() => [for (final t in susunBeranda(b).tugas) if (t.tujuan.startsWith('ganti')) t.tujuan];
    expect(tuju(), ['gantiabsen:h2:Shubuh', 'gantiabsen:h2:Dhuha', 'gantihalaqah:h2', 'gantiabsen:h2:Malam']);
    b.izinGuru = {'i': {'guru': 'x', 'pengganti': 'lain', 'tanggal': '2027-01-11'}};
    expect(tuju(), isEmpty);
  });

  test('Rencana pekan: target dibagi sisa pekan, juz terlama diulang', () {
    final r = rencanaPekan({'selesai': [30, 29], 'aktif': 28, 'baris': 0}, [], '2027-01-11', '29', {}, null, null)!;
    expect(r.baris % 5, 0);
    expect(r.baris, greaterThan(0));
    expect(r.murojaah, [30, 29]);
    expect(r.dapat, 0);
    expect(fmtBaris(315), '1 juz 1 hal.');
  });

  test('koreksi: hanya setoran ziyadah/tasmi terakhir, perubahan dicatat per kolom', () {
    final a = {'id': 'a', 'jenis': 'ziyadah', 'ts': 1, 'baris': 5, 'salah': 0};
    final b = {'id': 'b', 'jenis': 'ziyadah', 'ts': 2, 'baris': 3, 'salah': 0};
    expect(setoranTerakhir(a, [a, b]), isFalse);
    expect(setoranTerakhir(b, [a, b]), isTrue);
    expect(sidikIsi({'jenis': 'ziyadah', 'ts': 1, 'baris': 5, 'salah': 0}, a), isTrue);
    expect(bedaSetoran(a, {...a, 'salah': 2, 'ts': 9}), [{'k': 'salah', 'a': '0', 'b': '2'}]);
  });

  test('Hari ini: pilihan harian sama dengan web', () {
    final t = DateTime.utc(2027, 1, 11);
    expect([pilihHarian(t, panjangHarian[0], 11), pilihHarian(t, panjangHarian[1], 29), pilihHarian(t, panjangHarian[2], 47)], acuanHarian);
    expect(putaranKuis(t), (putaran: '2027-01-11', sampai: 'Selasa', baru: 'Rabu'));
  });
}
