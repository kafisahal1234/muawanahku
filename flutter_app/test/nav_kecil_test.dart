import 'package:flutter/material.dart' hide Scaffold;
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/bawah_hp.dart';
import 'package:muawanahqu/kajian.dart';
import 'package:muawanahqu/nav_kecil.dart';

void main() {
  testWidgets('navigasi mengecil selama digulir jari dan kembali saat berhenti', (t) async {
    final gulir = ScrollController();
    addTearDown(gulir.dispose);
    await t.pumpWidget(MaterialApp(
      home: Scaffold(
        body: ListView(controller: gulir, children: [for (var i = 0; i < 60; i++) SizedBox(height: 60, child: Text('$i'))]),
        bottomNavigationBar: const NavKecil(child: SizedBox(key: Key('nav'), height: 60)),
      ),
    ));
    gulir.jumpTo(200); // digulir aplikasi sendiri, bukan jari
    await t.pump();
    expect(NavKecil.kecil.value, isFalse);
    final g = await t.startGesture(const Offset(200, 300));
    for (var i = 0; i < 4; i++) {
      await g.moveBy(const Offset(0, -20));
      await t.pump(const Duration(milliseconds: 16));
    }
    expect(NavKecil.kecil.value, isTrue);
    await t.pump(NavKecil.jeda + const Duration(milliseconds: 50)); // jari diam
    expect(NavKecil.kecil.value, isFalse);
    await g.up();
    await t.pumpAndSettle();
    expect(NavKecil.kecil.value, isFalse);

    // gulir pendek berturut-turut: mengecil sekali, kembali sekali, tidak berkedip
    var ganti = 0;
    void hitung() => ganti++;
    NavKecil.kecil.addListener(hitung);
    for (var i = 0; i < 5; i++) {
      final g = await t.startGesture(const Offset(200, 300));
      for (var j = 0; j < 4; j++) {
        await g.moveBy(const Offset(0, -20));
        await t.pump(const Duration(milliseconds: 16));
      }
      await t.pump(const Duration(milliseconds: 120));
      await g.up();
      await t.pump(const Duration(milliseconds: 450)); // jeda antara dua usapan
      expect(NavKecil.kecil.value, isTrue, reason: 'usapan ke-${i + 1}');
    }
    await t.pump(const Duration(seconds: 2));
    await t.pumpAndSettle();
    expect((NavKecil.kecil.value, ganti), (false, 2));
    NavKecil.kecil.removeListener(hitung);
  });

  test('panjang video, siaran langsung, dan kunci channel', () {
    final v = Video({'i': 'abcdefghijk', 'j': 'Contoh', 's': 'gontor2', 'k': 'fiqih', 't': 0, 'd': 3661});
    expect((v.detik, v.langsung, v.kunciChannel), (3661, false, 'gontor'));
    expect((jamVideo(754), jamVideo(3661), jamVideo(59)), ('12:34', '1:01:01', '0:59'));
    expect((panjangVideo(20), panjangVideo(754), panjangVideo(3900), panjangVideo(3600)), ('1 menit', '13 menit', '1 jam 5 menit', '1 jam'));
    expect(Video(const {'i': 'x', 's': 'admin', 'sn': 'Contoh', 'l': 1}).kunciChannel, 'sn:Contoh');
    expect((channelOrang('Ustadz Adi Hidayat'), channelOrang('Buya Yahya · Al-Bahjah TV'), channelOrang('NU Online'), channelOrang('Ariana')), (true, true, false, false));
  });
}
