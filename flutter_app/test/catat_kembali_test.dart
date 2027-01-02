// Kelonggaran mencatat kembali dan tambah waktu (hitungan-kehadiran.md, bagian terakhir).
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/catat_kembali.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/kesantrian.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final awal = (((jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map)['data'] as Map)['santriEdit'] as Map).map((k, v) => MapEntry('$k', (v as Map).cast<String, dynamic>()));
  final sid = awal.keys.first;
  Dok surat(String kembali, {String jenis = 'Perpulangan'}) => {'id': 'i1', 'santri': sid, 'jenis': jenis, 'sebab': 'biasa', 'alasan': 'Acara keluarga', 'keluar': keIso('2027-01-11T16:00'), 'kembali': keIso(kembali), 'status': 'aktif', 'oleh': 'k1', 'ts': 1};
  void isi(Dok i) => Toko.i.isiUji({'santriEdit': awal, 'staffEdit': {'k1': {'id': 'k1', 'nama': 'Ust. Contoh', 'pendek': 'Ust. Contoh', 'roles': ['wadir_kesantrian']}}, 'izin': {'i1': i}, 'log': <String, Dok>{}});
  Dok kini() => L.get('izin', 'i1')!;

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = '2027-01-14'; // pukul 10.00
    Data.aktif = Pengguna(id: 'k1', wali: false, nama: 'Ust. Contoh', keterangan: '', menu: const [], tab: const [], peran: const ['wadir_kesantrian']);
  });

  Future<void> buka(WidgetTester t, Dok i, {double huruf = 1.0, double lebar = 360}) async {
    isi(i);
    t.view
      ..physicalSize = Size(lebar, 900)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), builder: (_, x) => MediaQuery(data: MediaQueryData(size: Size(lebar, 900), textScaler: TextScaler.linear(huruf)), child: x!), home: Scaffold(body: Builder(builder: (c) => TextButton(onPressed: () => lembarKembali(c, i), child: const Text('buka'))))));
    await t.tap(find.text('buka'));
    await t.pumpAndSettle();
    expect(t.takeException(), isNull);
  }

  Future<void> ketuk(WidgetTester t, String k) async {
    await t.ensureVisible(find.byKey(Key(k)));
    await t.pumpAndSettle();
    await t.tap(find.byKey(Key(k)));
    await t.pumpAndSettle();
  }

  test('baru terlambat sehari sesudah batasnya', () {
    List<bool> k(String b, [String s = 'aktif']) => [for (final f in [L.lewatBatas, L.belumDicatat, L.terlambat]) f({...surat(b), 'status': s})];
    expect([k('2027-01-14T10:01'), k('2027-01-14T09:59'), k('2027-01-13T10:01'), k('2027-01-13T09:59'), k('2027-01-10T09:59', 'kembali')], [[false, false, false], [true, true, false], [true, true, false], [true, false, true], [false, false, false]]);
    isi(surat('2027-01-13T17:00'));
    expect(L.izinDalam(sid, (dari: '2027-01-01', sampai: '2027-01-31', label: '')).telat, 0);
  });

  test('pilihan cepat dari batas lama', () {
    expect([for (final x in pilihanTambah(surat('2027-01-30T17:00'))) x], [('+1 hari', '2027-01-31T17:00'), ('+2 hari', '2027-02-01T17:00'), ('+3 hari', '2027-02-02T17:00')]);
    expect([for (final x in pilihanTambah(surat('2027-01-13T23:00', jenis: 'Keluar'))) x], [('+1 jam', '2027-01-14T00:00'), ('+3 jam', '2027-01-14T02:00'), ('+1 hari', '2027-01-14T23:00')]);
  });

  testWidgets('tepat waktu: jam tiba = batas kembali, tinggal Simpan', (t) async {
    await buka(t, surat('2027-01-13T17:00'), huruf: 1.4, lebar: 320);
    await ketuk(t, 'ck-simpan');
    expect((kini()['status'], kini()['kembaliAktual'], kini()['telat']), ('kembali', keIso('2027-01-13T17:00'), false));
    expect(kini()['kembaliTs'], isA<int>());
  });

  testWidgets('lewat sehari: Terlambat terpilih, jam tiba wajib diisi', (t) async {
    await buka(t, surat('2027-01-12T17:00'));
    await t.tap(find.byKey(const Key('ck-simpan')), warnIfMissed: false);
    await t.pumpAndSettle();
    expect(kini()['status'], 'aktif');
    expect(find.text('Simpan, terlambat'), findsOneWidget);
    await ketuk(t, 'ck-tepat'); // ternyata datang tepat waktu, hanya lupa dicatat
    await ketuk(t, 'ck-simpan');
    expect((kini()['status'], kini()['telat']), ('kembali', false));
  });

  testWidgets('baru lewat 1 jam: jam sekarang diusulkan sebagai jam tiba yang terlambat', (t) async {
    await buka(t, surat('2027-01-14T09:00'));
    await ketuk(t, 'ck-telat');
    await ketuk(t, 'ck-simpan');
    expect((kini()['kembaliAktual'], kini()['telat']), (keIso('2027-01-14T10:00'), true));
  });

  testWidgets('tambah waktu: batas di surat yang sama berubah, alasan wajib, bisa diurungkan', (t) async {
    await buka(t, surat('2027-01-13T17:00'));
    await ketuk(t, 'ck-tambah');
    await t.tap(find.byKey(const Key('ck-simpan')), warnIfMissed: false);
    await t.pumpAndSettle();
    expect(kini()['perpanjang'], isNull);
    await t.tap(find.text('+2 hari'));
    await t.pumpAndSettle();
    await t.enterText(find.descendant(of: find.byKey(const Key('ck-alasan')), matching: find.byType(TextField)), 'kakek ananda wafat ');
    await t.pumpAndSettle();
    await ketuk(t, 'ck-simpan');
    final p = (kini()['perpanjang'] as List).single as Map;
    expect((kini()['status'], kini()['kembali'], p['dari'], p['ke'], p['alasan'], p['oleh']), ('aktif', keIso('2027-01-15T17:00'), keIso('2027-01-13T17:00'), keIso('2027-01-15T17:00'), 'kakek ananda wafat', 'k1'));
    expect(L.lewatBatas(kini()), isFalse);
    expect(pesanTambah({'id': sid, ...awal[sid]!}, kini()), allOf(contains('sudah ditambah oleh pondok:\n• Semula: '), isNot(contains('kakek'))));
    await t.tap(find.text('Urungkan'));
    await t.pumpAndSettle();
    expect((kini()['kembali'], (kini()['perpanjang'] as List).length), (keIso('2027-01-13T17:00'), 0));
  });

  testWidgets('sebelum batas: hanya Sudah kembali dan Tambah waktu; skorsing tidak bisa ditambah', (t) async {
    await buka(t, surat('2027-01-15T17:00'));
    expect((find.text('Sudah kembali').evaluate().length, find.byKey(const Key('ck-telat')).evaluate().length, find.byKey(const Key('ck-tambah')).evaluate().length), (1, 0, 1));
    await ketuk(t, 'ck-simpan');
    expect((kini()['kembaliAktual'], kini()['telat']), (keIso('2027-01-14T10:00'), false));
    await buka(t, surat('2027-01-15T17:00', jenis: 'Skorsing'));
    expect(find.byKey(const Key('ck-tambah')), findsNothing);
  });
}
