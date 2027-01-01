// Waktu sholat dan suara adzan (lib/adzan.dart): jadwal yang diserahkan ke HP, rekaman pilihan Admin untuk semua akun dan tamu, dan layarnya.
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/adzan.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_atur_adzan.dart';
import 'package:muawanahqu/material.dart';
import 'package:muawanahqu/pilih_berkas.dart';
import 'package:muawanahqu/unggah.dart';
import 'package:muawanahqu/waktu.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show tampil;

void main() {
  final panggil = <MethodCall>[], unduh = <String>[];
  var keadaan = <String, Object>{'notif': true, 'tepat': true, 'suara': true, 'berbunyi': false};
  final awan = <String, Map<String, Object?>>{}; // penyimpanan pondok tiruan
  Map<String, Object?> isiAwan(String nama, int versi) => {'generation': '$versi', 'size': '2400000', 'metadata': {'nama': Uri.encodeComponent(nama)}};
  Pengguna akun(List<String> peran) => Pengguna(id: 'contoh', wali: false, nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: peran, pondok: null, ajar: const []);
  Object? jadwalAkhir() => (panggil.lastWhere((m) => m.method == 'atur').arguments as Map)['jadwal'];
  setUp(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    await Hp.tulis('mq:adzan-pondok', null);
    await Hp.tulis('mq:adzan', null);
    Data.aktif = null;
    Adzan.uji = true;
    awan.clear();
    Adzan.keteranganUji = (j) async => awan[j];
    Adzan.unduhUji = (j) async => unduh.add(j);
    panggil.clear();
    unduh.clear();
    keadaan = {'notif': true, 'tepat': true, 'suara': true, 'berbunyi': false};
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(Adzan.saluran, (m) async {
      panggil.add(m);
      if (m.method == 'keadaan') return keadaan;
      if (m.method == 'coba') return keadaan['suara'];
      return null;
    });
    await Adzan.siap(); // mulai sebagai tamu
    panggil.clear();
  });
  tearDown(() {
    Adzan.uji = false;
    Adzan.keteranganUji = null;
    Adzan.unduhUji = null;
    Data.aktif = null;
    Unggah.uji = null;
    PilihBerkas.uji = null;
  });

  test('jadwal 60 hari sama dengan Jadwal Sholat, menurut zona lokasinya', () {
    final sejak = DateTime.utc(2027, 1, 4, 0, 0); // 07.00 WIB
    for (final l in [lokasiPondok, daftarLokasi.firstWhere((x) => x.zona == 9)]) {
      final j = [for (final x in Adzan.jadwal(sejak, lokasi: l, bersuara: {'Subuh', 'Maghrib'}).split(',')) if (x.split(':')[2] != '2') x.split(':').take(3).map(int.parse).toList()];
      expect(j.every((x) => x[0] > sejak.millisecondsSinceEpoch), isTrue);
      for (var i = 1; i < j.length; i++) {
        expect(j[i][0], greaterThan(j[i - 1][0]));
      }
      expect(j.length, inInclusiveRange(60 * 5 - 2, 60 * 5));
      for (final x in j) {
        final w = DateTime.fromMillisecondsSinceEpoch(x[0], isUtc: true).add(Duration(hours: l.zona));
        expect(w.hour * 60 + w.minute, jadwalSholat(w, l)[x[1]]);
        expect(x[2], x[1] == 0 || x[1] == 3 ? 1 : 0);
      }
    }
    // pondok, 4 Januari 2027: yang pertama sesudah 07.00 adalah Zuhur
    expect(Adzan.jadwal(sejak, lokasi: lokasiPondok, hari: 1).split(',').first.split(':')[1], '1');
  });

  test('pengingat 15 menit sebelum tiap waktu, menurut zona lokasinya', () {
    final sejak = DateTime.utc(2027, 1, 4, 0, 0);
    for (final l in [lokasiPondok, daftarLokasi.firstWhere((x) => x.zona == 9)]) {
      final j = [for (final x in Adzan.jadwal(sejak, lokasi: l, hari: 5).split(',')) x.split(':')];
      for (final (i, x) in j.indexed) {
        if (x[2] != '2') continue;
        expect((j[i + 1][1], j[i + 1][2], int.parse(j[i + 1][0]) - int.parse(x[0])), (x[1], '0', 15 * 60000));
        final w = DateTime.fromMillisecondsSinceEpoch(int.parse(j[i + 1][0]), isUtc: true).add(Duration(hours: l.zona));
        expect(x[3], '${jamTeks(w.hour * 60 + w.minute)} ${namaZona(l.zona)}');
      }
      expect(j.where((x) => x[2] == '2').length, inInclusiveRange(20, 25));
    }
    // sepuluh menit sebelum waktunya: pengingatnya sudah lewat, langsung ke masuk waktu
    final tiba = int.parse(Adzan.jadwal(sejak, lokasi: lokasiPondok, hari: 1).split(',')[1].split(':')[0]);
    expect(Adzan.jadwal(DateTime.fromMillisecondsSinceEpoch(tiba - 600000), lokasi: lokasiPondok, hari: 1).split(',').first.split(':')[2], '0');
  });

  test('akun dengan izin alarm: HP sendiri yang memberi tahu, menurut lokasinya', () async {
    await Adzan.siap(tamu: false);
    expect((Adzan.nyala, Adzan.tanpaKiriman), (true, true));
    await aturPengingatSholat(false);
    expect((Adzan.nyala, Adzan.tanpaKiriman, jadwalAkhir()), (false, true, ''));
  });

  test('tamu: diberi tahu waktu sholat sejak awal, tanpa suara adzan selama Admin belum memilih', () async {
    await Adzan.siap();
    expect((Adzan.nyala, Adzan.ada, Adzan.untuk('Zuhur')), (true, false, false));
    final j = '${jadwalAkhir()}'.split(',');
    expect(j.length, greaterThan(580));
    expect(j.every((x) => x.split(':')[2] != '1'), isTrue);
    expect((panggil.last.arguments as Map)['tempat'], 'Metro, Lampung dan sekitarnya');
    await aturPengingatSholat(false);
    expect((Adzan.nyala, jadwalAkhir()), (false, ''));
    await aturPengingatSholat(true);
    expect(jadwalAkhir(), isNotEmpty);
  });

  test('akun: kiriman server yang memberi tahu sampai Admin memilih adzan, sesudah itu HP sendiri', () async {
    keadaan['tepat'] = false; // tanpa izin alarm
    await Adzan.siap(tamu: false);
    expect((Adzan.nyala, jadwalAkhir()), (false, ''));
    awan['biasa'] = isiAwan("Ustadz Ma'ruf", 1);
    await Adzan.segarkan();
    expect((Adzan.nyala, Adzan.untuk('Zuhur'), Adzan.untuk('Subuh')), (true, true, false)); // Subuh tidak memakai adzan biasa
    expect((Adzan.rekaman['biasa']! as Map)['nama'], "Ustadz Ma'ruf");
    for (final x in '${jadwalAkhir()}'.split(',')) {
      if (x.split(':')[2] != '2') expect(x.split(':')[2], x.split(':')[1] == '0' ? '0' : '1');
    }
    await Adzan.segarkan();
    expect(unduh, ['biasa'], reason: 'yang sama tidak diunduh lagi');
    awan['biasa'] = isiAwan('Ustadz Lain', 2);
    awan['subuh'] = isiAwan('Ustadz Lain', 3);
    await Adzan.segarkan();
    expect(unduh, ['biasa', 'biasa', 'subuh']);
    expect(Adzan.untuk('Subuh'), isTrue);
    awan.clear();
    await Adzan.segarkan();
    expect((Adzan.ada, Adzan.nyala, jadwalAkhir()), (false, false, ''));
    await Adzan.siap(); // akun keluar, HP menjadi tamu lagi
    expect(Adzan.nyala, isTrue);
    expect(ketPengingat(), '15 menit sebelumnya dan saat masuk waktu');
  });

  test('tanpa internet rekaman lama tetap dipakai', () async {
    awan['biasa'] = isiAwan('Contoh', 1);
    await Adzan.segarkan();
    Adzan.keteranganUji = (_) async => throw const SocketException('putus');
    await Adzan.segarkan();
    expect(Adzan.untuk('Ashar'), isTrue);
  });

  test('tamu ditanya izin notifikasi sekali saja', () async {
    keadaan = {'notif': false, 'tepat': true, 'suara': true, 'berbunyi': false};
    await Adzan.tanyaTamu();
    await Adzan.tanyaTamu();
    expect(panggil.where((m) => m.method == 'izinNotif').length, 1);
  });

  testWidgets('layar adzan: tanpa pilihan per orang, izin yang kurang, dengarkan, hentikan', (t) async {
    await Hp.tulis('mq:adzan-pondok', {'biasa': {'versi': '1', 'nama': 'Ustadz Contoh', 'ukuran': 100}});
    keadaan = {'notif': false, 'tepat': false, 'suara': true, 'berbunyi': false};
    await tampil(t, const LayarAdzan(), ukuran: const Size(360, 1300));
    await t.pumpAndSettle();
    expect(find.byType(Switch), findsNothing);
    expect(find.text('Ustadz Contoh'), findsOneWidget);
    expect(find.byKey(const Key('adzan-coba-subuh')), findsNothing);
    await t.tap(find.text('Izinkan notifikasi'));
    await t.pumpAndSettle();
    expect(panggil.any((m) => m.method == 'izinNotif'), isTrue);
    keadaan = {'notif': true, 'tepat': false, 'suara': true, 'berbunyi': true};
    await t.tap(find.byKey(const Key('adzan-coba-biasa')));
    await t.pump(const Duration(milliseconds: 500));
    await t.pump();
    expect(find.textContaining('Izin alarm belum ada'), findsOneWidget);
    expect(find.text('Hentikan adzan'), findsOneWidget);
    keadaan['berbunyi'] = false;
    await t.tap(find.byKey(const Key('adzan-henti')));
    await t.pump(const Duration(milliseconds: 500));
    await t.pumpAndSettle(const Duration(seconds: 1));
    expect(panggil.any((m) => m.method == 'henti'), isTrue);
    expect(find.text('Dengar adzan'), findsOneWidget);
  });

  testWidgets('Admin memilih dan mengosongkan rekaman; akun lain tidak bisa', (t) async {
    final kirim = <(String, String, Map<String, String>)>[];
    Unggah.uji = (jalur, jenis, meta) async {
      kirim.add((jalur, jenis, meta));
      final j = jalur.split('/').last;
      jenis.isEmpty ? awan.remove(j) : awan[j] = {'generation': '${kirim.length}', 'size': '1000', 'metadata': meta};
      return '';
    };
    Data.aktif = akun(['guru_tahfidz']);
    await tampil(t, const LayarAturAdzan(), ukuran: const Size(360, 1400));
    await t.pumpAndSettle();
    expect(find.text('Hanya untuk Admin.'), findsOneWidget);
    Data.aktif = akun(['admin']);
    await tampil(t, const LayarAturAdzan(key: Key('admin')), ukuran: const Size(360, 1400));
    await t.pumpAndSettle();
    expect(find.text('Pilih rekaman'), findsNWidgets(2));
    PilihBerkas.uji = (_) async => (nama: 'catatan.txt', jalur: '/tmp/catatan.txt', isi: Uint8List(10));
    await t.tap(find.byKey(const Key('pilih-subuh')));
    await t.pumpAndSettle();
    expect(find.byKey(const Key('adzan-simpan')), findsNothing);
    PilihBerkas.uji = (jenis) async => (nama: 'Adzan $jenis.M4A', jalur: '/tmp/adzan.m4a', isi: Uint8List(1000));
    await t.tap(find.byKey(const Key('pilih-subuh')));
    await t.pumpAndSettle();
    await t.enterText(find.byKey(const Key('adzan-nama')), 'Ustadz Contoh');
    await t.tap(find.byKey(const Key('adzan-simpan')));
    await t.pumpAndSettle(const Duration(milliseconds: 200));
    expect((kirim.single.$1, kirim.single.$2), ('adzan/subuh', 'audio/mp4'));
    expect(kirim.single.$3, {'nama': 'Ustadz%20Contoh', 'oleh': 'contoh'});
    expect(find.text('Ustadz Contoh'), findsOneWidget);
    expect(Adzan.punya('subuh'), isTrue);
    await t.pumpAndSettle(const Duration(seconds: 5));
    await t.tap(find.byKey(const Key('kosong-subuh')));
    await t.pumpAndSettle();
    await t.tap(find.text('Kosongkan').last);
    await t.pumpAndSettle();
    expect(find.text('Pilih rekaman'), findsNWidgets(2));
    expect(Adzan.ada, isFalse);
    expect(t.takeException(), isNull);
  });
}
