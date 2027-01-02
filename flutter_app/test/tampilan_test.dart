// HP kecil (320) dengan huruf sangat besar: bagian Beranda dan lembar absen tidak boleh meluber.
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/absen.dart';
import 'package:muawanahqu/beranda.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/isi_beranda.dart';
import 'package:muawanahqu/lembar_absen.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/tema.dart';
import 'package:muawanahqu/teks_utuh.dart';

final _tugas = [
  Tugas('Absen halaqah Shubuh', '9 santri', '05.15', tujuan: 'absen:Shubuh'),
  Tugas('Absen halaqah Dhuha', '9 santri', '08.45', tujuan: 'absen:Dhuha'),
  Tugas('Setoran ziyadah', '0 dari 9 santri sudah setor', '08.45', tujuan: 'ziyadah'),
  Tugas('Ceklis musyrif', 'Asrama Contoh Yang Namanya Panjang Sekali', '21.00', tujuan: 'Ceklis musyrif'),
  Tugas('Cek kesehatan Januari 2027', '0 dari 56 santri sudah dicek', '97.00', info: true, tujuan: 'Cek Kesehatan'),
];

void main() {
  Future<void> pasang(WidgetTester t, double lebar, double huruf, Widget isi) async {
    t.view.physicalSize = Size(lebar, 700);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(
      theme: temaAplikasi(),
      home: MediaQuery(
        data: MediaQueryData(size: Size(lebar, 700), textScaler: TextScaler.linear(huruf)),
        child: Scaffold(body: isi),
      ),
    ));
    await t.pump(const Duration(seconds: 1));
  }

  final kini = DateTime.utc(2027, 1, 11, 5, 30);

  for (final (lebar, huruf) in const [(320.0, 1.0), (320.0, 2.0), (430.0, 1.3)]) {
    testWidgets('Beranda muat di $lebar dengan huruf $huruf', (t) async {
      await pasang(
        t,
        lebar,
        huruf,
        ListView(children: [
          BagianMenu(tampil: const [Menu('Kesantrian', 'shield', 'coral'), Menu('Asrama Saya', 'home', 'coral')], angka: (_) => 30, ketuk: (_) {}, atur: () {}),
          BagianTugas(tugas: _tugas, kini: kini, semua: true, lihat: () {}, ketuk: (_) {}, keadaan: () {}),
          KartuLaporan(laporan: [Laporan('pekanan', 'Pekan 4 Jan – 10 Jan', '2027-01-09'), Laporan('bulanan', 'Desember 2026', '2026-12-29')], buka: () {}),
          TabBawah(tab: const ['Beranda', 'Cari', 'Kabar', 'Riwayat', 'Akun'], aktif: 'Beranda', pilih: (_) {}),
        ]),
      );
      expect(t.takeException(), isNull);
    });

    testWidgets('Lembar absen muat di $lebar dengan huruf $huruf', (t) async {
      final h = Halaqah(
          id: 'h', nama: 'Halaqah', idGuru: 'g', tanggal: kini, sesi: const ['Shubuh'], alasanLibur: '', surat: SuratIzin({'z': {'santri': 'b', 'status': 'aktif', 'keluar': '2026-12-20T08:00:00+07:00'}}),
          santri: [const Santri('a', 'Muhammad Abdurrahman Contoh Panjang', '8'), const Santri('b', 'Fulan Dua', '8')]);
      await pasang(t, lebar, huruf, Align(alignment: Alignment.bottomCenter, child: LembarAbsen(h: h, sesi: 'Shubuh')));
      expect(t.takeException(), isNull);
      expect(find.textContaining('1 hadir, 1 izin'), findsOneWidget);
    });
  }

  testWidgets('tugas: hanya yang belum selesai, ditekan membuka tugasnya', (t) async {
    final l = [Tugas('Absen halaqah Shubuh', '', '05.15', ok: true, tujuan: 'a'), Tugas('Absen halaqah Dhuha', '', '08.45', tujuan: 'b'), Tugas('Cek kesehatan', '0 dari 10', '97.00', info: true, tujuan: 'c')];
    String? buka;
    await pasang(t, 360, 1, BagianTugas(tugas: tugasSisa(l), kini: kini, semua: false, lihat: () {}, ketuk: (x) => buka = x.tujuan));
    expect(find.text('Absen halaqah Shubuh'), findsNothing);
    expect(find.text('Cek kesehatan'), findsOneWidget);
    expect(find.text('1 belum selesai'), findsOneWidget);
    await t.tap(find.text('Absen halaqah Dhuha'));
    expect(buka, 'b');
    expect(tugasSisa([l.first]), isEmpty);
  });

  for (final huruf in const [1.0, 1.3]) {
    testWidgets('bayangan tugas setinggi tugasnya, huruf $huruf', (t) async {
      final l = [for (final (i, j) in const ['05.15', '08.45', '13.00', '21.00'].indexed) Tugas('Tugas $i', 'Keterangan', j, tujuan: '$i')];
      final a = GlobalKey(), b = GlobalKey();
      await pasang(t, 700, huruf, SingleChildScrollView(child: Column(children: [KeyedSubtree(key: a, child: const BayanganTugas(banyak: 4)), KeyedSubtree(key: b, child: BagianTugas(tugas: l, kini: kini, semua: false, lihat: () {}, ketuk: (_) {}))])));
      expect(a.currentContext!.size!.height, closeTo(b.currentContext!.size!.height, 10));
    });
  }

  testWidgets('kata panjang mengecil, tidak terpotong di tengah', (t) async {
    await pasang(t, 320, 1.3, Row(children: const [SizedBox(width: 120, child: TeksUtuh('Pengajuan Wali', gaya: TextStyle(fontSize: 13))), Expanded(child: IntrinsicHeight(child: Row(children: [Expanded(child: TeksUtuh('Biasa', gaya: TextStyle(fontSize: 13)))])))]));
    final p = t.renderObject<RenderParagraph>(find.text('Pengajuan Wali'));
    expect(p.size.width, greaterThanOrEqualTo(p.getMinIntrinsicWidth(double.infinity)));
    expect(t.getSize(find.byType(TeksUtuh).first).width, 120);
    expect(t.takeException(), isNull);
  });
}
