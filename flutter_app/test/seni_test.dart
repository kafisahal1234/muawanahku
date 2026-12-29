// Seni Games Islami: mewarnai, papan gambar, belajar menggambar, kaligrafi, titik, gosok, menulis, komik, cerita, Karyaku, dan film.
import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/film.dart';
import 'package:muawanahqu/gi.dart';
import 'package:muawanahqu/gi_seni.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/karya.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:muawanahqu/layar_film.dart';
import 'package:muawanahqu/layar_gi.dart';
import 'package:muawanahqu/layar_karya.dart';
import 'package:muawanahqu/lukisan.dart';
import 'package:muawanahqu/pdf_gambar.dart';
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
    await Film.muat();
    Data.aktif = null;
    Toko.i.isiUji({});
    L.tglUji = '2027-01-11';
    await MainKuis.ulang();
    MainKuis.aturMode('anak');
    Karyaku.ulang();
  });

  Finder k(String s) => find.byKey(Key(s));
  const besar = Size(400, 1700);

  /// Menunggu pekerjaan gambar yang berjalan di belakang layar.
  Future<void> tunggu(WidgetTester t, bool Function() sampai) async {
    for (var i = 0; i < 80 && !sampai(); i++) {
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 60)));
      await t.pump(const Duration(milliseconds: 20));
    }
    expect(sampai(), isTrue);
  }

  Future<void> ketuk(WidgetTester t, Finder f) async {
    await t.ensureVisible(f);
    await t.pump(const Duration(milliseconds: 50));
    await t.tap(f, warnIfMissed: false);
    await jalan(t);
  }

  Future<void> gores(WidgetTester t, List<Offset> p) async {
    await t.ensureVisible(k('seni-bidang'));
    await t.pump(const Duration(milliseconds: 50));
    final r = t.getRect(k('seni-bidang')), g = await t.startGesture(r.topLeft + Offset(p.first.dx * r.width, p.first.dy * r.height));
    for (final x in p.skip(1)) {
      await g.moveTo(r.topLeft + Offset(x.dx * r.width, x.dy * r.height));
      await t.pump(const Duration(milliseconds: 16));
    }
    await g.up();
    await jalan(t);
  }

  Future<void> tutup(WidgetTester t) async {
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  }

  Future<List<Karya>> karya(WidgetTester t) async => (await t.runAsync(Karyaku.semua))!;

  test('bahan menggambar lengkap dan bisa dibaca', () {
    expect(Gi.lembar(1).length + Gi.lembar(2).length, 9);
    for (final x in [...Gi.lembar(1), ...Gi.lembar(2), ...Gi.pandang, ...Gi.mozaik]) {
      final l = lembarDari(x);
      expect(l.d.length, greaterThan(3), reason: l.n);
      expect(l.d.every((p) => !p.getBounds().isEmpty), isTrue, reason: l.n);
      final g = l.k;
      if (g != null) {
        expect([for (final (_, a, b, _, _) in g) for (var i = a; i < b; i++) i], [for (var i = 0; i < l.d.length; i++) i], reason: l.n);
      }
    }
    expect({for (final x in Gi.langkah) x[1]}, {1, 2, 3, 4, 5});
    expect(Gi.kaligrafi.length, 5);
    expect(Gi.kertas.first.$1, 'putih');
    expect(pecahTitik(const [(0, 0), (100, 0), (100, 100), (0, 100)], 12).length, 12);
  });

  test('ember mengisi daerah tertutup saja', () {
    const n = 40;
    final b = Uint32List(n * n);
    for (var i = 10; i <= 30; i++) {
      b[10 * n + i] = b[30 * n + i] = b[i * n + 10] = b[i * n + 30] = 0xff000000;
    }
    final h = Uint32List.sublistView(siramWarna((b.buffer.asUint8List(), n, 20, 20, 0x3FA34D)));
    expect(h[20 * n + 20], 0xff4da33f);
    expect(h[11 * n + 11], 0xff4da33f);
    expect(h[10 * n + 20], 0xff000000);
    expect(h[5 * n + 5], 0);
  });

  testWidgets('mewarnai sampai gambarnya hidup dan masuk Karyaku', (t) async {
    await tampil(t, const LayarGi(g: 'warnai', m: 'balita', l: 1, benih: 3), ukuran: besar);
    await ketuk(t, k('motif-bintang'));
    // menyapu seluruh kertas mewarnai semua daerah yang dilewati
    for (var y = .1; y < .95; y += .1) {
      await gores(t, [for (var x = .05; x < 1; x += .05) Offset(x, y)]);
    }
    await ketuk(t, k('seni-urung'));
    expect(t.takeException(), isNull);
    await ketuk(t, k('seni-selesai'));
    await tunggu(t, () => k('karya-simpan').evaluate().isNotEmpty);
    expect((await karya(t)).single.jn, 'warna');
    await ketuk(t, k('seni-lanjut'));
    expect(k('gi-hasil'), findsOneWidget);
    expect(t.takeException(), isNull);
    await tutup(t);
  });

  testWidgets('papan gambar: semua kuas, stiker, ember, lalu panggung', (t) async {
    await tampil(t, const LayarGi(g: 'gambar', m: 'anak', l: 3, benih: 4), ukuran: besar);
    await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 300)));
    var y = .1;
    for (final a in const ['kuas', 'krayon', 'neon', 'pelangi', 'kilau', 'semprot', 'hapus']) {
      await ketuk(t, k('alat-$a'));
      await gores(t, [for (var x = .1; x < .9; x += .1) Offset(x, y += .008)]);
      expect(t.takeException(), isNull, reason: a);
    }
    await ketuk(t, k('alat-stiker'));
    await ketuk(t, k('stiker-ikan'));
    await gores(t, const [Offset(.5, .7), Offset(.5, .7)]);
    await ketuk(t, k('alat-ember'));
    await gores(t, const [Offset(.9, .95), Offset(.9, .95)]);
    await tunggu(t, () => t.widget<GestureDetector>(find.descendant(of: k('seni-selesai'), matching: find.byType(GestureDetector)).first).onTap != null);
    await ketuk(t, k('alat-kuas'));
    await ketuk(t, k('kertas-malam'));
    await ketuk(t, k('tebal-48'));
    await ketuk(t, k('seni-selesai'));
    await tunggu(t, () => k('karya-simpan').evaluate().isNotEmpty);
    for (final g in const ['terbang', 'goyang', 'jalan', 'putar', 'lompat', 't-malam']) {
      await ketuk(t, k('pil-$g'));
    }
    expect((await karya(t)).single.jn, 'gambar');
    expect(t.takeException(), isNull);
    await tutup(t);
  });

  testWidgets('belajar menggambar langkah demi langkah dan kaligrafi', (t) async {
    await tampil(t, const LayarGi(g: 'langkah', m: 'anak', l: 1, benih: 2), ukuran: besar);
    for (var i = 0; i < 12 && k('langkah-lanjut').evaluate().isNotEmpty; i++) {
      await gores(t, const [Offset(.3, .3), Offset(.5, .5), Offset(.6, .4)]);
      await ketuk(t, k('langkah-lanjut'));
    }
    expect(find.textContaining('Sekarang warnai'), findsOneWidget);
    await ketuk(t, k('alat-kuas'));
    await gores(t, const [Offset(.2, .8), Offset(.8, .8)]);
    await ketuk(t, k('seni-selesai'));
    await tunggu(t, () => k('karya-simpan').evaluate().isNotEmpty);
    await tutup(t);
    await tampil(t, const LayarGi(g: 'kaligrafi', m: 'dewasa', l: 4, benih: 2), ukuran: besar);
    for (var i = 0; i < 3; i++) {
      await gores(t, [Offset(.2, .3 + i * .1), Offset(.8, .3 + i * .1)]);
    }
    await ketuk(t, k('seni-selesai'));
    await tunggu(t, () => k('karya-simpan').evaluate().isNotEmpty);
    expect([for (final x in await karya(t)) x.jn], ['kaligrafi', 'belajar']);
    expect(t.takeException(), isNull);
    await tutup(t);
  });

  testWidgets('hubungkan titik dan gosok sampai tiga bintang', (t) async {
    const benih = 8;
    await tampil(t, const LayarGi(g: 'titik', m: 'anak', l: 1, benih: benih), ukuran: besar);
    for (final q in jenisGi['titik']!.buat(3, Dadu(benih), 'anak', 1).cast<SoalTitik>()) {
      for (final p in q.t) {
        await gores(t, [Offset((p.dx + 4) / 108, (p.dy + 4) / 108)]);
      }
      await t.pump(const Duration(seconds: 4));
      await jalan(t);
    }
    expect(k('gi-hasil'), findsOneWidget);
    expect(Gi.bintang('titik', 'anak', 1), 3);
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarGi(g: 'gosok', m: 'anak', l: 1, benih: benih), ukuran: besar);
    for (final q in jenisGi['gosok']!.buat(3, Dadu(benih), 'anak', 1).cast<SoalGosok>()) {
      await gores(t, const [Offset(.2, .2), Offset(.8, .8)]);
      await ketuk(t, k('gosok-${q.a}'));
      await t.pump(const Duration(seconds: 3));
      await jalan(t);
    }
    expect(k('gi-hasil'), findsOneWidget);
    expect(t.takeException(), isNull);
    await tutup(t);
  });

  testWidgets('menulis huruf menjadi satu lembar di Karyaku', (t) async {
    for (final (g, m) in const [('abc', 'balita'), ('tulis', 'balita')]) {
      await tampil(t, LayarGi(key: ValueKey(g), g: g, m: m, l: 1, benih: 5), ukuran: besar);
      for (var i = 0; i < 3; i++) {
        await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 500)));
        await jalan(t);
        final r = t.getRect(k('tulis-papan')), j = await t.startGesture(r.topLeft + const Offset(4, 4));
        for (var y = 10.0; y < r.height; y += 24) {
          await j.moveTo(r.topLeft + Offset(4, y));
          await j.moveTo(r.topLeft + Offset(r.width - 4, y));
          await j.moveTo(r.topLeft + Offset(r.width - 4, y + 12));
          await j.moveTo(r.topLeft + Offset(4, y + 12));
        }
        await j.up();
        await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 300)));
        await t.pump(const Duration(seconds: 3));
        await jalan(t);
      }
      expect(k('gi-hasil'), findsOneWidget, reason: g);
      await t.pumpWidget(const SizedBox());
    }
    await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 900)));
    await t.pump(const Duration(seconds: 6));
    expect([for (final x in await karya(t)) x.jn].every((x) => x == 'tulis'), isTrue);
    expect(t.takeException(), isNull);
  });

  testWidgets('komik dan cerita', (t) async {
    await tampil(t, const LayarGi(g: 'komik', m: 'anak', l: 2, benih: 5), ukuran: besar);
    for (var i = 0; i < 3; i++) {
      await ketuk(t, k('komik-$i'));
      await t.enterText(k('komik-kata'), 'Assalamu\'alaikum, ini kotak nomor ${i + 1} dengan kalimat yang agak panjang');
      await jalan(t);
    }
    await ketuk(t, k('pil-t1'));
    await ketuk(t, k('komik-pilih-santri'));
    await ketuk(t, k('pil-tempat'));
    await ketuk(t, k('komik-pilih-kamar'));
    expect(t.takeException(), isNull);
    await ketuk(t, k('seni-selesai'));
    await tunggu(t, () => k('karya-simpan').evaluate().isNotEmpty);
    await tutup(t);
    await tampil(t, const LayarGi(g: 'cerita', m: 'anak', l: 1, benih: 5), ukuran: besar);
    await ketuk(t, k('cerita-kocok'));
    await ketuk(t, k('pil-Tiba-tiba'));
    await t.enterText(k('cerita-isi'), 'Tiba-tiba ada kucing yang duduk di atas perahu kecil di tepi sungai.\nIa menunggu bulan.');
    await jalan(t);
    await ketuk(t, k('seni-selesai'));
    await tunggu(t, () => k('karya-simpan').evaluate().isNotEmpty);
    expect([for (final x in await karya(t)) x.jn], ['cerita', 'komik']);
    expect(t.takeException(), isNull);
    await tutup(t);
  });

  testWidgets('Karyaku: rak, PDF berbingkai, buku, dan hapus', (t) async {
    await t.runAsync(() async {
      for (var i = 0; i < 3; i++) {
        final g = await gambarkan(300, 200 + i * 150, (c) => c.drawCircle(const Offset(90, 90), 60, Paint()..color = const Color(0xFFE5493B)));
        await Karyaku.simpan(g, 'Karya ke-${i + 1}', 'gambar');
      }
    });
    final l = await karya(t);
    await tampil(t, const LayarKarya(), ukuran: besar);
    expect(k('karya-${l.first.id}'), findsOneWidget);
    await ketuk(t, k('karya-${l.first.id}'));
    await tunggu(t, () => t.widget<ButtonStyleButton>(k('karya-pdf')).enabled);
    await ketuk(t, k('bingkai-malam'));
    await tunggu(t, () => t.widget<ButtonStyleButton>(k('karya-pdf')).enabled);
    expect(t.takeException(), isNull);
    await ketuk(t, k('karya-hapus'));
    expect((await karya(t)).length, 3);
    await ketuk(t, k('karya-hapus'));
    expect((await karya(t)).length, 2);
    await jalan(t);
    await ketuk(t, k('karya-buku'));
    await ketuk(t, k('karya-buat'));
    await tunggu(t, () => t.widget<ButtonStyleButton>(k('karya-pdf')).enabled);
    expect(t.takeException(), isNull);
    final h = (await t.runAsync(() => halamanPdf(l.take(2).toList(), 'taman', 'Hamba Allah', buku: true, tiap: (_) => true)))!;
    expect(h.length, 3);
    await tutup(t);
  });

  test('PDF tersusun benar', () async {
    final j = Uint8List.fromList(List.filled(500, 7)), b = pdfDariGambar([(j, 100, 140), (j, 100, 140)]), t = latin1.decode(b);
    expect(t.startsWith('%PDF-1.4'), isTrue);
    final awal = int.parse(RegExp(r'startxref\n(\d+)').firstMatch(t)![1]!);
    expect(t.substring(awal, awal + 4), 'xref');
    for (final (i, m) in RegExp(r'(\d{10}) 00000 n ').allMatches(t).indexed) {
      expect(t.substring(int.parse(m[1]!)).startsWith('${i + 1} 0 obj'), isTrue);
    }
    expect(RegExp('/Type /Page ').allMatches(t).length, 2);
  });

  testWidgets('semua lukisan film tampil, bergerak, dan soalnya bisa dijawab', (t) async {
    expect(Film.semua.length, 20);
    for (final n in Film.namaLukisan) {
      await t.pumpWidget(MaterialApp(home: Center(child: LukisanFilm(n))));
      for (var i = 0; i < 6; i++) {
        await t.pump(const Duration(milliseconds: 700));
      }
      expect(t.takeException(), isNull, reason: n);
    }
    await t.pumpWidget(const SizedBox());
    for (final f in Film.semua) {
      await tampil(t, LayarFilm(key: ValueKey(f.id), f), huruf: 1.3, ukuran: const Size(360, 1400));
      expect(t.takeException(), isNull, reason: f.id);
      for (var i = 0; i <= f.ad.length; i++) {
        await ketuk(t, k('film-maju'));
      }
      for (final (i, q) in f.soal.indexed) {
        expect(k('film-soal'), findsOneWidget, reason: '${f.id} soal $i');
        for (final a in q.jns == 'urut' ? q.l : [q.betul]) {
          await ketuk(t, k('film-jawab-$a'));
        }
        await t.pump(const Duration(seconds: 2));
        await jalan(t);
        expect(t.takeException(), isNull, reason: '${f.id} soal $i');
      }
      expect(k('film-selesai'), findsOneWidget, reason: f.id);
      expect(f.sudah, isTrue);
      await t.pumpWidget(const SizedBox());
    }
    await t.pump(const Duration(seconds: 6));
  });
}
