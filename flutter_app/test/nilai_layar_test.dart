// Rincian nilai, halaman "Cara nilai dihitung", surat izin yang mengunci absen, dan lembar "Yang baru" pada HP sempit dan huruf besar.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/asal_nilai.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_absen.dart';
import 'package:muawanahqu/layar_asrama.dart';
import 'package:muawanahqu/layar_bantuan.dart';
import 'package:muawanahqu/layar_cara_nilai.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/layar_rekap.dart';
import 'package:muawanahqu/layar_setoran.dart';
import 'package:muawanahqu/lembar_rincian.dart';
import 'package:muawanahqu/riwayat.dart' show LayarUbahAbsen;
import 'package:muawanahqu/tema.dart';

void main() {
  final data = (jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map)['data'] as Map;
  late String hq, guru;
  Pengguna staf(List<String> peran, [String? id]) => Pengguna(id: id ?? guru, wali: false, nama: 'Uji', keterangan: '', menu: const [], tab: const [], peran: peran);
  Pengguna wali(String sid) => Pengguna(id: 'w_$sid', wali: true, nama: 'Wali', keterangan: '', menu: const [], tab: const []);

  setUp(() {
    L.tglUji = '2027-02-10';
    Data.jamUji = DateTime.utc(2027, 2, 10, 10);
    final d = jsonDecode(jsonEncode(data)) as Map;
    (d['absenHalaqah'] as Map).removeWhere((k, _) => '$k'.contains('2027-02-10'));
    Toko.i.isiUji({for (final e in d.entries) '${e.key}': {for (final x in (e.value as Map).entries) '${x.key}': (x.value as Map).cast<String, dynamic>()}});
    hq = '${L.santri('t001')!['halaqah']}';
    guru = '${L.halaqah(hq)!['guru']}';
  });
  tearDown(() {
    L.tglUji = null;
    Data.jamUji = null;
    Data.aktif = null;
  });

  Future<void> pasang(WidgetTester t, Widget w, {Size ukuran = const Size(360, 760), double huruf = 1}) async {
    t.view
      ..physicalSize = ukuran
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), builder: (c, x) => MediaQuery(data: MediaQuery.of(c).copyWith(textScaler: TextScaler.linear(huruf)), child: x!), home: w));
    await t.pump(const Duration(milliseconds: 600));
    await t.pump(const Duration(milliseconds: 600));
  }

  Widget pembuka(AsalNilai x) => Scaffold(body: Builder(builder: (c) => TextButton(onPressed: () => bukaRincian(c, x), child: const Text('buka'))));
  Future<void> buka(WidgetTester t, Finder f) async {
    await t.tap(f);
    await t.pumpAndSettle();
  }

  for (final (lebar, huruf) in const [(320.0, 1.3), (360.0, 1.0), (360.0, 1.5), (412.0, 1.0)]) {
    testWidgets('layar kehadiran rapi (lebar $lebar, huruf $huruf)', (t) async {
      final bulan = L.periodeRange('bulanan', '2027-01-15'), semua = L.daftarSantri, gagal = <String>[];
      for (final (nama, akun, w) in <(String, Pengguna, Widget)>[
        ('cara staf', staf(['mudir', 'guru_tahfidz']), const LayarCaraNilai()),
        ('cara wali', wali('t001'), const LayarCaraNilai()),
        ('absen', staf(['guru_tahfidz']), LayarAbsen(idGuru: guru, namaGuru: 'Ustadz')),
        ('koreksi', staf(['guru_tahfidz']), LayarUbahAbsen(col: 'absenHalaqah', id: '${hq}_2027-02-08_Malam')),
        ('setor', staf(['guru_tahfidz']), DaftarSetor(jenis: 'ziyadah', idGuru: guru, namaGuru: 'Ustadz')),
        ('rekap', staf(['guru_tahfidz']), LayarRekapTahfidz(halaqah: hq)),
        ('asrama', staf(['musyrif']), const LayarAsrama()),
        ('surat', staf(['wadir_kesantrian']), const LayarSuratIzin(edit: 'i3')),
        ('lihat surat', staf(['wadir_kesantrian']), const LayarIzinSantri(id: 'i3')),
        ('rincian satu', staf(['mudir']), pembuka(AsalNilai('halaqah', bulan, sid: 't001'))),
        ('rincian kelompok', staf(['mudir']), pembuka(AsalNilai('kelas', bulan, list: semua))),
        ('rincian mutabaah', staf(['mudir']), pembuka(AsalNilai('mut', bulan, sid: 't001'))),
      ]) {
        Data.aktif = akun;
        await pasang(t, w, ukuran: Size(lebar, 760), huruf: huruf);
        if (nama.startsWith('rincian')) await buka(t, find.text('buka'));
        final x = t.takeException();
        if (x != null) gagal.add('$nama: ${'$x'.split('\n').first}');
        if (find.byType(ErrorWidget).evaluate().isNotEmpty) gagal.add('$nama: gagal dibuat');
        await t.pumpWidget(const SizedBox());
        await t.pump(const Duration(seconds: 5));
      }
      expect(gagal, isEmpty);
    });
  }

  testWidgets('rincian kelompok menuju santri, kembali, lalu ke halaman cara', (t) async {
    Data.aktif = staf(['mudir']);
    final rg = L.periodeRange('bulanan', '2027-01-15'), k = L.kehadiranHalaqah('t001', rg);
    await pasang(t, pembuka(AsalNilai('halaqah', rg, list: L.daftarSantri)), ukuran: const Size(400, 1600));
    await buka(t, find.text('buka'));
    expect(find.text('Per santri'), findsOneWidget);
    await buka(t, find.byKey(const Key('rincian-t001')));
    expect(find.text('${k.pct}%'), findsOneWidget);
    expect(find.text('${k.h}'), findsWidgets);
    await buka(t, find.byKey(const Key('rincian-semua')));
    await buka(t, find.byKey(const Key('rincian-cara')));
    expect(find.byKey(const Key('cara-pimpinan')), findsOneWidget);
    // bagian lain dibuka satu per satu, dan ujung halaman bisa dicapai
    await t.scrollUntilVisible(find.byKey(const Key('buka-guru_mapel')), 300, scrollable: find.byType(Scrollable).last);
    await buka(t, find.byKey(const Key('buka-guru_mapel')));
    expect(find.byKey(const Key('cara-guru_mapel')), findsOneWidget);
    await t.scrollUntilVisible(find.textContaining('Ketuk nilai di rekap'), 400, scrollable: find.byType(Scrollable).last);
  });

  testWidgets('Yayasan melihat jumlah saja, wali hanya ananda sendiri', (t) async {
    final rg = L.periodeRange('bulanan', '2027-01-15');
    Data.aktif = staf(['yayasan']);
    await pasang(t, pembuka(AsalNilai('halaqah', rg, list: L.daftarSantri)), ukuran: const Size(400, 1400));
    await buka(t, find.text('buka'));
    expect(find.text('Per santri'), findsNothing);
    expect(find.text('Terlambat'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    Data.aktif = wali('t002');
    await pasang(t, pembuka(AsalNilai('halaqah', rg, sid: 't001')));
    await buka(t, find.text('buka'));
    expect(find.text('Kehadiran halaqah'), findsNothing);
  });

  testWidgets('tombol "?" di layar absen menuju Cara nilai dihitung', (t) async {
    Data.aktif = staf(['guru_tahfidz']);
    await pasang(t, LayarAbsen(idGuru: guru, namaGuru: 'Ustadz'), ukuran: const Size(400, 1200));
    expect(find.text('Terisi sendiri'), findsNWidgets(2)); // dua santri sedang izin: terkunci
    await buka(t, find.text('?'));
    await buka(t, find.byKey(const Key('ke-cara-nilai')));
    expect(find.byKey(const Key('cara-guru_tahfidz')), findsOneWidget);
  });

  test('koreksi absen hanya menulis santri yang diubah', () {
    final d = {
      'status': {'a': 'H', 'b': 'I', 'c': 'H', 'd': 'S'},
      'telat': {'a': true},
      'surat': {'b': 'x'},
    };
    const awal = {'a': 'T', 'b': 'I', 'c': 'H', 'd': 'S'};
    expect(LayarUbahAbsen.ubahan(d, {...awal, 'a': 'H', 'b': 'H'}, awal), {
      'status': {'a': 'H', 'b': 'H'},
      'telat': {'a': false},
      'surat': {'b': false},
    });
    expect(LayarUbahAbsen.ubahan(d, {...awal, 'c': 'T'}, awal), {'status': {'c': 'H'}, 'telat': {'c': true}});
    expect(LayarUbahAbsen.ubahan(d, awal, awal), isEmpty);
  });

  test('Yang baru: hanya pembaruan penting yang belum dilihat', () {
    final l = [
      {'v': 'v25.10', 'staf': ['a'], 'wali': <String>[], 'penting': true, 'cara': true},
      {'v': 'v25.9', 'staf': ['b'], 'wali': ['w']},
      {'v': 'v25.2', 'staf': ['c'], 'wali': ['x'], 'penting': true},
    ];
    expect(lebihBaru('v25.10', 'v25.9') && lebihBaru('v26.1', 'v25.10') && !lebihBaru('v25.3', 'v25.3'), isTrue);
    expect(belumDilihat(l, 'v25.2', false).isi, ['a']);
    expect(belumDilihat(l, 'v25.2', false).cara, isTrue);
    expect(belumDilihat(l, 'v25.2', true).isi, isEmpty);
    expect(belumDilihat(l, 'v25.1', false).isi, ['a', 'c']);
  });
}
