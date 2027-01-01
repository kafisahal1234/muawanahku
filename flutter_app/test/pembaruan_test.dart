// Kabar "Versi baru siap" (lib/pembaruan.dart): sekali tiap versi, diam tanpa internet, dan memberi tahu sesudah diperbarui.
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/material.dart';
import 'package:muawanahqu/pembaruan.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show tampil;

void main() {
  tearDown(() {
    Pembaruan.uji = null;
    Pembaruan.siap.value = false;
  });

  testWidgets('sekali tiap versi, tombolnya membuka tempat memperbarui', (t) async {
    SharedPreferences.setMockInitialValues({});
    await Hp.tulis('mq:versi-terpasang', null);
    await Hp.tulis('mq:versi-tawar', null);
    var terbaru = 0, buka = 0;
    late BuildContext c;
    await tampil(t, Scaffold(body: Builder(builder: (x) { c = x; return const SizedBox(); })));
    Future<void> jalan(int ini, Future<int?> Function() f) async {
      Pembaruan.uji = (ini: ini, terbaru: f, buka: () async => buka++);
      await Pembaruan.kabari(c);
      await t.pumpAndSettle();
    }

    await jalan(0, () async => 9); // dibangun di komputer
    expect(find.byType(SnackBar), findsNothing);
    await jalan(5, () async => throw Exception('tanpa internet'));
    await jalan(5, () async => 5);
    await jalan(5, () async => null);
    expect(find.byType(SnackBar), findsNothing);
    terbaru = 6;
    await jalan(5, () async => terbaru);
    expect(find.text('Versi baru siap'), findsOneWidget);
    await t.tap(find.text('Perbarui'));
    await t.pumpAndSettle();
    expect(buka, 1);
    await jalan(5, () async => terbaru); // sudah pernah ditawarkan
    expect(find.text('Versi baru siap'), findsNothing);
    terbaru = 7;
    await jalan(5, () async => terbaru);
    expect(find.text('Versi baru siap'), findsOneWidget);
    await t.pumpAndSettle(const Duration(seconds: 16)); // hilang sendiri
    expect(find.text('Versi baru siap'), findsNothing);
    await jalan(7, () async => 7);
    expect(find.textContaining('Aplikasi diperbarui ke'), findsOneWidget);
    await jalan(7, () async => 7);
  });

  testWidgets('baris Pembaruan aplikasi: periksa, lalu perbarui', (t) async {
    var buka = 0;
    Future<int?> Function() f = () async => throw Exception('tanpa internet');
    Pembaruan.uji = (ini: 5, terbaru: () => f(), buka: () async => buka++);
    await tampil(t, Scaffold(body: BarisPembaruan(bangun: (ket, ketuk) => TextButton(onPressed: ketuk, child: Text(ket)))));
    Future<void> ketuk() async {
      await t.tap(find.byType(TextButton));
      await t.pumpAndSettle();
    }

    expect(BarisPembaruan.ada, true);
    expect(find.text('Ketuk untuk memeriksa'), findsOneWidget);
    await ketuk();
    expect(find.text('Belum bisa memeriksa, periksa internet'), findsOneWidget);
    f = () async => 5;
    await ketuk();
    expect(find.text('Sudah versi terbaru'), findsOneWidget);
    f = () async => 6;
    await ketuk();
    expect(find.text('Versi baru siap, ketuk untuk memperbarui'), findsOneWidget);
    expect(buka, 0);
    await ketuk();
    expect(buka, 1);
  });
}
