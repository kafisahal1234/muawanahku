// Petualangan, Cerita, Pilah, Simulasi, Praktik, Jalan hari ini, Tangga Juara, dan tantangan 7 hari: semuanya dimainkan sampai selesai.
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/adegan.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:muawanahqu/layar_kuis.dart';
import 'package:muawanahqu/layar_petualang.dart';
import 'package:muawanahqu/layar_praktik.dart';
import 'package:muawanahqu/petualang.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await IsiKuis.muat();
    await Petualang.muat();
    Data.aktif = null;
    Toko.i.isiUji({});
    L.tglUji = '2027-01-11';
    await MainKuis.ulang();
    MainKuis.aturMode('anak');
  });

  Future<void> ketuk(WidgetTester t, Finder f) async {
    await t.ensureVisible(f);
    await t.pump(const Duration(milliseconds: 50));
    await t.tap(f, warnIfMissed: false);
    await jalan(t);
  }

  Finder k(String s) => find.byKey(Key(s));

  Future<void> langkah(WidgetTester t, Map x) async {
    switch ('${x['k']}') {
      case 'adegan':
        if (find.text('Lewati').evaluate().isNotEmpty) await ketuk(t, k('adegan-lewati'));
        if (x['o'] != null) await ketuk(t, k('opsi-benar'));
      case 'buka':
        for (var i = 0; i < (x['i'] as List).length; i++) {
          await ketuk(t, k('buka-$i'));
        }
      case 'pilih':
        await ketuk(t, k('opsi-benar'));
      case 'urut':
        for (var i = 0; i < (x['o'] as List).length; i++) {
          await ketuk(t, k('urut-$i'));
        }
      case 'pilah':
        for (final y in (x['i'] as List).cast<List>()) {
          await ketuk(t, k('keranjang-${y[1]}'));
        }
      case 'peraga':
        await t.pump(const Duration(seconds: 12));
        await ketuk(t, k('opsi-benar'));
      case 'wudhu':
        for (final (id, _, _) in urutWudhu) {
          for (var i = 0; i < 3; i++) {
            await ketuk(t, k('wudhu-${id}0'));
          }
        }
      case 'sujud':
        for (final id in titikSujud.keys) {
          await ketuk(t, k('sujud-$id'));
        }
      case 'matahari':
        for (final v in const [500.0, 700.0, 840.0, 950.0, 40.0]) {
          t.widget<Slider>(k('matahari')).onChanged!(v);
          await t.pump();
          await ketuk(t, k('matahari-jawab'));
        }
      case 'tulis':
        await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 700)));
        await jalan(t);
        final r = t.getRect(k('tulis-papan')), g = await t.startGesture(r.topLeft + const Offset(4, 4));
        for (var y = 10.0; y < r.height; y += 24) {
          await g.moveTo(r.topLeft + Offset(4, y));
          await g.moveTo(r.topLeft + Offset(r.width - 4, y));
          await g.moveTo(r.topLeft + Offset(r.width - 4, y + 12));
          await g.moveTo(r.topLeft + Offset(4, y + 12));
        }
        await g.up();
        await jalan(t);
    }
  }

  Future<void> mainkan(WidgetTester t, Lakon m) async {
    await tampil(t, LayarLangkah(key: ValueKey('${m.j}${m.id}'), j: m.j, id: m.id, acak: false));
    for (final (i, x) in m.l.indexed) {
      expect(t.takeException(), isNull, reason: '${m.id} langkah $i ${x['k']}');
      await langkah(t, x);
      expect(t.takeException(), isNull, reason: '${m.id} langkah $i ${x['k']} dijawab');
      expect(k('kuis-lanjut'), findsOneWidget, reason: '${m.id} langkah $i ${x['k']}');
      await ketuk(t, k('kuis-lanjut'));
    }
    expect(k('langkah-hasil'), findsOneWidget, reason: m.id);
    expect(t.takeException(), isNull, reason: '${m.id} hasil');
    expect(m.bintang, 3, reason: m.id);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  }

  test('isi sama dengan web dan tangga lengkap', () {
    expect((Petualang.peta.length, Petualang.cerita.length, Petualang.pilah.length, Petualang.simulasi.length), (14, 11, 8, 3));
    expect((Petualang.tangga.length, Petualang.babak.length, Petualang.praktik.length), (30, 5, 4));
    expect(Petualang.tangga.every((x) => x.nama.isNotEmpty), isTrue);
    for (final m in [...Petualang.peta, ...Petualang.cerita, ...Petualang.pilah, ...Petualang.simulasi]) {
      expect(m.l, isNotEmpty, reason: m.id);
      for (final x in m.l) {
        expect(const {'ajar', 'adegan', 'buka', 'pilih', 'urut', 'pilah', 'peraga', 'wudhu', 'sujud', 'matahari', 'tulis', 'tiru', 'tindak'}, contains(x['k']), reason: m.id);
      }
    }
  });

  for (final j in const ['peta1', 'peta2', 'cerita', 'pilah', 'sim']) {
    testWidgets('semua $j dimainkan sampai tiga bintang', (t) async {
      final l = switch (j) { 'peta1' => Petualang.peta.take(7), 'peta2' => Petualang.peta.skip(7), _ => Petualang.daftar(j) };
      for (final m in l) {
        await mainkan(t, m);
      }
    });
  }

  testWidgets('jawaban keliru dijelaskan, boleh diulang, dan mengurangi bintang', (t) async {
    final m = Petualang.pilah.first, x = (m.l.first['i'] as List).cast<List>();
    await tampil(t, LayarLangkah(j: 'pilah', id: m.id, acak: false));
    await ketuk(t, k('keranjang-${1 - (x.first[1] as num).toInt()}'));
    expect(k('langkah-akibat'), findsOneWidget);
    // seret ke keranjang yang benar
    await t.drag(k('pilah-kartu'), Offset(x.first[1] == 1 ? 130 : -130, 0));
    await jalan(t);
    expect(find.text('Kartu 2 dari ${x.length}'), findsOneWidget);
    for (final y in x.skip(1)) {
      await ketuk(t, k('keranjang-${y[1]}'));
    }
    await ketuk(t, k('kuis-lanjut'));
    expect(m.bintang, 2);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  for (final huruf in const [1.0, 1.5]) {
    testWidgets('daftar dan Beranda terbuka rapi (huruf $huruf)', (t) async {
      for (final w in const <Widget>[LayarPeta(), LayarCeritaPilihan(), LayarPilahKartu(), LayarSimulasi(), LayarPraktik(), LayarKuis(), LayarJalan()]) {
        await tampil(t, w, huruf: huruf, ukuran: const Size(360, 2400));
        expect(t.takeException(), isNull, reason: '$w');
        await t.pumpWidget(const SizedBox());
      }
      for (final m in Petualang.praktik) {
        await tampil(t, LayarModulPraktik(id: m.id), huruf: huruf, ukuran: const Size(360, 1400));
        for (final x in const ['tonton', 'urut', 'praktik']) {
          await ketuk(t, k('tahap-$x'));
          expect(t.takeException(), isNull, reason: '${m.id} $x');
        }
        await t.pumpWidget(const SizedBox());
      }
      await tampil(t, const LayarKuis(tab: 'tugas'), huruf: huruf, ukuran: const Size(360, 2400));
      for (final x in const ['tangga', 'tujuh', 'hari']) {
        await ketuk(t, k('tugas-$x'));
        expect(t.takeException(), isNull, reason: x);
      }
      await t.pumpWidget(const SizedBox());
      await t.pump(const Duration(seconds: 3));
    });
  }

  testWidgets('semua peraga dan gambar adegan bisa digambar', (t) async {
    for (final m in Petualang.praktik) {
      for (final x in m.l) {
        await t.pumpWidget(MaterialApp(home: Center(child: Peraga(x.g, depan: m.depan, debu: m.debu, label: x.n))));
        await t.pump(const Duration(milliseconds: 400));
        expect(t.takeException(), isNull, reason: '${m.id} ${x.g}');
      }
    }
    expect(find.byType(SvgPicture), findsWidgets);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('praktik: menyusun urutan dan mengerjakan sampai selesai', (t) async {
    final m = Petualang.modulDari('wudhu');
    await tampil(t, const LayarModulPraktik(id: 'wudhu'), ukuran: const Size(360, 1400));
    await ketuk(t, k('tahap-urut'));
    for (var i = 0; i < m.l.length; i++) {
      await ketuk(t, k('susun-$i'));
    }
    expect(Petualang.sudahPraktik('wudhu', 'urut'), isTrue);
    await ketuk(t, k('tahap-praktik'));
    for (var i = 0; i < m.l.length; i++) {
      await ketuk(t, k('praktik-sudah'));
    }
    expect(Petualang.sudahPraktik('wudhu', 'praktik'), isTrue);
    expect(MainKuis.poin, 50);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('jalan hari ini: belajar, cek, main, misi, lalu hadiah sekali', (t) async {
    await tampil(t, const LayarJalan(), ukuran: const Size(360, 2600));
    await ketuk(t, k('jalan-mulai'));
    while (t.widget<IconButton>(k('tonton-maju')).onPressed != null) {
      await ketuk(t, k('tonton-maju'));
    }
    await ketuk(t, k('jalan-paham'));
    expect(Petualang.jalan('belajar'), isTrue);
    await ketuk(t, k('jalan-cek'));
    for (var i = 0; i < 2; i++) {
      await ketuk(t, k('cek-benar'));
      await ketuk(t, k('cek-lanjut'));
    }
    expect(Petualang.jalan('cek'), isTrue);
    MainKuis.catatMisi('g');
    await ketuk(t, k('misi-${Petualang.misiHariIni.first.id}'));
    expect(Petualang.langkahJalan, [true, true, true, true]);
    expect(Petualang.jalan('ok'), isTrue);
    expect(MainKuis.poin, 10 + 10 + 30);
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('tangga terbuka satu per satu dan babak yang tuntas diberi hadiah sekali', (t) async {
    expect(Petualang.tanggaKini!.no, 1);
    expect(Petualang.terbuka(Petualang.tangga[1]), isFalse);
    await tampil(t, const LayarKuis(tab: 'tugas'), ukuran: const Size(360, 1800));
    await ketuk(t, k('tugas-tangga'));
    await ketuk(t, k('anak-2'));
    expect(find.text('Selesaikan dulu anak tangga 1'), findsOneWidget);
    for (final x in Petualang.tangga.take(6)) {
      if (x.j == 'kuis') {
        MainKuis.data['b'] = {...?(MainKuis.data['b'] as Map?), x.id: {'1': 3}};
      } else {
        Petualang.selesai(Petualang.cari(x.j, x.id), 0);
      }
    }
    final p = MainKuis.poin;
    expect(Petualang.klaimBabak(), hasLength(1));
    expect(MainKuis.poin - p, hadiahBabak);
    expect(Petualang.klaimBabak(), isEmpty);
    await jalan(t);
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  test('tantangan 7 hari: hari terlewat tidak menghapus hitungan', () {
    Petualang.mulaiTujuh(Petualang.tantangan.first.id);
    expect(Petualang.sisaTujuh, 1);
    var genap = false;
    for (final h in const [11, 12, 14, 15, 16, 18, 19]) {
      L.tglUji = '2027-01-$h';
      genap = Petualang.tandaiTujuh();
      expect(Petualang.tandaiTujuh(), isFalse);
    }
    expect(genap, isTrue);
    expect(Petualang.tujuhSelesai, [Petualang.tantangan.first.id]);
    expect(MainKuis.poin, 7 * poinTantangan + poinTujuh);
  });
}
