// Beranda tanpa akun: poster, kabar umum, suka, komentar, nama untuk Games, dan pencarian yang tidak membuka data pondok.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/fiqih.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_cari.dart';
import 'package:muawanahqu/layar_tamu.dart';
import 'package:muawanahqu/nav_kecil.dart';
import 'package:muawanahqu/poster_tamu.dart';
import 'package:muawanahqu/tamu.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo;

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await Fiqih.muat();
    KabarTamu.i.tutup();
    Data.aktif = null;
    final w = DateTime.now().millisecondsSinceEpoch;
    Toko.i.isiUji({
      'santriEdit': {'t1': {'id': 't1', 'nama': 'Santri Rahasia', 'nis': '2600001', 'kelas': '7A'}},
      'publik': {
        'slide-tamu': {'id': 'slide-tamu', 'waktu': -1, 'tipe': 'slide', 'l': [{'id': 's1', 'urut': 1, 'tipe': 'polos', 'judul': 'Haflah akbar', 'ts': w}]},
        'peng-1': {
          'id': 'peng-1', 'waktu': w - 60000, 'tipe': 'pengumuman', 'label': 'Pengumuman', 'rubrik': 'Informasi Pondok', 'judul': 'Libur semester', 'isi': 'Libur dimulai hari Sabtu. ' * 6,
          'nSuka': 2, 'nTamu': 1, 'suka': ['Ust. Contoh'], 'pengumuman': true, //
          'komen': [{'id': 'k1', 'n': 'Ayah Contoh', 't': 'Alhamdulillah', 'ts': w - 5000}, {'id': 'k2', 'n': 'Ust. Contoh', 't': 'Aamiin', 'ts': w - 4000, 'b': 'k1'}],
        },
        'khatam-1': {'id': 'khatam-1', 'waktu': w - 90000, 'tipe': 'khatam', 'label': 'Selesai juz', 'rubrik': 'Prestasi Tahfidz', 'judul': 'Fulan menyelesaikan Juz 30', 'isi': 'Alhamdulillah.', 'nama': 'Fulan', 'juz': '30', 'kelas': '7A'},
      },
    });
  });

  test('gelombang PSB menurut tanggal', () {
    expect(Psb.status('2026-12-29'), (kini: 1, teks: 'Gelombang 1 ditutup 2 hari lagi'));
    expect(Psb.status('2026-12-31').teks, 'Gelombang 1 ditutup hari ini');
    expect(Psb.status('2027-01-01').kini, 2);
    expect(Psb.status('2027-05-01'), (kini: 3, teks: 'Gelombang 3 dibuka, kuota terbatas'));
    expect(Psb.ketJadwal(Psb.status('2027-01-01')), 'Sedang dibuka · ditutup 89 hari lagi');
    expect(Psb.ketJadwal(Psb.status('2027-04-01')), 'Sedang dibuka · kuota terbatas');
    expect(Psb.status('2026-09-30').teks, 'Gelombang 1 dibuka 1 hari lagi');
    expect(Psb.tayang('2027-07-01'), isFalse);
    expect(Psb.posterGelombang[Psb.status('2027-01-01').kini]!.length, 4);
    expect(Psb.posterGelombang[Psb.status('2027-04-01').kini], isNull);
    expect(Psb.spanduk.containsKey(Psb.status('2027-03-31').kini), isTrue);
    expect(Psb.spanduk.containsKey(Psb.status('2027-04-01').kini), isFalse);
  });

  test('poster PSB Admin yang baru menggantikan bawaan, yang lama tidak dobel', () {
    List<String> id(List<Dok> l) => [for (final s in daftarPosterTamu(l)) '${s['id']}'];
    if (!Psb.tayang()) return;
    final glb = Psb.spanduk.containsKey(Psb.status().kini), awal = glb ? ['gelombang', 'kenali', 'jadwal'] : ['kenali', 'psb', 'jadwal'];
    expect(id(const []), awal);
    expect(id([{'id': 'a', 'tipe': 'poster', 'judul': 'PSB', 'ts': 1}]), awal);
    expect(id([{'id': 'a', 'tipe': 'poster', 'judul': 'PSB', 'ts': Psb.dibuat + 1}, {'id': 'b', 'tipe': 'polos', 'judul': 'Haflah'}]), [if (glb) 'gelombang', 'kenali', 'a', 'jadwal', 'b']);
    expect(id([{'id': 'c', 'tipe': 'polos', 'judul': 'Lama', 'akhir': '2020-01-01'}]), awal);
  });

  // bingkai pertama hanya memulai gerakan, jadi lembar baru selesai terbuka pada bingkai berikutnya
  Future<void> tunggu(WidgetTester t) async {
    for (var i = 0; i < 4; i++) {
      await t.pump(const Duration(milliseconds: 300));
    }
  }

  Future<void> tampil(WidgetTester t, double huruf, {VoidCallback? masuk}) async {
    t.view
      ..physicalSize = const Size(360, 5200)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(
      theme: temaAplikasi(),
      builder: (_, w) => MediaQuery(data: MediaQueryData(size: const Size(360, 5200), textScaler: TextScaler.linear(huruf), disableAnimations: true), child: w!),
      home: LayarUtamaTamu(masuk: masuk ?? () {}),
    ));
    for (var i = 0; i < 6; i++) {
      await t.pump(const Duration(milliseconds: 300));
    }
  }

  testWidgets('kelima tab terbuka rapi, juga dengan huruf besar', (t) async {
    for (final h in const [1.4, 1.0]) {
      await t.pumpWidget(const SizedBox());
      KabarTamu.i.tutup();
      await tampil(t, h);
      expect(t.takeException(), isNull, reason: 'Beranda $h');
      expect(find.byKey(const Key('nama-pondok')), findsOneWidget);
      expect(find.text('Libur semester'), findsWidgets);
      for (final (tab, isi) in const [('Kabar', 'Kabar Pondok'), ('Pondok', 'Masuk Wali / Ustadz'), ('Pengaturan', 'Kebijakan Privasi')]) {
        await t.tap(find.byKey(Key('tab-$tab')));
        await t.pump(const Duration(milliseconds: 400));
        await t.pump(const Duration(milliseconds: 400));
        expect(t.takeException(), isNull, reason: '$tab $h');
        expect(find.text(isi), findsWidgets, reason: tab);
      }
    }
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('tab bawah tamu mengecil selama digulir dan kembali saat berhenti', (t) async {
    t.view
      ..physicalSize = const Size(360, 780)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: LayarUtamaTamu(masuk: () {})));
    await t.pump(const Duration(seconds: 1));
    double skala() => t.widget<AnimatedScale>(find.descendant(of: find.byType(NavKecil), matching: find.byType(AnimatedScale)).first).scale;
    expect(skala(), 1);
    final g = await t.startGesture(const Offset(200, 400));
    for (var i = 0; i < 4; i++) {
      await g.moveBy(const Offset(0, -20));
      await t.pump(const Duration(milliseconds: 16));
    }
    expect(skala(), .82);
    await g.up();
    await t.pump(const Duration(seconds: 1));
    await t.pump(const Duration(seconds: 1));
    expect(skala(), 1);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('suka satu per HP, komentar hanya dibaca, masuk dari tab Pondok', (t) async {
    var masuk = 0;
    await tampil(t, 1, masuk: () => masuk++);
    await t.tap(find.byKey(const Key('tab-Kabar')));
    await t.pump(const Duration(milliseconds: 500));
    Finder dalam(String k, String teks) => find.descendant(of: find.byKey(Key(k)), matching: find.text(teks));
    expect(dalam('suka-peng-1', '3'), findsOneWidget);
    await t.tap(find.byKey(const Key('suka-peng-1')));
    await t.pump(const Duration(milliseconds: 500));
    expect(KabarTamu.i.suka('peng-1'), isTrue);
    await t.tap(find.byKey(const Key('komen-peng-1')));
    await tunggu(t);
    expect(find.text('Alhamdulillah'), findsOneWidget);
    expect(find.text('Aamiin'), findsOneWidget);
    await t.tap(find.byKey(const Key('komen-masuk')));
    await tunggu(t);
    await t.tap(find.byKey(const Key('ajak-masuk')));
    await tunggu(t);
    expect(masuk, 1);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('Games menanyakan nama sekali', (t) async {
    await tampil(t, 1);
    await t.tap(find.bySemanticsLabel('Games Islami').first);
    await tunggu(t);
    expect(find.text('Kenalan dulu'), findsOneWidget);
    await t.tap(find.byKey(const Key('nama-tamu-simpan')));
    await t.pump(const Duration(milliseconds: 400));
    expect(find.textContaining('minimal dua huruf'), findsOneWidget);
    await t.enterText(find.byKey(const Key('nama-tamu')), 'Budi  Santoso');
    await t.tap(find.byKey(const Key('nama-tamu-simpan')));
    await tunggu(t);
    expect(NamaTamu.nama, 'Budi Santoso');
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  test('pencarian tamu tidak memuat santri, akun, atau menu pondok', () {
    expect(cariSemua('santri rahasia', (_) {}), isEmpty);
    final menu = [for (final k in cariSemua('kata sandi keamanan data master', (_) {})) for (final x in k.isi) x.judul];
    expect(menu, isEmpty);
    expect([for (final k in cariSemua('games', (_) {})) for (final x in k.isi) x.judul], contains('Games Islami'));
  });
}
