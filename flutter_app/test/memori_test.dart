import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/maktabah.dart';
import 'package:muawanahqu/memori.dart';

import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => SharedPreferences.setMockInitialValues({}));
  tearDown(() => Berkas.sumberUji = null);

  test('simpanan gambar mengikuti RAM HP', () {
    expect([0, 1900, 2900, 3800, 7600].map(Memori.batasGambar), [60, 24, 40, 40, 80]);
  });

  test('gambar tersimpan dibuka sekali lalu dipakai lagi', () {
    const t = 'data:image/png;base64,AAECAw==';
    expect(bitaGambar(t), [0, 1, 2, 3]);
    expect(identical(bitaGambar(t), bitaGambar(t)), isTrue);
    expect(bitaGambar('data:image/png;base64,**'), isNull);
    expect(bitaGambar('https://contoh.id/a.jpg'), isNull);
  });

  test('halaman kitab dibuka satu per satu dan isinya tetap sama', () async {
    Berkas.sumberUji = dariRepo;
    final hal = await Maktabah.buka('ihya'), awal = hal.first.blok.map((b) => b.arab).join();
    expect(hal.length, greaterThan(2000));
    for (final h in hal.take(80)) {
      expect(h.blok, isNotEmpty);
    }
    expect(hal.first.blok.map((b) => b.arab).join(), awal);
    final kata = hal[40].blok.first.terjemah.split(' ').take(6).join(' ');
    expect((await Maktabah.cariBelakang(hal, kata)).map((r) => r.i), contains(40));
  });

  test('berkas kitab yang terpotong ditolak', () async {
    Berkas.sumberUji = (a) async => a.contains('buku-') ? Uint8List.fromList((await dariRepo(a)).take(5000).toList()) : await dariRepo(a);
    await expectLater(Maktabah.buka('hikam'), throwsFormatException);
  });
}
