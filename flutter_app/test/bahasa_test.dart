// Terjemahan antarmuka harus sama dengan fungsi terjemah() di web (acuan dibuat oleh uji/isi_kamus.mjs), dan teks yang tidak dikenal tetap apa adanya.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart' as m;
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/bahasa.dart' show Bahasa;
import 'package:muawanahqu/material.dart';

void main() {
  final kamus = jsonDecode(utf8.decode(gzip.decode(File('../isi-hp/kamus.json.gz').readAsBytesSync()))) as Map;
  final acuan = (jsonDecode(File('../isi-hp/acuan-bahasa.json').readAsStringSync()) as List).cast<List>();
  tearDown(() => Bahasa.kini.value = 'id');

  for (final (b, i) in const [('en', 1), ('ar', 2)]) {
    test('sama dengan web: $b', () {
      Bahasa.pasang(kamus, b);
      Bahasa.kini.value = b;
      final beda = <String>[];
      for (final x in acuan) {
        final h = Bahasa.terjemah('${x[0]}'), w = '${x[i] ?? x[0]}';
        if (h != w) beda.add('${x[0]} -> $h, web: $w');
      }
      expect(beda, isEmpty);
    });
  }

  testWidgets('Text dan isian ikut bahasa, tanpa mengubah teks yang tidak dikenal', (t) async {
    Bahasa.pasang(kamus, 'en');
    Bahasa.kini.value = 'en';
    await t.pumpWidget(const m.MaterialApp(home: m.Scaffold(body: m.Column(children: [Text('Beranda'), Text('Nama Contoh'), m.TextField(decoration: InputDecoration(hintText: 'Cari santri'))]))));
    expect(find.text('Beranda'), findsNothing);
    expect(find.text('Nama Contoh'), findsOneWidget);
    expect(find.text('Cari santri'), findsNothing);
  });
}
