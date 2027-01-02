// Geser dari sisi kiri = kembali, di semua layar; penggeser lain di bawah jari tetap bekerja.
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/alat_layar.dart';
import 'package:muawanahqu/gaya.dart';
import 'package:muawanahqu/kembali.dart';
import 'package:muawanahqu/material.dart';
import 'package:muawanahqu/tema.dart';

void main() {
  Future<void> masuk(WidgetTester t, Widget isi) async {
    t.view
      ..physicalSize = const Size(400, 800)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(
      theme: temaAplikasi(false),
      home: Builder(builder: (c) => Scaffold(body: Center(child: TextButton(onPressed: () => buka<void>(c, Scaffold(body: Column(children: [const Kepala(judul: 'Dalam'), Expanded(child: isi)]))), child: const Text('masuk'))))),
    ));
    await t.tap(find.text('masuk'));
    await t.pumpAndSettle();
    expect(find.text('Dalam'), findsOneWidget);
  }

  Future<void> geser(WidgetTester t, Offset dari, Offset ke, {int langkah = 10, int ms = 40}) async {
    final g = await t.startGesture(dari);
    for (var i = 0; i < langkah; i++) {
      await g.moveBy(ke / langkah.toDouble());
      await t.pump(Duration(milliseconds: ms));
    }
    await t.pump(const Duration(milliseconds: 300));
    await g.up();
    await t.pumpAndSettle();
  }

  final daftar = ListView(children: [for (var i = 0; i < 40; i++) SizedBox(height: 60, child: Text('baris $i'))]);

  testWidgets('ditarik pelan sepertiga layar dari titik 44: kembali', (t) async {
    await masuk(t, daftar);
    await geser(t, const Offset(44, 400), const Offset(150, 10));
    expect(find.text('Dalam'), findsNothing);
  });

  testWidgets('sentakan pendek dari tepi: kembali', (t) async {
    await masuk(t, daftar);
    await t.flingFrom(const Offset(10, 400), const Offset(70, 0), 900);
    await t.pumpAndSettle();
    expect(find.text('Dalam'), findsNothing);
  });

  testWidgets('kurang jauh, ke atas, atau dari tengah layar: tetap di layar ini', (t) async {
    await masuk(t, daftar);
    await geser(t, const Offset(30, 400), const Offset(50, 0));
    expect(find.text('Dalam'), findsOneWidget);
    await geser(t, const Offset(30, 600), const Offset(20, -300));
    expect(find.text('Dalam'), findsOneWidget);
    expect(find.text('baris 0'), findsNothing); // menggulir seperti biasa
    await geser(t, const Offset(200, 400), const Offset(180, 0));
    expect(find.text('Dalam'), findsOneWidget);
    // sesudahnya tombol masih bisa ditekan
    await t.tap(find.byKey(const Key('kembali')));
    await t.pumpAndSettle();
    expect(find.text('Dalam'), findsNothing);
  });

  testWidgets('dimulai dari tombol kembali kiri bawah pun bisa digeser', (t) async {
    await masuk(t, daftar);
    await geser(t, t.getCenter(find.byKey(const Key('kembali-dekat'))), const Offset(150, 0));
    expect(find.text('Dalam'), findsNothing);
  });

  testWidgets('deret kartu di tepi tetap bisa digeser ke kiri; penggeser nilai tidak menutup layar', (t) async {
    var v = 0.0;
    await masuk(
      t,
      StatefulBuilder(
        builder: (_, set) => Column(children: [
          SizedBox(height: 80, child: ListView(key: const Key('deret'), scrollDirection: Axis.horizontal, children: [for (var i = 0; i < 9; i++) SizedBox(width: 160, child: Text('kartu $i'))])),
          TanpaGeserKembali(child: Slider(value: v, onChanged: (x) => set(() => v = x))),
        ]),
      ),
    );
    await geser(t, t.getTopLeft(find.byKey(const Key('deret'))) + const Offset(40, 40), const Offset(-36, 0));
    expect(t.getTopLeft(find.text('kartu 0')).dx, lessThan(0));
    await geser(t, t.getCenter(find.byType(Slider)).translate(-170, 0), const Offset(200, 0));
    expect(find.text('Dalam'), findsOneWidget);
    expect(v, greaterThan(.3));
  });
}
