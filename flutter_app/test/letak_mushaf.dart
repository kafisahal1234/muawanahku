// Alat: menulis letak tiap kata di 604 halaman ke berkas JSON untuk mengukur tulisan yang bertumpuk (uji/tabrakan.py).
// LETAK=/tmp/letak flutter test --no-pub test/letak_mushaf.dart
import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/mushaf.dart';
import 'package:muawanahqu/quran.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo;

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
  });
  test('letak kata', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    await (FontLoader('LPMQ')..addFont(Future.value(ByteData.sublistView(File('assets/huruf/lpmq.ttf').readAsBytesSync())))).load();
    await Quran.muat();
    for (final (n, l, t) in const [('hp', 388.0, 670.0), ('hp-kecil', 336.0, 520.0), ('tablet', 618.0, 1030.0)]) {
      File('${Platform.environment['LETAK'] ?? '/tmp/letak'}-$n.json').writeAsStringSync(jsonEncode({for (var p = 1; p <= 604; p++) '$p': letakKata(p, l - 2, t)}));
    }
  }, timeout: const Timeout(Duration(minutes: 8)));
}
