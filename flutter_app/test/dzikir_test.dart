// Dzikir & Doa: gabungan bacaan dan hasil pencarian sama dengan web (acuan_dzikir.json), hitungan tersimpan, layar terbuka.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data_dzikir.dart';
import 'package:muawanahqu/dzikir.dart';
import 'package:muawanahqu/layar_dzikir.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  final acuan = jsonDecode(File('test/acuan_dzikir.json').readAsStringSync()) as Map;
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
    await Dzikir.muat();
  });

  test('isi gabungan sama dengan web', () {
    expect(Dzikir.semua().length, acuan['jumlah']);
    expect({for (final k in Dzikir.koleksi) k.id: k.sub.isEmpty ? '${k.isi.length}' : k.sub.map((s) => s.isi.length).join(',')}, acuan['per']);
    expect(Dzikir.pindah.length, acuan['pindah']);
    expect(Dzikir.pindah.entries.map((e) => '${e.key}>${e.value}').join('|').length, acuan['pindahHash']);
  });

  for (final c in acuan['cari'] as List) {
    test('cari "${(c as Map)['q']}" sama dengan web', () {
      final r = Dzikir.cari('${c['q']}');
      List<String> k(List<Bacaan> l, int n) => [for (final x in l.take(n)) kunciBacaan(x.k, x.s, x.i)];
      expect((r.dibetulkan, r.cocok.length, r.terkait.length), (c['b'], c['c'], c['t']));
      expect(k(r.cocok, 5), c['a']);
      expect(k(r.terkait, 3), c['u']);
    });
  }

  for (final huruf in [1.0, 1.5]) {
    testWidgets('semua layar dzikir terbuka, huruf $huruf', (t) async {
      for (final (nama, w) in <(String, Widget)>[
        for (final x in ['wirid', 'doa', 'kalam', 'hadits', 'simpan']) (x, LayarDzikir(tab: x)),
        ('koleksi', const LayarKoleksiDzikir(k: 'doa', s: 'keseharian')),
        ('kalam ilmu', const LayarKoleksiDzikir(k: 'kalam', s: 'ilmu')),
        ('baca', const LayarBacaDzikir(k: 'matsurat', s: 'sugro-pagi')),
        ('hadits', const LayarBacaDzikir(k: 'arbain', s: '', i: 0)),
        ('asmaul husna', const LayarBacaDzikir(k: 'asmaul-husna')),
        ('tasbih', const LayarTasbih()),
      ]) {
        await tampil(t, w, huruf: huruf);
        expect(t.takeException(), isNull, reason: nama);
        await t.pumpWidget(const SizedBox());
      }
    });
  }

  testWidgets('menghitung bacaan, menyimpan, lalu tasbih', (t) async {
    await tampil(t, const LayarBacaDzikir(k: 'setelah-sholat'));
    final x = Dzikir.set('setelah-sholat')!, ulang = ulangDari(x.isi.first);
    for (var i = 0; i < ulang; i++) {
      await t.tap(find.byKey(const Key('hitung')));
      await jalan(t);
    }
    expect(AturDzikir.hitungan('setelah-sholat')['0'], ulang);
    await t.pump(const Duration(seconds: 1));
    await jalan(t);
    expect(find.text('2 / ${x.isi.length}'), findsOneWidget);
    await t.tap(find.byKey(const Key('simpan-doa')));
    await jalan(t);
    expect(AturDzikir.simpanan, ['setelah-sholat//1']);
    expect(AturDzikir.dibaca(x), 1);
    await tampil(t, const LayarTasbih());
    for (var i = 0; i < 34; i++) {
      await t.tap(find.byKey(const Key('tasbih')));
      await t.pump(const Duration(milliseconds: 20));
    }
    await jalan(t);
    expect((AturDzikir.tasbih.n, AturDzikir.tasbih.total), (34, 34));
    expect(find.textContaining('Putaran ke-2'), findsOneWidget);
    expect(kelompokDoa.expand((g) => g.$2).where((id) => id != 'santri' && !Dzikir.ko('doa')!.sub.any((s) => s.id == id)), isEmpty);
  });
}
