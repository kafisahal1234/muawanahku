// Fiqih: semua soal punya jawaban, layarnya rapi, dan alur tanya sampai simpan berjalan.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/quran.dart' show WarnaQuran;
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/coretan_kitab.dart';
import 'package:muawanahqu/fiqih.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/jejak_kitab.dart';
import 'package:muawanahqu/layar_fiqih.dart';
import 'package:muawanahqu/layar_kitab.dart' show LayarInfoKitab;
import 'package:muawanahqu/maktabah.dart';
import 'package:muawanahqu/layar_quran.dart' show TabMengambang;
import 'package:muawanahqu/tanya.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
  });

  test('semua soal punya jawaban dan rujukannya ada di kitab', () async {
    await Fiqih.muat();
    expect(Fiqih.soal.length, greaterThanOrEqualTo(4230));
    final kurang = <String>[];
    for (final s in Fiqih.soal) {
      final j = await Fiqih.jawaban(s);
      if (j.inti.isEmpty && j.bagian.isEmpty) kurang.add('${s.id} kosong');
      for (final d in [...j.dasar, ...j.luas]) {
        if (Maktabah.cari(d.k) == null) kurang.add('${s.id} kitab ${d.k}');
      }
      if (pesanJawab(s, j).contains('null')) kurang.add('${s.id} pesan');
      if (Fiqih.terkait(j).length < 3) kurang.add('${s.id} terkait');
    }
    expect(kurang.take(20), isEmpty);
    for (final t in Fiqih.topik) {
      for (final r in [...t.baca, ...t.banding, for (final p in t.pokok) ...p.$2]) {
        if (Maktabah.cari(r.k) == null) kurang.add('${t.id} ${r.k}');
      }
      for (final f in [...t.fasal.map((x) => x.k), ...t.teks.map((x) => x.k)]) {
        if (Maktabah.cari(f) == null) kurang.add('${t.id} $f');
      }
    }
    expect(kurang.take(20), isEmpty);
    expect(Fiqih.harian(DateTime(2026, 12, 27)), hasLength(5));
  });

  for (final (h, u) in const [(1.0, Size(360, 780)), (1.5, Size(360, 780)), (1.0, Size(800, 1100))]) {
    testWidgets('layar fiqih rapi (huruf $h, lebar ${u.width.round()})', (t) async {
      await Fiqih.muat();
      await Tanya.muat();
      await Fiqih.paham();
      for (final w in <Widget>[
        for (var i = 0; i < 4; i++) LayarFiqih(tab: i),
        for (final x in ['sholat', 'waris', 'tajwid']) LayarTopikFiqih(id: x),
        for (final s in [Fiqih.soal.first, Fiqih.soalTopik('muamalah').first, Fiqih.soal.firstWhere((s) => s.beda), Fiqih.soal.firstWhere((s) => s.id.startsWith('b-tj'))]) LayarSoalFiqih(id: s.id),
        const LayarTanyaKitab(),
      ]) {
        await tampil(t, w, huruf: h, ukuran: u);
        for (var i = 0; i < 4; i++) {
          await t.dragFrom(Offset(u.width / 2, u.height * .6), const Offset(0, -420));
          await jalan(t);
        }
        expect(find.byType(ErrorWidget), findsNothing);
        await t.pumpWidget(const SizedBox());
      }
    });
  }

  testWidgets('Kitab Fiqih membuka tujuh kitabnya, dan baris terakhir di atas menu mengambang', (t) async {
    await Fiqih.muat();
    await tampil(t, const LayarFiqih(tab: 2), ukuran: const Size(360, 780));
    final daftar = find.descendant(of: find.byKey(const PageStorageKey('fq-kitab')), matching: find.byType(Scrollable)).first;
    await t.drag(daftar, const Offset(0, -9000));
    await jalan(t);
    final kitab = [for (final (k, _) in Fiqih.peran) if (k.isNotEmpty) k];
    expect(kitab.length, 7);
    for (final k in kitab) {
      expect(Maktabah.cari(k), isNotNull, reason: k);
    }
    final akhir = find.byKey(Key('baris-${kitab.last}')).last, menu = find.byType(TabMengambang);
    expect(t.getBottomLeft(akhir).dy, lessThanOrEqualTo(t.getTopLeft(menu).dy));
    await t.tap(akhir);
    await jalan(t);
    await jalan(t);
    expect(find.byType(LayarInfoKitab), findsOneWidget);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('Tanya Kitab: asal jawaban dan nilainya', (t) async {
    await Fiqih.muat();
    final s = Fiqih.soal.firstWhere((s) => s.bab == 'puasa'), j = await Fiqih.jawaban(s);
    Data.aktif = Pengguna(id: 'contoh', wali: false, nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: const ['musyrif']);
    addTearDown(() => Data.aktif = null);
    Toko.i.isiUji({});
    await tampil(t, Scaffold(body: SingleChildScrollView(child: Builder(builder: (c) => AsalJawaban(tanya: s.tanya, s: s, j: j, w: WarnaQuran.kini(c))))));
    await t.tap(find.byKey(const Key('asal-jawaban')));
    await jalan(t);
    expect(find.textContaining('bukan ditulis AI'), findsOneWidget);
    await t.tap(find.byKey(const Key('nilai-turun')));
    await jalan(t);
    expect(find.text('Datanya salah'), findsOneWidget);
    await t.tap(find.byKey(const Key('kirim-umpan')));
    await jalan(t);
    expect(find.byIcon(Icons.thumb_down), findsOneWidget);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('bertanya, membaca jawaban, menyimpan', (t) async {
    await Fiqih.muat();
    await Tanya.muat();
    await Hp.tulis('mq:paham-bukan-fatwa:${Coretan.pelaku}', null);
    final s = Fiqih.soal.firstWhere((s) => s.bab == 'puasa');
    await tampil(t, const LayarFiqih(tab: 0));
    await t.enterText(find.byKey(const Key('isi-tanya')), s.tanya);
    await jalan(t);
    expect(find.byKey(Key('soal-${s.id}')), findsWidgets);
    await t.tap(find.byKey(const Key('kirim-tanya')));
    for (var i = 0; i < 12 && find.byKey(const Key('jejak-kitab')).evaluate().isEmpty; i++) {
      await t.pump(const Duration(milliseconds: 40));
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
    }
    expect(find.text('Tanya Kitab'), findsOneWidget);
    // kitabnya terbuka dulu dengan bagian yang menjadi jawabannya, lalu jawabannya tampil
    expect(find.byKey(const Key('jejak-kitab')), findsOneWidget);
    expect(find.byKey(const Key('jawaban-lengkap')), findsNothing);
    await t.pump(JejakKitab.lama);
    await jalan(t);
    expect(find.byKey(const Key('jejak-kitab')), findsNothing);
    expect(Fiqih.pertanyaan.first, (s.tanya, s.id));
    await t.dragUntilVisible(find.byKey(const Key('asal-jawaban')), find.byType(ListView).last, const Offset(0, -260));
    expect(find.byKey(const Key('nilai-naik')), findsNothing, reason: 'tamu tidak menilai');
    await t.ensureVisible(find.byKey(const Key('jawaban-lengkap')));
    await jalan(t);
    await t.tap(find.byKey(const Key('jawaban-lengkap')));
    await jalan(t);
    await jalan(t);
    expect(find.text('Sebelum membaca jawaban'), findsOneWidget);
    await t.tap(find.byKey(const Key('paham')));
    await jalan(t);
    expect(find.byKey(const Key('judul-soal')), findsOneWidget);
    await t.tap(find.byKey(const Key('simpan-soal')));
    await jalan(t);
    expect(Fiqih.simpanan.map((x) => x.id), [s.id]);
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarTanyaKitab(awal: 'xqzzy'));
    await jalan(t);
    await t.pump(JejakKitab.lama);
    await jalan(t);
    expect(find.textContaining('Belum ada jawabannya'), findsOneWidget);
    // riwayat: hapus satu, buka lagi yang pertama
    await t.tap(find.byKey(const Key('tanya-riwayat')));
    await jalan(t);
    await t.tap(find.byTooltip('Hapus: xqzzy'));
    await jalan(t);
    expect(Fiqih.pertanyaan.map((x) => x.$1), [s.tanya]);
    await t.tap(find.byKey(Key('riwayat-${s.tanya}')));
    await jalan(t);
    await jalan(t);
    await t.pump(JejakKitab.lama);
    await jalan(t);
    expect(find.byType(JawabanBertab), findsOneWidget);
    Fiqih.hapusPertanyaan();
    expect(Fiqih.pertanyaan, isEmpty);
  });
}
