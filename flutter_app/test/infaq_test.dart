// Infaq: halaman pembuka, Kabar Terbaru, catatan pemakaian oleh Admin, dan draf pembayaran (test/infaq.mjs di web).
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/infaq.dart';
import 'package:muawanahqu/infaq_kabar.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  int ms(String t) => DateTime.parse('${t}T05:00:00Z').millisecondsSinceEpoch;
  void masuk(bool admin) => Data.aktif = Pengguna(id: admin ? 'a1' : 'g1', wali: false, nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: [if (admin) 'admin' else 'guru_mapel'], ajar: const []);

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    await Hp.tulis('mq:infaq-draf', null);
    await Hp.tulis('mq:infaq-kali', null);
    L.tglUji = '2026-12-29';
    Toko.i.isiUji({
      'staffEdit': {'a1': {'id': 'a1', 'nama': 'Admin Contoh', 'peran': ['admin']}, 'g1': {'id': 'g1', 'nama': 'Guru Contoh', 'peran': ['guru_mapel']}},
      'infaqTampil': {
        '1': {'nama': 'Hamba Allah', 'jml': 50000, 'ts': ms('2026-12-20')},
        '2': {'nama': 'Budi Contoh', 'jml': 25000, 'ts': ms('2026-12-21')},
        '3': {'nama': 'Siti Contoh', 'jml': 100000, 'ts': ms('2026-11-02')},
        '4': {'nama': 'Lama Sekali', 'jml': 99000, 'ts': ms('2025-10-02')},
      },
      'infaqPakai': {'p1': {'id': 'p1', 'judul': 'Server Desember', 'ket': 'Sewa sebulan', 'tgl': '2026-12-05', 'butir': [{'n': 'Server', 'jml': 40000}, {'n': 'Nama situs', 'jml': 15000}], 'ts': 1}},
      'log': <String, Dok>{},
    });
    masuk(true);
  });

  Future<void> layar(WidgetTester t, Widget w) async {
    t.view
      ..physicalSize = const Size(390 * 3, 1500 * 3)
      ..devicePixelRatio = 3;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: w));
    for (var i = 0; i < 6; i++) {
      await t.pump(const Duration(milliseconds: 200));
    }
  }

  test('laporan per bulan, 12 bulan terakhir', () async {
    expect(mulaiLaporan('2026-12-29'), DateTime.parse('2025-12-31T17:00:00Z').millisecondsSinceEpoch);
    expect(infaqPerBulan((await Data.infaqTerbaru(sejak: mulaiLaporan(L.today())))!), [('2026-12', 75000, 2), ('2026-11', 100000, 1)]);
    expect(jumlahButir(catatanPakai().first['butir']), 55000);
    expect(DenganAjakan.kali(), 0);
    for (var i = 0; i < 3; i++) {
      await DenganAjakan.catat();
    }
    expect(DenganAjakan.kali(), 3);
    L.tglUji = '2026-12-30';
    expect(DenganAjakan.kali(), 0);
  });

  testWidgets('halaman pembuka: tujuan, riwayat, lalu isian; draf langsung ke langkah bayar', (t) async {
    await layar(t, const LayarInfaq(wali: false));
    expect(find.text('Infaq Pengembangan MuawanahQu'), findsOneWidget);
    expect(find.textContaining('Berinfaq sebesar Rp25.000'), findsOneWidget);
    await t.tap(find.byKey(const Key('infaq-sekarang')));
    await t.pumpAndSettle();
    expect(find.byKey(const Key('infaq-nominal')), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await DrafInfaq.simpan({'nominal': '50000', 'nama': 'Budi', 'hp': '', 'email': '', 'sembunyi': false});
    await layar(t, const LayarInfaq(wali: false));
    expect(find.byKey(const Key('infaq-simpan-gambar')), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 1));
  });

  testWidgets('kabar terbaru dan pemakaian dana', (t) async {
    await layar(t, const LayarInfaqKabar());
    expect(find.text('Laporan Infaq Desember 2026'), findsOneWidget);
    expect(find.text('Rp75.000'), findsOneWidget);
    await t.tap(find.text('Pemakaian Dana'));
    await t.pumpAndSettle();
    expect(find.text('Server Desember'), findsOneWidget);
    expect(find.text('Rp55.000'), findsOneWidget);
  });

  testWidgets('Admin mencatat pemakaian; selain Admin tidak bisa', (t) async {
    await layar(t, const LayarInfaqPakai());
    await t.tap(find.byKey(const Key('pakai-tambah')));
    await t.pumpAndSettle();
    await t.enterText(find.byKey(const Key('pakai-judul')), 'Perbaikan Januari');
    await t.enterText(find.byKey(const Key('pakai-n-0')), 'Server');
    await t.enterText(find.byKey(const Key('pakai-jml-0')), '30000');
    await t.pump();
    await t.ensureVisible(find.byKey(const Key('pakai-simpan')));
    await t.tap(find.byKey(const Key('pakai-simpan')));
    await t.pump(const Duration(seconds: 1));
    await t.pump(const Duration(seconds: 6));
    await t.pumpAndSettle();
    final x = L.all('infaqPakai').firstWhere((d) => d['judul'] == 'Perbaikan Januari');
    expect(x['butir'], [{'n': 'Server', 'jml': 30000}]);
    expect(x.keys.toSet().difference({'id'}), {'judul', 'ket', 'tgl', 'butir', 'ts'});
    masuk(false);
    await t.pumpWidget(const SizedBox());
    await layar(t, const LayarInfaqPakai());
    expect(find.byKey(const Key('pakai-tambah')), findsNothing);
    expect(find.text('Halaman ini hanya untuk Akun Server.'), findsOneWidget);
  });
}
