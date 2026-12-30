// Geser tab dan deretan kartu: berhenti tepat, tidak berputar di ujung, dan tidak bertabrakan dengan geser kembali.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/alat_layar.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/geser.dart';
import 'package:muawanahqu/kartu_beranda.dart';
import 'package:muawanahqu/tema.dart';

class _Layar extends StatefulWidget {
  const _Layar();
  @override
  State<_Layar> createState() => _LayarState();
}

class _LayarState extends State<_Layar> {
  String tab = 'a';
  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Uji',
        kol: const ['kalender'],
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('a', 'Satu'), ('b', 'Dua'), ('c', 'Tiga')], nilai: tab, pilih: (v) => setState(() => tab = v)),
        isi: (_) => [
          Container(key: const Key('isi'), height: 300, color: Colors.teal, child: Text('isi $tab')),
          SizedBox(height: 80, child: ListView(key: const Key('rak'), scrollDirection: Axis.horizontal, physics: const FisikaPas(112), children: [for (var i = 0; i < 12; i++) SizedBox(width: 112, child: Text('kartu $i'))])),
          const SizedBox(height: 900),
        ],
      );
}

void main() {
  setUp(() => Toko.i.isiUji({'kalender': {}}));

  Future<void> layar(WidgetTester t, Widget w) async {
    t.view
      ..physicalSize = const Size(412, 892)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), home: Builder(builder: (c) => TextButton(onPressed: () => buka<void>(c, w), child: const Text('masuk')))));
    await t.tap(find.text('masuk'));
    await t.pumpAndSettle();
  }

  double kiri(WidgetTester t) => t.getTopLeft(find.byKey(const Key('isi'))).dx;

  testWidgets('tab di kepala: geser, ujung, geseran batal, dan rak kartu', (t) async {
    await layar(t, const _Layar());
    final awal = kiri(t), isi = find.byKey(const Key('isi'));
    await t.fling(isi, const Offset(-160, 0), 900);
    await t.pumpAndSettle();
    expect(find.text('isi b'), findsOneWidget);
    expect(kiri(t), awal);
    await t.drag(isi, const Offset(-60, 0)); // kurang jauh: tetap di tab ini
    await t.pumpAndSettle();
    expect(find.text('isi b'), findsOneWidget);
    expect(kiri(t), awal);
    await t.drag(isi, const Offset(-200, 0));
    await t.pump(const Duration(milliseconds: 40)); // disentuh lagi sebelum selesai
    final g = await t.startGesture(const Offset(200, 300));
    await g.moveBy(const Offset(-30, 0));
    await g.moveBy(const Offset(-6, 0));
    await g.up();
    await t.pumpAndSettle();
    expect(find.text('isi c'), findsOneWidget);
    expect(kiri(t), awal);
    await t.fling(isi, const Offset(-200, 0), 1200); // ujung: memantul
    await t.pumpAndSettle();
    expect(find.text('isi c'), findsOneWidget);
    expect(kiri(t), awal);

    // rak kartu di dalamnya didahulukan dan berhenti tepat di awal kartu
    for (final dx in const [-150.0, -90.0, 47.0, -333.0]) {
      await t.fling(find.byKey(const Key('rak')), Offset(dx, 0), 700);
      await t.pumpAndSettle();
      final p = t.state<ScrollableState>(find.descendant(of: find.byKey(const Key('rak')), matching: find.byType(Scrollable))).position.pixels;
      expect((p / 112 - (p / 112).round()).abs(), lessThan(.01), reason: '$dx berhenti di $p');
    }
    expect(find.text('isi c'), findsOneWidget);
    expect(kiri(t), awal);
  });

  testWidgets('geser dari tepi kiri kembali satu langkah, bukan pindah tab', (t) async {
    await layar(t, const _Layar());
    await t.fling(find.byKey(const Key('isi')), const Offset(-160, 0), 900);
    await t.pumpAndSettle();
    await t.flingFrom(const Offset(4, 300), const Offset(260, 0), 1200);
    await t.pumpAndSettle();
    expect(find.text('masuk'), findsOneWidget);
    expect(find.byKey(const Key('isi')), findsNothing);
  });

  testWidgets('tombol kembali kiri bawah: ada di HP, sembunyi saat menggulir ke bawah', (t) async {
    await layar(t, const _Layar());
    final tombol = find.byKey(const Key('kembali-dekat'));
    expect(tombol.hitTestable(), findsOneWidget);
    expect(t.getRect(tombol).bottom, lessThan(892 - 90));
    await t.dragFrom(const Offset(200, 600), const Offset(0, -300));
    await t.pumpAndSettle();
    expect(tombol.hitTestable(), findsNothing);
    await t.dragFrom(const Offset(200, 300), const Offset(0, 80));
    await t.pumpAndSettle();
    await t.tap(tombol);
    await t.pumpAndSettle();
    expect(find.byKey(const Key('isi')), findsNothing);
  });

  testWidgets('Hari ini: kartu tengah selalu pas', (t) async {
    t.view
      ..physicalSize = const Size(411.4 * 2.625, 900 * 2.625) // lebar HP yang bukan bilangan bulat
      ..devicePixelRatio = 2.625;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), home: Scaffold(body: ListView(children: [KartuHariIni(buka: (_) {}), const SizedBox(height: 900)]))));
    for (var i = 0; i < 10; i++) {
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 40)));
      await t.pump(const Duration(milliseconds: 100));
    }
    final g = find.byKey(const Key('hari-ini-geser')), atas = t.getTopLeft(g) + const Offset(200, 60);
    double hal() => t.widget<PageView>(g).controller!.page!;
    void pas(double p, String kapan) => expect((hal() - p).abs(), lessThan(.002), reason: '$kapan: ${hal()}');
    await t.flingFrom(atas, const Offset(-120, 0), 500);
    await t.pumpAndSettle();
    pas(1, 'geser');
    await t.dragFrom(atas, const Offset(-70, 0)); // geser sedikit lalu dilepas
    await t.pumpAndSettle();
    pas(1, 'geser sedikit');
    // geser miring yang berakhir sebagai gulir ke bawah, dan sentuhan di tengah gerakan
    await t.dragFrom(atas, const Offset(-14, -120));
    await t.pumpAndSettle();
    pas(1, 'miring');
    await t.dragFrom(const Offset(200, 300), const Offset(0, 300));
    await t.pumpAndSettle();
    await t.tap(find.text('Ayat'));
    await t.pumpAndSettle();
    await t.tap(find.text('Doa'));
    await t.pump(const Duration(milliseconds: 90));
    final s = await t.startGesture(atas);
    await t.pump(const Duration(milliseconds: 200));
    await s.moveBy(const Offset(0, -40));
    await s.up();
    await t.pumpAndSettle();
    expect((hal() - hal().round()).abs(), lessThan(.002), reason: 'disentuh di tengah gerakan: ${hal()}');
  });
}
