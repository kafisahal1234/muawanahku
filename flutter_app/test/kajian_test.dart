// Artikel dan Video Islami: gabungan daftar server dan pilihan Admin, video berseri, simpanan, dan layarnya rapi.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kajian.dart';
import 'package:muawanahqu/layar_artikel.dart';
import 'package:muawanahqu/layar_video.dart';
import 'package:muawanahqu/pemutar_video.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

String vid(int i) => 'contohvid${'$i'.padLeft(2, '0')}';
void main() {
  final kini = DateTime.now().millisecondsSinceEpoch, kat = kategoriKajian.keys.toList();
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
    Toko.i.isiUji({
      'video': {
        'daftar': {'item': [
          for (var i = 0; i < 30; i++) {'i': vid(i), 'j': i < 4 ? 'Kajian Fiqih Shalat Part ${4 - i}: rukun dan syaratnya' : 'Kajian contoh nomor $i tentang adab menuntut ilmu dan menjaga shalat berjamaah', 's': i < 4 || i.isEven ? 'nu' : 'uah', 'k': kat[i < 4 ? 1 : i % kat.length], 't': kini - i * 7200000},
        ]},
        'manual': {'item': [{'i': vid(90), 'j': 'Pilihan contoh', 's': 'admin', 'sn': 'Channel Contoh', 'k': 'tajwid', 't': kini, 'm': 1, 'p': 1}], 'sembunyi': [vid(9)]},
      },
      'artikel': {
        'daftar': {'item': [for (var i = 0; i < 40; i++) {'i': 'a$i', 'j': 'Artikel contoh nomor $i tentang keutamaan shalat malam dan bersedekah di bulan mulia', 'u': 'https://nu.or.id/contoh/$i', 's': i.isEven ? 'nu' : 'mui', 'k': kat[i % kat.length], 't': kini - i * 9000000}]},
        'manual': {'item': [{'i': 'm1', 'j': 'Artikel tambahan', 'u': 'https://mui.or.id/x', 's': 'mui', 'k': 'doa', 't': kini, 'm': 1}, {'i': 'm2', 'j': 'Sama', 'u': 'http://www.nu.or.id/contoh/3/', 's': 'nu', 'k': 'doa', 't': kini, 'm': 1}]},
      },
    });
    await ArtikelIslami.muatFoto();
    await Hp.siap();
  });

  test('daftar, seri, tautan, dan simpanan', () async {
    expect(VideoIslami.semua.length, 30, reason: '30 + 1 tambahan - 1 disembunyikan');
    expect(VideoIslami.semua.any((v) => v.i == vid(9)), isFalse);
    expect(VideoIslami.pilihan.single.i, vid(90));
    expect([for (final x in VideoIslami.seri(vid(0))!) x.n], [1, 2, 3, 4]);
    expect(VideoIslami.nomorSeri('Kajian Kitab #5')?.$1, 5);
    expect(VideoIslami.nomorSeri('Doa pagi hari'), isNull);
    expect(ArtikelIslami.semua.length, 41, reason: 'tautan yang sama tidak tampil dua kali');
    expect(idYoutube('https://youtu.be/abcdefghijk?t=3'), 'abcdefghijk');
    expect(idYoutube('https://www.youtube.com/watch?v=abcdefghijk'), 'abcdefghijk');
    expect(idYoutube('https://contoh.id/watch?v=abcdefghijk'), isEmpty);
    expect(sumberTautan('https://jatim.nu.or.id/x'), 'nu');
    expect(sumberTautan('https://nu.or.id.contoh.com/x'), isEmpty);
    final v = VideoIslami.semua.first;
    VideoIslami.catat(v, 100, 400);
    expect(VideoIslami.persen(v.i), .25);
    expect(VideoIslami.lanjutDetik(v.i), 100);
    expect(VideoIslami.lanjutkan.map((x) => x.i), contains(v.i));
    VideoIslami.catat(v, 400, 400, selesai: true);
    expect(VideoIslami.selesai(v.i), isTrue);
    expect(VideoIslami.gantiSimpan(v), isTrue);
    await pumpEventQueue();
    expect(VideoIslami.tersimpan.single.judul, v.judul);
    for (final a in ArtikelIslami.semua.take(4)) {
      ArtikelIslami.tandaiDibaca(a);
    }
    expect(ArtikelIslami.minat, hasLength(2));
    expect(ArtikelIslami.foto, isNotEmpty);
  });

  for (final (h, u) in const [(1.0, Size(360, 780)), (1.5, Size(360, 780)), (1.0, Size(800, 1100))]) {
    testWidgets('layar kajian rapi (huruf $h, lebar ${u.width.round()})', (t) async {
      final v = VideoIslami.semua[2], a = ArtikelIslami.semua[4];
      for (final w in <Widget>[const LayarVideo(), const LayarVideo(kategori: 'fiqih'), LayarTonton(v: v), const LayarArtikel(), const LayarArtikel(kategori: 'doa'), LayarArtikelIsi(a: a)]) {
        await tampil(t, w, huruf: h, ukuran: u);
        for (var i = 0; i < 3; i++) {
          await t.dragFrom(Offset(u.width / 2, u.height * .7), const Offset(0, -420));
          await jalan(t);
        }
        expect(find.byType(ErrorWidget), findsNothing);
        await t.pumpWidget(const SizedBox());
      }
      PemutarVideo.tutup();
    });
  }

  testWidgets('menonton lalu kembali: video mengecil, bisa dibuka lagi, dan ditutup', (t) async {
    final navigasi = GlobalKey<NavigatorState>();
    t.view.physicalSize = const Size(360, 780);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(
      navigatorKey: navigasi,
      builder: (context, anak) => LapisVideo(child: anak!, buka: (v) => navigasi.currentState!.push(MaterialPageRoute<void>(builder: (_) => LayarTonton(v: v)))),
      home: const LayarVideo(),
    ));
    await jalan(t);
    await t.enterText(find.byKey(const Key('cari-kajian')), 'part 2');
    await jalan(t);
    await t.tap(find.byKey(Key('baris-${vid(2)}')));
    await jalan(t);
    expect(PemutarVideo.kini.value?.i, vid(2));
    expect(PemutarVideo.tempat.value, isNotNull);
    expect(find.byKey(const Key('video-kecil')), findsNothing);
    expect(PemutarVideo.berikut?.i, vid(1), reason: 'bagian seri sesudahnya');
    await t.tap(find.byKey(const Key('kembali')).last);
    await jalan(t);
    expect(find.byKey(const Key('video-kecil')), findsOneWidget);
    await t.tap(find.byKey(const Key('video-kecil')));
    await jalan(t);
    expect(find.byKey(const Key('judul-video')), findsOneWidget);
    await t.tap(find.byKey(const Key('tutup-video')));
    await jalan(t);
    expect(PemutarVideo.kini.value, isNull);
  });
}
