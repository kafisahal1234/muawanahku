// Tombol navigasi HP Android (tiga tombol 48, garis geser 20) tidak menutupi isi, dan kepala layar tidak menempel ke jam.
import 'package:flutter/material.dart' as m;
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/alat_layar.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/gaya.dart';
import 'package:muawanahqu/material.dart';
import 'package:muawanahqu/tema.dart';

void main() {
  setUp(() => Toko.i.isiUji({'kalender': {}}));

  for (final (nama, bawah) in const [('tiga tombol', 48.0), ('geser', 20.0)]) {
    Future<void> layar(WidgetTester t, Widget w) async {
      t.view
        ..physicalSize = const Size(412, 892)
        ..devicePixelRatio = 1
        ..padding = FakeViewPadding(top: 36, bottom: bawah)
        ..viewPadding = FakeViewPadding(top: 36, bottom: bawah);
      addTearDown(t.view.reset);
      await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), home: w));
      await t.pump(const Duration(milliseconds: 300));
    }

    testWidgets('$nama: tombol terakhir lembar bawah tetap di atas tombol HP', (t) async {
      await layar(t, Scaffold(body: Builder(builder: (c) => TextButton(onPressed: () => lembar<void>(c, 'Uji', (c, set) => [TextButton(onPressed: () {}, child: const Text('Nanti saja'))]), child: const Text('buka')))));
      await t.tap(find.text('buka'));
      await t.pumpAndSettle();
      expect(t.getBottomLeft(find.text('Nanti saja')).dy, lessThan(892 - bawah));
      expect(t.getBottomLeft(find.byType(m.BottomSheet)).dy, 892); // warnanya tetap sampai ke tepi layar
    });

    testWidgets('$nama: baris terakhir halaman dan tombol simpan tidak tertutup', (t) async {
      List<Widget> isi(_) => [const SizedBox(height: 1500), const Text('akhir')];
      await layar(t, LayarData(key: const Key('a'), judul: 'Uji', kol: const ['kalender'], isi: isi));
      await t.drag(find.byType(Scrollable).last, const Offset(0, -3000));
      await t.pumpAndSettle();
      expect(t.getBottomLeft(find.text('akhir')).dy, lessThan(892 - bawah));
      await layar(t, LayarData(key: const Key('b'), judul: 'Uji', kol: const ['kalender'], isi: isi, aksi: () => TextButton(onPressed: () {}, child: const Text('Simpan'))));
      expect(t.getBottomLeft(find.text('Simpan')).dy, lessThan(892 - bawah));
    });

    testWidgets('$nama: tab mengambang diberi alas, isi tetap lewat di belakangnya', (t) async {
      await layar(t, Scaffold(extendBody: true, body: const SizedBox.expand(key: Key('isi')), bottomNavigationBar: const m.SafeArea(child: SizedBox(key: Key('tab'), height: 60))));
      expect(t.getSize(find.byKey(const Key('isi'))).height, 892);
      expect(t.getBottomLeft(find.byKey(const Key('tab'))).dy, 892 - bawah);
      final alas = find.descendant(of: find.byType(m.AnnotatedRegion<SystemUiOverlayStyle>), matching: find.byType(ColoredBox));
      expect(alas, bawah >= 40 ? findsOneWidget : findsNothing);
    });

    testWidgets('$nama: warna tombol HP mengikuti terang dan gelapnya layar', (t) async {
      for (final (latar, ikon) in const [(Colors.white, Brightness.dark), (Colors.black, Brightness.light)]) {
        await layar(t, Scaffold(backgroundColor: latar, body: const SizedBox.expand()));
        final g = t.widget<m.AnnotatedRegion<SystemUiOverlayStyle>>(find.byType(m.AnnotatedRegion<SystemUiOverlayStyle>)).value;
        expect(g.systemNavigationBarIconBrightness, ikon);
        expect(g.systemNavigationBarContrastEnforced, isFalse); // tanpa selubung abu-abu dari Android
      }
    });
  }

  testWidgets('kepala layar: judul dan panah kembali di bawah jam, area sentuh 48', (t) async {
    t.view
      ..physicalSize = const Size(360, 700)
      ..devicePixelRatio = 1
      ..padding = const FakeViewPadding(top: 36);
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), home: Scaffold(body: const Column(children: [Kepala(judul: 'Rapor', sub: 'Contoh Santri')]))));
    final k = t.getRect(find.byKey(const Key('kembali')));
    expect(k.size, const Size(48, 48));
    expect(k.top, greaterThanOrEqualTo(42));
    expect(t.getTopLeft(find.text('Rapor')).dy, greaterThanOrEqualTo(42));
  });
}
