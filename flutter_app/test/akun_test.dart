// Tab Akun: semua layar rapi; profil, sandi, kunci aplikasi, penilaian, dan permintaan hapus akun tersimpan dengan benar.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kunci.dart';
import 'package:muawanahqu/layar_akun.dart';
import 'package:muawanahqu/layar_bantuan.dart';
import 'package:muawanahqu/logika.dart' show sidik;
import 'package:muawanahqu/menu.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final sid = data['santriEdit']!.keys.first;

  void masuk(String id) {
    if (id.startsWith('w_')) {
      Data.aktif = Pengguna(id: id, wali: true, nama: 'Ananda', keterangan: 'Wali santri', menu: menuWali(), tab: tabWali);
      return;
    }
    final s = data['staffEdit']![id]!;
    Data.aktif = Pengguna(id: id, wali: false, nama: '${s['nama']}', keterangan: 'Ustadz', menu: const [], tab: const [], peran: [for (final r in s['roles'] as List) '$r'], pondok: s['pondok'] as String?, ajar: const []);
  }

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    Berkas.sumberUji = dariRepo;
    L.tglUji = (j['hasil'] as Map)['hari'] as String;
    Kunci.ujiPeriksa = () async => true;
    Kunci.lepas();
    await Hp.tulis('mq:sidik-kunci', null);
    await Hp.tulis('mq:ulasan-ku', null);
    Toko.i.isiUji({
      for (final k in ['kalender', 'jadwal', 'pengumuman', 'izinGuru', 'nilaiMapel', 'tahsin', 'mutabaah', 'absenKelas', 'izin', 'bap', 'setoran', 'absenHalaqah', 'log', 'ulasan', 'hapusAkun', 'akun']) k: <String, Map<String, dynamic>>{},
      ...data,
      'staffEdit': {for (final e in data['staffEdit']!.entries) e.key: {...e.value, 'username': e.key, 'sandiHash': sidik('${e.key}:contoh123')}},
      'profil': {'yudistira': {'hobi': 'Membaca', 'tglLahir': '1990-03-05', 'jk': 'L', 'hp': '081200000000'}},
      'ulasanRingkas': {'ringkas': {'n': 3, 'rata': 4.7, 'b': [0, 0, 0, 1, 2], 'item': [{'n': 'Wali santri', 'j': 'wali', 'b': 5, 't': 'Mudah dipakai', 'ts': 1802400000000, 'r': 'Terima kasih'}]}},
    });
  });

  Widget akun() => Scaffold(body: SingleChildScrollView(child: IsiAkun(p: Data.aktif!, keluar: () {}, buka: (_) {})));

  for (final h in const [1.0, 1.5]) {
    testWidgets('layar akun rapi (huruf $h)', (t) async {
      final gagal = <String>[];
      for (final id in ['yudistira', 'khanza', 'w_$sid']) {
        masuk(id);
        final staf = !id.startsWith('w_');
        for (final e in <String, Widget>{
          'akun': akun(),
          'lainnya': const LayarAkunLainnya(),
          'bantuan': const LayarBantuan(),
          'panduan': const LayarPanduanSingkat(),
          'panduan menu': const LayarPanduanMenu(),
          'yang baru': const LayarYangBaru(),
          'privasi': const LayarPrivasi(),
          'tentang': const LayarTentang(),
          'penyimpanan': const LayarPenyimpanan(),
          'ulasan': const LayarUlasan(),
          'hapus': const LayarHapusAkun(),
          'kunci': const LayarKunci(),
          if (staf) ...{
            'profil': const LayarProfilSaya(),
            'ubah profil': const LayarUbahProfil(pr: {'jk': 'L'}),
            'keamanan': const LayarKeamanan(),
            'sandi': LayarUbahSandi(u: id, ov: const {}),
            'riwayat': const LayarRiwayatSaya(),
          },
        }.entries) {
          await tampil(t, e.value, huruf: h, ukuran: Size(360, h == 1 ? 6000 : 780));
          for (var i = 0; h > 1 && i < 4; i++) {
            await t.dragFrom(const Offset(180, 560), const Offset(0, -420));
            await t.pump(const Duration(milliseconds: 60));
          }
          final x = t.takeException();
          if (x != null) gagal.add('$id ${e.key}: ${'$x'.split('\n').first}');
          if (find.byType(ErrorWidget).evaluate().isNotEmpty) gagal.add('$id ${e.key}: gagal dibuat');
          await t.pumpWidget(const SizedBox());
        }
      }
      expect(gagal, isEmpty);
    });
  }

  testWidgets('profil dan sandi tersimpan, sandi salah ditolak', (t) async {
    masuk('yudistira');
    const layar = Size(400, 4000);
    await tampil(t, const LayarProfilSaya(), ukuran: layar);
    await t.tap(find.byKey(const Key('ubah-profil')));
    await jalan(t);
    await t.enterText(find.descendant(of: find.byKey(const Key('profil-hobi')), matching: find.byType(EditableText)), 'Berkebun');
    await t.tap(find.byKey(const Key('simpan-profil')));
    await jalan(t);
    expect(L.get('profil', 'yudistira')?['hobi'], 'Berkebun');
    expect(L.get('profil', 'yudistira')?['tglLahir'], '1990-03-05');
    await t.pumpWidget(const SizedBox());

    Future<void> isi(String lama, String baru, String ulang) async {
      for (final (k, v) in [('sandi-lama', lama), ('sandi-baru', baru), ('sandi-ulang', ulang)]) {
        await t.enterText(find.descendant(of: find.byKey(Key(k)), matching: find.byType(EditableText)), v);
      }
      await t.tap(find.byKey(const Key('simpan-sandi')));
      await jalan(t);
    }

    await tampil(t, const LayarUbahSandi(u: 'yudistira', ov: {}), ukuran: layar);
    await isi('salah', 'baruContoh1', 'baruContoh1');
    expect(find.text('Kata sandi lama salah.'), findsOneWidget);
    await isi('contoh123', 'pendek1', 'pendek1');
    expect(L.get('akun', 'yudistira'), isNull);
    await isi('contoh123', 'baruContoh1', 'baruContoh1');
    expect(L.get('akun', 'yudistira')?['hash'], sidik('yudistira:baruContoh1'));
  });

  testWidgets('email pemulihan: dijelaskan bahwa yang diisi sandi akun, bukan sandi email', (t) async {
    masuk('yudistira');
    await tampil(t, const LayarKeamanan(), ukuran: const Size(400, 1400));
    await t.tap(find.text('Pasang email pemulihan'));
    await jalan(t);
    expect(find.text('Sandi akun MuawanahQu, bukan sandi email'), findsOneWidget);
    await t.enterText(find.byType(EditableText).first, 'contoh@gmail.com');
    await t.enterText(find.byType(EditableText).last, 'sandi-email');
    await t.tap(find.text('Simpan email'));
    await jalan(t);
    expect(find.text('Kata sandi salah. Isi sandi akun MuawanahQu, bukan sandi email.'), findsOneWidget);
  });

  testWidgets('kunci aplikasi menutup layar sampai wajah atau sidik jari cocok', (t) async {
    masuk('yudistira');
    await tampil(t, const LayarKunci());
    await t.tap(find.byKey(const Key('saklar-kunci')));
    await jalan(t);
    expect(Kunci.aktif(), isTrue);
    await t.pumpWidget(const SizedBox());
    var cocok = false;
    Kunci.ujiPeriksa = () async => cocok;
    await tampil(t, LapisKunci(keluar: () async {}, child: const Scaffold(body: Text('isi aplikasi'))));
    Kunci.saatDibuka();
    await jalan(t);
    expect(find.byKey(const Key('layar-kunci')), findsOneWidget);
    await t.tap(find.byKey(const Key('buka-kunci')));
    await jalan(t);
    expect(find.textContaining('Belum cocok'), findsOneWidget);
    cocok = true;
    await t.tap(find.byKey(const Key('buka-kunci')));
    await jalan(t);
    expect(find.byKey(const Key('layar-kunci')), findsNothing);
  });

  testWidgets('penilaian memenuhi aturan database', (t) async {
    masuk('w_$sid');
    await tampil(t, const LayarUlasan(), ukuran: const Size(400, 3000));
    await t.tap(find.byKey(const Key('bintang-5')));
    await jalan(t);
    await t.tap(find.byKey(const Key('kirim-ulasan')));
    await jalan(t);
    final u = {...L.get('ulasan', 'uji')!}..remove('id');
    expect(u.keys.toSet(), {'bintang', 'teks', 'nama', 'jenis', 'versi', 'status', 'ts'});
    expect((u['bintang'], u['jenis'], u['status'], '${u['versi']}'.length <= 12), (5, 'wali', 'tunggu', true));
  });
}
