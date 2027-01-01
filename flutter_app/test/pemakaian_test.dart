// Pantauan untuk Admin dan catatan otomatis: hitungan pemakaian, kesalahan aplikasi, HP yang masuk, dan gambar lencana.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/catat.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/data_web.dart' show bantuanLayar;
import 'package:muawanahqu/layar_pemakaian.dart';
import 'package:muawanahqu/layar_santri.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final sid = data['santriEdit']!.keys.first, hari = (j['hasil'] as Map)['hari'] as String, bln = hari.substring(0, 7);

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = hari;
    final kini = L.kini();
    Toko.i.isiUji({
      ...data,
      for (final k in ['akun', 'jadwal', 'motd', 'khidmah', 'log', 'google', 'sesi']) k: <String, Dok>{},
      for (final k in ['setoran', 'absenHalaqah', 'absenKelas', 'mutabaah', 'izin', 'tahsin', 'nilaiMapel', 'nilaiTahfidz', 'raporCatatan', 'izinGuru']) k: data[k] ?? <String, Dok>{},
      'hadir': {'u1': {'pelaku': 'khanza', 'jenis': 'staff', 'on': true, 'sejak': kini, 'ts': kini, 'versi': 'HP 1.0'}},
      'pakai': {
        'khanza_$bln': {'pelaku': 'khanza', 'jenis': 'staff', 'bln': bln, 'ts': kini, 'h': {hari.substring(8): {'d': 600, 'b': 2}}, 'mn': {'tahfidz': 3, 'tidakAda': 9}, 'tanya': 2, 'ai': {'gemini-3.5-flash-lite': {'n': 2, 'i': 1000000, 'o': 0}}},
        't_x_$bln': {'pelaku': 't_x', 'jenis': 'tamu', 'bln': bln, 'ts': kini, 'h': {hari.substring(8): {'d': 60, 'b': 1}}},
      },
      'galat': {
        'aa_hp1': {'pesan': 'Bad state: No element', 'lokasi': 'x', 'stack': '#0 x', 'layar': 'tahfidz', 'versi': 'HP 1.0', 'jenis': 'staff', 'akun': 'khanza', 'hp': 'Android 16 · Contoh', 'n': 2, 'ts': kini},
        'aa_hp2': {'pesan': 'Bad state: No element', 'lokasi': 'x', 'stack': '#0 x', 'layar': 'rapor', 'versi': 'HP 1.0', 'jenis': 'wali', 'akun': 'w_1', 'hp': 'Android 9 · Contoh', 'n': 3, 'ts': kini - 5000},
      },
      'biaya': {bln: {'ts': kini, 'hari': {'01': {'r': 60000, 'w': 100, 'd': 0}, '02': {'r': 10, 'w': 1, 'd': 0}}, 'simpan': {'db': 10485760}}},
      'perangkat': {
        'u1': {'pelaku': 'khanza', 'hp': 'Android 16 · Samsung Contoh · Aplikasi HP', 'versi': 'HP 1.0', 'ts': kini},
        'u2': {'pelaku': 'khanza', 'hp': 'Windows · Chrome', 'versi': 'v25.1', 'ts': kini},
      },
    });
    final s = L.staf('khanza')!;
    Data.aktif = Pengguna(id: 'khanza', wali: false, nama: '${s['nama']}', keterangan: '', menu: const [], tab: const [], peran: L.peran(s), ajar: L.ajar(s));
  });

  Future<void> bukaLayar(WidgetTester t, Widget w) async {
    t.view.physicalSize = const Size(400, 5200);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: w));
    for (var i = 0; i < 8; i++) {
      await t.pump(const Duration(milliseconds: 80));
    }
  }

  Future<void> ketuk(WidgetTester t, Finder f) async {
    await t.ensureVisible(f.first);
    await t.pump();
    await t.tap(f.first);
    for (var i = 0; i < 8; i++) {
      await t.pump(const Duration(milliseconds: 80));
    }
  }

  test('angka pemakaian terjumlah bertingkat', () {
    expect(jumlahPeta({'h': {'30': {'b': 1}}, 'tanya': 1}, {'h': {'30': {'b': 1, 'd': 20}, '31': {'d': 5}}, 'tanya': 1}), {'h': {'30': {'b': 2, 'd': 20}, '31': {'d': 5}}, 'tanya': 2});
  });

  test('kesalahan: gangguan jaringan dilewati, isi data tidak ikut', () {
    expect(Catat.ringkasGalat(const SocketException('x'), null), null);
    expect(Catat.ringkasGalat(StateError('[cloud_firestore/unavailable]'), null), null);
    final f = Catat.ringkasGalat(const FormatException('Unexpected character', '{"nama": "Santri Rahasia"}', 3), StackTrace.current)!;
    expect(f.pesan.contains('Rahasia'), false);
    final g = Catat.ringkasGalat(StateError('No element\nbaris kedua'), StackTrace.fromString('#0      buka (package:muawanahqu/x.dart:3:4)\n#1      lain (package:flutter/y.dart:1:1)'))!;
    expect((g.pesan, g.lokasi.startsWith('buka'), g.sig.length), ('Bad state: No element', true, 12));
    expect(Catat.ringkasGalat(StateError('x' * 900), StackTrace.fromString('#0 ${'y' * 5000}'))!.stack.length, 2000);
  });

  test('biaya dan menu terbanyak', () {
    expect(rupiahAi('gemini-3.6-flash', 1e6, 0, '2026-12'), .75 * 18400);
    expect(rupiahAi('gemini-3.6-flash', 1e6, 0, '2027-01'), 1.5 * 18400);
    expect(rupiahDb({'r': 150000, 'w': 5, 'd': 0}).round(), 552);
    expect(kelompokGalat(L.all('galat').toList()).single.n, 5);
    if (hari.compareTo('2026-12-23') < 0) return;
    final h = hitungPemakaian(L.all('pakai').toList(), hari, hari);
    expect((h.per.length, h.menu.single.$1), (2, bantuanLayar['tahfidz']!.$1));
  });

  testWidgets('Pantauan: pengguna, rincian, galat, dan biaya terbuka dan berisi', (t) async {
    await bukaLayar(t, const LayarPantauPengguna());
    expect(find.textContaining('sejak '), findsOneWidget);
    for (final j in ['Ustadz', 'Wali santri', 'Tamu']) {
      expect(find.text(j), findsOneWidget);
    }
    await ketuk(t, find.byKey(const Key('kelompok-staff')));
    expect(find.textContaining('Sudah ('), findsOneWidget);
    await ketuk(t, find.textContaining('Belum ('));
    expect(tester(t), null);
    await t.pumpWidget(const SizedBox());
    await bukaLayar(t, const LayarPantauMenu());
    expect(tester(t), null);
    await t.pumpWidget(const SizedBox());
    await bukaLayar(t, const LayarPantauGalat());
    expect(find.text('Bad state: No element'), findsOneWidget);
    expect(find.text('5 kali'), findsOneWidget);
    await ketuk(t, find.text('Bad state: No element'));
    expect(find.text('Tandai selesai'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await bukaLayar(t, const LayarPantauBiaya());
    expect(find.text('Perkiraan biaya'), findsWidgets);
    expect(tester(t), null);
  });

  testWidgets('Pemakaian akun: HP yang masuk terlihat', (t) async {
    await bukaLayar(t, const LayarPemakaianAkun());
    await ketuk(t, find.text('${L.staf('khanza')!['nama']}'));
    expect(find.text('Android 16, Samsung Contoh'), findsOneWidget);
    expect(find.text('Keluarkan'), findsNWidgets(2));
    expect(find.text('Keluarkan semua HP'), findsOneWidget);
    await ketuk(t, find.text('Keluarkan'));
    expect(find.text('Keluarkan HP ini?'), findsOneWidget);
    expect(tester(t), null);
  });

  testWidgets('menu yang dibuka tercatat sebagai layar kini', (t) async {
    await bukaLayar(t, const LayarPemakaianAkun());
    expect(Catat.layarKini, 'pemakaianAkun');
    await t.pumpWidget(const SizedBox());
    expect(Catat.layarKini, '');
  });

  testWidgets('gambar lencana', (t) async {
    final s = L.santri(sid)!;
    await t.runAsync(() async {
      final g = await gambarLencana(s, (judul: '5 Juz', ket: "Hafal 5 juz Al-Qur'an", ikon: Icons.star, warna: const Color(0xFF0B6B3E), dapat: true, kurang: ''));
      expect(g.length, greaterThan(20000));
      if (Platform.environment['GAMBAR'] case final d?) File('$d/lencana.png').writeAsBytesSync(g);
    });
    expect(pesanLencana(s, lencanaSantri(s).first), contains('${s['nama']}'));
  });
}

Object? tester(WidgetTester t) => t.takeException();
