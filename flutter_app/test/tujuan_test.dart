// Tombol yang menuju bacaan harus sampai ke tempat persisnya, bukan ke menu umumnya (permintaan pemilik 30 Des 2026).
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/dzikir.dart';
import 'package:muawanahqu/fiqih.dart';
import 'package:muawanahqu/ikon.dart';
import 'package:muawanahqu/kartu_beranda.dart';
import 'package:muawanahqu/layar_absen.dart';
import 'package:muawanahqu/layar_baca_kitab.dart';
import 'package:muawanahqu/layar_baca_quran.dart';
import 'package:muawanahqu/layar_bap.dart';
import 'package:muawanahqu/layar_dzikir.dart';
import 'package:muawanahqu/layar_kabar.dart';
import 'package:muawanahqu/layar_mapel.dart';
import 'package:muawanahqu/layar_notif.dart';
import 'package:muawanahqu/layar_rapor.dart';
import 'package:muawanahqu/layar_setoran.dart';
import 'package:muawanahqu/layar_sholat.dart';
import 'package:muawanahqu/layar_story.dart';
import 'package:muawanahqu/maktabah.dart';
import 'package:muawanahqu/rujukan.dart';
import 'package:muawanahqu/teks_kitab.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan;

final _bukanHuruf = RegExp('[^\u0621-\u064A]');
String polos(String s) => s.replaceAll(_bukanHuruf, '').replaceAll(RegExp('[\u0623\u0625\u0622]'), '\u0627');

void main() {
  setUpAll(() async {
    // huruf aslinya, karena lebar kolom rapor mengikuti lebar tulisan
    for (final f in jsonDecode(await rootBundle.loadString('FontManifest.json')) as List) {
      final l = FontLoader('${f['family']}');
      for (final x in f['fonts'] as List) {
        l.addFont(rootBundle.load('${x['asset']}'));
      }
      await l.load();
    }
  });
  setUp(() {
    rootBundle.clear();
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
    Data.aktif = null;
    Toko.i.isiUji({'kalender': {}});
  });

  final harian = jsonDecode(File('assets/harian.json').readAsStringSync()) as Map<String, dynamic>;

  Future<({int i, List<Tanda> l, List<HalamanKitab> hal})?> tanda(String k, int n, int? blok, Kutipan q) async {
    final asli = await Maktabah.buka(k), hal = await Maktabah.halaman(k), t = Maktabah.letak(hal, asli, n, blok), r = cariRujukan(hal, t.i, t.blok, q);
    return r == null ? null : (i: r.i, l: r.l, hal: hal);
  }

  test('Hari ini: semua doa dan kalam sampai ke bacaannya', () async {
    await Dzikir.muat();
    final salah = <String>[];
    for (final x in harian['bacaan'] as List) {
      final set = Dzikir.set('${x[0]}', '${x[1] ?? ''}'), i = (x[2] as num).toInt();
      if (set == null || i >= set.isi.length || polos('${set.isi[i]['arab']}') != polos('${x[4]}')) salah.add('doa ${x[3]}');
    }
    for (final x in harian['kalam'] as List) {
      final r = await tanda('${x[0]}', (x[1] as num).toInt(), (x[2] as num?)?.toInt(), Kutipan(ar: '${x[3]}', tr: '${x[4]}'));
      final teks = r == null ? '' : [for (final t in r.l) kataArab(r.hal[r.i].blok[t.j].arab).sublist(t.a, t.b + 1).join(' ')].join(' ');
      final a = polos(teks), b = polos('${x[3]}');
      if (!b.contains(a) || a.length < b.length * .85) salah.add('kalam ${x[0]} ${x[1]}');
    }
    expect(salah, isEmpty);
  });

  test('rujukan kitab di jawaban fiqih punya stabilo di bagian yang dikutip', () async {
    await Fiqih.muat();
    var semua = 0, dapat = 0;
    final salah = <String>[], perKitab = <String, List<int>>{};
    for (var i = 0; i < Fiqih.soal.length; i += 23) {
      final s = Fiqih.soal[i], j = await Fiqih.jawaban(s);
      for (final d in [...j.dasar, ...j.luas]) {
        if (d.ar.isEmpty) continue;
        semua++;
        final r = await tanda(d.k, d.n, d.b, Kutipan(ar: d.ar, tr: d.tr));
        final p = perKitab.putIfAbsent(d.k, () => [0, 0]);
        p[1]++;
        if (r == null) {
          salah.add('${s.id} ${d.k}:${d.n}');
          continue;
        }
        p[0]++;
        dapat++;
      }
    }
    debugPrint('stabilo $dapat dari $semua; tidak ketemu: ${salah.take(12)}');
    expect(dapat / semua, greaterThan(.97));
    var tepat = 0;
    for (final s in Fiqih.soal.where((s) => !s.id.startsWith('b-'))) {
      final j = await Fiqih.jawaban(s);
      for (final r in [...j.rujukan, ...j.banding, ...?j.kutip?.ruj]) {
        if (r.tepat.isEmpty) continue;
        tepat++;
        if (await tanda(r.k, r.n, null, Kutipan(tepat: r.tepat)) == null) salah.add('TEPAT ${r.k}:${r.n} ${r.tepat}');
      }
    }
    expect(salah.where((x) => x.startsWith('TEPAT')), isEmpty);
    expect(tepat, greaterThan(0));
  });

  testWidgets('Hari ini: tombolnya membuka ayat, doa, dan halaman kitabnya', (t) async {
    t.view
      ..physicalSize = const Size(412, 892)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), home: Scaffold(body: ListView(children: const [KartuHariIni()]))));
    for (var i = 0; i < 10; i++) {
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 40)));
      await t.pump(const Duration(milliseconds: 100));
    }
    for (final (i, tab, jenis) in [(0, 'Ayat', LayarQuranAyat), (1, 'Doa', LayarBacaDzikir), (2, 'Kalam', LayarBacaKitab)]) {
      await t.tap(find.text(tab));
      await t.pumpAndSettle();
      final tombol = find.byKey(Key('hari-ini-buka-$i'));
      await t.ensureVisible(tombol);
      await t.pumpAndSettle();
      await t.tap(tombol);
      await jalan(t);
      expect(find.byType(jenis), findsOneWidget, reason: tab);
      if (i == 2) expect(t.widget<LayarBacaKitab>(find.byType(LayarBacaKitab)).kutip.ar, isNotEmpty);
      Navigator.of(t.element(find.byType(jenis))).pop();
      await jalan(t);
      await t.pump(const Duration(seconds: 1));
    }
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 5));
  });

  test('ikon bagikan memakai gambar bagikan, bukan gambar buka', () {
    expect(namaIkonGaris(Icons.ios_share), 'share');
    expect(namaIkonGaris(Icons.share_outlined), 'share');
  });

  test('notifikasi menuju isi yang dikabarkan', () {
    Toko.i.isiUji({
      'kalender': {},
      'staffEdit': {'u1': {'nama': 'Ust. Contoh', 'roles': ['halaqah', 'mapel']}},
      'santriEdit': {'s1': {'nama': 'Santri Contoh', 'kelas': '8'}},
      'halaqahEdit': {'h1': {'nama': 'Contoh', 'guru': 'u1'}},
    });
    Widget? ke(String s, Map<String, Object> p, [String k = 'x']) => layarNotif({'k': k, 'b': jsonEncode({'s': s, 'p': p})});
    Data.aktif = Pengguna(id: 'u1', wali: false, nama: 'Ust. Contoh', keterangan: '', menu: const [], tab: const [], peran: const ['halaqah', 'mapel']);
    expect(ke('kabar', {'id': 'peng-1'}), isA<LayarKabarSatu>());
    expect(ke('story', {'oleh': 'u1'}), isA<LayarStory>());
    expect(ke('sholat', {}), isA<LayarSholat>());
    final kelas = ke('absenKelas', {'jid': 'j1', 'kelas': '8', 'mapel': 'it'}, 'kb:j1:2026-12-29');
    expect(kelas, isA<LayarAbsenKelas>().having((x) => x.tanggal, 'tanggal', '2026-12-29'));
    expect(ke('jurnalKelas', {'jid': 'j1', 'kelas': '8', 'mapel': 'it'}, 'kj:j1:2026-12-29'), isA<LayarJurnal>());
    expect(ke('absenHalaqah', {'sesi': 'shubuh', 'ganti': 'h1'}), isA<LayarAbsen>().having((x) => x.sesiAwal, 'sesi', 'shubuh').having((x) => x.halaqah, 'halaqah', 'h1'));
    expect(ke('ziyadah', {}), isA<DaftarSetor>().having((x) => x.jenis, 'jenis', 'ziyadah'));
    expect(ke('murojaah', {}), isA<DaftarSetor>().having((x) => x.jenis, 'jenis', 'murojaah'));
    Data.aktif = Pengguna(id: 'w_s1', wali: true, nama: 'Wali', keterangan: '', menu: const [], tab: const []);
    expect(ke('bapView', {'id': 'b1'}, 'bapw:b1'), isA<LayarBap>());
    expect(ke('absenKelas', {'jid': 'j1', 'kelas': '8', 'mapel': 'it'}), isNull, reason: 'wali tidak mengabsen');
    Data.aktif = null;
  });

  testWidgets('nilai rapor: kolom lurus dan sama lebar, urut juz lalu surah, nama utuh', (t) async {
    final isi = [for (final k in ['78', '2', 'j30', '83', 'j1', '109', '86', 'j29', '1', '18']) (kunci: k.startsWith('j') ? k : 's:$k', nilai: k == '2' ? 60 : 88)];
    for (final (lebar, huruf, kolom) in const [(328.0, 1.0, 3), (328.0, 1.5, 2), (700.0, 1.0, 5)]) {
      t.view
        ..physicalSize = Size(lebar, 1200)
        ..devicePixelRatio = 1;
      addTearDown(t.view.reset);
      await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), home: MediaQuery(data: MediaQueryData(textScaler: TextScaler.linear(huruf)), child: Scaffold(body: KisiNilai(isi)))));
      expect(t.takeException(), isNull);
      final nama = [for (final e in find.byType(Text).evaluate()) (e.widget as Text).data!].where((x) => x.length > 1).toList();
      expect(nama, ['Juz 1', 'Juz 29', 'Juz 30', 'Al-Fatihah', 'Al-Baqarah', 'Al-Kahf', "An-Naba'", 'Al-Mutaffifin', 'At-Tariq', 'Al-Kafirun']);
      final kotak = [for (final e in find.descendant(of: find.byType(KisiNilai), matching: find.byWidgetPredicate((w) => w is Container && w.decoration != null)).evaluate()) t.getRect(find.byWidget(e.widget))];
      expect(kotak.map((r) => r.left.round()).toSet().length, kolom, reason: '$lebar x $huruf');
      expect(kotak.map((r) => r.width.round()).toSet().length, 1);
      for (final x in nama) {
        final f = find.text(x), r = t.getRect(find.ancestor(of: f, matching: find.byWidgetPredicate((w) => w is Container && w.decoration != null)).first);
        final p = t.renderObject(find.descendant(of: f, matching: find.byType(RichText))) as dynamic;
        expect(t.getTopLeft(f).dx + (p.getMaxIntrinsicWidth(double.infinity) as double), lessThan(r.right - 10), reason: '$x utuh ($lebar x $huruf)');
      }
    }
  });
}
