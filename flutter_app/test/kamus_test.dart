// Kamus Bahasa: isi lengkap, pencarian tiga bahasa, layar rapi pada huruf besar, dan latihan berjalan sampai selesai.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/kamus_bahasa.dart';
import 'package:muawanahqu/layar_bahasa.dart' show LayarBahasa;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:muawanahqu/hp.dart';

import 'quran_test.dart' show jalan, tampil;

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    await KamusBahasa.muat();
  });

  test('kata tidak berkurang, semua rujukannya ada', () {
    final m = KamusBahasa.siap!, kurang = <String>[];
    final n = m.kata.length;
    expect(n, greaterThanOrEqualTo(1057));
    expect(m.peta, hasLength(n));
    for (final u in m.urut.values) {
      expect(u.toSet(), hasLength(n));
    }
    for (final t in m.tempat.values) {
      for (final r in t.ruang.values) {
        expect(r.isi.length, greaterThan(4), reason: r.nama);
        kurang.addAll(r.isi.where((x) => m.peta[x] == null));
        kurang.addAll((r.letak?.keys ?? const <String>[]).where((x) => m.gambar[x] == null));
      }
    }
    for (final x in m.kata) {
      kurang.addAll([...x.satuAkar, ...?x.daftar('bd')].where((y) => m.peta[y] == null));
    }
    for (final c in m.kelompok) {
      kurang.addAll(c.isi.where((x) => m.peta[x] == null));
    }
    expect(kurang, isEmpty);
  });

  test('pencarian sama dengan web', () {
    final m = KamusBahasa.siap!;
    for (final (q, harap) in const [
      ('pintu', 'pintu'), ('door', 'pintu'), ('miftah', 'kunci'), ('مدرسة', 'sekolah'), ('lemri', 'lemari'), ('minggu', 'pekan'),
      ('sunday', 'hari Ahad'), ('putih', 'putih'), ('bandara', 'bandara'), ('إلى', 'ke'), ('ustadz', 'guru'), ('thabib', 'dokter'),
    ]) {
      expect(m.cari(q).isi.take(3).map((x) => x.w.id), contains(contains(harap)), reason: q);
    }
    expect(m.cari('zzzzqq').isi, isEmpty);
    expect(m.cari('lemri').mirip, isTrue);
  });

  for (final (h, u) in const [(1.0, Size(360, 780)), (1.5, Size(360, 780)), (1.0, Size(800, 1100))]) {
    testWidgets('layar kamus rapi (huruf $h, lebar ${u.width.round()})', (t) async {
      final m = KamusBahasa.siap!;
      Future<void> gulung() async {
        for (var i = 0; i < 3; i++) {
          await t.dragFrom(Offset(u.width / 2, u.height * .7), const Offset(0, -380));
          await jalan(t);
        }
        expect(find.byType(ErrorWidget), findsNothing);
      }

      Future<void> buka(Finder f) async {
        await t.pumpWidget(const SizedBox());
        await tampil(t, const LayarBahasa(), huruf: h, ukuran: u);
        await t.scrollUntilVisible(f, 200, scrollable: find.byType(Scrollable).hitTestable().last);
        await jalan(t);
        await t.ensureVisible(f);
        await jalan(t);
        await t.tap(f);
        await jalan(t);
      }

      await tampil(t, const LayarBahasa(), huruf: h, ukuran: u);
      await gulung();
      for (final q in ['pin', 'zzzzqq', 'matahari']) {
        await t.pumpWidget(const SizedBox());
        await tampil(t, const LayarBahasa(), huruf: h, ukuran: u);
        await t.enterText(find.byKey(const Key('cari-kata')), q);
        await jalan(t);
        if (q == 'matahari') {
          await t.tap(find.byKey(const Key('kata-utama')));
          await jalan(t);
        }
        await gulung();
      }
      for (final k in ['semua-kata', 'tempat-pondok', 'tempat-kantor', 'kumpul-quran', 'kumpul-angka']) {
        await buka(find.byKey(Key(k)));
        await gulung();
      }
      expect(m.kelompok.length, greaterThan(5));
    });
  }

  testWidgets('latihan ruang selesai, lalu tombol kembali menutup layar dalam dulu', (t) async {
    await tampil(t, const LayarBahasa());
    await t.ensureVisible(find.byKey(const Key('tempat-pondok')));
    await jalan(t);
    await t.tap(find.byKey(const Key('tempat-pondok')));
    await jalan(t);
    final uji = find.byKey(const Key('latihan-ruang'));
    for (var i = 0; i < 25 && uji.evaluate().isEmpty; i++) {
      await t.dragFrom(const Offset(180, 700), const Offset(0, -250));
      await jalan(t);
    }
    await t.ensureVisible(uji);
    await jalan(t);
    await t.tap(uji);
    await jalan(t);
    for (var n = 0; n < 5; n++) {
      for (final b in find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('benda-')).evaluate().map((e) => e.widget.key!).toList()) {
        if (find.byKey(const Key('lanjut')).evaluate().isNotEmpty) break;
        await t.ensureVisible(find.byKey(b));
        await t.tap(find.byKey(b), warnIfMissed: false);
        await jalan(t);
      }
      await t.ensureVisible(find.byKey(const Key('lanjut')));
      await t.tap(find.byKey(const Key('lanjut')));
      await jalan(t);
    }
    expect(find.byKey(const Key('selesai-latihan')), findsOneWidget);
    await t.binding.handlePopRoute();
    await jalan(t);
    expect(find.byKey(const Key('selesai-latihan')), findsNothing);
    expect(find.byType(LayarBahasa), findsOneWidget);
  });
}
