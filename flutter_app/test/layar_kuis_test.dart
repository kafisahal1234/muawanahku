// Layar Games Islami: pilih mode, rak tema, main satu level sampai hasil, Kuis bersama, pemain, tantangan, dan gambar pohon.
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/bagian_kuis.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/harian.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kebun.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:muawanahqu/layar_kuis.dart';
import 'package:muawanahqu/suara_kuis.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, tampil;

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await IsiKuis.muat();
    Data.aktif = null;
    Toko.i.isiUji({});
    L.tglUji = '2027-01-11';
    await MainKuis.ulang();
  });

  Future<void> tenang(WidgetTester t) async {
    for (var i = 0; i < 12; i++) {
      await t.pump(const Duration(milliseconds: 250));
    }
  }

  Future<void> ketuk(WidgetTester t, Finder f) async {
    // soal yang panjang (doa): pilihannya di bawah layar, digulir dulu seperti pengguna
    if (f.evaluate().isEmpty) await t.scrollUntilVisible(f, 200, scrollable: find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down).first);
    await t.ensureVisible(f);
    await t.pump(const Duration(milliseconds: 100));
    await t.tap(f);
    await tenang(t);
  }

  Future<void> jawab(WidgetTester t, SoalKuis q, {bool benar = true}) async {
    if (q.k == 'p' || q.k == 'b') {
      final n = q.k == 'b' ? 2 : q.opsi.length;
      await ketuk(t, find.byKey(Key('jawab-${benar ? q.benar : (q.benar + 1) % n}')));
    } else if (q.k == 'u') {
      for (final x in benar ? q.o : q.o.reversed) {
        await ketuk(t, find.byKey(Key('urut-${q.tampil.indexOf(x)}')));
      }
      await ketuk(t, find.byKey(const Key('kuis-periksa')));
    } else {
      for (final (i, (_, v)) in q.pas.indexed) {
        await ketuk(t, find.byKey(Key('kiri-$i')));
        await ketuk(t, find.byKey(Key('kanan-${q.kanan.indexOf(v)}')));
      }
    }
  }

  test('sidik rekaman suara sama dengan web', () {
    expect([sidikKata('Ada berapa apel?'), sidikKata('MasyaAllah!'), idTokoh('lebah', 'Ayo main')], ['15zqlj0bfu', '9w291m6qw', '1lniz65j0j']);
  });

  testWidgets('semua pohon, lencana, dan gambar soal bisa digambar', (t) async {
    for (final k in tanamanTema.keys) {
      for (final bt in const [[0, 0, 0, 0, 0], [1, 0, 0, 0, 0], [3, 2, 1, 0, 0], [3, 3, 3, 3, 3]]) {
        await t.pumpWidget(Directionality(textDirection: TextDirection.ltr, child: Center(child: SvgPicture.string(svgPohon(k, bt, bt[4] == 0 ? (4, .4) : null)))));
        expect(t.takeException(), isNull, reason: '$k $bt');
      }
    }
    for (final g in IsiKuis.gambar.keys) {
      await t.pumpWidget(Directionality(textDirection: TextDirection.ltr, child: Center(child: Gb(g))));
      expect(t.takeException(), isNull, reason: g);
    }
    for (final b in [...namaBangun, 'tetes']) {
      await t.pumpWidget(Center(child: Bangun(b, 'putih')));
      expect(t.takeException(), isNull, reason: b);
    }
  });

  testWidgets('pertama dibuka memilih mode, lalu rak dan level terbuka', (t) async {
    await tampil(t, const LayarKuis());
    await tenang(t);
    expect(find.text('Siapa yang mau main hari ini?'), findsOneWidget);
    await ketuk(t, find.byKey(const Key('mode-remaja')));
    expect(MainKuis.mode, 'remaja');
    expect(find.byKey(const Key('pintu-tangga')), findsOneWidget);
    await ketuk(t, find.byKey(const Key('kuis-tab-tugas')));
    expect(find.text('Penuhi guci madu'), findsOneWidget);
    await ketuk(t, find.byKey(const Key('kuis-tab-juara')));
    expect(find.textContaining('Lencana 0 dari'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarRakKuis());
    await tenang(t);
    expect(find.byKey(const Key('tema-pergaulan')), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarTemaKuis(t: 'fiqih'));
    await tenang(t);
    expect(find.text('0 dari 5 level lulus'), findsOneWidget);
    expect(find.text('Lulus level 1 dulu'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 5));
  });

  for (final (tema, level) in const [('hitungku', 1), ('hurufku', 1), ('warnaku', 4), ('asma', 1), ('fiqih', 1), ('inggris', 1), ('quran', 2)]) {
    testWidgets('main $tema level $level: semua benar mendapat 3 bintang', (t) async {
      final soal = susunSoal(tema, level, 7, mode: 'anak', terbuka: MainKuis.terbuka);
      await tampil(t, LayarMainKuis(t: tema, l: level, benih: 7));
      await tenang(t);
      for (final (i, q) in soal.indexed) {
        expect(find.byKey(const Key('kuis-tanya')), findsWidgets, reason: 'soal $i');
        await jawab(t, q);
        expect(find.byKey(const Key('kuis-hasil')), findsOneWidget, reason: 'soal $i ${q.cap}');
        expect(t.takeException(), isNull, reason: 'soal $i ${q.cap}');
        await ketuk(t, find.byKey(const Key('kuis-lanjut')));
      }
      expect(find.text('MasyaAllah, benar semua'), findsOneWidget);
      expect(MainKuis.bintang(tema, level), 3);
      expect(MainKuis.poin, 80);
      await t.pumpWidget(const SizedBox());
      await t.pump(const Duration(seconds: 5));
    });
  }

  testWidgets('kurang dari 4 benar belum lulus dan jawabannya bisa dipelajari', (t) async {
    final soal = susunSoal('hewanku', 1, 7, mode: 'anak', terbuka: MainKuis.terbuka);
    await tampil(t, const LayarMainKuis(t: 'hewanku', l: 1, benih: 7));
    await tenang(t);
    for (final q in soal) {
      await jawab(t, q, benar: false);
      await ketuk(t, find.byKey(const Key('kuis-lanjut')));
    }
    expect(MainKuis.terbuka('hewanku', 2), isFalse);
    expect(find.text('Sedikit lagi'), findsOneWidget);
    expect(find.text('Pelajari yang belum tepat'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 5));
  });

  // soalnya berganti menurut tanggal: 1/1 doa panjang, 11/1 dan 15/1 nama Allah yang panjang
  for (final tgl in [DateTime.utc(2027, 1, 1, 5), DateTime.utc(2027, 1, 11, 5), DateTime.utc(2027, 1, 15, 5)]) {
    testWidgets('Kuis bersama ${tgl.day}/${tgl.month}: lima soal, skor tersimpan, tidak bisa diulang', (t) async {
      Data.jamUji = tgl;
      addTearDown(() => Data.jamUji = null);
      final pt = putaranKuis(Data.sekarang()).putaran, soal = soalBersama(pt);
      await tampil(t, const LayarKuisBersama());
      await tenang(t);
      await ketuk(t, find.byKey(const Key('bersama-mulai')));
      for (final q in soal) {
        await jawab(t, q);
        await ketuk(t, find.byKey(const Key('kuis-lanjut')));
      }
      expect(KuisBersama.hasil(pt)?.skor, 5);
      expect(find.text('5/5'), findsOneWidget);
      expect(find.byKey(const Key('bersama-mulai')), findsNothing);
      await t.pumpWidget(const SizedBox());
      await t.pump(const Duration(seconds: 5));
    });
  }
}
