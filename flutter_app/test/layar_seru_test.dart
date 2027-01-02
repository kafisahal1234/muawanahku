// Permainan bergerak: pintunya di Beranda Games, soal untuk halaman permainan, dan hasilnya (bintang, rekor, poin) sama dengan web.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:muawanahqu/layar_seru.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await IsiKuis.muat();
    Data.aktif = null;
    Toko.i.isiUji({});
    L.tglUji = '2027-01-11';
    await MainKuis.ulang();
    MainKuis.aturMode('anak');
  });
  Finder k(String s) => find.byKey(Key(s));

  test('hasil mencatat bintang, rekor, tempat berikutnya, dan poin', () {
    final a = catatSeru('lari', 'anak', {'skor': 900, 'benar': 8, 'dari': 8});
    expect((a.b, a.baru, a.poin, a.lanjut), (3, false, 14, 'Lanjut ke Kebun kurma'));
    final b = catatSeru('lari', 'anak', {'skor': 1200, 'benar': 6, 'dari': 8});
    expect((b.b, b.baru, b.poin, b.rekor), (2, true, 16, 1200));
    expect(catatanSeru('lari', 'anak'), (r: 1200, ke: 2, n: 2));
    expect(catatanSeru('lari', 'remaja').n, 0);
    final c = catatSeru('gelembung', 'anak', {'skor': 50, 'menang': false, 'tembakan': 30});
    expect((c.b, c.lanjut, catatanSeru('gelembung', 'anak').ke), (0, 'Coba lagi', 0));
    expect(catatSeru('menara', 'anak', {'skor': 400, 'lantai': 16}).teks, '16 lantai');
    expect(MainKuis.poin, greaterThanOrEqualTo(14 + 16 + 5 + 11));
  });

  testWidgets('pintu permainan rapi dan pelari bisa diganti', (t) async {
    catatSeru('lari', 'anak', {'skor': 12345, 'benar': 1, 'dari': 8});
    for (final h in const [1.0, 1.5]) {
      await tampil(t, Scaffold(body: SingleChildScrollView(child: ValueListenableBuilder(valueListenable: MainKuis.berubah, builder: (_, __, ___) => const PintuSeru(m: 'anak')))), huruf: h, ukuran: const Size(320, 900));
      expect(t.takeException(), isNull, reason: 'huruf $h');
    }
    await t.tap(k('pelari-putri'));
    await jalan(t);
    expect(pelariSeru, 'putri');
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('layar permainan: soal tidak berulang, hasil dan yang perlu diingat tampil', (t) async {
    await tampil(t, const LayarSeru(g: 'ketapel', m: 'anak'), huruf: 1.3, ukuran: const Size(360, 1400));
    await jalan(t);
    final s = t.state<LayarSeruState>(find.byType(LayarSeru)), l = [...s.soalBaru(18), ...s.soalBaru(12), ...s.soalBaru(12)];
    expect({for (final q in l) '${q['kunci']}${q['t']}'}.length, greaterThan(38));
    s.terima({'s': 'jawab', 'kunci': l.first['kunci'], 'ok': true});
    expect(MainKuis.lihat[l.first['kunci']], 1);
    s.terima({'s': 'selesai', 'h': {'skor': 700, 'benar': 6, 'dari': 8, 'keliru': l.take(2).toList()}});
    await jalan(t);
    expect(k('seru-hasil'), findsOneWidget);
    expect(find.text('6 dari 8 benar, +11 poin'), findsOneWidget);
    expect(find.text('Yang perlu diingat'), findsOneWidget);
    expect(t.takeException(), isNull);
    await t.ensureVisible(k('seru-lagi'));
    await t.tap(k('seru-lagi'));
    await jalan(t);
    expect(k('seru-hasil'), findsNothing);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });
}
