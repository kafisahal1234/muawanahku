// Unggahan ke penyimpanan pondok: bentuk kirimannya (server tiruan di komputer ini), video story.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_story_video.dart';
import 'package:muawanahqu/potong_video.dart';
import 'package:muawanahqu/pilih_berkas.dart';
import 'package:muawanahqu/tema.dart';
import 'package:muawanahqu/unggah.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final folder = Directory.systemTemp.createTempSync('unggah'), berkas = File('${folder.path}/a.mp4')..writeAsBytesSync([0, 0, 0, 24, ...ascii.encode('ftypmp42'), ...List.filled(200000, 7)]);
  tearDownAll(() => folder.deleteSync(recursive: true));

  test('kiriman memuat keterangan dan seluruh isi berkas; penolakan dijelaskan', () async {
    HttpOverrides.global = null; // server tiruan di komputer ini saja
    final s = await HttpServer.bind(InternetAddress.loopbackIPv4, 0), dasar = Unggah.dasar;
    var kode = 200;
    HttpRequest? minta;
    var isi = Uint8List(0);
    s.listen((r) async {
      minta = r;
      isi = Uint8List.fromList(await r.fold<List<int>>([], (a, b) => a..addAll(b)));
      r.response.statusCode = kode;
      r.response.write(jsonEncode({'name': 'story/st1.mp4', 'downloadTokens': 'abc,def'}));
      await r.response.close();
    });
    Unggah.dasar = 'http://127.0.0.1:${s.port}';
    Unggah.tokenUji = () async => 'sesi';
    addTearDown(() async { Unggah.dasar = dasar; Unggah.tokenUji = null; await s.close(force: true); });
    var maju = 0.0;
    final u = await Unggah.kirim('story/st1.mp4', berkas, 'video/mp4', meta: {'oleh': 'x', 'untuk': 'staf'}, maju: (p) => maju = p);
    expect(u, endsWith('/o/story%2Fst1.mp4?alt=media&token=abc'));
    expect(minta!.uri.queryParameters['name'], 'story/st1.mp4');
    expect(minta!.headers.value('authorization'), 'Firebase sesi');
    expect(maju, 1);
    final teks = latin1.decode(isi);
    expect(teks, contains('"metadata":{"oleh":"x","untuk":"staf"}'));
    expect(teks, contains(latin1.decode(berkas.readAsBytesSync())));
    kode = 403;
    await expectLater(Unggah.kirim('a', berkas, 'video/mp4'), throwsA(isA<GagalUnggah>().having((e) => e.pesan, 'pesan', contains('tidak berhak'))));
    Unggah.tokenUji = () async => null;
    await expectLater(Unggah.kirim('a', berkas, 'video/mp4'), throwsA(isA<GagalUnggah>()));
  });

  test('hanya berkas video yang diterima', () async {
    expect(await berkasVideo(berkas), isTrue);
    expect(await berkasVideo(File('${folder.path}/b')..writeAsStringSync('bukan video sama sekali')), isFalse);
    expect(await berkasVideo(File('${folder.path}/c')..writeAsStringSync('')), isFalse);
  });

  test('pilihan potongan: 1 sampai 30 detik, tidak keluar dari videonya', () {
    void sah(PilihanPotong p) {
      expect(p.lama, inInclusiveRange(p.durasi < 1 ? p.durasi - .001 : .999, 30.001));
      expect(p.mulai, greaterThanOrEqualTo(-.001));
      expect(p.akhir, lessThanOrEqualTo(p.durasi + .001));
      expect(p.mulai, greaterThanOrEqualTo(p.awal - .001));
      expect(p.akhir, lessThanOrEqualTo(p.awal + p.tampak + .001));
    }

    final pendek = PilihanPotong(12)..kiri(3)..kanan(8);
    expect([pendek.mulai, pendek.akhir], [3, 8]);
    pendek.geser(100);
    expect([pendek.mulai, pendek.akhir], [7, 12]);
    final panjang = PilihanPotong(600);
    expect([panjang.mulai, panjang.akhir, panjang.tampak], [0, 30, 40]);
    panjang.geser(-1000); // film digeser sampai ujungnya
    expect([panjang.awal, panjang.akhir], [560, 590]);
    panjang.kanan(600);
    expect([panjang.mulai, panjang.akhir], [570, 600]);
    for (final d in [.5, 1.0, 12.0, 30.0, 33.0, 40.0, 41.0, 600.0]) {
      final p = PilihanPotong(d);
      for (var i = 0; i < 400; i++) {
        final x = (i * 37 % 101) / 100;
        [() => p.kiri(p.awal + x * 1.2 * p.tampak - 2), () => p.kanan(p.awal + x * 1.2 * p.tampak - 2), () => p.geser((x - .5) * 60)][i % 3]();
        sah(p);
      }
    }
  });

  group('layar', () {
    final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
    final kirim = <(String, String, Map<String, String>)>[];
    void masuk(List<String> peran) => Data.aktif = Pengguna(id: 'yudistira', wali: false, nama: 'Ustadz contoh', keterangan: '', menu: const [], tab: const [], peran: peran, pondok: null, ajar: const []);
    setUp(() async {
      SharedPreferences.setMockInitialValues({});
      await Hp.siap();
      L.tglUji = (j['hasil'] as Map)['hari'] as String;
      Toko.i.isiUji({for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}});
      kirim.clear();
      Unggah.uji = (a, b, c) async { kirim.add((a, b, c)); return 'https://firebasestorage.googleapis.com/v0/b/x/o/${Uri.encodeComponent(a)}?alt=media&token=t'; };
    });
    tearDown(() { Unggah.uji = null; PilihBerkas.uji = null; });

    Future<void> tampil(WidgetTester t, Widget w) async {
      t.view.physicalSize = const Size(360, 900);
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.reset);
      final nav = GlobalKey<NavigatorState>();
      await t.pumpWidget(MaterialApp(theme: temaAplikasi(), navigatorKey: nav, home: const Scaffold(body: Text('dasar'))));
      nav.currentState!.push(MaterialPageRoute<void>(builder: (_) => w));
      await t.pumpAndSettle();
    }

    Future<void> tunggu(WidgetTester t, bool Function() selesai) async {
      for (var i = 0; i < 60 && !selesai(); i++) {
        await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
        await t.pump(const Duration(milliseconds: 50));
      }
      await t.pump(const Duration(milliseconds: 400));
    }

    testWidgets('video story: sasarannya ikut di berkas, jatah harian berkurang', (t) async {
      masuk(['wali_asrama']);
      await tampil(t, LayarVideoStory(berkas: berkas));
      await t.enterText(find.byKey(const Key('teks-video')), 'Halaqah pagi');
      await t.tap(find.byKey(const Key('kirim-staf')));
      await tunggu(t, () => L.all('story').any((x) => x['tipe'] == 'video'));
      final d = L.all('story').singleWhere((x) => x['tipe'] == 'video');
      expect([d['untuk'], d['teks'], d['oleh']], ['staf', 'Halaqah pagi', 'yudistira']);
      expect(kirim.single.$1, 'story/${d['id']}.mp4');
      expect(kirim.single.$3, {'oleh': 'yudistira', 'untuk': 'staf'});
      expect(sisaJatahVideo(), jatahVideoStory - 1);
      await t.pumpAndSettle();
      expect(find.text('dasar'), findsOneWidget);
      expect(t.takeException(), isNull);
    });

    testWidgets('potong video: garis ditarik, bagiannya sampai ke pemotong; batal tetap di tempat', (t) async {
      masuk(['wali_asrama']);
      final pinta = <MethodCall>[];
      const pintu = MethodChannel('muawanahqu/video');
      t.binding.defaultBinaryMessenger.setMockMethodCallHandler(pintu, (p) async {
        if (p.method == 'bingkai') return null;
        pinta.add(p);
        throw PlatformException(code: 'batal');
      });
      addTearDown(() => t.binding.defaultBinaryMessenger.setMockMethodCallHandler(pintu, null));
      await tampil(t, LayarPotongVideo(berkas: berkas, besar: 1000, durasi: 20));
      expect(find.text('Lanjut'), findsOneWidget);
      await t.drag(find.byKey(const Key('potong-kiri')), const Offset(80, 0));
      await t.drag(find.byKey(const Key('potong-kanan')), const Offset(-60, 0));
      await t.pumpAndSettle();
      expect(find.text('20,0 detik dipilih'), findsNothing);
      await t.tap(find.text('Potong dan lanjut'));
      await t.pumpAndSettle();
      final a = (pinta.single.arguments as Map).cast<String, Object?>();
      expect(pinta.single.method, 'potong');
      expect(a['mulai'] as int, inInclusiveRange(3000, 6500));
      expect(a['akhir'] as int, inInclusiveRange(14000, 18000));
      expect(find.text('Potong dan lanjut'), findsOneWidget, reason: 'dibatalkan: kembali bisa memilih');
      expect(t.takeException(), isNull);
    });
  });
}
