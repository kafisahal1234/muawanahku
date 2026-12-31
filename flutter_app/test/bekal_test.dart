// Unduhan isi di belakang layar: sidik dicocokkan, dilanjutkan sesudah putus, yang sudah ada tidak diulang, dan bisa dikosongkan.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/bekal.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/simpanan.dart';
import 'package:shared_preferences/shared_preferences.dart';

List<int> gz(Object x) => gzip.encode(utf8.encode(jsonEncode(x)));
Uint8List paket(List<(String, String, List<int>)> l) {
  final d = gz([for (final x in l) [x.$1, x.$2, x.$3.length]]), k = Uint8List(8)..setAll(0, latin1.encode('MQP1'));
  ByteData.sublistView(k).setUint32(4, d.length, Endian.little);
  return Uint8List.fromList([...k, ...d, for (final x in l) ...x.$3]);
}

void main() {
  late Directory d;
  late Map<String, List<int>> server;
  late List<String> diminta;
  var putusDi = '';

  void daftarkan() {
    server.remove('bekal.json.gz');
    server['bekal.json.gz'] = gz({'v': 1, 'isi': [for (final e in server.entries) [e.key, e.value.length, sha256.convert(e.value).toString().substring(0, 32)]]});
  }

  setUp(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    await Hp.tulis('mq:bekal', null);
    await Hp.tulis('mq:bekal-jeda', null);
    Berkas.folderUji = d = Directory.systemTemp.createTempSync();
    server = {
      'bekal-quran.bin': paket([('isi', 'quran_arab.json', gz({'1': 'a'})), ('gambar', 'adegan_x.webp', [1, 2, 3]), ('suara-kuis', 'kata_y.mp3', [4, 5])]),
      'katalog.json.gz': gz({'kitab': []}),
      'buku-a.bin': [0x4d, 0x51, 0x31, 0, 13, 0, 0, 0, 0, 0, 0, 0, 9],
    };
    daftarkan();
    diminta = [];
    putusDi = '';
    Bekal.ulangUji();
    Bekal.sela = Duration.zero;
    Bekal.sumberUji = (n, f) async {
      diminta.add(n);
      if (n == putusDi) throw const SocketException('putus');
      await f.writeAsBytes(server[n]!);
    };
  });
  tearDown(() {
    Bekal.ulangUji();
    Bekal.sumberUji = null;
    Berkas.folderUji = null;
  });

  test('semua isi siap tanpa menunya dibuka', () async {
    await Bekal.jalan();
    expect(Bekal.lengkap, isTrue);
    expect(await Berkas.json<Map>('quran/arab.json'), {'1': 'a'});
    expect(await Berkas.json<Map>('hp/katalog'), {'kitab': []});
    expect(await Berkas.ada('hp/buku-a'), isTrue);
    expect((await Berkas.gambar('adegan/x.webp')).readAsBytesSync(), [1, 2, 3]);
    expect(File('${d.path}/suara-kuis/kata_y.mp3').existsSync(), isTrue);
    expect(Directory('${d.path}/bekal').listSync().length, 1, reason: 'paketnya dibuang sesudah dibongkar');
  });

  test('putus di tengah lalu dilanjutkan: yang sudah selesai tidak diunduh lagi', () async {
    putusDi = 'buku-a.bin';
    await Bekal.jalan();
    expect(Bekal.lengkap, isFalse);
    expect(Bekal.status.value.selesai, greaterThan(0));
    putusDi = '';
    diminta.clear();
    await Bekal.jalan();
    expect(diminta, ['bekal.json.gz', 'buku-a.bin']);
    expect(Bekal.lengkap, isTrue);
  });

  test('hanya yang berubah di server yang diunduh; isi yang tidak cocok sidiknya ditolak', () async {
    await Bekal.jalan();
    diminta.clear();
    server['katalog.json.gz'] = gz({'kitab': [1]});
    await Bekal.jalan();
    expect(diminta, ['bekal.json.gz']);
    daftarkan();
    server['katalog.json.gz'] = gz({'rusak': 1});
    await Bekal.jalan();
    expect(File('${d.path}/isi/hp_katalog').readAsBytesSync(), gz({'kitab': []}), reason: 'isi lama tetap dipakai');
    server['katalog.json.gz'] = gz({'kitab': [1]});
    diminta.clear();
    await Bekal.jalan();
    expect(diminta, ['bekal.json.gz', 'katalog.json.gz']);
  });

  test('yang sudah terunduh saat menunya dibuka tidak diunduh lagi', () async {
    File('${d.path}/isi/hp_buku-a')
      ..createSync(recursive: true)
      ..writeAsBytesSync(server['buku-a.bin']!);
    await Bekal.jalan();
    expect(diminta, isNot(contains('buku-a.bin')));
    expect(Bekal.lengkap, isTrue);
  });

  test('dikosongkan pengguna: berhenti sampai diminta lagi', () async {
    await Bekal.jalan();
    await Bekal.kosongkan();
    expect(await Berkas.besar(), 0);
    diminta.clear();
    await Bekal.jalan();
    expect(diminta, isEmpty);
    expect(Bekal.status.value.jeda, isTrue);
  });

  test('daftar dan paket buatan uji/bekal.mjs terbaca dan utuh', () async {
    final asal = Directory('../isi-hp');
    if (!File('${asal.path}/bekal.json.gz').existsSync()) return markTestSkipped('isi-hp belum dibuat');
    Bekal.sumberUji = (n, f) async => File('${asal.path}/$n').copy(f.path);
    await Bekal.jalan();
    expect(Bekal.lengkap, isTrue);
    expect(Bekal.status.value.total, lessThan(90000000), reason: 'ukuran unduhan pertama');
    for (final a in ['quran/arab.json', 'quran/terjemah.json', 'dzikir/dzikir.json', 'suara/kata.json', 'tafsir/114.json', 'hp/katalog', 'hp/fiqih', 'hp/kuis']) {
      expect(await Berkas.ada(a), isTrue, reason: a);
      expect(await Berkas.json<Object>(a), isNotNull, reason: a);
      Berkas.lupakan(a);
    }
    expect(Directory('${d.path}/suara-kuis').listSync().length, greaterThan(2000));
  });

  group('data pondok', () {
    Pengguna p(List<String> peran, [List<(String, String)> ajar = const []]) => Pengguna(id: 'x', wali: peran.contains('wali'), nama: 'X', keterangan: '', menu: const [], tab: const [], pondok: '29', peran: peran, ajar: ajar);
    test('semua koleksi yang disiapkan memang boleh disimpan', () {
      for (final r in ['guru_tahfidz', 'musyrif', 'guru_mapel', 'petugas_kesehatan', 'wadir_kesantrian', 'mudir', 'yayasan', 'admin', 'wali']) {
        for (final k in BekalData.koleksi(p([r]))) {
          expect(Simpanan.kolom.containsKey(k) || Simpanan.terkunci.contains(k), isTrue, reason: '$r $k');
        }
      }
    });
    test('BAP dan kesehatan hanya untuk peran yang berhak', () {
      for (final r in ['guru_tahfidz', 'guru_mapel', 'mudir', 'yayasan', 'wadir_tahfidz', 'wadir_kurikulum', 'admin']) {
        expect(BekalData.koleksi(p([r])).toSet().intersection({'bap', 'cekSehat', 'kesehatan'}), isEmpty, reason: r);
      }
      expect(BekalData.koleksi(p(['wadir_kesantrian'])), allOf(containsAll(['bap', 'cekSehat']), isNot(contains('kesehatan')))); // catatan sakit dan obat tidak diunduh ke HP
    });
  });
}
