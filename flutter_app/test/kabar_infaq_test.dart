// Pemberitahuan infaq: kapsul di atas menu bawah, hilang sendiri, bisa digeser, dan tidak berulang.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/kabar_infaq.dart';
import 'package:muawanahqu/tema.dart';

void main() {
  final kartu = find.byKey(const Key('kabar-infaq'));
  var dibuka = 0;

  setUp(() {
    KabarInfaq.sudah = false;
    dibuka = 0;
    final kini = DateTime.now().millisecondsSinceEpoch;
    Toko.i.isiUji({
      'infaqTampil': {for (var i = 1; i <= 5; i++) '$i': {'nama': 'Contoh $i', 'jml': 10000 * i, 'ts': kini - 86400000 * (i == 4 || i == 5 ? 6 - i : 10 - i) + 60000}},
    });
  });

  Future<void> layar(WidgetTester t) async {
    t.view
      ..physicalSize = const Size(320, 640)
      ..devicePixelRatio = 1
      ..padding = const FakeViewPadding(bottom: 90);
    addTearDown(t.view.reset);
    await t.pumpWidget(const SizedBox());
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: Scaffold(body: Stack(children: [ListView(), KabarInfaq(buka: () => dibuka++)]))));
    await t.pump();
    expect(kartu, findsNothing);
    await t.pump(KabarInfaq.tunggu);
    await t.pump(const Duration(milliseconds: 400));
    await t.pump(const Duration(milliseconds: 400));
  }

  Future<void> lewat(WidgetTester t, int ms) async {
    for (var i = 0; i < ms; i += 100) {
      await t.pump(const Duration(milliseconds: 100));
    }
  }

  testWidgets('tiga terbaru dalam 7 hari tampil bersamaan, terpisah, hilang sesudah 7 detik, sekali tiap aplikasi dibuka', (t) async {
    await layar(t);
    for (final i in [5, 4, 3]) {
      expect(find.text('Contoh $i'), findsOneWidget);
    }
    expect(find.text('Contoh 2'), findsNothing); // sudah lebih dari 7 hari
    expect(find.text('Rp50.000'), findsOneWidget);
    expect(find.text(' infaq '), findsNWidgets(3));
    double y(int i) => t.getCenter(find.text('Contoh $i')).dy;
    expect(y(5) < y(4) && y(4) < y(3), isTrue); // yang paling baru di atas
    final kotak = find.descendant(of: kartu, matching: find.byType(ClipRRect));
    expect(t.getRect(kotak.at(1)).top - t.getRect(kotak.at(0)).bottom, closeTo(5, .5)); // terpisah, ada jaraknya
    expect(t.getBottomLeft(kartu).dy, 640 - 90 - 6); // tepat di atas menu bawah
    await lewat(t, 6000);
    expect(kartu, findsOneWidget);
    await lewat(t, 800);
    expect(kartu, findsNothing);
    await lewat(t, 200000);
    await layar(t); // kembali ke Beranda
    expect(kartu, findsNothing);
    KabarInfaq.sudah = false; // aplikasi dibuka lagi
    await layar(t);
    expect(find.text('Contoh 5'), findsOneWidget);
    await lewat(t, 8000);
  });

  testWidgets('tidak ada infaq dalam 7 hari: tidak ada kapsul', (t) async {
    Toko.i.isiUji({'infaqTampil': {'1': {'nama': 'Lama Contoh', 'jml': 20000, 'ts': DateTime.now().millisecondsSinceEpoch - 8 * 86400000}}});
    await layar(t);
    await lewat(t, 3000);
    expect(kartu, findsNothing);
  });

  testWidgets('digeser ke samping atau bawah: tutup; geser sedikit: kembali ke tempatnya', (t) async {
    await layar(t);
    final asal = t.getTopLeft(kartu);
    await t.drag(kartu, const Offset(24, 0));
    await t.pump();
    expect(t.getTopLeft(kartu), asal);
    await t.drag(kartu, const Offset(90, 0));
    await lewat(t, 8000);
    expect(kartu, findsNothing);
    await layar(t);
    expect(kartu, findsNothing);
    expect(dibuka, 0);
  });

  testWidgets('ditekan: membuka Infaq sekali dan kartunya tertutup', (t) async {
    await layar(t);
    await t.tap(kartu);
    await lewat(t, 8000);
    expect(dibuka, 1);
    expect(kartu, findsNothing);
  });

  testWidgets('huruf besar dan nama panjang tetap muat', (t) async {
    Toko.i.isiUji({'infaqTampil': {'1': {'nama': 'Hamba Allah Dengan Nama Yang Sangat Panjang Sekali', 'jml': 12500000, 'ts': DateTime.now().millisecondsSinceEpoch}}});
    t.platformDispatcher.textScaleFactorTestValue = 1.6;
    addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
    await layar(t);
    expect(kartu, findsOneWidget);
    expect(t.takeException(), isNull);
    await lewat(t, 8000);
  });
}
