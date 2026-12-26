// Masuk sungguhan ke emulator Firebase yang memakai firestore.rules pondok dan data fiktif (test/contoh/seed.json).
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:muawanahqu/main.dart' as app;

void main() {
  final ikat = IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  Future<void> tunggu(WidgetTester t, Finder f) async {
    for (var i = 0; i < 300; i++) {
      await t.pump(const Duration(milliseconds: 100));
      if (f.evaluate().isNotEmpty) return;
    }
    fail('tidak muncul: $f');
  }

  Future<void> gambar(WidgetTester t, String nama) async {
    for (var i = 0; i < 10; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    await ikat.takeScreenshot(nama);
  }

  Future<void> isi(WidgetTester t, String u, String s) async {
    await tunggu(t, find.byKey(const Key('username')));
    await t.enterText(find.byKey(const Key('username')), u);
    await t.enterText(find.byKey(const Key('sandi')), s);
    FocusManager.instance.primaryFocus?.unfocus();
    await t.pump(const Duration(milliseconds: 600));
    await t.ensureVisible(find.byKey(const Key('masuk')));
    await t.tap(find.byKey(const Key('masuk')));
  }

  Future<void> keluar(WidgetTester t) async {
    await t.tap(find.byKey(const Key('tab-Akun')));
    await tunggu(t, find.byKey(const Key('keluar')));
    await t.tap(find.byKey(const Key('keluar')));
    await tunggu(t, find.byKey(const Key('username')));
  }

  testWidgets('staf dan wali bisa masuk, sandi salah ditolak', (t) async {
    await app.main();
    await ikat.convertFlutterSurfaceToImage();
    await tunggu(t, find.byKey(const Key('username')));
    await gambar(t, '1-masuk');

    await isi(t, 'ridho', 'salah');
    await tunggu(t, find.text('Username atau kata sandi salah.'));

    await isi(t, 'yudistira', 'yudistira-uji');
    await tunggu(t, find.byKey(const Key('nama')));
    expect(find.text('Kesantrian'), findsOneWidget);
    await gambar(t, '2-beranda-staf');
    await keluar(t);

    await isi(t, '2600001', 'ibrahim040911');
    await tunggu(t, find.byKey(const Key('nama')));
    expect(find.text('Izin'), findsOneWidget);
    await gambar(t, '3-beranda-wali');
    await keluar(t);
  });
}
