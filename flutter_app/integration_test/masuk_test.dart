// Masuk sungguhan ke emulator Firebase yang memakai firestore.rules pondok dan data fiktif (test/contoh/seed.json).
import 'package:cloud_firestore/cloud_firestore.dart';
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
    await tunggu(t, find.byWidgetPredicate((w) => w.key == const Key('buka') || w.key == const Key('username')));
    if (find.byKey(const Key('buka')).evaluate().isNotEmpty) {
      await t.tap(find.byKey(const Key('buka')));
    }
    await tunggu(t, find.byKey(const Key('username')));
    await t.enterText(find.byKey(const Key('username')), u);
    await t.enterText(find.byKey(const Key('sandi')), s);
    FocusManager.instance.primaryFocus?.unfocus();
    await t.pump(const Duration(milliseconds: 600));
    await t.ensureVisible(find.byKey(const Key('masuk')));
    await t.tap(find.byKey(const Key('masuk')));
  }

  /// Tunggu peralihan layar selesai dulu, supaya hanya ada satu tombol kembali.
  Future<void> kembali(WidgetTester t) async {
    for (var i = 0; i < 12; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    await t.tap(find.byKey(const Key('kembali')).last);
  }

  Future<void> keluar(WidgetTester t) async {
    await t.tap(find.byKey(const Key('tab-Akun')));
    await tunggu(t, find.byKey(const Key('keluar')));
    await t.tap(find.byKey(const Key('keluar')));
    await tunggu(t, find.byKey(const Key('buka')));
  }

  testWidgets('staf dan wali bisa masuk, sandi salah ditolak', (t) async {
    await app.main();
    await ikat.convertFlutterSurfaceToImage();
    await tunggu(t, find.byKey(const Key('buka')));
    await gambar(t, '1-masuk');

    await isi(t, 'ridho', 'salah');
    await tunggu(t, find.text('Username atau kata sandi salah.'));

    await isi(t, 'yudistira', 'yudistira-uji');
    await tunggu(t, find.byKey(const Key('nama')));
    expect(find.text('Kesantrian'), findsOneWidget);
    await gambar(t, '2-beranda-staf');

    // Absen halaqah: isian awal dari izin, satu santri alpa, simpan, lalu baca dokumennya.
    await t.tap(find.text('Tahfidz'));
    await tunggu(t, find.text('Absen Halaqah'));
    await t.tap(find.text('Absen Halaqah'));
    await tunggu(t, find.byKey(const Key('simpan')));
    expect(find.textContaining('sedang izin'), findsOneWidget);
    final pertama = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.endsWith('-A')).first;
    await t.tap(pertama);
    await gambar(t, '4-absen');
    await t.tap(find.byKey(const Key('simpan')));
    await tunggu(t, find.byKey(const Key('sudah')));
    final dok = (await FirebaseFirestore.instance.collection('mk_absenHalaqah').doc('h1_2027-01-11_Shubuh').get()).data()!;
    expect(dok.keys.toSet(), {'halaqah', 'tanggal', 'sesi', 'status', 'guru', 'ts'});
    expect(dok['guru'], 'yudistira');
    expect((dok['status'] as Map).values.where((v) => v == 'A'), hasLength(1));
    expect((dok['status'] as Map).values.where((v) => v == 'I'), hasLength(1));
    await gambar(t, '5-absen-tersimpan');
    await kembali(t);
    await tunggu(t, find.text('Menu Tahfidz'));
    await gambar(t, '6-tahfidz');

    // Ziyadah: santri pertama setor 10 baris, lalu baca dokumennya.
    await t.tap(find.byKey(const Key('menu-Ziyadah')));
    final santri = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('santri-'));
    await tunggu(t, santri);
    await gambar(t, '7-ziyadah-daftar');
    await t.tap(santri.first);
    await tunggu(t, find.byKey(const Key('baris')));
    await t.enterText(find.descendant(of: find.byKey(const Key('baris')), matching: find.byType(TextField)), '10');
    FocusManager.instance.primaryFocus?.unfocus();
    await gambar(t, '8-ziyadah-input');
    await t.tap(find.byKey(const Key('simpan')));
    await tunggu(t, find.byKey(const Key('ya')));
    await t.tap(find.byKey(const Key('ya')));
    await tunggu(t, find.text('Sudah setor (1)'));
    final z = (await FirebaseFirestore.instance.collection('mk_setoran').where('jenis', isEqualTo: 'ziyadah').where('tanggal', isEqualTo: '2027-01-11').get()).docs.single;
    expect(z.id.startsWith('z'), isTrue);
    expect(z.data().keys.toSet(), {'santri', 'jenis', 'tanggal', 'sesi', 'juz', 'sebelum', 'sesudah', 'baris', 'salah', 'nilai', 'lulus', 'guru', 'ts'});
    expect(z['baris'], 10);
    expect((z['sesudah'] as int) - (z['sebelum'] as int), 10);
    expect(z['guru'], 'yudistira');
    await kembali(t);
    await tunggu(t, find.text('Menu Tahfidz'));

    // Murojaah: simpan isian bawaan untuk santri pertama.
    await t.tap(find.byKey(const Key('menu-Murojaah')));
    await tunggu(t, santri);
    await t.tap(santri.first);
    await tunggu(t, find.byKey(const Key('simpan')));
    await gambar(t, '9-murojaah');
    await t.tap(find.byKey(const Key('simpan')));
    await tunggu(t, find.textContaining('Sudah setor ('));
    final m = (await FirebaseFirestore.instance.collection('mk_setoran').where('jenis', isEqualTo: 'murojaah').get()).docs.single;
    expect(m.data().keys.toSet(), {'santri', 'jenis', 'tanggal', 'sesi', 'juz', 'halDari', 'halSampai', 'salah', 'nilai', 'lulus', 'guru', 'ts'});
    await kembali(t);
    await tunggu(t, find.text('Menu Tahfidz'));
    await kembali(t);
    await tunggu(t, find.byKey(const Key('tab-Akun')));
    await keluar(t);

    await isi(t, '2600001', 'ibrahim040911');
    await tunggu(t, find.byKey(const Key('nama')));
    expect(find.text('Izin'), findsOneWidget);
    await gambar(t, '3-beranda-wali');
    await keluar(t);
  });
}
