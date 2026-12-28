// Permainan Games Islami: penyusun soalnya benar di semua tingkat, dan setiap permainan bisa dimainkan sampai hasil.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:muawanahqu/layar_permainan.dart';
import 'package:muawanahqu/layar_sambung.dart';
import 'package:muawanahqu/permainan.dart';
import 'package:muawanahqu/quran.dart' hide namaSurah;
import 'package:muawanahqu/quran_meta.dart';
import 'package:muawanahqu/suara_kuis.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, tampil;

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await IsiKuis.muat();
    await Quran.muat();
    Data.aktif = null;
    Toko.i.isiUji({});
    L.tglUji = '2027-01-11';
    await MainKuis.ulang();
  });

  Future<void> tenang(WidgetTester t, [int n = 8]) async {
    for (var i = 0; i < n; i++) {
      await t.pump(const Duration(milliseconds: 250));
    }
  }

  Future<void> ketuk(WidgetTester t, Finder f, [int n = 8]) async {
    if (f.evaluate().isEmpty) await t.drag(find.byType(CustomScrollView).last, const Offset(0, -420));
    await t.pump();
    await t.ensureVisible(f);
    await t.pump(const Duration(milliseconds: 50));
    await t.tap(f);
    await tenang(t, n);
  }

  Future<void> tutup(WidgetTester t) async {
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 5));
    expect(t.takeException(), isNull);
  }

  test('penyusun permainan benar di semua tingkat', () {
    for (var tk = 1; tk <= 5; tk++) {
      for (var benih = 1; benih <= 25; benih++) {
        final a = 'tingkat $tk benih $benih', r = pengacak(benih * 7919);
        final susun = buatSusun(tk, r);
        expect(susun.length, 5, reason: 'susun $a');
        for (final q in susun) {
          expect([for (final x in [...q.acak]..sort((x, y) => x.$2 - y.$2)) x.$1], q.x.k, reason: a);
        }
        final tebak = buatTebak(tk, r);
        expect(tebak.length, 5, reason: 'tebak $a');
        expect(tebak.every((q) => q.opsi.toSet().length == 4 && q.opsi.contains(q.x.s)), isTrue, reason: a);
        final kartu = buatKartu(tk, r);
        expect((kartu.pas.length, kartu.kartu.length, kartu.pas.map((p) => p.$2).toSet().length), (6, 12, 6), reason: 'kartu $a');
        final geser = buatGeser(tk, r, mode: 'anak');
        expect(geser.length, 10, reason: 'geser $a');
        for (final q in geser.where((q) => q.kunci == null)) {
          expect(q.y == (q.t == q.j), isTrue, reason: '$a ${q.t}');
        }
        final jejak = buatJejak(tk, r);
        expect(jejak.length, 5, reason: 'jejak $a');
        for (final q in jejak) {
          expect([for (final p in q.j) q.isi[p]], q.x.k, reason: a);
          expect(q.isi.length, q.baris * kolomJejak);
          for (var i = 1; i < q.j.length; i++) {
            final p = q.j[i - 1], z = q.j[i];
            expect((p % 3 - z % 3).abs() + (p ~/ 3 - z ~/ 3).abs(), 1, reason: a);
          }
        }
        final panen = buatPanen(tk, r);
        expect(panen.length, 4, reason: 'panen $a');
        expect(panen.every((q) => q.buah.length == 9 && q.buah.where((b) => b.$2).length >= 3), isTrue, reason: a);
        final simak = buatSimak(tk, r);
        expect(simak.length, 5, reason: 'simak $a');
        expect(simak.every((q) => q.opsi.length == 4 && q.opsi.where((o) => o.ok).length == 1 && q.opsi.map((o) => o.t).toSet().length == 4), isTrue, reason: a);
        if (benih < 4) expect(buatKilat(tk, r, mode: 'anak').length, greaterThan(40), reason: 'kilat $a');
      }
    }
  });

  test('bagian Sambung Ayat sama dengan web dan pilihannya selalu memuat kata yang benar', () {
    final acuan = jsonDecode(File('test/acuan_sambung.json').readAsStringSync()) as List;
    for (var s = 1; s <= 114; s++) {
      expect([for (final (a, z) in bagianSurah(teksSurah, s)) [a, z]], acuan[s - 1], reason: '$s');
    }
    for (final (s, i) in [(1, 0), (2, 0), (2, 30), (36, 2), (78, 1), (112, 0), (114, 0)]) {
      final x = susunSambung(teksSurah, s, i, 11);
      for (final q in x.ayat) {
        expect(q.k.join(' ').replaceAll(RegExp(r'\s+'), ' '), Quran.teks(s, q.a).replaceAll(RegExp(r'\s+'), ' '));
        expect(q.g0 < q.g1 && q.g1 <= q.k.length, isTrue);
        for (final (n, o) in q.o.indexed) {
          expect(o.contains(q.k[n]) && o.map(polosKata).toSet().length == o.length && o.length >= 3, isTrue, reason: '$s:${q.a} $n $o');
        }
      }
    }
    expect((juzDari(1, 1), juzDari(2, 142), juzDari(78, 1), juzDari(114, 6)), (1, 2, 30, 30));
    expect(daftarSurah.length, 114);
  });

  testWidgets('rak permainan dan gambarnya', (t) async {
    for (final x in daftarPermainan) {
      await t.pumpWidget(Directionality(textDirection: TextDirection.ltr, child: Center(child: SvgPicture.string('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 64">${gambarPermainan[x.id]}</svg>'))));
      expect(t.takeException(), isNull, reason: x.id);
    }
    for (final skala in [1.0, 1.5]) {
      await tampil(t, const LayarRakMain(), huruf: skala);
      await tenang(t);
      expect(find.text('Hari ini poin 2 kali lipat'), findsOneWidget);
      expect(t.takeException(), isNull, reason: 'huruf $skala');
      await t.pumpWidget(const SizedBox());
    }
    await tampil(t, const LayarRakMain());
    await tenang(t);
    await ketuk(t, find.byKey(const Key('main-panen')));
    expect(find.byKey(const Key('main-tanya')), findsOneWidget);
    await tutup(t);
  });

  Future<void> mainkan(WidgetTester t, String g, List<Object> soal, Future<void> Function(Object q) jawab) async {
    await tampil(t, LayarPermainan(g: g, benih: 5));
    await tenang(t);
    for (final (i, q) in soal.indexed) {
      await jawab(q);
      expect(find.byKey(const Key('kuis-hasil')), findsOneWidget, reason: '$g soal $i');
      expect(t.takeException(), isNull, reason: '$g soal $i');
      await ketuk(t, find.byKey(const Key('kuis-lanjut')));
    }
    expect(find.text('MasyaAllah, luar biasa'), findsOneWidget);
    expect(tingkatMain(g), 2);
    expect(MainKuis.poin, greaterThan(0));
    await ketuk(t, find.byKey(const Key('main-lagi')));
    expect(find.text('Tingkat 2'), findsOneWidget);
    await tutup(t);
  }

  testWidgets('main Susun Ayat', (t) => mainkan(t, 'susun', buatSusun(1, pengacak(5)), (q) async {
        for (var k = 0; k < (q as SoalSusun).x.k.length; k++) {
          await ketuk(t, find.byKey(Key('kata-$k')), 2);
        }
      }));

  testWidgets('main Tebak Surah', (t) => mainkan(t, 'tebak', buatTebak(1, pengacak(5)), (q) async {
        if (find.text('Buka 2 kata lagi').evaluate().isNotEmpty) await ketuk(t, find.byKey(const Key('tebak-buka')), 2);
        await ketuk(t, find.byKey(Key('surah-${(q as SoalTebak).x.s}')));
      }));

  testWidgets('main Panen Buah', (t) => mainkan(t, 'panen', buatPanen(1, pengacak(5)), (q) async {
        for (final (i, b) in (q as SoalPanen).buah.indexed) {
          if (b.$2) await ketuk(t, find.byKey(Key('buah-$i')), 4);
        }
      }));

  testWidgets('main Simak Qari: pilihan terbuka sesudah didengar', (t) => mainkan(t, 'simak', buatSimak(1, pengacak(5)), (q) async {
        q as SoalSimak;
        final benar = find.byKey(Key('simak-${q.opsi.indexWhere((o) => o.ok)}'));
        await ketuk(t, benar, 2);
        expect(find.byKey(const Key('kuis-hasil')), findsNothing);
        SuaraKuis.ayatMain.value = (q.x.s, q.x.a);
        await t.pump();
        SuaraKuis.ayatMain.value = null;
        await ketuk(t, benar);
      }));

  testWidgets('main Jejak Ayat dengan menarik jari', (t) => mainkan(t, 'jejak', buatJejak(1, pengacak(5)), (q) async {
        final j = (q as SoalJejak).j;
        await t.ensureVisible(find.byKey(const Key('jejak-papan')));
        await t.pump(const Duration(milliseconds: 100));
        final jari = await t.startGesture(t.getCenter(find.byKey(Key('jejak-${j.first}'))));
        for (final p in j.skip(1)) {
          await jari.moveTo(t.getCenter(find.byKey(Key('jejak-$p'))));
          await t.pump(const Duration(milliseconds: 60));
        }
        await jari.up();
        await tenang(t);
      }));

  testWidgets('main Kartu Pasangan sampai semua pasangan ketemu', (t) async {
    final q = buatKartu(1, pengacak(5));
    await tampil(t, const LayarPermainan(g: 'kartu', benih: 5));
    await tenang(t);
    for (var i = 0; i < 6; i++) {
      for (final (k, x) in q.kartu.indexed) {
        if (x.i == i) await ketuk(t, find.byKey(Key('kartu-$k')), 2);
      }
      await tenang(t, 6);
    }
    await tenang(t);
    expect(t.takeException(), isNull);
    expect(find.text('6 pasangan dalam 6 kali membalik.'), findsOneWidget);
    await tutup(t);
  });

  testWidgets('main Benar atau Salah: tombol dan geseran', (t) async {
    final soal = buatGeser(1, pengacak(5), mode: 'anak');
    await tampil(t, const LayarPermainan(g: 'geser', benih: 5));
    await tenang(t);
    for (final (i, q) in soal.indexed) {
      if (i.isEven) {
        await ketuk(t, find.byKey(Key('geser-${q.y ? 'Benar' : 'Salah'}')), 4);
      } else {
        await t.ensureVisible(find.byKey(const Key('geser-kartu')));
        await t.pump(const Duration(milliseconds: 50));
        await t.drag(find.byKey(const Key('geser-kartu')), Offset(q.y ? 180 : -180, 0));
        await tenang(t, 4);
      }
      expect(find.byKey(const Key('geser-bahas')), findsOneWidget);
      expect(t.takeException(), isNull, reason: q.t);
    }
    await ketuk(t, find.byKey(const Key('kuis-lanjut')));
    expect(find.text('10 dari 10 benar.'), findsOneWidget);
    await tutup(t);
  });

  testWidgets('main Kilat 60 Detik sampai waktunya habis', (t) async {
    await tampil(t, const LayarPermainan(g: 'kilat', benih: 5));
    await t.pump(const Duration(milliseconds: 100));
    for (var i = 0; i < 4; i++) {
      await t.pump(const Duration(milliseconds: 760));
    }
    expect(find.byKey(const Key('kilat-sisa')), findsOneWidget);
    await ketuk(t, find.byKey(const Key('jawab-0')), 5);
    for (var i = 0; i < 640 && find.byKey(const Key('kilat-sisa')).evaluate().isNotEmpty; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    await tenang(t);
    expect(find.textContaining('jawaban benar dalam 60 detik'), findsOneWidget);
    expect(t.takeException(), isNull);
    await tutup(t);
  });

  for (final m in [0, 1, 2]) {
    testWidgets('Sambung Ayat level ${m + 1}: Al-Ikhlas sampai selesai', (t) async {
      final x = susunSambung(teksSurah, 112, 0, 5);
      await tampil(t, LayarSambung(k: '112.0', m: m, benih: 5));
      await tenang(t);
      if (m == 0) {
        final salah = x.ayat.first.o.first.indexWhere((w) => w != x.ayat.first.k.first);
        await ketuk(t, find.byKey(Key('pilih-$salah')), 3);
        expect(find.text('Belum tepat, coba lagi.'), findsOneWidget);
      }
      for (final q in x.ayat) {
        for (var p = m == 2 ? q.g0 : 0; p < (m == 2 ? q.g1 : q.k.length); p++) {
          await ketuk(t, find.byKey(Key('pilih-${q.o[p].indexOf(q.k[p])}')), 3);
          expect(t.takeException(), isNull, reason: '${q.a} kata $p');
        }
        await tenang(t);
      }
      expect(find.text('Al-Ikhlas selesai'), findsOneWidget);
      expect(bintangSambung(112, 0, m), 3);
      await tutup(t);
    });
  }

  testWidgets('pilih juz, surah, dan bagiannya', (t) async {
    await tampil(t, const LayarPilihSambung());
    await tenang(t);
    expect(find.text('Juz 30'), findsOneWidget);
    await ketuk(t, find.byKey(const Key('cara-1')));
    await ketuk(t, find.byKey(const Key('juz-29')));
    expect(find.byKey(const Key('sambung-67')), findsOneWidget);
    await ketuk(t, find.byKey(const Key('sambung-67')));
    await ketuk(t, find.byKey(const Key('bagian-67.0')));
    expect(find.text('Level 2'), findsOneWidget);
    expect(find.text('Ketuk kata pertama'), findsOneWidget);
    await t.pump();
    expect(t.takeException(), isNull);
    await tutup(t);
  });
}
