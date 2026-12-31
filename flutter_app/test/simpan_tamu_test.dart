// Simpan permanen tamu: bentuk yang sama dengan web, tidak ada kemajuan yang hilang, dan bisa dihapus sendiri.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/dzikir.dart';
import 'package:muawanahqu/google_masuk.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_simpan_tamu.dart';
import 'package:muawanahqu/maktabah.dart';
import 'package:muawanahqu/tamu.dart';
import 'package:muawanahqu/tamu_simpan.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

class Tiruan implements GudangTamu {
  Map<String, dynamic>? isi;
  String? akun;
  int ditulis = 0;
  @override
  String? get email => akun;
  @override
  String? get nama => akun == null ? null : 'Tamu Contoh';
  @override
  Future<void> siap() async {}
  @override
  Future<void> masuk(String bukti) async => akun = '$bukti@example.com';
  @override
  Future<Map<String, dynamic>?> baca() async => isi;
  @override
  Future<void> tulis(Map<String, dynamic> d) async {
    isi = d;
    ditulis++;
  }

  @override
  Future<void> hapus() async => isi = akun = null;
  @override
  Future<void> keluar() async => akun = null;
}

void main() {
  late Tiruan g;
  Future<void> hpBaru([Map<String, Object> isi = const {}]) async {
    for (final k in Hp.semua().keys.toList()) {
      await Hp.tulis(k, null);
    }
    for (final e in isi.entries) {
      await Hp.tulis(e.key, e.value);
    }
  }

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    await hpBaru();
    SimpanTamu.gudangUji = g = Tiruan();
    Google.buktiUji = () async => 'contoh';
    Data.aktif = null;
    Toko.i.isiUji({});
  });
  tearDown(() {
    SimpanTamu.gudangUji = null;
    Google.buktiUji = null;
  });

  const hp = {
    'mq:fq-simpan': '{"l":["a","b"]}', 'mq:mk-akhir': '{"l":[{"k":"safinah","n":3,"j":"Bab"}]}', 'mq:dzikir.simpan': 'pagi/x/1\nsore/x/2',
    'mq:bt-skor': '{"buru":{"best":8,"n":10}}', 'mq:mk-geser:safinah': '2', 'mq:mk-stb:safinah': '{"1-2":"k"}', 'mq:quran': '{"akhir":{"s":2,"a":5,"t":1}}', 'mq:kuis-gol': 'anak', //
  };

  test('bentuk web dan kembali lagi, tanpa milik akun lain dan pilihan pribadi HP', () {
    final w = bentukWeb({...hp, 'mq:mk-stb:safinah@ust1': '{"9":"k"}', 'mq:kuis-main:w_s1': '{"poin":5}', 'mq:kuis:w_s1:2026-12-28': '{"skor":1}', 'mq:tamu-id': '{"nama":"X"}', 'mq:atur-kunci': 'rahasia'});
    expect(jsonDecode(w['mq:fq-simpan']!), ['a', 'b']);
    expect(jsonDecode(w['mq:dzikir.simpan']!), ['pagi/x/1', 'sore/x/2']);
    expect(jsonDecode(w['mq:bt-skor:buru']!), {'best': 8, 'n': 10});
    expect(jsonDecode(w['mq:mk-geser']!), {'safinah': 2});
    expect(w.keys.where((k) => k.contains('@') || k.contains('w_s1') || k.contains('tamu-id') || k.contains('kunci')), isEmpty);
    expect(bentukHp(w), hp);
  });

  test('gabungan: angka tertinggi, daftar disatukan, hari yang lebih baru menang, coretan beda tahap tidak dicampur', () {
    Object? ambil(Map<String, String> o, String k) => jsonDecode(o[k]!);
    final o = gabungTamu({
      'mq:fq-simpan': '["b","c"]', 'mq:bt-skor:buru': '{"best":9,"n":10}', 'mq:dzikir': '{"tgl":"2026-12-9","selesai":["pagi"]}', 'mq:tj-xp': '{"xp":90,"akhir":"2026-12-09","runtun":7}',
      'mq:mk-geser': '{"safinah":1,"jurumiyah":1}', 'mq:mk-stb:safinah': '{"5":"h"}', 'mq:mk-stb:jurumiyah': '{"1":"h"}', 'mq:kuis-gol': 'remaja', //
    }, {
      'mq:fq-simpan': '["a","b"]', 'mq:bt-skor:buru': '{"best":8,"n":10}', 'mq:dzikir': '{"tgl":"2026-12-31","selesai":["sore"]}', 'mq:tj-xp': '{"xp":20,"akhir":"2026-12-31","runtun":1}',
      'mq:mk-geser': '{"safinah":2}', 'mq:mk-stb:safinah': '{"1":"k"}', 'mq:mk-stb:lain': '{"1":"k"}', //
    });
    expect(ambil(o, 'mq:fq-simpan'), ['b', 'c', 'a']);
    expect(ambil(o, 'mq:bt-skor:buru'), {'best': 9, 'n': 10});
    expect(ambil(o, 'mq:dzikir'), {'tgl': '2026-12-31', 'selesai': ['sore']});
    expect(ambil(o, 'mq:tj-xp'), {'xp': 90, 'akhir': '2026-12-31', 'runtun': 1});
    expect(ambil(o, 'mq:mk-stb:safinah'), {'1': 'k'});
    expect(ambil(o, 'mq:mk-stb:jurumiyah'), {'1': 'h'});
    expect(ambil(o, 'mq:mk-geser'), {'safinah': 2, 'jurumiyah': 1});
    expect(o['mq:kuis-gol'], 'remaja');
  });

  test('HP lama ke HP baru, lalu tidak menulis ulang bila tidak ada yang berubah', () async {
    await hpBaru(hp);
    await NamaTamu.catat('Fulan');
    expect(await SimpanTamu.masuk(), 'Tersimpan permanen');
    expect(SimpanTamu.email, 'contoh@example.com');
    expect((g.isi!.keys.toList()..sort()), ['gol', 'hp', 'isi', 'nama', 'ts']);
    await SimpanTamu.latar();
    expect(g.ditulis, 1);
    // web menulis isi yang sama dengan urutan berbeda, dari perangkat lain
    final web = jsonDecode(g.isi!['isi'] as String) as Map;
    g.isi = {...g.isi!, 'hp': 'lain', 'isi': jsonEncode({for (final k in web.keys.toList().reversed) k: web[k]}), 'ts': (g.isi!['ts'] as int) + 1000};
    await SimpanTamu.latar();
    expect(g.ditulis, 1);

    await hpBaru({'mq:fq-simpan': '{"l":["z"]}'});
    expect(await SimpanTamu.masuk(), 'Data Anda sudah kembali');
    expect(NamaTamu.nama, 'Fulan');
    expect(Hp.peta('mq:fq-simpan')['l'], containsAll(['a', 'b', 'z']));
    expect(AturDzikir.simpanan, ['pagi/x/1', 'sore/x/2']);
    expect(AturKitab.riwayat.single.n, 3);
    expect(g.ditulis, 2);
  });

  test('hapus: akun yang berbeda ditolak, akun yang sama menghapus server dan nama, bukan catatan di HP', () async {
    await hpBaru(hp);
    await SimpanTamu.masuk();
    expect(NamaTamu.nama, 'Tamu Contoh');
    Google.buktiUji = () async => 'orang-lain';
    await expectLater(SimpanTamu.hapusSemua(), throwsA(isA<GagalSimpanTamu>()));
    expect(g.isi, isNotNull);
    Google.buktiUji = () async => 'contoh';
    await SimpanTamu.hapusSemua();
    expect((g.isi, SimpanTamu.tertaut, NamaTamu.nama), (null, false, ''));
    expect(Hp.peta('mq:fq-simpan')['l'], ['a', 'b']);
  });

  testWidgets('lembar simpan tamu: gagal menampilkan sebabnya, berhasil langsung tertaut', (t) async {
    t.view
      ..physicalSize = const Size(320, 900)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    Future<void> tampil(Widget w) => t.pumpWidget(MaterialApp(theme: temaAplikasi(), builder: (_, x) => MediaQuery(data: const MediaQueryData(size: Size(320, 900), textScaler: TextScaler.linear(1.4)), child: x!), home: w));
    bool? hasil;
    await tampil(Scaffold(body: Builder(builder: (c) => TextButton(onPressed: () async => hasil = await lembarSimpanTamu(c), child: const Text('buka')))));
    await t.tap(find.text('buka'));
    await t.pumpAndSettle();
    Google.buktiUji = () async => throw GagalGoogle('Internet terputus. Periksa lalu coba lagi.');
    await t.tap(find.byKey(const Key('simpan-google')));
    await t.pumpAndSettle();
    expect(find.textContaining('Internet terputus'), findsOneWidget);
    Google.buktiUji = () async => 'contoh';
    await t.tap(find.byKey(const Key('simpan-google')));
    await t.pumpAndSettle();
    expect((hasil, SimpanTamu.tertaut), (true, true));
    expect(t.takeException(), isNull);
  });

  testWidgets('ajakan di Beranda tamu: muat di HP kecil, ditutup 30 hari, hilang sesudah tertaut', (t) async {
    t.view
      ..physicalSize = const Size(320, 900)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    var no = 0;
    Future<void> tampil() => t.pumpWidget(MaterialApp(key: ValueKey(no++), theme: temaAplikasi(), builder: (_, x) => MediaQuery(data: const MediaQueryData(size: Size(320, 900), textScaler: TextScaler.linear(1.3)), child: x!), home: const Scaffold(body: Column(children: [AjakSimpanTamu()]))));
    final kartu = find.byKey(const Key('ajak-simpan'));
    await tampil();
    expect(kartu, findsOneWidget);
    expect(t.takeException(), isNull);
    await t.tap(find.byKey(const Key('ajak-simpan-tutup')));
    await t.pump();
    expect(kartu, findsNothing);
    await tampil();
    expect(kartu, findsNothing);
    await Hp.tulis('mq:tamu-tutup', '${DateTime.now().millisecondsSinceEpoch - 31 * 86400000}');
    await tampil();
    expect(kartu, findsOneWidget);
    Google.buktiUji = () async => 'contoh';
    await t.tap(find.byKey(const Key('ajak-simpan-masuk')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('simpan-google')));
    await t.pumpAndSettle();
    expect((SimpanTamu.tertaut, kartu.evaluate().length), (true, 0));
    await Hp.tulis('mq:tamu-tutup', null);
  });
}
