// Data Master dengan akun Admin contoh: santri, akun guru, mengeluarkan santri, arsip, slogan, dan infaq (data di memori).
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/akun_wali.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_kalender.dart';
import 'package:muawanahqu/layar_master.dart';
import 'package:muawanahqu/layar_situs.dart';
import 'package:muawanahqu/layar_tahun.dart';
import 'package:muawanahqu/logika.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final sid = data['santriEdit']!.keys.first;

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = (j['hasil'] as Map)['hari'] as String;
    Toko.i.isiUji({
      ...data,
      for (final k in ['akun', 'profil', 'alumni', 'arsip', 'prestasi', 'raporCatatan', 'jadwal', 'infaqTampil', 'santriRingkas']) k: <String, Dok>{},
      'infaq': {'i1': {'nama': 'Contoh', 'sembunyi': true, 'jml': 50000, 'ts': 1802400000000, 'peran': 'tamu', 'status': 'baru', 'hp': '', 'email': '', 'ket': ''}},
    });
    final s = L.staf('khanza')!;
    Data.aktif = Pengguna(id: 'khanza', wali: false, nama: '${s['nama']}', keterangan: '', menu: const [], tab: const [], peran: peranLayar(L.peran(s)), ajar: L.ajar(s));
  });

  Future<void> jalan(WidgetTester t, [int n = 8]) async {
    for (var i = 0; i < n; i++) {
      await t.pump(const Duration(milliseconds: 80));
    }
  }

  Future<void> bukaLayar(WidgetTester t, Widget w) async {
    t.view.physicalSize = const Size(400, 5200);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    final nav = GlobalKey<NavigatorState>();
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), navigatorKey: nav, home: const Scaffold(body: Text('dasar'))));
    nav.currentState!.push(MaterialPageRoute<void>(builder: (_) => w));
    await jalan(t);
  }

  Future<void> ketuk(WidgetTester t, Finder f) async {
    await t.ensureVisible(f.first);
    await t.pump();
    await t.tap(f.first);
    await jalan(t);
  }

  Future<void> tulis(WidgetTester t, String kunci, String teks) async {
    await t.enterText(find.descendant(of: find.byKey(Key(kunci)), matching: find.byType(TextField)).first, teks);
    await t.pump();
  }

  testWidgets('santri baru: panggilan ditebak, data ringkas dan kunci wali ikut dibuat', (t) async {
    final n = L.daftarSantri.length;
    await bukaLayar(t, const LayarSantriEdit());
    await tulis(t, 'isi-nama', 'Muhammad Fulan Contoh');
    await tulis(t, 'isi-nis', '2699999');
    await ketuk(t, find.text('Simpan'));
    expect(L.daftarSantri.length, n + 1);
    final s = L.daftarSantri.firstWhere((x) => x['nama'] == 'Muhammad Fulan Contoh');
    expect(s['panggilan'], 'Fulan');
    expect(s.containsKey('kode'), isFalse, reason: 'kode akses baru dibuat setelah tanggal lahir diisi');
    expect(L.get('santriRingkas', '${s['id']}')!['kelas'], '7');
    expect(L.get('kodeWali', '2699999${kodeHitung(s)}')!['santri'], s['id']);
  });

  testWidgets('NIS diubah: kunci wali lama dicabut, yang baru dipasang', (t) async {
    final lama = '2600001${kodeHitung(L.santri(sid)!)}';
    await bukaLayar(t, LayarSantriEdit(id: sid));
    await tulis(t, 'isi-nis', '2600777');
    await ketuk(t, find.text('Simpan'));
    final s = L.santri(sid)!;
    expect(s['nis'], '2600777');
    expect(s['kelas'], '8');
    expect(s['halaqah'], 'h1');
    expect(kodeFormatBaru(s['kode']), isTrue);
    expect(L.get('kodeWali', lama), isNull);
    expect(L.get('kodeWali', '2600777${kodeHitung(s)}')!['santri'], sid);
    expect(L.get('santriRingkas', sid)!['milad'], '09-04');
    expect(L.get('santriRingkas', sid)!.containsKey('nis'), isFalse);
    expect(L.all('log').where((x) => x['col'] == 'santriEdit'), hasLength(1));
  });

  testWidgets('akun guru baru: sidik sandi tersimpan, tidak masuk riwayat', (t) async {
    await bukaLayar(t, const LayarAkunEdit());
    await tulis(t, 'isi-nama', 'Ust. Ahmad Contoh, S.Pd');
    await tulis(t, 'isi-username', 'ahmadc');
    await ketuk(t, find.text('Simpan'));
    final s = L.daftarStaf.firstWhere((x) => x['username'] == 'ahmadc'), h = sidik('ahmadc:ahmad123');
    expect(s['roles'], ['guru_mapel']);
    expect(L.get('akun', 'ahmadc')!['hash'], h);
    expect(find.textContaining('ahmad123'), findsOneWidget);
    expect(jsonEncode([for (final x in L.all('log')) x]), isNot(contains(h)));
  });

  testWidgets('santri dikeluarkan: arsip tersimpan, akun wali ditutup, bisa diaktifkan lagi', (t) async {
    final nama = L.namaSantri(sid);
    await bukaLayar(t, LayarSantriEdit(id: sid));
    await ketuk(t, find.text('Keluarkan santri'));
    await ketuk(t, find.byKey(const Key('pil-pindah')));
    await ketuk(t, find.byKey(const Key('keluarkan')));
    expect(L.santri(sid), isNull);
    final d = L.get('santriEdit', sid)!, a = L.get('arsip', idArsip(tahunIni(), sid))!;
    expect((d['keluar'] as Map)['jenis'], 'pindah');
    expect(a['nama'], nama);
    expect(a['hasil'], 'Pindah');
    expect((a['sem'] as Map).keys, containsAll(['g', 'n']));
    expect(L.get('santriRingkas', sid), isNull);
    await bukaLayar(t, LayarArsipRinci(sid: sid));
    await ketuk(t, find.text('Aktifkan lagi'));
    await ketuk(t, find.byKey(const Key('ya')));
    expect(L.namaSantri(sid), nama);
    expect(L.get('santriEdit', sid)!.containsKey('keluar'), isFalse);
  });

  test('usulan kenaikan kelas dan hitungan seolah kelas lama', () {
    Dok s(String k) => {'id': 'x', 'kelas': k, 'asrama': 'a1', 'halaqah': 'h1'};
    expect(rencanaNaik(s('7'), null).kelas, '8');
    expect(rencanaNaik(s('7'), null).kurang, isEmpty);
    expect(rencanaNaik(s('8'), null).kurang, ['kelas', 'asrama']);
    expect(rencanaNaik(s('8'), {'kelas': '9A'}).kurang, ['asrama']);
    expect(rencanaNaik(s('9A'), null).kelas, 'lulus');
    final asli = L.get('santriEdit', sid)!;
    expect(L.intip({...asli, 'kelas': '7'}, () => L.santri(sid)!['kelas']), '7');
    expect(L.santri(sid)!['kelas'], '8');
  });

  testWidgets('slogan ditambah, infaq ditandai masuk tanpa membuka nama', (t) async {
    await bukaLayar(t, const LayarSlogan());
    final n = daftarSlogan().length;
    await ketuk(t, find.text('Tambah kalimat'));
    await tulis(t, 'slogan-t', 'Kalimat contoh');
    await ketuk(t, find.byKey(const Key('slogan-simpan')));
    expect(daftarSlogan().length, n + 1);
    await bukaLayar(t, const LayarInfaqAdmin());
    await ketuk(t, find.text('Contoh'));
    await ketuk(t, find.byKey(const Key('infaq-simpan')));
    expect(L.get('infaq', 'i1')!['status'], 'masuk');
    expect(L.get('infaqTampil', 'i1')!['nama'], 'Hamba Allah');
  });

  testWidgets('kalender dibuka Admin', (t) async {
    await bukaLayar(t, const LayarKalender());
    expect(t.takeException(), isNull);
  });
}
