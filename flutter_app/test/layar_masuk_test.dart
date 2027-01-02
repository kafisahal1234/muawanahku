// Layar masuk: santri, akun terakhir, batas lima kali salah, lupa kata sandi, dan tetap rapi saat papan ketik terbuka.
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_masuk.dart';
import 'package:muawanahqu/logika.dart' show sidik;
import 'package:muawanahqu/lupa_sandi.dart';
import 'package:muawanahqu/santri_masuk.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    await Hp.tulis('mk_akun_terakhir', null);
    BatasCoba.ulang();
  });

  final sibuk = ValueNotifier(false), galat = ValueNotifier('');
  Future<void> tampil(WidgetTester t, {double huruf = 1, double tinggi = 780, double papan = 0, bool diam = true, VoidCallback? kembali, void Function(String, String)? masuk}) async {
    t.view
      ..physicalSize = Size(360, tinggi)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(
      theme: temaAplikasi(),
      builder: (_, w) => MediaQuery(data: MediaQueryData(size: Size(360, tinggi), viewInsets: EdgeInsets.only(bottom: papan), padding: const EdgeInsets.only(top: 40), textScaler: TextScaler.linear(huruf), disableAnimations: diam), child: w!),
      home: ListenableBuilder(
        listenable: Listenable.merge([sibuk, galat]),
        builder: (_, __) => LayarMasuk(sibuk: sibuk.value, galat: galat.value, kembali: kembali ?? () {}, masuk: (u, s) async => masuk?.call(u, s)),
      ),
    ));
    await t.pump(const Duration(milliseconds: 300));
  }

  testWidgets('rapi di layar kecil, huruf besar, dan saat papan ketik terbuka', (t) async {
    for (final (h, tinggi, papan) in const [(1.0, 780.0, 0.0), (1.4, 640.0, 0.0), (1.0, 640.0, 280.0), (1.4, 780.0, 300.0)]) {
      await tampil(t, huruf: h, tinggi: tinggi, papan: papan);
      expect(t.takeException(), isNull, reason: '$h $tinggi $papan');
      expect(find.byKey(const Key('username')), findsOneWidget);
      await t.pumpWidget(const SizedBox());
    }
  });

  testWidgets('santri berganti gerak sendiri lalu ikut ketikan', (t) async {
    await tampil(t, diam: false);
    for (var i = 0; i < 160; i++) {
      await t.pump(const Duration(milliseconds: 250));
      if (i % 20 == 0) expect(t.takeException(), isNull, reason: 'langkah $i');
    }
    String gerak() => t.widget<SantriMasuk>(find.byType(SantriMasuk)).gerak;
    await t.enterText(find.byKey(const Key('username')), 'contoh');
    await t.pump(const Duration(milliseconds: 300));
    expect(gerak(), 'baca');
    await t.enterText(find.byKey(const Key('sandi')), 'rahasia');
    await t.pump(const Duration(milliseconds: 300));
    expect(gerak(), 'tutup');
    await t.tap(find.byTooltip('Lihat kata sandi'));
    await t.pump(const Duration(milliseconds: 300));
    expect(gerak(), 'intip');
    await t.pump(const Duration(seconds: 1));
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('lima kali salah mengunci 60 detik', (t) async {
    var n = 0;
    await tampil(t, masuk: (_, __) => n++);
    await t.enterText(find.byKey(const Key('username')), 'contoh');
    await t.enterText(find.byKey(const Key('sandi')), 'x');
    for (var i = 0; i < 5; i++) {
      await t.tap(find.byKey(const Key('masuk')));
      sibuk.value = true;
      galat.value = '';
      await t.pump();
      galat.value = 'Username atau kata sandi salah.';
      sibuk.value = false;
      await t.pump(const Duration(milliseconds: 300));
      expect(find.text(i < 4 ? 'Username atau kata sandi salah.' : '5 kali salah. Demi keamanan, coba lagi 60 detik lagi.'), findsOneWidget, reason: '$i');
    }
    await t.tap(find.byKey(const Key('masuk')));
    await t.pump(const Duration(milliseconds: 300));
    expect(n, 5);
    expect(find.textContaining('Terlalu banyak percobaan'), findsOneWidget);
    galat.value = '';
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('akun terakhir tampil tersamar dan bisa diganti', (t) async {
    await Hp.tulis('mk_akun_terakhir', {'u': 'contohsatu', 'nama': 'Ust. Contoh Satu'});
    (String, String)? kirim;
    await tampil(t, masuk: (u, s) => kirim = (u, s));
    expect(find.text('Ust. Contoh Satu'), findsOneWidget);
    expect(find.text('con••••'), findsOneWidget);
    expect(find.text('contohsatu'), findsNothing);
    await t.enterText(find.byKey(const Key('sandi')), 'x1');
    await t.tap(find.byKey(const Key('masuk')));
    expect(kirim, ('contohsatu', 'x1'));
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(find.byKey(const Key('ganti-akun')));
    await t.pump(const Duration(milliseconds: 300));
    expect(find.byKey(const Key('username')), findsOneWidget);
    expect(AkunTerakhir.baca, isNull);
    await t.tap(find.byKey(const Key('lupa-sandi')));
    for (var i = 0; i < 4; i++) {
      await t.pump(const Duration(milliseconds: 300));
    }
    expect(find.byKey(const Key('lupa-email')), findsOneWidget);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('lupa kata sandi: isi email, lalu sandi baru menjadi sandi masuk', (t) async {
    final minta = <Map<String, dynamic>>[];
    SandiEmail.serverUji = (d) async {
      minta.add(d);
      return d['aksi'] == 'cari' ? {'ok': true, 'akun': [{'u': 'contohsatu', 'nama': 'Ust. Contoh Satu', 'min': 8}]} : {'ok': true};
    };
    SandiEmail.buktiUji = (e, s) async => s == 'sandiBaru2027' || s == 'pendek1' ? 'token' : throw FirebaseAuthException(code: 'invalid-credential');
    addTearDown(() => SandiEmail.serverUji = SandiEmail.buktiUji = null);
    await SandiEmail.lupakan();
    (String, String)? kirim;
    await tampil(t, masuk: (u, s) => kirim = (u, s));
    Future<void> ketuk(String k) async {
      await t.ensureVisible(find.byKey(Key(k)));
      await t.tap(find.byKey(Key(k)));
      for (var i = 0; i < 5; i++) {
        await t.pump(const Duration(milliseconds: 300));
      }
    }

    await ketuk('lupa-sandi');
    await t.enterText(find.byKey(const Key('lupa-email')), 'bukan email');
    await ketuk('lupa-kirim');
    expect(find.text('Format email tidak benar.'), findsOneWidget);
    await t.enterText(find.byKey(const Key('lupa-email')), ' Contoh@Gmail.com ');
    await ketuk('lupa-kirim');
    expect(minta.single['email'], 'contoh@gmail.com');
    expect(find.textContaining('Kirim lagi ('), findsOneWidget);
    final kotak = find.descendant(of: find.byKey(const Key('lupa-sandi-baru')), matching: find.byType(EditableText));
    for (final (s, p) in const [('salah123456', 'belum cocok'), ('pendek1', 'minimal 8 karakter')]) {
      await t.enterText(kotak, s);
      await ketuk('lupa-masuk');
      expect(find.textContaining(p), findsWidgets);
      expect(minta.where((x) => x['aksi'] == 'ganti'), isEmpty);
    }
    await t.enterText(kotak, 'sandiBaru2027');
    await ketuk('lupa-masuk');
    final g = minta.last;
    expect((g['aksi'], g['u'], g['h']), ('ganti', 'contohsatu', sidik('contohsatu:sandiBaru2027')));
    expect(g.values, isNot(contains('sandiBaru2027')));
    expect(kirim, ('contohsatu', 'sandiBaru2027'));
    expect(SandiEmail.menunggu, isNull);
    await t.pumpWidget(const SizedBox());
  });

  test('samaran akun', () {
    expect(AkunTerakhir.samar('2600029'), '••••029');
    expect(AkunTerakhir.samar('ab'), 'a••••');
  });
}
