// Notifikasi HP dan masuk dengan Google: mati selama aplikasi belum didaftarkan, berjalan sendiri sesudahnya.
import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/google_masuk.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_google.dart';
import 'package:muawanahqu/layar_kalender.dart';
import 'package:muawanahqu/layar_masuk.dart';
import 'package:muawanahqu/layar_notif.dart';
import 'package:muawanahqu/pendaftaran.dart';
import 'package:muawanahqu/push.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

const Daftar _penuh = (appIdAndroid: 'a', appIdIos: 'i', kunciAndroid: 'k', kunciIos: 'k', googleServer: 's', googleIos: 'g', pushIos: true, ai: true);
const Daftar _kosong = (appIdAndroid: '', appIdIos: '', kunciAndroid: '', kunciIos: '', googleServer: '', googleIos: '', pushIos: false, ai: false);

class _Tiruan implements SaluranPush {
  bool boleh = true;
  String? tok = 'alamat-satu';
  Map<String, dynamic>? awal;
  final ganti = StreamController<String>.broadcast(), ketuk = StreamController<Map<String, dynamic>>.broadcast();
  int minta = 0;
  @override
  Future<bool> izin() async {
    minta++;
    return boleh;
  }

  @override
  Future<String?> alamat() async => tok;
  @override
  Stream<String> get berganti => ganti.stream;
  @override
  Stream<Map<String, dynamic>> get diketuk => ketuk.stream;
  @override
  Future<Map<String, dynamic>?> pembuka() async => awal;
}

void main() {
  void akun(String id) => Data.aktif = Pengguna(id: id, wali: id.startsWith('w_'), nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: id.startsWith('w_') ? const [] : const ['musyrif']);
  late _Tiruan s;
  final server = <String, Dok>{};

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    for (final k in ['mk_push', 'mk_google_ikat']) {
      await Hp.tulis(k, null);
    }
    Toko.i.isiUji({for (final k in ['kalender', 'staffEdit', 'santriEdit', 'asramaEdit', 'halaqahEdit', 'google', 'kotak', 'pengumuman']) k: <String, Map<String, dynamic>>{}});
    server.clear();
    Push.ulangUji();
    Push.saluran = s = _Tiruan();
    Push.tulisUji = (id, isi) async => isi == null ? server.remove(id) : server[id] = isi;
    Pendaftaran.uji = _penuh;
    Google.tunda = null;
    Google.pilihUji = () async => (token: 'token-contoh', email: 'contoh@example.com');
    Data.tandaSandi = '';
    akun('contoh');
  });
  tearDown(() {
    Pendaftaran.uji = null;
    Google.pilihUji = null;
    Google.serverUji = null;
    Push.tulisUji = null;
  });

  test('belum didaftarkan: tidak ada yang diminta atau ditulis', () async {
    Pendaftaran.uji = _kosong;
    await Push.mulai();
    expect(s.minta, 0);
    expect(server, isEmpty);
    expect([Pendaftaran.push, Pendaftaran.google, Pendaftaran.ai], [false, false, false]);
  });

  test('alamat HP terdaftar sendiri, sekali sehari, dan memakai bentuk yang sama dengan web', () async {
    await Push.mulai();
    expect(server.keys.single, Push.idAlamat('alamat-satu', 'contoh'));
    expect(server.keys.single.split('_').first.length, 40);
    expect(server.values.single..remove('ts'), {'token': 'alamat-satu', 'jenis': 'staff', 'uid': 'contoh', 'perangkat': 'Aplikasi HP Android'});
    server.clear();
    await Push.mulai();
    expect(server, isEmpty, reason: 'sudah terdaftar hari ini');
    expect(Push.status.value, StatusPush.aktif);
  });

  test('wali memakai id santri; alamat yang berganti membuang alamat lama semua akun', () async {
    await Push.mulai();
    akun('w_s1');
    await Push.mulai();
    expect({for (final d in server.values) '${d['jenis']}:${d['uid']}'}, {'staff:contoh', 'wali:s1'});
    s.ganti.add('alamat-dua');
    await Future<void>.delayed(const Duration(milliseconds: 20));
    expect(server.values.map((d) => (d['token'], d['uid'])).toList(), [('alamat-dua', 's1')]);
  });

  test('izin ditolak dan internet putus tidak menggagalkan apa pun; dimatikan tetap mati', () async {
    s.boleh = false;
    await Push.mulai();
    expect(Push.status.value, StatusPush.ditolak);
    s.boleh = true;
    Push.tulisUji = (_, __) async => throw TimeoutException('putus');
    await Push.mulai();
    expect(Push.status.value, StatusPush.gagal);
    Push.tulisUji = (id, isi) async => isi == null ? server.remove(id) : server[id] = isi;
    await Push.mulai();
    expect(server.length, 1);
    await Push.matikan();
    expect(server, isEmpty);
    await Push.mulai();
    expect((server.length, Push.status.value), (0, StatusPush.mati));
    await Push.nyalakan();
    expect((server.length, Push.status.value), (1, StatusPush.aktif));
  });

  test('notifikasi yang diketuk membuka layarnya', () async {
    s.awal = {'judul': 'Besok libur', 'isi': 'Libur contoh', 'tag': 'lb:2027-01-12', 'c': 'info', 'buka': '{"s":"kalender"}'};
    await Push.mulai();
    expect(layarNotif(Push.diketuk.value!), isA<LayarKalender>());
    Push.diketuk.value = null;
    await Push.mulai();
    expect(Push.diketuk.value, isNull, reason: 'pembuka hanya dibaca sekali');
    s.ketuk.add({'judul': 'Umum', 'isi': 'Isi', 'tag': 'pg:p1', 'c': 'info', 'buka': ''});
    await Future<void>.delayed(const Duration(milliseconds: 20));
    expect(layarNotif(Push.diketuk.value!), isNull);
    expect(Push.diketuk.value!['j'], 'Umum');
  });

  testWidgets('layar notifikasi menampilkan keadaan HP ini', (t) async {
    await Push.mulai();
    await tampil(t, const LayarKotak(), ukuran: const Size(360, 1200));
    expect(find.text('Notifikasi HP menyala'), findsOneWidget);
    await t.tap(find.byKey(const Key('notif-hp')));
    await jalan(t);
    expect(find.text('Notifikasi HP dimatikan'), findsOneWidget);
    expect(t.takeException(), isNull);
  });

  test('Google: permintaan ke server, pilihan akun, dan pesan galatnya', () async {
    final kirim = <Dok>[];
    Google.serverUji = (d) async {
      kirim.add(d);
      return d['pemilik'] == null ? {'ok': true, 'pilih': [{'pemilik': 'contoh', 'nama': 'Ust. Contoh'}, {'pemilik': 'w_s1', 'nama': 'Wali Santri'}]} : {'ok': true, 'pemilik': d['pemilik']};
    };
    final g = await Google.pilih(), l = await Google.masuk(g);
    expect(l!.map((x) => x.pemilik), ['contoh', 'w_s1']);
    expect(await Google.masuk(g, pemilik: 'w_s1'), isNull);
    expect(kirim.last..remove('ts'), {'aksi': 'masuk', 'token': 'token-contoh', 'pemilik': 'w_s1'});
    Google.serverUji = (_) async => {'ok': false, 'kode': 'asing'};
    await expectLater(Google.masuk(g), throwsA(isA<GagalGoogle>().having((e) => e.kode, 'kode', 'asing')));
    Google.serverUji = (_) async => throw TimeoutException('lama');
    await expectLater(Google.masuk(g), throwsA(isA<GagalGoogle>().having((e) => e.pesan, 'pesan', contains('kata sandi'))));
  });

  test('Google: tautan tertunda selesai sendiri, dan kata sandi baru disambungkan ulang', () async {
    final aksi = <Object?>[];
    Google.serverUji = (d) async {
      aksi.add(d['aksi']);
      return {'ok': true};
    };
    Data.tandaSandi = 'aaaaaaaaaaaa';
    Google.tunda = (token: 't', email: 'contoh@example.com');
    expect(await Google.sesudahMasuk(), 'Akun Google sudah tertaut');
    expect(await Google.sesudahMasuk(), isNull);
    Data.tandaSandi = 'bbbbbbbbbbbb';
    await Google.sesudahMasuk();
    await Google.sesudahMasuk();
    expect(aksi, ['tautkan', 'ikat']);
  });

  testWidgets('Google di layar masuk dan di menu Akun; hilang bila belum didaftarkan', (t) async {
    var masuk = 0;
    Google.serverUji = (d) async => d['pemilik'] == null ? {'ok': true, 'pilih': [{'pemilik': 'w_s1', 'nama': 'Wali Santri'}, {'pemilik': 'w_s2', 'nama': 'Wali Santri Dua'}]} : {'ok': true};
    Widget layar() => LayarMasuk(sibuk: false, galat: '', masuk: (_, __) async {}, masukGoogle: () async => masuk++);
    await tampil(t, layar(), ukuran: const Size(360, 780));
    await t.tap(find.byKey(const Key('google')));
    await jalan(t);
    await t.tap(find.byKey(const Key('pilih-w_s2')));
    await jalan(t);
    expect(masuk, 1);
    Google.serverUji = (_) async => {'ok': false, 'kode': 'asing'};
    await t.tap(find.byKey(const Key('google')));
    await jalan(t);
    await t.tap(find.byKey(const Key('google-nanti')));
    await jalan(t);
    expect(find.textContaining('akan ditautkan setelah Anda masuk'), findsOneWidget);
    for (final h in [1.0, 1.5]) {
      await t.pumpWidget(const SizedBox());
      await tampil(t, const LayarAkunGoogle(), huruf: h, ukuran: const Size(320, 900));
      expect(t.takeException(), isNull);
    }
    await t.pumpWidget(const SizedBox());
    Pendaftaran.uji = _kosong;
    await tampil(t, layar(), ukuran: const Size(360, 780));
    expect(find.byKey(const Key('google')), findsNothing);
  });

  test('alat pemasang pendaftaran', () async {
    if ((await Process.run('python3', ['--version'])).exitCode != 0) return;
    final r = await Process.run('python3', ['uji/daftarkan_uji.py']);
    expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
  });
}
