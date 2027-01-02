// Beranda staf: urutan ketukan yang sama dengan uji HP tiruan (integration_test), supaya kerusakan ketahuan tanpa menunggu uji penuh.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kartu_sholat.dart';
import 'package:muawanahqu/layar.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo;

void main() {
  testWidgets('jadwal sholat, tugas, kajian, dan atur menu bisa dipakai dari Beranda', (t) async {
    t.view
      ..physicalSize = const Size(411 * 2, 890 * 2)
      ..devicePixelRatio = 2;
    addTearDown(t.view.reset);
    SharedPreferences.setMockInitialValues({'mq:adzan': '0'});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    addTearDown(() => Berkas.sumberUji = null);
    final j = jsonDecode(File('../test/contoh/seed.json').readAsStringSync()) as Map<String, dynamic>;
    final d = {
      for (final e in j.entries)
        if (e.value is Map) e.key: {for (final x in (e.value as Map).entries) if (x.value is Map) '${x.key}': (x.value as Map).cast<String, dynamic>()},
    };
    d['artikel'] = {
      'daftar': {
        'item': [{'i': 'uji1', 'j': 'Artikel contoh untuk uji', 'u': 'https://example.com/a', 'k': 'hikmah', 's': 'example.com', 't': 1799620000000}],
      },
    };
    Toko.i.isiUji(d);
    final s = d['staffEdit']!['yudistira']!, r = [for (final x in s['roles'] as List) '$x'];
    final ajar = L.ajarAkun(s);
    final p = Data.aktif = Pengguna(id: 'yudistira', wali: false, nama: 'Ust. Contoh', keterangan: '', menu: menuStaf(r, true, mapel: [for (final (m, _) in ajar) m]), tab: tabStaf(r, true), ajar: ajar);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), home: LayarUtama(p: p, keluar: () async {})));

    Future<void> jalan([int n = 6]) async {
      for (var i = 0; i < n; i++) {
        await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 5)));
        await t.pump(const Duration(milliseconds: 150));
      }
    }

    Future<void> geser(Finder f, double dy) async {
      for (var i = 0; i < 14 && f.hitTestable().evaluate().isEmpty; i++) {
        await t.drag(find.byKey(const Key('beranda')), Offset(0, dy));
        await t.pump(const Duration(milliseconds: 300));
      }
      expect(f.hitTestable(), findsWidgets);
    }

    await jalan(12);
    await t.tap(find.byType(KartuSholat));
    await jalan();
    expect(find.byKey(const Key('kembali')), findsOneWidget);
    await t.tap(find.byKey(const Key('kembali')));
    await jalan();

    await geser(find.byKey(const Key('hari-ini')), -200);
    expect(find.byKey(const Key('hari-ini-geser')), findsOneWidget);
    final tab = find.descendant(of: find.byKey(const Key('kajian')), matching: find.text('Artikel'));
    await geser(tab, -200);
    await t.tap(tab);
    await jalan();
    await geser(find.text('Artikel contoh untuk uji'), -150);

    await geser(find.byKey(const Key('atur')), 300);
    await t.tap(find.byKey(const Key('atur')));
    await jalan();
    await t.tap(find.byKey(const Key('lepas-Rapor')));
    await jalan(2);
    await t.tap(find.byKey(const Key('simpan-menu')));
    await jalan(10);
    expect(find.text('Menu'), findsOneWidget);
    expect(find.text('Rapor'), findsNothing);
    await t.pumpWidget(const SizedBox());
  });
}
