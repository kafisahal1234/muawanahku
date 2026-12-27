import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/layar_sholat.dart';
import 'package:muawanahqu/waktu.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    lokasiSholat = lokasiPondok;
  });

  test('jadwal lengkap Jayapura sama dengan web', () {
    final j = jadwalLengkap(DateTime.utc(2027, 2, 10), daftarLokasi.last);
    expect([for (final k in urutanSholat) j[k]], [258,268,343,370,715,913,1080,1151]);
  });

  testWidgets('ganti lokasi, pindah hari, dan pengingat tersimpan', (t) async {
    for (final huruf in [1.0, 1.5]) {
      await tampil(t, const LayarSholat(), huruf: huruf);
      expect(t.takeException(), isNull);
      await t.pumpWidget(const SizedBox());
    }
    await tampil(t, const LayarSholat());
    await t.tap(find.byKey(const Key('besok')));
    await jalan(t);
    expect(find.textContaining('ketuk untuk hari ini'), findsOneWidget);
    await t.tap(find.byKey(const Key('ganti-lokasi')));
    await jalan(t);
    await t.tap(find.byKey(const Key('kota-jakarta')));
    await jalan(t);
    expect(lokasiSholat.id, 'jakarta');
    lokasiSholat = lokasiPondok;
    await pasangLokasi();
    expect(lokasiSholat.id, 'jakarta');
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
  });
}
