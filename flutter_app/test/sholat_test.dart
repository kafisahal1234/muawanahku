import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/layar_sholat.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/lokasi_sholat.dart';
import 'package:muawanahqu/waktu.dart';
import 'package:muawanahqu/wilayah.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    lokasiSholat = lokasiPondok;
    posisiUji = null;
  });

  test('jadwal lengkap Jayapura sama dengan web', () {
    final j = jadwalLengkap(DateTime.utc(2027, 2, 10), daftarLokasi.last);
    expect([for (final k in urutanSholat) j[k]], [258,268,343,370,715,913,1080,1151]);
  });

  test('lokasi HP: nama kecamatan dan zona waktu, sama dengan web', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    final d = await Wilayah.muat();
    for (final (lat, lng, kota, zona) in [(-7.2575, 112.7521, 'Kota Surabaya', 7), (-8.219, 114.369, 'Kab. Banyuwangi', 7), (-3.319, 114.592, 'Kota Banjarmasin', 8), (-8.6705, 115.2126, 'Kota Denpasar', 8), (-3.6954, 128.1814, 'Kota Ambon', 9)]) {
      final h = Wilayah.terdekat(d, lat, lng)!;
      expect((h.nama.endsWith(kota), h.zona), (true, zona), reason: h.nama);
    }
    expect(Wilayah.terdekat(d, -5.0781, 105.1683)!.nama, 'Bekri, Kab. Lampung Tengah'); // tepi kecamatan: dari desa terdekat
    expect(Wilayah.terdekat(d, 21.42, 39.82), isNull);
    expect(Wilayah.cari(d, 'metro pusat').first.nama, 'Metro Pusat, Kota Metro');
    expect(Wilayah.cari(d, 'me'), isEmpty);
    await Hp.siap();
    // simpanan lama Surabaya yang zonanya dulu tertulis WITA dibetulkan sendiri
    await Hp.tulis('muawanahqu:lokasi-sholat:v2', {'id': 'gps', 'nama': 'Lokasi HP saat ini', 'pendek': 'Lokasi saya', 'lat': -7.2575, 'lng': 112.7521, 'zona': 8, 'tinggi': 30});
    await pasangLokasi();
    posisiUji = () async => (lat: -5.1065, lng: 105.3046);
    await segarkanLokasi();
    expect((lokasiSholat.nama, lokasiSholat.zona), ('Metro Pusat, Kota Metro', 7)); // lalu mengikuti tempat HP sekarang
  });

  testWidgets('ajakan memakai lokasi HP hilang sesudah dipilih, kecamatan bisa dicari', (t) async {
    await Hp.siap();
    await Hp.tulis('muawanahqu:lokasi-sholat:v2', null);
    await t.runAsync(Wilayah.muat);
    posisiUji = () async => (lat: -7.2575, lng: 112.7521);
    await tampil(t, const LayarSholat(), ukuran: const Size(360, 1400));
    await t.tap(find.byKey(const Key('ajak-gps')));
    await jalan(t);
    expect(lokasiSholat.nama, endsWith('Kota Surabaya'));
    expect(find.byKey(const Key('ajak-lokasi')), findsNothing);
    await t.tap(find.byKey(const Key('ganti-lokasi')));
    await jalan(t);
    await t.enterText(find.byKey(const Key('cari-wilayah')), 'metro pusat');
    await jalan(t);
    await t.tap(find.text('Metro Pusat, Kota Metro'));
    await jalan(t);
    expect(lokasiSholat.nama, 'Metro Pusat, Kota Metro');
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('ganti lokasi, pindah hari, dan pengingat tersimpan', (t) async {
    await t.runAsync(Wilayah.muat);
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
