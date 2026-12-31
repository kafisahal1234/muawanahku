// Suara adzan (lib/adzan.dart): jadwal yang diserahkan ke HP, pengaturan yang awalnya mati, dan satu pintu di lonceng.
import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/adzan.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/material.dart';
import 'package:muawanahqu/waktu.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show tampil;

void main() {
  final panggil = <MethodCall>[];
  var keadaan = <String, Object>{'notif': true, 'tepat': true, 'suara': true, 'berbunyi': false};
  setUp(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Adzan.uji = true;
    panggil.clear();
    keadaan = {'notif': true, 'tepat': true, 'suara': true, 'berbunyi': false};
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(Adzan.saluran, (m) async {
      panggil.add(m);
      if (m.method == 'keadaan') return keadaan;
      if (m.method == 'coba') return keadaan['suara'];
      return null;
    });
  });
  tearDown(() => Adzan.uji = false);

  test('jadwal 60 hari sama dengan Jadwal Sholat, menurut zona lokasinya', () {
    final sejak = DateTime.utc(2027, 1, 4, 0, 0); // 07.00 WIB
    for (final l in [lokasiPondok, daftarLokasi.firstWhere((x) => x.zona == 9)]) {
      final j = [for (final x in Adzan.jadwal(sejak, lokasi: l, waktu: {'Subuh', 'Maghrib'}).split(',')) x.split(':').map(int.parse).toList()];
      expect(j.every((x) => x[0] > sejak.millisecondsSinceEpoch), isTrue);
      for (var i = 1; i < j.length; i++) {
        expect(j[i][0], greaterThan(j[i - 1][0]));
      }
      expect(j.length, inInclusiveRange(60 * 5 - 2, 60 * 5));
      for (final x in j) {
        final w = DateTime.fromMillisecondsSinceEpoch(x[0], isUtc: true).add(Duration(hours: l.zona));
        expect(w.hour * 60 + w.minute, jadwalSholat(w, l)[x[1]]);
        expect(x[2], x[1] == 0 || x[1] == 3 ? 1 : 0);
      }
    }
    // pondok, 4 Januari 2027: yang pertama sesudah 07.00 adalah Zuhur
    expect(Adzan.jadwal(sejak, lokasi: lokasiPondok, hari: 1).split(',').first.split(':')[1], '1');
  });

  test('awalnya mati, dan mati lagi berarti alarmnya dikosongkan', () async {
    expect(Adzan.nyala, isFalse);
    await Adzan.pasang();
    expect((panggil.single.method, (panggil.single.arguments as Map)['jadwal']), ('atur', ''));
    await Adzan.atur(nyala: true);
    expect((panggil.last.arguments as Map)['jadwal'], isNotEmpty);
    expect((panggil.last.arguments as Map)['tempat'], 'Metro, Lampung dan sekitarnya');
    await Adzan.atur(waktu: {'Maghrib', 'Subuh'});
    expect(jsonDecode(Hp.teks('mq:suara-adzan')!), {'nyala': true, 'waktu': ['Subuh', 'Maghrib']});
    expect((Adzan.untuk('Subuh'), Adzan.untuk('Zuhur'), ketAdzan()), (true, false, 'Subuh, Maghrib'));
    await aturPengingatSholat(false); // pengingat mati, adzan ikut mati
    expect((Adzan.nyala, (panggil.last.arguments as Map)['jadwal']), (false, ''));
    await Adzan.atur(nyala: true); // menyalakan adzan ikut menyalakan pengingat
    expect((Adzan.nyala, pengingatSholat), (true, true));
    await Adzan.atur(nyala: false);
    expect((panggil.last.arguments as Map)['jadwal'], '');
    expect(Adzan.waktu, {'Subuh', 'Maghrib'}); // pilihannya tidak hilang
  });

  testWidgets('layar adzan: nyalakan, izin yang kurang, coba, hentikan', (t) async {
    keadaan = {'notif': false, 'tepat': false, 'suara': true, 'berbunyi': false};
    await tampil(t, const LayarAdzan(), ukuran: const Size(360, 1500));
    await t.pumpAndSettle();
    expect(find.text('Waktu yang diberi adzan'), findsNothing);
    await t.tap(find.byKey(const Key('adzan-nyala')));
    await t.pumpAndSettle();
    expect(panggil.any((m) => m.method == 'izinNotif'), isTrue);
    expect(find.textContaining('Notifikasi belum diizinkan'), findsOneWidget);
    expect(find.byKey(const Key('adzan-Subuh')), findsOneWidget);
    keadaan = {'notif': true, 'tepat': false, 'suara': false, 'berbunyi': false};
    await t.ensureVisible(find.byKey(const Key('adzan-coba')));
    await t.tap(find.byKey(const Key('adzan-coba')));
    await t.pump(const Duration(milliseconds: 500));
    await t.pumpAndSettle();
    expect(find.textContaining('Izin alarm belum ada', skipOffstage: false), findsOneWidget);
    keadaan = {'notif': true, 'tepat': true, 'suara': true, 'berbunyi': true};
    await t.tap(find.byKey(const Key('adzan-coba')));
    await t.pump(const Duration(milliseconds: 500));
    await t.pump();
    expect(find.text('Hentikan adzan'), findsOneWidget);
    keadaan['berbunyi'] = false;
    await t.tap(find.byKey(const Key('adzan-henti')));
    await t.pump(const Duration(milliseconds: 500));
    await t.pumpAndSettle(const Duration(seconds: 1));
    expect(panggil.any((m) => m.method == 'henti'), isTrue);
    expect(find.text('Dengar adzan'), findsOneWidget);
  });
}
