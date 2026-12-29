// Silabus: pekan menurut Kalender, rencana, kemajuan, dan alur susun → ajukan → revisi → setujui, sama dengan web (test/silabus.mjs).
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_silabus.dart';
import 'package:muawanahqu/silabus.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final staf = {for (final d in ((j['data'] as Map)['staffEdit'] as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()};
  Dok b(String id, [int jp = 1, Object pekan = '']) => {'id': id, 'bab': '', 'materi': 'Materi $id', 'tujuan': '', 'jp': jp, 'pekan': pekan};
  Dok jur(String t, Dok o) => {'mapel': 'fiqih', 'kelas': '7', 'tanggal': t, 'materi': 'x', 'status': <String, dynamic>{}, ...o};
  final butir = [b('a', 1, 1), b('b', 2, 3), b('c', 1, 4), b('d', 1, 10)];
  Dok sil(List<Dok> l, [String status = 'disetujui']) => {'mapel': 'fiqih', 'kelas': '7', 'tp': '2026-2027', 'smt': 'genap', 'v': 2, 'status': status, 'butir': l};

  void isi({Map<String, Dok> kalender = const {}, Map<String, Dok> silabus = const {}, Map<String, Dok> absen = const {}}) => Toko.i.isiUji({
        for (final k in ['santriEdit', 'jadwal', 'log']) k: <String, Dok>{},
        'staffEdit': {...staf},
        'kalender': {...kalender},
        'silabus': {...silabus},
        'absenKelas': {...absen},
      });
  void masuk(String id) {
    final s = L.staf(id)!;
    Data.aktif = Pengguna(id: id, wali: false, nama: '${s['nama']}', keterangan: '', menu: const [], tab: const [], peran: L.peran(s), ajar: L.ajar(s));
  }

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = '2026-12-29';
    isi();
  });

  test('semester, pekan, dan rencana', () {
    expect([smtKerja(), smtKode('2026-12-18'), smtKerja('2026-12-10'), silabusId('fiqih', '7')], ['genap', 'ganjil', 'ganjil', '2026-2027_genap_fiqih_7']);
    var pk = pekanSilabus('fiqih', '7', 'genap');
    int temu(List<Pekan> l) => l.fold(0, (a, p) => a + p.temu.length);
    final temu0 = temu(pk);
    expect((pk[0].dari, pk[0].sampai), ('2027-01-04', '2027-01-10'));
    expect(pk[0].temu, ['2027-01-04', '2027-01-08']);
    isi(kalender: {'x': {'nama': 'Libur uji', 'mulai': '2027-01-11', 'selesai': '2027-01-17', 'jenis': 'pondok', 'pondok': '29'}});
    pk = pekanSilabus('fiqih', '7', 'genap');
    expect(pk[1].temu, isEmpty);
    expect(pk[1].libur, contains('Libur uji'));
    expect(pekanSilabus('fiqih', '9A', 'genap')[1].temu, isNotEmpty);
    expect(temu0 - temu(pk), 2);
    final r = susunRencana([b('a', 1, 1), b('b', 2, 2), b('c')], pk);
    expect([r[0].pekan, r[1].pekan], [1, 3], reason: 'patokan di pekan libur pindah ke pekan berikutnya');
    expect([r[1].dari, r[1].sampai], pk[2].temu);
    final rr = susunRencana([for (var i = 0; i < 10; i++) b('m$i')], pk);
    expect([for (var i = 1; i < 10; i++) rr[i].dari.compareTo(rr[i - 1].dari) >= 0], everyElement(isTrue));
    expect(rr.last.sampai, pk.expand((p) => p.temu).last);
    expect(rr.any((x) => x.pekan == 2), isFalse);
    expect(susunRencana([for (var i = 0; i < 90; i++) b('z$i')], pk).every((x) => x.dari.isNotEmpty && x.sampai.isNotEmpty), isTrue);
  });

  test('kemajuan dari jurnal', () {
    final id = silabusId('fiqih', '7', 'genap'), idg = silabusId('fiqih', '7', 'ganjil');
    final absen = {
      '1': jur('2027-01-04', {'silabus': ['a'], 'capai': 'tuntas'}),
      '2': jur('2027-01-18', {'silabus': ['b'], 'capai': 'sebagian', 'capaiPer': {'b': 'sebagian'}}),
      '3': jur('2027-01-25', {'materi': 'materi C'}),
      '4': jur('2027-01-29', {'materi': 'Lain sekali'}),
    };
    L.tglUji = '2027-02-03';
    isi(silabus: {id: sil(butir)}, absen: absen);
    var p = progresSilabus('fiqih', '7');
    expect(p.tuntas, {'a', 'c'});
    expect(p.telat, {'b'});
    expect([p.sebagian, p.luar], [1, 1]);
    expect(p.nada, ('Tertinggal 1 materi', 'red'));
    expect(progresSilabus('fiqih', '7', smt: 'genap', tgl: '2027-01-10').selesai, 1);
    isi(silabus: {id: sil([for (final x in butir) x['id'] == 'b' ? {...x, 'selesai': '2027-02-01'} : x]), idg: {...sil([b('g1', 1, 1), b('g2', 1, 21)], 'draf')..remove('v'), 'smt': 'ganjil'}}, absen: absen);
    p = progresSilabus('fiqih', '7');
    expect([p.selesai, p.tertinggal], [3, 0]);
    expect(progresSilabus('fiqih', '7', smt: 'ganjil').telat, {'g2'}, reason: 'sebelum aplikasi dipakai tidak disebut tertinggal');
    expect(statusSilabus(L.get('silabus', idg)), 'diajukan');
    expect([statusUbah(sil(butir), false), statusUbah(sil(butir), true), statusUbah(null, false), statusUbah(sil(butir, 'revisi'), false)], ['diajukan', 'disetujui', 'draf', 'revisi']);
    expect([for (final x in sumberSalin('fiqih', '7', 'genap')) x['smt']], ['ganjil']);
    expect(sumberSalin('fiqih', '9A', 'genap'), hasLength(2));
  });

  test('tempel, ganti, dan salin', () {
    final t = uraiTempel('Bab\tMateri\tTujuan\n1. Tayammum\nBab 2 | Wudhu | Bisa wudhu | 3 | 4\n\tAir suci\n\n');
    expect([for (final x in t) [x['bab'], x['materi'], x['jp'], x['pekan']]], [['', 'Tayammum', 1, ''], ['Bab 2', 'Wudhu', 3, 4], ['', 'Air suci', 1, '']]);
    expect([for (final x in gantiButir(butir, uraiTempel('MATERI A\nBaru'))) x['id'] == 'a'], [true, false]);
    final s = salinButir([{...b('a', 2, 5), 'selesai': '2027-01-01'}], false).single;
    expect([s['id'] != 'a', s['selesai'], s['pekan'], s['jp']], [true, null, '', 2]);
  });

  testWidgets('guru menyusun dan mengajukan, Wadir minta revisi lalu menyetujui', (t) async {
    final guru = staf.entries.firstWhere((e) => L.ajar(e.value).isNotEmpty && !L.peran(e.value).contains('wadir_kurikulum') && L.mudirPondok(L.peran(e.value), null) == null);
    final wadir = staf.entries.firstWhere((e) => L.peran(e.value).contains('wadir_kurikulum') && !L.ajar(e.value).contains(L.ajar(guru.value).first)).key;
    final (mapel, kelas) = L.ajar(guru.value).first;
    final id = silabusId(mapel, kelas);
    Future<void> jalan([int n = 8]) async {
      for (var i = 0; i < n; i++) {
        await t.pump(const Duration(milliseconds: 80));
      }
    }

    Future<void> ketuk(String k) async {
      await t.ensureVisible(find.byKey(Key(k)).last);
      await t.pump();
      await t.tap(find.byKey(Key(k)).last);
      await jalan();
    }

    Future<void> bukaLayar(Widget w) async {
      t.view.physicalSize = const Size(400, 4200);
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.reset);
      await t.pumpWidget(const SizedBox());
      await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: w));
      await jalan();
    }

    Future<void> tulis(String k, String teks) async {
      await t.enterText(find.descendant(of: find.byKey(Key(k)), matching: find.byType(TextField)), teks);
      await t.pump();
    }

    masuk(guru.key);
    await bukaLayar(LayarSilabusEdit(mapel: mapel, kelas: kelas));
    expect(find.text('Masukkan materinya'), findsOneWidget, reason: 'panduan untuk yang baru pertama menyusun');
    await ketuk('cara-tempel');
    await tulis('tempel', 'Bab 1 | Macam-macam air | | 2\nTata cara wudhu\nTayammum');
    await ketuk('tempel-masuk');
    expect([for (final x in butirDari(L.get('silabus', id))) x['materi']], ['Macam-macam air', 'Tata cara wudhu', 'Tayammum']);
    expect(statusSilabus(L.get('silabus', id)), 'draf');
    await ketuk('materi-1');
    await tulis('butir-jp', '3');
    await ketuk('butir-simpan');
    expect(butirDari(L.get('silabus', id))[1]['jp'], 3);
    await ketuk('silabus-ajukan');
    expect(statusSilabus(L.get('silabus', id)), 'diajukan');

    masuk(wadir);
    await bukaLayar(const LayarSilabus());
    expect(find.byKey(const Key('silabus-periksa')), findsOneWidget);
    expect(jumlahPeriksa(), 1);
    await ketuk('silabus-$mapel-$kelas');
    await ketuk('silabus-revisi');
    await tulis('revisi', 'Tambahkan materi najis');
    await ketuk('revisi-kirim');
    expect(statusSilabus(L.get('silabus', id)), 'revisi');

    masuk(guru.key);
    expect(jumlahRevisi(), 1);
    await bukaLayar(LayarSilabusEdit(mapel: mapel, kelas: kelas));
    expect(find.text('Tambahkan materi najis'), findsOneWidget);
    await ketuk('silabus-ajukan');

    masuk(wadir);
    await bukaLayar(LayarSilabusEdit(mapel: mapel, kelas: kelas));
    await ketuk('silabus-setuju');
    expect(statusSilabus(L.get('silabus', id)), 'disetujui');
    expect((L.get('silabus', id)!['setuju'] as Map)['oleh'], wadir);

    // guru mengubah yang sudah disetujui: diajukan lagi
    masuk(guru.key);
    await bukaLayar(LayarSilabusEdit(mapel: mapel, kelas: kelas));
    await ketuk('tambah-materi');
    await ketuk('cara-ketik');
    await tulis('butir-materi', 'Najis dan cara mencucinya');
    await ketuk('butir-simpan');
    expect(statusSilabus(L.get('silabus', id)), 'diajukan');
    expect(butirDari(L.get('silabus', id)), hasLength(4));
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });
}
