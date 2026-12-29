// Permainan Games Islami tiap mode: penyusun soal di semua tingkat, semua permainan terbuka di semua level, dan dimainkan sampai selesai.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/gi.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:muawanahqu/layar_gi.dart';
import 'package:muawanahqu/layar_keluarga.dart';
import 'package:muawanahqu/layar_ruang.dart';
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
    await Gi.muat();
    Data.aktif = null;
    Toko.i.isiUji({});
    L.tglUji = '2027-01-11';
    await MainKuis.ulang();
    MainKuis.aturMode('anak');
  });

  Finder k(String s) => find.byKey(Key(s));
  Future<void> ketuk(WidgetTester t, Finder f) async {
    await t.ensureVisible(f);
    await t.pump(const Duration(milliseconds: 50));
    await t.tap(f, warnIfMissed: false);
    await jalan(t);
  }

  Future<void> tutup(WidgetTester t) async {
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  }

  test('penyusun soal benar di semua tingkat', () {
    for (var tk = 1; tk <= 9; tk++) {
      for (var benih = 1; benih <= 12; benih++) {
        final a = 'tingkat $tk benih $benih', d = Dadu(benih * 7919 + tk);
        for (final m in dasarGi.keys) {
          for (var l = 1; l <= 5; l++) {
            expect(buatSiapa(tk, d, m, l).every((q) => q.op.contains(q.x.gb) && q.op.toSet().length == q.op.length), isTrue, reason: a);
            expect(buatHati(tk, d, m, l).every((q) => q.c.contains(q.x.c) && q.b.contains(q.x.b.first)), isTrue, reason: a);
          }
        }
        for (final q in buatKata(tk, d)) {
          for (final h in q.kata.split('')) {
            expect(q.h.where((x) => x == h).length >= q.kata.split('').where((x) => x == h).length, isTrue, reason: '$a ${q.kata}');
          }
        }
        for (final q in buatWarung(tk, d)) {
          expect(q.bayar > q.total && (q.kembali ? q.bayar - q.total : q.total) % q.u.first == 0, isTrue, reason: '$a $q');
        }
        final s = buatSudoku(tk, d).first;
        expect(jumlahSudoku([...s.s], s.n, s.bw, 2), 1, reason: 'sudoku $a');
        for (var y = 0; y < s.n; y++) {
          expect({for (var x = 0; x < s.n; x++) s.j[y * s.n + x]}.length, s.n);
          expect({for (var x = 0; x < s.n; x++) s.j[x * s.n + y]}.length, s.n);
        }
        for (final q in buatLebah(tk, d)) {
          final j = q.t == null ? jalanPendek(q.n, q.batu, q.a, q.b)! : [...jalanPendek(q.n, q.batu, q.a, q.t!)!, ...jalanPendek(q.n, q.batu, q.t!, q.b)!];
          expect(j.length <= q.maks, isTrue, reason: 'lebah $a');
        }
        for (final q in buatLabirinSemua(tk, d)) {
          expect(q.buka.length, (q.w * q.h - 1) * 2, reason: 'labirin $a');
        }
        for (final q in buatCari(tk, d)) {
          expect(q.l.where((x) => q.t.contains(x.n)).length, q.jml, reason: 'cari $a');
        }
        for (final q in buatPuzzle(tk, d)) {
          expect(q.p.toSet().length, q.x * q.y);
        }
        for (final q in buatPola(tk, d)) {
          expect(q.op.contains(q.jw), isTrue);
        }
        expect(buatHitung(tk, d).every((q) => q.op.contains(q.n)), isTrue);
        expect(buatBalon(tk, d).every((q) => q.b.where((w) => w == q.w).length == q.n), isTrue, reason: 'balon $a');
      }
    }
    expect(nilaiKata('BUKUA', 'KUBUS'), [1, 2, 1, 2, 0]);
  });

  test('setiap permainan yang tampil di menu punya layarnya', () {
    for (final m in dasarGi.keys) {
      expect(mainSiap(m), isNotEmpty);
      for (final r in pintuGi.keys) {
        expect(kelompokGi(r, m).map((x) => x.id).toSet().length, kelompokGi(r, m).length, reason: '$r $m');
      }
    }
  });

  for (final m in const ['balita', 'anak', 'dewasa']) {
    testWidgets('semua permainan terbuka rapi di semua level ($m)', (t) async {
      for (final x in mainSiap(m)) {
        for (final l in const [1, 3, 5]) {
          await tampil(t, LayarGi(key: ValueKey('$x$l'), g: x.id, m: m, l: l, benih: 11 * l), huruf: l == 3 ? 1.4 : 1);
          expect(t.takeException(), isNull, reason: '${x.id} level $l');
          expect(k('gi-main'), findsOneWidget, reason: x.id);
          await t.pumpWidget(const SizedBox());
          expect(t.takeException(), isNull, reason: '${x.id} level $l ditutup');
        }
      }
      await t.pump(const Duration(seconds: 6));
    });
  }

  /// Memainkan satu permainan dari awal sampai layar hasil.
  Future<void> mainkan(WidgetTester t, String g, String m, Future<void> Function(Object q) jawab, {int jeda = 4}) async {
    const benih = 77;
    await tampil(t, LayarGi(g: g, m: m, l: 1, benih: benih), ukuran: const Size(360, 1100));
    final soal = jenisGi[g]!.buat(dasarGi[m]! + 1, Dadu(benih), m, 1);
    for (final (i, q) in soal.indexed) {
      await jawab(q);
      expect(t.takeException(), isNull, reason: '$g soal $i');
      await t.pump(Duration(seconds: jeda));
      await jalan(t);
    }
    expect(k('gi-hasil'), findsOneWidget, reason: g);
    expect(Gi.bintang(g, m, 1), 3, reason: g);
    expect(t.takeException(), isNull, reason: '$g hasil');
    await tutup(t);
  }

  for (final (g, m) in const [('siapa', 'balita'), ('bayang', 'balita'), ('beda', 'anak'), ('pola', 'anak'), ('hitung', 'balita'), ('campurwarna', 'anak')]) {
    testWidgets('main $g sampai tiga bintang', (t) => mainkan(t, g, m, (_) => ketuk(t, k('gi-benar'))));
  }

  testWidgets('main cuaca hati', (t) => mainkan(t, 'hati', 'anak', (_) async {
        await ketuk(t, k('gi-cuaca'));
        await ketuk(t, k('gi-benar'));
      }, jeda: 6));
  testWidgets('main terapung', (t) => mainkan(t, 'apung', 'anak', (q) => ketuk(t, k((q as ({String gb, String n, bool apung, String j})).apung ? 'gi-apung' : 'gi-karam')), jeda: 9));
  testWidgets('main susun kata', (t) => mainkan(t, 'kata', 'anak', (q) async {
        final x = q as QKata, pakai = <int>{};
        for (final h in x.kata.split('')) {
          final i = [for (var i = 0; i < x.h.length; i++) i].firstWhere((i) => x.h[i] == h && pakai.add(i));
          await ketuk(t, k('huruf-$i'));
        }
      }));
  testWidgets('main tebak kata', (t) => mainkan(t, 'tebakkata', 'remaja', (q) async {
        for (final h in (q as (String, String)).$1.split('')) {
          await ketuk(t, k('tebak-$h'));
        }
        await ketuk(t, k('tebak-kirim'));
      }));
  testWidgets('main warung', (t) => mainkan(t, 'warung', 'anak', (q) async {
        final x = q as QWarung;
        var sisa = x.kembali ? x.bayar - x.total : x.total;
        for (final n in x.u.reversed) {
          while (sisa >= n) {
            await ketuk(t, k('uang-$n'));
            sisa -= n;
          }
        }
        await ketuk(t, k('warung-bayar'));
      }));
  testWidgets('main sudoku', (t) => mainkan(t, 'sudoku', 'anak', (q) async {
        final x = q as QSudoku;
        for (var i = 0; i < x.s.length; i++) {
          if (x.s[i] >= 0) continue;
          await ketuk(t, k('sdk-$i'));
          await ketuk(t, k('sdk-isi-${x.j[i]}'));
        }
      }));
  testWidgets('main cermin', (t) => mainkan(t, 'cermin', 'anak', (q) async {
        final x = q as QCermin;
        for (final e in x.p.entries) {
          if (x.w.length > 1) await ketuk(t, k('cermin-${e.value}'));
          await ketuk(t, k('cermin-${e.key.$1}-${2 * x.n - 1 - e.key.$2}'));
        }
      }));
  testWidgets('main pandu lebah', (t) => mainkan(t, 'lebah', 'anak', (q) async {
        final x = q as QLebah;
        for (final a in jalanPendek(x.n, x.batu, x.a, x.b)!) {
          await ketuk(t, k('arah-$a'));
        }
        await ketuk(t, k('lebah-terbang'));
        for (var i = 0; i < 24; i++) {
          await t.pump(const Duration(milliseconds: 200));
        }
      }));
  testWidgets('main ikuti bunyi', (t) => mainkan(t, 'irama', 'balita', (q) async {
        final x = q as QIrama;
        for (var n = x.awal; n <= x.l.length; n++) {
          for (var i = 0; i < 40 && find.textContaining('Giliranmu').evaluate().isEmpty; i++) {
            await t.pump(const Duration(milliseconds: 200));
          }
          for (final p in x.l.take(n)) {
            await t.tap(k('nada-$p'), warnIfMissed: false);
            await t.pump(const Duration(milliseconds: 60));
          }
        }
      }));
  testWidgets('main labirin', (t) => mainkan(t, 'labirin', 'balita', (q) async {
        final x = q as QLabirin;
        final dari = <Petak, Petak>{}, antre = <Petak>[(0, 0)];
        for (var i = 0; i < antre.length; i++) {
          for (final (a, b) in x.buka) {
            if (a == antre[i] && b != (0, 0) && !dari.containsKey(b)) {
              dari[b] = a;
              antre.add(b);
            }
          }
        }
        final j = <Petak>[x.tuju];
        while (j.first != (0, 0)) {
          j.insert(0, dari[j.first]!);
        }
        await t.ensureVisible(k('labirin'));
        final r = t.getRect(k('labirin')), s = r.width / x.w, jari = await t.startGesture(r.topLeft + Offset(s / 2, s / 2));
        for (final p in j) {
          await jari.moveTo(r.topLeft + Offset((p.$1 + .5) * s, (p.$2 + .5) * s));
          await t.pump(const Duration(milliseconds: 30));
        }
        await jari.up();
      }));
  testWidgets('main tangkap buah', (t) async {
    await tampil(t, const LayarGi(g: 'tangkap', m: 'balita', l: 1, benih: 5), ukuran: const Size(360, 1000));
    final r = t.getRect(k('tangkap'));
    for (var i = 0; i < 1500 && k('gi-hasil').evaluate().isEmpty; i++) {
      if (i % 4 == 0) await t.tapAt(r.topLeft + Offset(r.width * (.1 + .8 * ((i ~/ 4) % 9) / 8), r.height * .8));
      await t.pump(const Duration(milliseconds: 45));
    }
    expect(find.textContaining('dari 5').evaluate().isNotEmpty || k('gi-hasil').evaluate().isNotEmpty, isTrue);
    expect(t.takeException(), isNull);
    await tutup(t);
  });
  testWidgets('main beri makan dengan ketuk', (t) => mainkan(t, 'makan', 'anak', (q) async {
        for (final x in (q as QMakan).l) {
          await ketuk(t, k('makanan-${x.m}'));
          await ketuk(t, k('hewan-${x.h}'));
        }
      }));
  testWidgets('main puzzle', (t) => mainkan(t, 'puzzle', 'anak', (q) async {
        final p = [...(q as QPuzzle).p];
        for (var i = 0; i < p.length; i++) {
          if (p[i] == i) continue;
          final z = p.indexOf(i);
          await ketuk(t, k('puzzle-$z'));
          await ketuk(t, k('puzzle-$i'));
          p[z] = p[i];
          p[i] = i;
        }
      }));
  testWidgets('main kartu kembar', (t) => mainkan(t, 'kembar', 'anak', (q) async {
        final l = (q as QKembar).l;
        for (final n in l.toSet()) {
          await ketuk(t, k('kembar-${l.indexOf(n)}'));
          await ketuk(t, k('kembar-${l.lastIndexOf(n)}'));
        }
      }));
  testWidgets('main cari benda', (t) => mainkan(t, 'cari', 'anak', (q) async {
        for (final (i, x) in (q as QCari).l.indexed) {
          if (q.t.contains(x.n)) await ketuk(t, k('cari-$i'));
        }
      }));
  testWidgets('main pecah balon', (t) => mainkan(t, 'balon', 'balita', (q) async {
        for (final (i, w) in (q as QBalon).b.indexed) {
          if (w == q.w) await ketuk(t, k('balon-$i'));
        }
      }));

  testWidgets('ruang dan permainan kecil rapi di semua mode', (t) async {
    for (final m in dasarGi.keys) {
      MainKuis.aturMode(m);
      for (final r in pintuGi.keys) {
        if (kelompokGi(r, m).isEmpty) continue;
        await tampil(t, LayarRuang(key: ValueKey('$m$r'), r: r), huruf: 1.4, ukuran: const Size(360, 1800));
        expect(t.takeException(), isNull, reason: '$m $r');
        for (final x in kelompokGi(r, m)) {
          if (k('kelompok-${x.id}').evaluate().isNotEmpty) await ketuk(t, k('kelompok-${x.id}'));
          expect(t.takeException(), isNull, reason: '$m $r ${x.id}');
        }
        await t.pumpWidget(const SizedBox());
      }
    }
    for (final g in const ['huruf', 'hewan']) {
      await tampil(t, LayarBalita(key: ValueKey(g), g: g, benih: 3));
      for (var i = 0; i < 5; i++) {
        await ketuk(t, k('gi-benar'));
        await t.pump(const Duration(seconds: 4));
        await jalan(t);
      }
      expect(k('kecil-hasil'), findsOneWidget, reason: g);
      await t.pumpWidget(const SizedBox());
    }
    await tampil(t, const LayarDengarSurah());
    await ketuk(t, k('dengar-112'));
    expect(find.textContaining('perlu sinyal'), findsOneWidget);
    expect(t.takeException(), isNull);
    await tutup(t);
  });

  testWidgets('main bersama keluarga bergiliran sampai hasil', (t) async {
    await tampil(t, const LayarKeluarga(benih: 9), ukuran: const Size(360, 1500));
    expect(t.takeException(), isNull);
    await ketuk(t, k('keluarga-mulai'));
    for (var i = 0; i < 16; i++) {
      expect(k('giliran'), findsOneWidget, reason: 'soal $i');
      await ketuk(t, k('keluarga-siap'));
      if (k('jawab-0').evaluate().isNotEmpty) {
        await ketuk(t, k('jawab-0'));
      } else if (k('kuis-periksa').evaluate().isNotEmpty) {
        for (var u = 0; k('urut-$u').evaluate().isNotEmpty && u < 8; u++) {
          await ketuk(t, k('urut-$u'));
        }
        await ketuk(t, k('kuis-periksa'));
      } else {
        // kiri tetap terpilih sampai pasangannya ketemu
        for (var a = 0; a < 6 && k('kuis-hasil').evaluate().isEmpty; a++) {
          if (k('kiri-$a').evaluate().isEmpty) break;
          await ketuk(t, k('kiri-$a'));
          for (var b = 0; b < 6 && k('kuis-hasil').evaluate().isEmpty; b++) {
            if (k('kanan-$b').evaluate().isNotEmpty) await ketuk(t, k('kanan-$b'));
          }
        }
      }
      expect(t.takeException(), isNull, reason: 'soal $i');
      await ketuk(t, k('kuis-lanjut'));
    }
    expect(k('keluarga-hasil'), findsOneWidget);
    expect(t.takeException(), isNull);
    await tutup(t);
  });
}
