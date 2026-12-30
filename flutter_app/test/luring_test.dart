// Aman saat sinyal buruk: antrean isian, simpanan data di HP, dan keputusan saat isian bertabrakan.
import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/absen.dart';
import 'package:muawanahqu/antrean.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_antrean.dart';
import 'package:muawanahqu/lembar_absen.dart';
import 'package:muawanahqu/sambungan.dart';
import 'package:muawanahqu/simpanan.dart';
import 'package:muawanahqu/tahfidz.dart';

void main() {
  late Directory d;
  final server = <String, Map<String, dynamic>>{};
  var tulis = 0, putus = false, jawabanHilang = false;

  Future<String?> kirim(Isian x) async {
    if (putus) throw TimeoutException('putus');
    final ada = server[x.id];
    if (ada != null) {
      if (x.jenis != 'absen') return null;
      final p = putusAbsen(ada, x.data);
      if (p == PutusAbsen.lain) return 'sudah diisi';
      if (p == PutusAbsen.koreksi) ada['status'] = x.data['status'];
      return null;
    }
    server[x.id] = {...x.data};
    tulis++;
    if (jawabanHilang) {
      jawabanHilang = false;
      throw TimeoutException('jawaban hilang');
    }
    return null;
  }

  Isian absen(String id, {String guru = 'ustadz-a', int ts = 1, String st = 'H'}) =>
      Isian(jenis: 'absen', col: 'absenHalaqah', id: id, judul: 'Absen', data: {'guru': guru, 'ts': ts, 'status': {'s1': st}});
  Isian setoran(String id) => Isian(jenis: 'setoran', col: 'setoran', id: id, judul: 'Ziyadah', data: {'santri': 's1', 'ts': 5});

  setUp(() async {
    d = Directory.systemTemp.createTempSync('luring');
    Antrean.folderUji = Simpanan.folderUji = d;
    server.clear();
    tulis = 0;
    putus = jawabanHilang = false;
    await Antrean.buka('ustadz-a', kirim);
  });
  tearDown(() async {
    await Antrean.hapusSemua();
    await Simpanan.hapusSemua();
    Sambungan.tutup();
    d.deleteSync(recursive: true);
  });

  group('antrean', () {
    test('tanpa sinyal tersimpan di HP, tetap ada sesudah aplikasi ditutup, lalu terkirim sekali', () async {
      putus = true;
      expect(await Antrean.tambah(setoran('z1')), HasilKirim.antre);
      expect(await Antrean.tambah(absen('a1')), HasilKirim.antre);
      await Antrean.tutup();
      await Antrean.buka('ustadz-a', kirim);
      expect(Antrean.menunggu, 2);
      putus = false;
      final awal = Antrean.terkirim.value;
      await Antrean.kirimSemua();
      expect(server.keys.toList(), ['z1', 'a1']);
      expect((Antrean.isi.length, Antrean.terkirim.value - awal), (0, 2));
    });

    test('jawaban server hilang lalu dikirim ulang: tetap satu catatan', () async {
      jawabanHilang = true;
      expect(await Antrean.tambah(setoran('z1')), HasilKirim.antre);
      await Antrean.kirimSemua();
      expect((tulis, Antrean.isi.length), (1, 0));
    });

    test('Simpan ditekan berulang: satu catatan', () async {
      await Future.wait([for (var i = 0; i < 5; i++) Antrean.tambah(setoran('z1'))]);
      await Antrean.kirimSemua();
      expect((tulis, Antrean.isi.length), (1, 0));
    });

    test('absen yang sudah diisi orang lain tidak ditimpa', () async {
      server['a1'] = {'guru': 'ustadz-b', 'ts': 9, 'status': {'s1': 'A'}};
      expect(await Antrean.tambah(absen('a1')), HasilKirim.bentrok);
      expect(server['a1']!['status'], {'s1': 'A'});
      expect((Antrean.perluDicek, Antrean.isi.single.pesan), (1, 'sudah diisi'));
      Antrean.buang(Antrean.isi.single);
      expect(Antrean.isi, isEmpty);
    });

    test('absen yang menunggu bisa diperbaiki, juga bila kiriman pertamanya ternyata sampai', () async {
      jawabanHilang = true;
      await Antrean.tambah(absen('a1'));
      expect(await Antrean.tambah(absen('a1', st: 'S')), HasilKirim.antre);
      await Antrean.kirimSemua();
      expect(server['a1']!['status'], {'s1': 'S'});
      expect(tulis, 1);
    });

    test('akun lain di HP yang sama tidak melihat dan tidak mengirim isian ini', () async {
      putus = true;
      await Antrean.tambah(setoran('z1'));
      await Antrean.tutup();
      putus = false;
      await Antrean.buka('ustadz-b', kirim);
      await Antrean.kirimSemua();
      expect((Antrean.isi.length, server.length), (0, 0));
      await Antrean.hapusSemua(); // b keluar: isian a tetap menunggu a
      await Antrean.buka('ustadz-a', kirim);
      expect(Antrean.menunggu, 1);
    });

    test('akun dinonaktifkan: antrean dihapus, dan kiriman yang masih berjalan tidak menghidupkannya lagi', () async {
      final tahan = Completer<String?>();
      await Antrean.buka('ustadz-a', (_) => tahan.future);
      Antrean.sabar = const Duration(milliseconds: 20);
      addTearDown(() => Antrean.sabar = const Duration(seconds: 6));
      expect(await Antrean.tambah(setoran('z1')), HasilKirim.antre);
      await Antrean.hapusSemua();
      tahan.complete('bentrok');
      await Future<void>.delayed(Duration.zero);
      expect(Directory('${d.path}/antrean').listSync(), isEmpty);
    });

    test('isian yang menunggu tampil dengan tanda, milik server tidak tertimpa', () async {
      putus = true;
      await Antrean.tambah(setoran('z1'));
      final m = Antrean.tempel('setoran', {'z0': {'santri': 's1'}});
      expect((m.length, m['z1']!['_antre']), (2, true));
      expect(Antrean.tempel('setoran', {'z1': {'x': 1}})['z1'], {'x': 1});
    });
  });

  group('simpanan', () {
    setUp(() => Simpanan.buka('ustadz-a'));
    String semuaIsi() => [for (final f in d.listSync(recursive: true).whereType<File>()) f.readAsStringSync()].join();

    test('BAP, kesehatan, nilai, dan akun tidak pernah tertulis', () async {
      for (final k in ['bap', 'kesehatan', 'cekSehat', 'sakit', 'rekapPimpinan', 'nilaiMapel', 'akun', 'kodeWali', 'log', 'sesi', 'infaq', 'bap@toko', 'cekSehat@d:x', 'koleksiBaru']) {
        await Simpanan.simpan(k, {'x': {'isi': 'RAHASIA'}});
        expect(Simpanan.ada(k), isFalse, reason: k);
      }
      expect(semuaIsi(), isNot(contains('RAHASIA')));
    });

    test('kolom pribadi disaring: alasan izin, nomor HP, kode wali', () async {
      await Simpanan.simpan('izin@aktif', {'i1': {'santri': 's1', 'status': 'aktif', 'alasan': 'RAHASIA', 'jenis': 'RAHASIA'}});
      await Simpanan.simpan('santriEdit', {'s1': {'nama': 'Contoh', 'hp': 'RAHASIA', 'kode': 'RAHASIA', 'nis': 'RAHASIA', 'lahir': 'RAHASIA'}});
      await Simpanan.simpan('staffEdit', {'g': {'nama': 'Contoh', 'hp': 'RAHASIA', 'ttd': 'RAHASIA'}});
      expect(semuaIsi(), isNot(contains('RAHASIA')));
      expect((await Simpanan.baca('izin@aktif'))!.isi, {'i1': {'santri': 's1', 'status': 'aktif'}});
    });

    test('umur data, akun lain, dan keluar akun', () async {
      await Simpanan.simpan('setoran', {'z': {'juz': 30}});
      expect(Simpanan.umur(['setoran']), isNull);
      Simpanan.tandaiBasi('setoran@toko', DateTime(2026, 12, 30));
      expect((Simpanan.umur(['setoran']), Simpanan.umur(['kalender'])), (DateTime(2026, 12, 30), null));
      await Simpanan.buka('ustadz-b');
      expect(semuaIsi(), isEmpty);
      await Simpanan.simpan('setoran', {'z': {'juz': 30}});
      await Simpanan.hapusSemua();
      expect(Directory('${d.path}/pondok').existsSync(), isFalse);
      await Simpanan.simpan('setoran', {'z': {'juz': 30}});
      expect(semuaIsi(), isEmpty);
    });

    test('berkas rusak dianggap belum ada', () async {
      await Simpanan.simpan('setoran', {'z': {'juz': 30}});
      d.listSync(recursive: true).whereType<File>().where((f) => f.path.contains('pondok')).single.writeAsStringSync('{rusak');
      expect(await Simpanan.baca('setoran'), isNull);
    });
  });

  test('akun terakhir dibuka tanpa internet paling lama 14 hari', () {
    final kini = DateTime(2026, 12, 30);
    Map<String, Object?> m(int hari) => {'jenis': 'wali', 'id': 's1', 'dok': {'nama': 'Contoh', 'kelas': '7A'}, 'w': kini.subtract(Duration(days: hari)).millisecondsSinceEpoch};
    expect(Luring.akunDari(m(3), kini)?.wali, isTrue);
    expect(Luring.akunDari(m(15), kini), isNull);
    expect(Luring.akunDari({}, kini), isNull);
  });

  test('setoran luring diperiksa ulang terhadap keadaan di server', () {
    final h = hafalan(const {'juz': 1, 'baris': 0}, const []), z = {'jenis': 'ziyadah', 'tanggal': '2026-12-30', 'juz': h.aktif, 'sebelum': h.baris};
    expect(alasanTolak(z, h, const []), isNull);
    expect(alasanTolak({...z, 'sebelum': h.baris + 15}, h, const []), contains('sudah berubah'));
    expect(alasanTolak({'jenis': 'murojaah'}, h, const []), isNull);
    expect(alasanTolak({'jenis': 'lewatiTasmi', 'juz': h.aktif}, h, const []), isNotNull);
  });

  test('umur data memakai jam WIB', () {
    final kini = DateTime.utc(2026, 12, 30, 1);
    expect(umurData(DateTime.utc(2026, 12, 30, 0, 10), kini), 'hari ini pukul 07.10');
    expect(umurData(DateTime.utc(2026, 12, 29, 13, 5), kini), 'kemarin pukul 20.05');
    expect(umurData(DateTime.utc(2026, 12, 27, 23), kini), '28/12 pukul 06.00');
  });

  testWidgets('absen tanpa sinyal: tersimpan di HP, statusnya tampil, bisa dilihat dan dibuang', (t) async {
    final h = Halaqah(id: 'hq', nama: 'Halaqah Contoh', idGuru: 'ustadz-a', tanggal: DateTime.utc(2026, 12, 30), sesi: const ['Shubuh'], alasanLibur: '', izin: const {}, santri: const [Santri('s1', 'Santri Satu', '7A'), Santri('s2', 'Santri Dua', '7A')]);
    await Antrean.tutup();
    await Antrean.buka('ustadz-a', kirim);
    putus = true;
    HasilKirim? hasil;
    await t.pumpWidget(MaterialApp(
        home: Scaffold(
            body: Builder(
                builder: (c) => Column(children: [
                      const BarStatus(['setoran']),
                      TextButton(onPressed: () async => hasil = await showModalBottomSheet<HasilKirim>(context: c, isScrollControlled: true, builder: (_) => LembarAbsen(h: h, sesi: 'Shubuh')), child: const Text('buka')),
                    ])))));
    expect(find.byKey(const Key('bar-status')), findsNothing);
    await t.tap(find.text('buka'));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('lembar-s2-S')));
    await t.tap(find.byKey(const Key('lembar-simpan')));
    await t.pumpAndSettle();
    expect(hasil, HasilKirim.antre);
    expect(Antrean.isi.single.data['status'], {'s1': 'H', 's2': 'S'});
    expect(find.text('1 isian menunggu dikirim'), findsOneWidget);
    await t.tap(find.byKey(const Key('bar-status')));
    await t.pumpAndSettle();
    expect(find.textContaining('Absen Shubuh · Halaqah Contoh'), findsOneWidget);
    await t.tap(find.text('Buang').first);
    await t.pumpAndSettle();
    await t.tap(find.text('Buang').last);
    await t.pumpAndSettle();
    expect(find.text('Semua isian sudah terkirim.'), findsOneWidget);
  });
}
