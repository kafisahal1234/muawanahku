// Mode gelap: warna berganti saat tema gelap, tetap terbaca, dan kembali seperti semula pada mode terang.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/gaya.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

double kontras(Color a, Color b) {
  final x = a.computeLuminance(), y = b.computeLuminance();
  return x > y ? (x + .05) / (y + .05) : (y + .05) / (x + .05);
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  tearDown(() => Tema.gelap = false);

  test('warna berganti hanya pada mode gelap', () {
    expect(Warna.kartu.toARGB32(), 0xFFFFFFFF);
    expect(Warna.redup.toARGB32(), 0xFF3E4C44);
    Tema.gelap = true;
    expect(Warna.kartu.computeLuminance(), lessThan(.05));
    expect(Warna.tinta.computeLuminance(), greaterThan(.5));
    expect(Warna.kepala.toARGB32(), 0xFF0B6B43);
    expect(Warna.kartu.withValues(alpha: .5).r, Warna.kartu.r);
    Tema.gelap = false;
    expect(Warna.kartu.toARGB32(), 0xFFFFFFFF);
  });

  for (final g in const [false, true]) {
    test('teks terbaca di atas latarnya (gelap: $g)', () {
      Tema.gelap = g;
      for (final (n, l) in const [('kartu', Warna.kartu), ('latar', Warna.latar), ('hijauMuda', Warna.hijauMuda), ('aktif', Warna.aktif)]) {
        for (final (m, t) in const [('tinta', Warna.tinta), ('redup', Warna.redup), ('hijau', Warna.hijau), ('merah', Warna.merah), ('lewat', Warna.lewat)]) {
          expect(kontras(l, t), greaterThan(4.2), reason: '$m di atas $n');
        }
      }
      for (final n in const ['green', 'blue', 'gold', 'red', 'muted']) {
        final (l, t, _) = warnaNada(n);
        expect(kontras(l, t), greaterThan(4.5), reason: n);
      }
      for (final l in const [WarnaDasar.hijau, WarnaDasar.merah, WarnaDasar.lewat, WarnaDasar.redup, WarnaDasar.tinta]) {
        expect(kontras(l, Colors.white), greaterThan(4.5));
      }
    });
  }

  test('pilihan tema: terang bawaan, gelap, dan mengikuti HP', () async {
    await Tema.muat();
    expect(Tema.hitung(Brightness.dark), isFalse);
    Tema.atur('gelap');
    expect(Tema.hitung(Brightness.light), isTrue);
    Tema.atur('sistem');
    expect(Tema.hitung(Brightness.dark), isTrue);
    expect(Tema.hitung(Brightness.light), isFalse);
    Tema.atur('terang');
  });
}
