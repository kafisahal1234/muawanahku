// Tajwid & Iqra: isi 15 bab utuh, semua contoh menunjuk bagian ayat yang benar, layarnya rapi di berbagai ukuran, dan latihannya bisa diselesaikan.
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/belajar_tajwid.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_tajwid.dart';
import 'package:muawanahqu/layar_tajwid_buku.dart';
import 'package:muawanahqu/layar_tajwid_latih.dart';
import 'package:muawanahqu/maktabah.dart';
import 'package:muawanahqu/quran.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
    Toko.i.isiUji({'video': {}, 'artikel': {}});
  });

  test('isi, contoh ayat, dan rujukan utuh', () async {
    await Tajwid.muatEbook();
    expect(Tajwid.bab, hasLength(15));
    expect({for (final (_, l) in Tajwid.kelompokBab) ...l}, {for (final b in Tajwid.bab) b.id});
    final salah = <String>[];
    var n = 0;
    for (final (nama, bank) in [('contoh', Tajwid.contoh), ('soal', Tajwid.soal)]) {
      for (final e in bank.entries) {
        for (final c in e.value) {
          n++;
          final g = Quran.kelompok(c.s, c.a);
          for (final (k, a, z) in c.sorot) {
            if (k >= g.length || a < 0 || a >= z || z > g[k].length) salah.add('$nama ${e.key} ${c.s}:${c.a}');
          }
        }
      }
    }
    expect(n, greaterThan(300));
    for (final p in Tajwid.peta) {
      if (Tajwid.babDari(p.bab) == null) salah.add('peta ${p.id}');
      for (final (_, l) in p.kel) {
        salah.addAll([for (final x in l) if (Tajwid.materiDari(x) == null) 'peta ${p.id} $x']);
      }
    }
    for (final t in Tajwid.tema) {
      salah.addAll([for (final x in t.ke) if (Tajwid.temaDari(x) == null) 'tema ${t.id} ke $x']);
      salah.addAll([for (final r in t.ref) if (r.bait == 0 && Tajwid.buku[r.ebook]?.hal.any((h) => h.id == r.hal) != true) 'tema ${t.id} ${r.ebook}/${r.hal}']);
    }
    for (final m in Tajwid.ebook) {
      final b = Tajwid.buku[m.id];
      if (b == null || b.hal.length != m.n || b.bagian.fold(0, (a, x) => a + x.$2) != m.n) salah.add('buku ${m.id}');
    }
    for (final b in Tajwid.bab) {
      final s = soalBab(b);
      if (s.isEmpty) salah.add('soal bab ${b.id} ${s.length}');
      for (final q in s) {
        if (q.benar < 0 || q.pilihan.length < 2 || {...q.pilihan}.length != q.pilihan.length) salah.add('soal ${b.id} ${q.t}');
      }
    }
    for (final j in const ['buru', 'sortir', 'harakat']) {
      final pakai = <String>{};
      for (var i = 0; i < 10; i++) {
        final q = soalMain(j, i, pakai);
        if (j == 'sortir' && !q.pilihan.contains(q.hukum)) salah.add('main $j ${q.hukum}');
      }
      expect(pakai, hasLength(10));
    }
    expect(soalHukum(), hasLength(10));
    expect(soalHuruf('huruf').every((q) => q.benar >= 0 && q.pilihan.length == 4), isTrue);
    final jz = {for (final h in await Maktabah.buka('jazariyah')) for (final b in h.blok) b.nomor};
    for (final b in Tajwid.bab) {
      salah.addAll([for (final m in b.materi) if (m.noBait != null && !jz.contains(m.noBait)) 'bait ${m.noBait}']);
    }
    expect(salah.take(20).toList(), isEmpty);
    expect(Tajwid.cariMateri('nun mati').first.b.id, 'nun');
  });

  for (final (nama, ukuran, skala) in const [('HP kecil', Size(360, 640), 1.0), ('huruf besar', Size(390, 844), 1.4), ('tablet', Size(820, 1180), 1.0)]) {
    testWidgets('layar tajwid rapi, $nama', (t) async {
      await Tajwid.muatEbook();
      for (final l in [
        for (var i = 0; i < 4; i++) LayarTajwid(tab: i),
        LayarPetaTajwid(id: Tajwid.peta.last.id),
        for (final id in const ['makhraj', 'nun', 'mad']) LayarBabTajwid(id: id),
        const LayarTemaTajwid(id: 'h-dhad'),
        const LayarTemaTajwid(id: 'm-lisan'),
        LayarBacaan(k: Tajwid.ebook.first.id),
        for (final m in Tajwid.ebook) LayarBacaHalaman(k: m.id, id: Tajwid.buku[m.id]!.hal[math.min(3, m.n - 1)].id),
        const LayarUjiTajwid(huruf: 'makhraj'),
        const LayarMainTajwid(jenis: 'harakat'),
      ]) {
        await tampil(t, l, ukuran: ukuran, huruf: skala);
        await jalan(t);
        final daftar = find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down);
        for (var i = 0; i < 4 && daftar.evaluate().isNotEmpty; i++) {
          await t.drag(daftar.first, const Offset(0, -700), warnIfMissed: false);
          await jalan(t);
        }
        expect(find.byType(ErrorWidget), findsNothing);
        await t.pumpWidget(const SizedBox());
      }
    });
  }

  testWidgets('semua halaman buku bacaan bisa digambar', (t) async {
    await Tajwid.muatEbook();
    await tampil(t, const SizedBox());
    for (final m in Tajwid.ebook) {
      for (final h in Tajwid.buku[m.id]!.hal.indexed.where((x) => x.$1 % 4 == 1).map((x) => x.$2)) {
        await tampil(t, LayarBacaHalaman(k: m.id, id: h.id));
        expect(find.byKey(const Key('judul-halaman')), findsOneWidget, reason: '${m.id}/${h.id}');
        await t.pumpWidget(const SizedBox());
      }
    }
  });

  testWidgets('membaca bab, mengerjakan latihan, dan mencari', (t) async {
    await Tajwid.muat();
    final b = Tajwid.bab.first;
    await tampil(t, LayarBabTajwid(id: b.id));
    await jalan(t);
    for (var i = 0; i < 60 && MajuTajwid.status(b).dibaca < b.materi.length; i++) {
      await t.drag(find.byType(SingleChildScrollView).first, const Offset(0, -420), warnIfMissed: false);
      await jalan(t);
    }
    expect(MajuTajwid.status(b).dibaca, b.materi.length);
    await tampil(t, LayarUjiTajwid(bab: b.id));
    await jalan(t);
    for (var i = 0; i < 12 && find.byKey(const Key('nilai-latihan')).evaluate().isEmpty; i++) {
      await t.dragUntilVisible(find.byKey(const Key('jawab-0')), find.byType(ListView).last, const Offset(0, -120));
      await t.ensureVisible(find.byKey(const Key('jawab-0')));
      await t.pump();
      await t.tap(find.byKey(const Key('jawab-0')));
      await jalan(t);
      await t.dragUntilVisible(find.byKey(const Key('lanjut-soal')), find.byType(ListView).last, const Offset(0, -200));
      await t.ensureVisible(find.byKey(const Key('lanjut-soal')));
      await t.pump();
      await t.tap(find.byKey(const Key('lanjut-soal')));
      await jalan(t);
    }
    expect(find.byKey(const Key('nilai-latihan')), findsOneWidget);
    expect(MajuTajwid.nilaiBab(b.id), isNotNull);

    await tampil(t, const LayarMainTajwid(jenis: 'buru'));
    await jalan(t);
    await t.ensureVisible(find.byKey(const Key('mulai-main')));
    await t.tap(find.byKey(const Key('mulai-main')));
    await jalan(t);
    await t.tap(find.byKey(const Key('kata-0')));
    await jalan(t);
    await t.dragUntilVisible(find.byKey(const Key('lanjut-soal')), find.byType(ListView).last, const Offset(0, -200)); // ayatnya acak, bisa panjang

    await tampil(t, const LayarTajwid(tab: 0));
    await jalan(t);
    await t.enterText(find.byKey(const Key('isi-tanya')), 'ikhfa');
    await jalan(t);
    await jalan(t);
    expect(find.text('Pelajaran'), findsWidgets);
    expect(find.textContaining("Ikhfa"), findsWidgets);
  });
}
