// Kitab: isi 36 kitab terbaca utuh, kuis tiap bagian ada soalnya, coretan dua HP disatukan tanpa ada yang hilang,
// dan pembacanya bisa dipakai (terjemah, tanda, catatan, stabilo, pena, cari).
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/coretan_kitab.dart';
import 'package:muawanahqu/layar_baca_kitab.dart';
import 'package:muawanahqu/layar_belajar_kitab.dart';
import 'package:muawanahqu/layar_fasal_kitab.dart';
import 'package:muawanahqu/layar_kitab.dart';
import 'package:muawanahqu/maktabah.dart';
import 'package:muawanahqu/teks_kitab.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
  });

  test('36 kitab terbaca utuh, tiap bagian punya kuis', () async {
    await Maktabah.muat();
    expect(Maktabah.kitab.length, greaterThanOrEqualTo(36));
    final kurang = <String>[];
    var hal = 0;
    for (final m in Maktabah.kitab.where((m) => m.bisaDibaca)) {
      final l = await Maktabah.buka(m.k);
      expect(l, hasLength(m.n), reason: m.k);
      hal += l.length;
      for (final h in l) {
        if (h.blok.isEmpty || h.blok.every((b) => b.arab.trim().isEmpty)) kurang.add('${m.k} hal ${h.n} kosong');
        for (final b in h.blok) {
          // judul di dalam paragraf tidak mengubah jumlah kata, jadi stabilo tidak bergeser
          final p = PotongArab.dari(b.arab, judul: b.kataJudul);
          if (p.fold(0, (a, x) => a + x.kata.length) != kataArab(b.arab).length) kurang.add('${m.k} hal ${h.n} kata berubah');
        }
      }
      expect(Maktabah.pengarang[m.pengarang], isNotNull, reason: m.k);
      if (m.src == 'teks') continue;
      final bg = BagianKitab.dari(l);
      expect(bg.fold(0, (a, b) => a + b.hal.length), l.length, reason: m.k);
      expect({for (final b in bg) b.id}, hasLength(bg.length), reason: m.k);
      for (final b in bg) {
        final s = soalBagian(m.k, b, l);
        // teks tanpa terjemah (jadwal tashrif) memang tidak punya bahan soal, sama seperti di web
        if (s.isEmpty && bg.length > 1 && b.hal.any((i) => i.blok.any((x) => x.terjemah.length > 40)) && !const {'tashrif', 'lubb', 'minhajul'}.contains(m.k)) kurang.add('${m.k} ${b.nama}: tanpa soal');
        for (final q in s) {
          if (q.pilihan.length < 2 || {...q.pilihan}.length != q.pilihan.length || q.benar < 0) kurang.add('${m.k} ${b.nama}: ${q.tanya}');
        }
      }
    }
    expect(hal, greaterThan(3000));
    expect(kurang.take(20).toList(), isEmpty);
  });

  testWidgets('judul asli dengan sebutan yang lebih dikenal, ketemu dengan semua namanya', (t) async {
    await jalan(t, Maktabah.muat);
    final m = Maktabah.cari('abisyuja')!;
    expect((m.judul, m.kenal), ('Al-Ghayah wat Taqrib', "Matan Abi Syuja'"));
    await tampil(t, const LayarInfoKitab(k: 'abisyuja'));
    expect(find.byKey(const Key('kenal-kitab')), findsOneWidget);
    await tampil(t, const LayarMaktabah());
    for (final q in ['abi syuja', 'taqrib', 'ابي شجاع']) {
      await t.enterText(find.byType(EditableText).first, q);
      await t.pump(const Duration(seconds: 1));
      await t.pump(const Duration(milliseconds: 300));
      expect(find.byKey(const Key('baris-abisyuja')), findsWidgets, reason: q);
    }
  });

  test('halaman mengikuti cetakan: teks utuh, letak fasal dan paragraf ketemu', () async {
    await Maktabah.muat();
    final l = [for (final m in Maktabah.kitab) if (m.cetakan.isNotEmpty) m];
    expect(l.map((m) => m.k), containsAll(['ajurumiyah', 'waraqat', 'jazariyah', 'ayyuhal', 'hidayah', 'abisyuja']));
    for (final m in l) {
      final asli = await Maktabah.buka(m.k), hal = await Maktabah.halaman(m.k);
      expect(hal, hasLength(m.nCetak), reason: m.k);
      List<String> kata(List<HalamanKitab> x) => [for (final h in x) for (final b in h.blok) ...kataArab(b.arab)];
      expect(kata(hal).join(' '), kata(asli).join(' '), reason: m.k);
      expect([for (final h in hal) ...h.selesai]..sort(), [for (final u in asli) u.n]..sort(), reason: m.k);
      for (final (s, u) in asli.indexed) {
        for (var j = 0; j < u.blok.length; j++) {
          final t = Maktabah.letak(hal, asli, u.n, j), a = hal[t.i].asal[t.blok!];
          expect((a.$1, a.$2), (s, j), reason: '${m.k} ${u.n}');
        }
      }
    }
    // tanda, catatan, dan stabilo lama pindah ke halaman cetakannya
    final g = [[1, 'peta', [[0, [[0, 0], [0, 1]]], [0, [[0, 2], [1, 0]]]]]];
    expect(Coretan.geserKunci(g, 0, {'0-1': 'a', '1-1': 'b', '1': 'c', '5': 'd'}), {'0-1': 'a', '1-0': 'b', '0': 'c', '5': 'd'});
    expect(Coretan.geserKunci(g, 1, {'1': 'c'}), {'1': 'c'});
  });

  test('coretan dari dua HP disatukan', () {
    IsiCoret isi(Map<String, Object?> x) => {for (final f in Coretan.bidang) f: (x[f] as Map? ?? const {}).cast<String, Object?>()};
    final awal = isi({'stb': {'0-0': {'1': 0}}, 'catat': {'2': 'lama'}, 'tanda': {'1': 5}}), dasar = Coretan.sidikSemua(awal);
    final di = isi({'stb': {'0-0': {'1': 0, '2': 1}}, 'catat': {'2': 'lama'}, 'tanda': {}}), akun = isi({'stb': {'0-0': {'1': 0, '5': 3}}, 'catat': {'2': 'baru'}, 'tanda': {'1': 5}, 'belajar': {'t': 2}});
    final h = Coretan.gabung(di, dasar, akun);
    expect(jsonEncode(h['stb']), jsonEncode({'0-0': {'1': 0, '5': 3, '2': 1}}));
    expect(h['catat'], {'2': 'baru'});
    expect(h['tanda'], isEmpty, reason: 'tanda yang dihapus di HP ini tetap terhapus');
    expect(h['belajar'], {'t': 2});
    expect(Coretan.geserKunci([[1, 0, 2]], 0, {'0-1': 'a', '3': 'b'}), {'2-1': 'a', '5': 'b'});
    expect(Coretan.geserKunci([[1, 'pecah', [4, 3], [0, 2, 4]]], 0, {'0-3': 'a', '1-0': 'b', '1': 'c'}), {'1-1': 'a', '2-0': 'b', '2': 'c'});
  });

  for (final (h, u) in const [(1.0, Size(360, 780)), (1.5, Size(360, 780)), (1.0, Size(800, 1100))]) {
    testWidgets('layar kitab terbuka rapi (huruf $h, lebar ${u.width.round()})', (t) async {
      for (final w in <Widget>[
        const LayarMaktabah(),
        const LayarInfoKitab(k: 'safinah'),
        const LayarInfoKitab(k: 'ihya'),
        const LayarPengarang(id: 'nawawi'),
        const LayarPilihBelajar(),
        const LayarBelajarKitab(k: 'safinah'),
        const LayarFasalKitab(k: 'safinah', n: 2),
        const LayarFasalKitab(k: 'tuhfah', n: 2),
        for (final k in const ['safinah', 'ajurumiyah', 'jazariyah', 'fathulqarib', 'arbain', 'bulugh', 'kasyifah', 'ihya', 'jalalain']) LayarBacaKitab(k: k),
        for (final k in const ['jazariyah', 'fathulqarib', 'tibyan']) LayarBacaKitab(k: k, n: 3, blok: 0, terbuka: const [2, 3, 4]),
      ]) {
        await tampil(t, w, huruf: h, ukuran: u);
        for (var i = 0; i < 3; i++) {
          await t.dragFrom(Offset(u.width / 2, u.height * .7), const Offset(0, -450));
          await jalan(t);
        }
        expect(find.byType(ErrorWidget), findsNothing);
        await t.pumpWidget(const SizedBox());
      }
    });
  }

  testWidgets('membaca kitab: terjemah, tanda, catatan, stabilo, pena, dan cari', (t) async {
    await tampil(t, const LayarBacaKitab(k: 'safinah', n: 2));
    final i = Maktabah.isi('safinah')!.indexWhere((h) => h.n == 2);
    expect(AturKitab.riwayat.first.k, 'safinah');
    await t.tap(find.byKey(Key('tanda-$i')));
    await jalan(t);
    expect(AturKitab.tanda('safinah'), [i]);
    await t.ensureVisible(find.byKey(Key('terjemah-$i')));
    await jalan(t);
    await t.tap(find.byKey(Key('terjemah-$i')));
    await jalan(t);
    expect(find.text(labelTerjemahAI), findsWidgets);
    await t.ensureVisible(find.byKey(Key('catat-$i')));
    await jalan(t);
    await t.tap(find.byKey(Key('catat-$i')));
    await jalan(t);
    await t.enterText(find.byKey(const Key('isi-catatan')), 'Tanyakan ke ustadz');
    await t.tap(find.byKey(const Key('simpan-catatan')));
    await jalan(t);
    expect(AturKitab.catatan('safinah', i), 'Tanyakan ke ustadz');
    // stabilo: seret di atas kata
    await t.tap(find.byKey(const Key('alat-stabilo')));
    await jalan(t);
    final kata = find.byType(TeksKitab).hitTestable().first, kotak = t.getRect(kata);
    final g = await t.startGesture(Offset(kotak.right - 14, kotak.top + 18));
    await g.moveBy(const Offset(-60, 0));
    await g.moveBy(const Offset(-60, 0));
    await g.up();
    await jalan(t);
    expect(AturKitab.berStabilo('safinah'), isNotEmpty);
    await t.tap(find.byKey(const Key('mode-urung')));
    await jalan(t);
    expect(AturKitab.berStabilo('safinah'), isEmpty);
    await t.tap(find.byKey(const Key('mode-selesai')));
    await jalan(t);
    // pena: garis tersimpan lalu bisa dihapus
    await t.tap(find.byKey(const Key('alat-pena')));
    await jalan(t);
    await t.dragFrom(const Offset(120, 330), const Offset(90, 40));
    await jalan(t);
    expect(AturKitab.berPena('safinah'), isNotEmpty);
    await t.tap(find.byKey(const Key('mode-urung')));
    await jalan(t);
    expect(AturKitab.berPena('safinah'), isEmpty);
    await t.tap(find.byKey(const Key('mode-selesai')));
    await jalan(t);
    // daftar isi dan cari
    await t.tap(find.byKey(const Key('isi-kitab')));
    await jalan(t);
    await jalan(t);
    expect(find.text('Daftar isi'), findsWidgets);
    await t.tap(find.byKey(const Key('isi-1')));
    await jalan(t);
    await jalan(t);
    expect(find.byKey(const Key('hal-1')), findsOneWidget);
    await t.tap(find.byKey(const Key('cari-kitab')));
    await jalan(t);
    await jalan(t);
    await t.enterText(find.byKey(const Key('ketik-kitab')), 'wudhu');
    await t.pump(const Duration(milliseconds: 400));
    await jalan(t);
    await t.tap(find.byKey(const Key('hasil-0')));
    await jalan(t);
    await jalan(t);
    expect(find.byType(LayarCariKitab), findsNothing);
  });

  testWidgets('belajar tiap hari: target, selesai dibaca, kuis', (t) async {
    await tampil(t, const LayarBelajarKitab(k: 'safinah'));
    await t.tap(find.byKey(const Key('mulai-belajar')));
    await jalan(t);
    expect(AturKitab.targetBelajar('safinah'), 1);
    final hal = Maktabah.isi('safinah')!;
    await AturKitab.tandaiDibaca('safinah', hal.first.n, true);
    await jalan(t);
    expect(find.textContaining('Target hari ini selesai'), findsOneWidget);
    final b = BagianKitab.dari(hal).first;
    await tampil(t, LayarKuisKitab(k: 'safinah', id: b.id));
    for (var i = 0; i < 5; i++) {
      await t.tap(find.byKey(const Key('jawab-0')));
      await jalan(t);
      await t.ensureVisible(find.byKey(const Key('lanjut-kuis')));
      await jalan(t);
      await t.tap(find.byKey(const Key('lanjut-kuis')));
      await jalan(t);
    }
    expect(find.byKey(const Key('skor')), findsOneWidget);
    expect(AturKitab.nilaiKuis('safinah', b.id), isNotNull);
  });
}
