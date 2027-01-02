// Al-Qur'an: warna tajwid dan susunan kata sama persis dengan web untuk seluruh mushaf, tiap halaman muat satu layar,
// dan semua layarnya bisa dibuka. Isi dibaca dari folder repo, tanpa internet.
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/cari_teks.dart';
import 'package:muawanahqu/layar_baca_quran.dart';
import 'package:muawanahqu/layar_quran.dart';
import 'package:muawanahqu/layar_suara.dart';
import 'package:muawanahqu/layar_tafsir.dart';
import 'package:muawanahqu/layar_tajwid_panduan.dart';
import 'package:muawanahqu/murottal.dart';
import 'package:muawanahqu/mushaf.dart';
import 'package:muawanahqu/quran.dart';
import 'package:muawanahqu/quran_meta.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<List<int>> dariRepo(String alamat) async => File(alamat.startsWith('hp/') ? '../isi-hp/${alamat.substring(3)}.${alamat.startsWith('hp/buku-') ? 'bin' : 'json.gz'}' : '../aset_$alamat').readAsBytesSync();

Future<void> tampil(WidgetTester t, Widget w, {double huruf = 1, Size ukuran = const Size(360, 780)}) async {
  t.view.physicalSize = ukuran;
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
  await t.pumpWidget(MaterialApp(
    theme: temaAplikasi(),
    builder: (context, anak) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(huruf), disableAnimations: true), child: anak!),
    home: w,
  ));
  await jalan(t);
}

Future<void> jalan(WidgetTester t) async {
  for (var i = 0; i < 8; i++) {
    await t.pump(const Duration(milliseconds: 80));
  }
}

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
  });

  test('warna tajwid dan kelompok kata sama dengan web untuk 6.236 ayat', () async {
    await Quran.muat(terjemah: true);
    var h = 7, warna = 0, kata = 0;
    void tambah(String t) {
      for (var i = 0; i < t.length; i++) {
        h = (h * 31 + t.codeUnitAt(i)) % 1000000007;
      }
    }

    final tiap = <int, int>{};
    for (var s = 1; s <= 114; s++) {
      expect(jumlahAyat(s), daftarSurah[s - 1].ayat);
      for (var a = 1; a <= jumlahAyat(s); a++) {
        kata += Quran.kelompok(s, a).length;
        expect(Quran.tajwid(s, a).map((k) => k.map((x) => x.t).join()).join(' '), Quran.kelompok(s, a).join(' '));
        for (final k in Quran.tajwid(s, a)) {
          for (final x in k) {
            tambah(x.t);
            tambah('|${x.k};');
            if (x.k.isNotEmpty) warna++;
          }
        }
      }
      tiap[s] = h;
    }
    expect((tiap[1], tiap[2], tiap[36]), (331558260, 305230100, 863152808));
    expect((h, warna, kata), (677204296, 54418, 77415));
  });

  test('604 halaman tersusun lengkap dan muat satu layar HP', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    final huruf = File('assets/huruf/lpmq.ttf');
    if (huruf.existsSync()) {
      await (FontLoader('LPMQ')..addFont(Future.value(ByteData.sublistView(huruf.readAsBytesSync())))).load();
    }
    await Quran.muat();
    var ayat = 0;
    final kecil = <String>[];
    for (var p = 1; p <= 604; p++) {
      ayat += Quran.isiHalaman(p).length;
      final u = ukurHalaman(p, 340, 600);
      expect(u.terlebar, lessThanOrEqualTo(340), reason: 'halaman $p melebar');
      expect(u.tinggi * u.baris, lessThanOrEqualTo(601), reason: 'halaman $p terlalu tinggi');
      if (u.huruf < 13.7) kecil.add('$p:${u.huruf.toStringAsFixed(1)}');
    }
    expect(ayat, 6236);
    if (huruf.existsSync()) expect(kecil, isEmpty);
  });

  test('nomor ayat, juz, dan rentang', () {
    expect(totalAyat, 6236);
    expect(ayatNomor(nomorAyat(2, 255)), (2, 255));
    expect(rentangSurah(114), (6231, 6236));
    expect(rentangJuz(30).$2, 6236);
    expect(juzDari(2, 142), 2);
    expect(akhirJuz(1), (2, 141));
    expect(hurufDasar('Fātiḥah'), 'fatihah');
  });

  for (final huruf in [1.0, 1.5]) {
    testWidgets('semua layar Al-Qur\'an terbuka, huruf $huruf', (t) async {
      for (final (nama, w) in <(String, Widget)>[
        ('utama', const LayarQuran()),
        ('atur', const LayarAturQuran()),
        ('simpan', const LayarAyatTersimpan()),
        ('cari ayat', const LayarCariQuran(arab: true)),
        ('halaman 1', const LayarQuranHalaman()),
        ('halaman 2:255', const LayarQuranHalaman(s: 2, a: 255)),
        ('per ayat', const LayarQuranAyat()),
        ('per ayat tengah', const LayarQuranAyat(s: 2, a: 255)),
        ('tafsir', const LayarTafsirAyat(s: 2, a: 3, tab: 'tahlili')),
        ('cari tafsir', const LayarCariTafsir()),
        ('panduan', const LayarPanduanTajwid()),
        ('suara', const LayarSuaraHp()),
      ]) {
        await tampil(t, w, huruf: huruf);
        expect(t.takeException(), isNull, reason: nama);
        await t.pumpWidget(const SizedBox());
      }
    });
  }

  testWidgets('cari surah, buka per halaman, simpan ayat, lalu riwayat tercatat', (t) async {
    await tampil(t, const LayarQuran());
    await t.enterText(find.byKey(const Key('cari-surah')), 'yasin');
    await jalan(t);
    expect(find.byKey(const Key('surah-36')), findsOneWidget);
    await t.tap(find.byKey(const Key('surah-36')));
    await jalan(t);
    await t.tap(find.byKey(const Key('tampil-ayat')));
    await jalan(t);
    await t.tap(find.byKey(const Key('buka-bacaan')));
    await jalan(t);
    expect(find.byType(LayarQuranAyat), findsOneWidget);
    await t.tap(find.byKey(const Key('lain-1')));
    await jalan(t);
    await t.tap(find.byKey(const Key('simpan-ayat')));
    await jalan(t);
    expect(AturQuran.tersimpan, [(36, 1)]);
    expect(AturQuran.akhir, (36, 1));
    await t.tap(find.byKey(const Key('ganti-tampilan')));
    await jalan(t);
    expect(find.byType(HalamanMushaf), findsWidgets);
    expect(t.takeException(), isNull);
  });

  testWidgets('layar penuh menyembunyikan kepala layar, tombol kembali menutupnya dulu', (t) async {
    await tampil(t, const LayarQuranHalaman(s: 2, a: 62));
    expect(find.byType(KepalaBaca), findsOneWidget);
    await t.tap(find.byKey(const Key('layar-penuh-10')));
    await jalan(t);
    expect(find.byType(KepalaBaca), findsNothing);
    expect(find.byKey(const Key('layar-penuh-10')), findsOneWidget);
    await t.binding.handlePopRoute();
    await jalan(t);
    expect(find.byType(KepalaBaca), findsOneWidget);
    expect(t.takeException(), isNull);
  });

  test('nama surah dan awal juz berharakat', () {
    expect(judulArab.length, 114);
    for (final x in daftarSurah) {
      expect(RegExp('[\u064b-\u0653\u0670\u0649]\$').hasMatch(x.harakat), isTrue, reason: x.nama);
    }
  });

  for (final huruf in [1.0, 1.5]) {
    testWidgets('pengaturan murottal: ulang, jeda, pilih ayat, sorotan, huruf $huruf', (t) async {
      await AturQuran.tulis({for (final k in ['murAyat', 'murJeda', 'murLingkup', 'murBagian', 'murDari', 'murSampai']) k: null});
      await tampil(t, const LayarQuranHalaman(s: 108, a: 2), huruf: huruf);
      await t.tap(find.byKey(const Key('atur-murottal')));
      await jalan(t);
      await t.tap(find.text('3x').first);
      await jalan(t);
      await t.ensureVisible(find.text('Pilih ayat'));
      await t.tap(find.text('Pilih ayat'));
      await jalan(t);
      expect((AturQuran.baca('murAyat'), '${AturQuran.baca('murDari')}', '${AturQuran.baca('murSampai')}'), (3, '[108, 2]', '[108, 3]'));
      await t.ensureVisible(find.byKey(const Key('atur-dari')));
      await t.tap(find.byKey(const Key('atur-dari')));
      await jalan(t);
      await t.tap(find.byKey(const Key('pa-1')));
      await jalan(t);
      await t.ensureVisible(find.byKey(const Key('atur-jeda')));
      await t.tap(find.byKey(const Key('atur-jeda')));
      await jalan(t);
      await t.tap(find.byKey(const Key('jeda-ayat')));
      await jalan(t);
      expect(('${AturQuran.baca('murDari')}', AturQuran.baca('murJeda')), ('[108, 1]', 'ayat'));
      expect(t.takeException(), isNull);
      if (const bool.fromEnvironment('GAMBAR')) await expectLater(find.byType(MaterialApp), matchesGoldenFile('/tmp/atur-$huruf.png'));
      await t.ensureVisible(find.byTooltip('Tutup').last);
      await t.tap(find.byTooltip('Tutup').last);
      await jalan(t);
      expect(find.text('Putar ayat 1–3'), findsOneWidget);
      Murottal.kini.value = (s: 108, a: 2, basmalah: false, main: true, muat: false, lokal: false, tutup: false, ke: 2, jeda: false);
      await jalan(t);
      expect(find.text('Ulang 2/3'), findsOneWidget);
      expect(t.takeException(), isNull);
      if (const bool.fromEnvironment('GAMBAR')) await expectLater(find.byType(MaterialApp), matchesGoldenFile('/tmp/sorot-$huruf.png'));
      Murottal.berhenti();
      await jalan(t);
    });
  }

  testWidgets('cari terjemah dan tafsir menemukan ayat', (t) async {
    await tampil(t, const LayarCariQuran(arab: false));
    await t.enterText(find.byKey(const Key('kata-quran')), 'ayat kursi');
    await jalan(t);
    await t.enterText(find.byKey(const Key('kata-quran')), 'orang-orang yang sabar');
    await jalan(t);
    expect(find.byType(HasilAyat), findsWidgets);
    await tampil(t, const LayarCariTafsir());
    await t.enterText(find.byKey(const Key('kata-tafsir')), 'pemilik hari');
    await t.pump(const Duration(seconds: 1));
    await jalan(t);
    expect(find.textContaining('QS. Al-Fatihah: Ayat 4'), findsOneWidget);
  });
}
