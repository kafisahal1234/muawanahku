// Tab Belajar: materi dan soal lembar kerja sama dengan web, dan lembar kerjanya bisa diselesaikan di HP.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/belajar_islami.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:muawanahqu/layar_belajar.dart';
import 'package:muawanahqu/petualang.dart';
import 'package:muawanahqu/terkait.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await IsiKuis.muat();
    await Petualang.muat();
    await Terkait.muat();
    Data.aktif = null;
    Toko.i.isiUji({});
    L.tglUji = '2027-01-11';
    await MainKuis.ulang();
    MainKuis.aturMode('anak');
  });

  test('soal dan petak kata persis seperti web', () {
    final acuan = jsonDecode(File('test/acuan_belajar.json').readAsStringSync()) as Map<String, dynamic>;
    expect([for (final (_, l) in Petualang.kelompok) ...l].toSet(), acuan.keys.toSet());
    for (final p in Petualang.peta) {
      final a = acuan[p.id] as Map, lk = lembarKerja(p);
      expect([for (final q in lk.a) [q.t, q.o, q.b]], a['A'], reason: '${p.id} A');
      expect([for (final q in lk.b) [q.t, q.kat, q.b]], a['B'], reason: '${p.id} B');
      expect(lk.c?.u, a['C'], reason: '${p.id} C');
      expect(lk.d, a['D'], reason: '${p.id} D');
      final c = buatCari([for (final k in Petualang.kataLk[p.id]!.take(5)) k.$1], 9, p.id.length * 131 + p.id.codeUnitAt(0));
      expect([for (final b in c!.petak) b.join()], a['petak'], reason: '${p.id} petak');
      expect(materiBelajar(p), isNotEmpty, reason: p.id);
      final tk = p.tk.isEmpty ? null : Terkait.dari(p.tk);
      if (tk != null) expect(tk.v.length + tk.a.length, greaterThan(0), reason: '${p.id} terkait');
    }
  });

  test('tarikan diluruskan', () {
    expect(luruskan((0, 0), (4, 1), 9), (4, 0));
    expect(luruskan((0, 0), (4, 3), 9), (4, 4));
    expect(luruskan((8, 8), (8, 8), 9), (8, 8));
    expect(luruskan((8, 2), (5, 7), 9), isNotNull);
  });

  testWidgets('semua topik terbuka rapi', (t) async {
    await tampil(t, const Scaffold(body: SingleChildScrollView(child: TabBelajar())), huruf: 1.3, ukuran: const Size(360, 2600));
    expect(t.takeException(), isNull);
    for (final p in Petualang.peta) {
      for (final b in ['materi', 'lk']) {
        await t.pumpWidget(const SizedBox());
        await tampil(t, LayarMateri(id: p.id, bagian: b), huruf: 1.3, ukuran: const Size(360, 6400));
        expect(t.takeException(), isNull, reason: '${p.id} $b');
      }
    }
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('lembar kerja diisi sampai dinilai 100, poinnya sekali saja', (t) async {
    final p = Petualang.cari('peta', 'wudhu'), lk = lembarKerja(p);
    await tampil(t, LayarMateri(id: p.id, bagian: 'lk'), ukuran: const Size(400, 6400));
    Future<void> ketuk(Key k) async {
      await t.ensureVisible(find.byKey(k));
      await t.tap(find.byKey(k));
      await t.pump(const Duration(milliseconds: 60));
    }

    for (final (i, q) in lk.a.indexed) {
      await ketuk(Key('lk-a$i-${q.o.indexOf(q.b)}'));
    }
    for (final (i, q) in lk.b.indexed) {
      await ketuk(Key('lk-b$i-${q.b}'));
    }
    for (final x in lk.c!.i) {
      await ketuk(Key('lk-c${lk.c!.u.indexOf(x)}'));
    }
    final c = buatCari([for (final k in Petualang.kataLk[p.id]!.take(5)) k.$1], 9, p.id.length * 131 + p.id.codeUnitAt(0))!;
    await t.ensureVisible(find.byKey(const Key('petak-kata')));
    await t.pump();
    final kotak = t.getRect(find.descendant(of: find.byKey(const Key('petak-kata')), matching: find.byType(CustomPaint)).first), u = kotak.width / c.n;
    Offset titik(int x, int y) => kotak.topLeft + Offset((x + .5) * u, (y + .5) * u);
    for (final l in c.letak) {
      final g = await t.startGesture(titik(l.x, l.y));
      await g.moveTo(titik(l.x + l.dx * (l.k.length - 1), l.y + l.dy * (l.k.length - 1)));
      await g.up();
      await t.pump(const Duration(milliseconds: 60));
    }
    expect(nilaiLk(p.id), isNull);
    await ketuk(const Key('lk-periksa'));
    await jalan(t);
    expect(nilaiLk(p.id), 100);
    expect(MainKuis.poin, 20);
    await ketuk(const Key('lk-lagi'));
    expect(find.byKey(const Key('lk-periksa')), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });
}
