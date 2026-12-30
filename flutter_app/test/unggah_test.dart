// Unggahan ke penyimpanan pondok: bentuk kirimannya (server tiruan di komputer ini), video story, dan tambah PDF buku.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_pdf.dart';
import 'package:muawanahqu/layar_story_video.dart';
import 'package:muawanahqu/pilih_berkas.dart';
import 'package:muawanahqu/quran.dart' show WarnaQuran;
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
    tearDown(() { Unggah.uji = null; sampulUji = null; PilihBerkas.uji = null; });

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

    testWidgets('tambah PDF: langsung terunggah sesudah dipilih, setelan lain tidak berubah', (t) async {
      final f = File('${folder.path}/Kitab_Contoh.pdf')..writeAsStringSync('%PDF-1.4 contoh');
      final lama = {...?L.get('kalender', 'setelan')};
      PilihBerkas.uji = (_) async => (nama: 'Kitab_Contoh.pdf', jalur: f.path, isi: f.readAsBytesSync());
      sampulUji = (_) async => (hal: 7, gambar: base64Decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='));
      masuk(['admin']);
      await tampil(t, Scaffold(body: ListView(children: [RakBukuPdf(menu: 'fiqih', w: WarnaQuran.terang)])));
      await t.tap(find.byKey(const Key('tambah-buku-fiqih')));
      await tunggu(t, () => daftarBukuPdf('fiqih').any((b) => b.judul == 'Kitab Contoh'));
      final b = daftarBukuPdf('fiqih').singleWhere((b) => b.judul == 'Kitab Contoh');
      expect([b.hal, kirim.map((x) => x.$2).toList()], [7, ['application/pdf', 'image/jpeg']]);
      final kini = {...L.get('kalender', 'setelan')!};
      for (final k in lama.keys.where((k) => k != 'bukuPdf')) {
        expect(kini[k], lama[k], reason: k);
      }
      await t.pumpAndSettle();
      await t.tap(find.byKey(Key('atur-buku-${b.id}')));
      await t.pumpAndSettle();
      await t.enterText(find.descendant(of: find.byKey(const Key('judul-buku')), matching: find.byType(TextField)), 'Judul baru');
      await t.pump();
      await t.tap(find.text('Simpan judul'));
      await t.pumpAndSettle();
      expect(daftarBukuPdf('fiqih').singleWhere((x) => x.id == b.id).judul, 'Judul baru');
    });

    testWidgets('yang bukan pengelola tidak melihat tombol tambah', (t) async {
      masuk(['guru_halaqah']);
      await tampil(t, Scaffold(body: ListView(children: [RakBukuPdf(menu: 'fiqih', w: WarnaQuran.terang)])));
      expect(find.byKey(const Key('tambah-buku-fiqih')), findsNothing);
    });
  });
}
