// Jadwal mengajar dengan jam bebas (lib/jadwal_inti.dart, lib/jadwal_simpan.dart), sama dengan web v29.7.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/beranda.dart' show jadwalHari;
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/data_web.dart';
import 'package:muawanahqu/jadwal_inti.dart';
import 'package:muawanahqu/jadwal_simpan.dart';
import 'package:muawanahqu/layar_kurikulum.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  late String senin; // Senin depan, belum berjalan; hari uji sendiri dipakai untuk yang sudah berjalan
  void pasang([String id = 'kaafi', List<String> peran = const ['wadir_kurikulum']]) {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = (j['hasil'] as Map)['hari'] as String;
    Toko.i.isiUji({for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}});
    if (!Toko.i.sudahSiap('jadwal')) Toko.i.isiUji({for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}, 'jadwal': {}});
    Data.aktif = Pengguna(id: id, wali: false, nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: peran);
    senin = L.today();
    while (L.hariDari(senin) != 1) {
      senin = L.addDays(senin, 1);
    }
  }

  setUp(pasang);

  test('jam dirapikan dan yang bersinggungan dianggap bentrok', () {
    expect([for (final x in ['7', '715', '1015', '10:5', '7.30', '24.00', 'pagi', '']) rapikanJam(x)], ['07.00', '07.15', '10.15', '10.50', '07.30', '', '', '']);
    final a = {'hari': 'Senin', 'kelas': '7', 'guru': 'x', 'mulai': '07.30', 'selesai': '08.15'};
    expect([
      tabrak(a, {...a, 'guru': 'y', 'mulai': '08.15', 'selesai': '09.00'}), // menyambung, tidak bentrok
      tabrak(a, {...a, 'guru': 'y', 'mulai': '08.00', 'selesai': '09.00'}),
      tabrak(a, {...a, 'kelas': '8', 'mulai': '08.00', 'selesai': '09.00'}),
      tabrak(a, {...a, 'kelas': '8', 'guru': 'y'}),
      tabrak(a, {...a, 'hari': 'Selasa'}),
    ], [false, true, true, false, false]);
  });

  test('jadwal bawaan tetap memakai jam lamanya; jam sendiri menang', () {
    final l = susunJadwal(const {});
    expect(l.length, jadwalBawaan.length);
    expect({for (final x in l) teksJam(x)}, {'10.15–11.45', '13.00–14.30'});
    final b = jadwalBawaan.first, s = susunJadwal({'${b['id']}': {...b, 'mulai': '07.30', 'selesai': '08.15'}, 'jw1': {'hari': 'Jumat', 'kelas': '8', 'mapel': 'it', 'guru': 'g', 'mulai': '13.30', 'selesai': '14.00', 'hapus': true}});
    expect(s.length, jadwalBawaan.length);
    expect([s.first['mulai'], s.first['selesai'], s.first['jam']], ['07.30', '08.15', 'j1']);
  });

  test('daftar jam: bawaan, umum, khusus per hari, dan jam di luar daftar', () {
    expect([for (final x in daftarJam(null)) '${x['nama']} ${teksJam(x)}'], ['Jam 1 10.15–11.45', 'Jam 2 13.00–14.30']);
    final s = <String, dynamic>{'jamKbm': [{'mulai': '08.15', 'selesai': '09.00'}, {'mulai': '07.30', 'selesai': '08.15'}], 'jamKbmHari': {'Jumat': [{'mulai': '07.00', 'selesai': '07.40'}]}};
    expect([for (final x in daftarJam(s, 'Senin')) '${x['nama']} ${teksJam(x)}'], ['Jam 1 07.30–08.15', 'Jam 2 08.15–09.00']);
    expect([for (final x in daftarJam(s, 'Jumat')) teksJam(x)], ['07.00–07.40']);
    expect([for (final x in barisJam(s, [{'hari': 'Jumat', 'mulai': '10.00', 'selesai': '11.00'}], 'Jumat')) '${x['nama']}|${teksJam(x)}'], ['Jam 1|07.00–07.40', '|10.00–11.00']);
  });

  test('pelajaran yang sudah berjalan diakhiri, bukan ditimpa; yang belum berjalan langsung diganti', () async {
    final t = L.today(), lalu = [for (var i = 1; i < 60; i++) L.addDays(t, -i)].firstWhere((x) => L.jadwalPada(x).isNotEmpty), lama = L.jadwalPada(lalu).first, id = '${lama['id']}', n = L.jadwalAll.length;
    final absen = L.jadwalPada(lalu).length;
    await simpanJadwal(lama, {'mulai': '07.30', 'selesai': '08.15'});
    final baru = L.jadwalAll.singleWhere((x) => x['mulai'] == '07.30');
    expect([L.jadwalAll.length, baru['id'] == id, baru['kelas'], baru['mapel'], baru['guru']], [n, false, lama['kelas'], lama['mapel'], lama['guru']]);
    expect('${baru['dari']}'.compareTo(t) >= 0, isTrue);
    expect(L.jadwalId(id)!['sampai'], isNotNull); // catatan lama masih menemukan jadwalnya
    expect([L.jadwalPada(lalu).length, L.jadwalPada(lalu).any((x) => x['id'] == id), L.jadwalPada(lalu).any((x) => x['id'] == baru['id'])], [absen, true, false]);
    expect(L.jamJadwal(id, lalu), lama['mulai']);
    // belum pernah berjalan: dokumennya sendiri yang berubah
    await simpanJadwal(baru, {'mulai': '08.15', 'selesai': '09.00'});
    expect([L.jadwalId(baru['id'])!['mulai'], L.jadwalAll.length], ['08.15', n]);
    await hapusJadwal(L.jadwalId(baru['id'])!);
    expect([L.jadwalId(baru['id']), L.jadwalAll.length], [null, n - 1]);
  });

  test('hari yang sudah diabsen tetap memakai jadwal lama; perubahannya mulai besok', () async {
    var t = L.today();
    while (L.jadwalPada(t).isEmpty) {
      t = L.addDays(t, 1);
    }
    L.tglUji = t;
    L.segarkan();
    final lama = L.jadwalPada(t).first;
    await Simpan.tulis('absenKelas', '${lama['id']}_$t', {'jadwal': lama['id'], 'tanggal': t, 'kelas': lama['kelas'], 'status': <String, dynamic>{}});
    await simpanJadwal(lama, {'guru': 'yudistira', 'mulai': '07.00', 'selesai': '07.30'});
    expect([L.jadwalId(lama['id'])!['sampai'], L.jadwalAll.singleWhere((x) => x['mulai'] == '07.00')['dari']], [t, L.addDays(t, 1)]);
  });

  test('guru di jadwal otomatis menjadi pengampu dan mendapat menu Mapel', () async {
    await simpanJadwal(null, {'hari': 'Senin', 'kelas': '9A', 'mapel': 'it', 'guru': 'baru1', 'mulai': '07.30', 'selesai': '08.15'});
    expect(L.ajar({'id': 'baru1'}), [('it', '9A')]);
    expect(L.ajarAkun({'id': 'baru1'}), isEmpty);
    final p = Pengguna(id: 'baru1', wali: false, nama: 'Baru', keterangan: '', menu: const [], tab: const ['Beranda'], peran: const ['guru_mapel']);
    final isi = {for (final d in L.all('jadwal')) '${d['id']}': d};
    p.pakaiJadwal(isi);
    expect([p.ajar, p.ajarAkun], [[('it', '9A')], isEmpty]);
    expect(p.menu.where((m) => m.label.startsWith('Mapel ')).length, 1);
    final menu = p.menu;
    p.pakaiJadwal(isi);
    expect(identical(menu, p.menu), isTrue);
    expect(jadwalHari(senin, isi, const {}).any((x) => x['guru'] == 'baru1' && x['mulai'] == '07.30'), isTrue);
  });

  group('layar', () {
    Future<void> buka(WidgetTester t, Widget w, [double lebar = 400]) async {
      t.view.physicalSize = Size(lebar, 2600);
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.reset);
      await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: w));
      await t.pumpAndSettle();
    }

    Future<void> simpanDulu(WidgetTester t) async {
      await t.tap(find.text('Simpan'));
      await t.pumpAndSettle();
      await t.pump(const Duration(seconds: 5));
      await t.pumpAndSettle();
    }

    testWidgets('mengubah Jam 1 ikut memindahkan pelajarannya, lalu jam khusus satu hari', (t) async {
      await buka(t, const LayarJadwal(tab: 'jam'));
      final n = L.jadwalAll.where((x) => x['mulai'] == '10.15').length, total = L.jadwalAll.length;
      await t.tap(find.byKey(const Key('atur-jam')));
      await t.pumpAndSettle();
      await t.tap(find.byKey(const Key('tambah-jam')));
      await t.pumpAndSettle();
      expect(find.text('Lengkapi jam mulai dan selesai'), findsOneWidget);
      await t.tap(find.byKey(const Key('hapus-jam-3')));
      await t.pumpAndSettle();
      await t.tap(find.byKey(const Key('jam-1-selesai')));
      await t.pumpAndSettle();
      await t.tap(find.byIcon(Icons.keyboard_outlined)); // isian angka lebih pasti daripada memutar jarum
      await t.pumpAndSettle();
      await t.enterText(find.byType(TextField).last, '30');
      await t.tap(find.text('OK'));
      await t.pumpAndSettle();
      expect(find.textContaining('$n pelajaran yang memakai jam ini ikut berubah'), findsOneWidget);
      await simpanDulu(t);
      expect([L.jadwalAll.where((x) => teksJam(x) == '10.15–11.30').length, L.jadwalAll.length], [n, total]);
      expect(find.text('10.15–11.30'), findsOneWidget);
      await t.tap(find.text('Jum'));
      await t.pumpAndSettle();
      await t.tap(find.text('Buat jam khusus Jumat'));
      await t.pumpAndSettle();
      await t.tap(find.byKey(const Key('hapus-jam-2')));
      await t.pumpAndSettle();
      await simpanDulu(t);
      expect([jamKhusus('Jumat'), jamHari('Jumat').length, jamHari('Senin').length], [true, 1, 2]);
      await t.tap(find.text('Pakai jam umum').first);
      await t.pumpAndSettle();
      await t.tap(find.byKey(const Key('ya')));
      await t.pumpAndSettle();
      expect(jamKhusus('Jumat'), isFalse);
      await t.pump(const Duration(seconds: 5));
      expect(t.takeException(), isNull);
    });

    testWidgets('kotak tabel diisi dan dikosongkan; Mudir hanya melihat', (t) async {
      await simpanJadwal(null, {'hari': 'Senin', 'kelas': '7', 'mapel': 'it', 'guru': 'yudistira', 'mulai': '07.30', 'selesai': '08.15'});
      await buka(t, const LayarJadwal(), 340);
      await t.tap(find.text('Sen'));
      await t.pumpAndSettle();
      await t.tap(find.byKey(const Key('slot-07.30–08.15-7')));
      await t.pumpAndSettle();
      await t.tap(find.text('Kosongkan'));
      await t.pumpAndSettle();
      expect(L.jadwalAll.where((x) => x['mulai'] == '07.30'), isEmpty);
      expect(t.takeException(), isNull);
      await t.pump(const Duration(seconds: 5));
      await t.pumpAndSettle();
      await t.tap(find.byKey(const Key('kosongkan-jadwal')));
      await t.pumpAndSettle();
      await t.tap(find.byKey(const Key('ya')));
      await t.pumpAndSettle();
      expect(L.jadwalAll, isEmpty);
      await t.pump(const Duration(seconds: 5));
      pasang('hidayat', const ['mudir']);
      await buka(t, const LayarJadwal(key: Key('mudir')));
      expect([find.byKey(const Key('impor-jadwal')).evaluate().length, find.byKey(const Key('kosongkan-jadwal')).evaluate().length], [0, 0]);
    });
  });
}
