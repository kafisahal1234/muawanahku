// Waktu sholat dan suara adzan (lib/adzan.dart): jadwal yang diserahkan ke HP, rekaman pilihan Admin untuk semua akun dan tamu, dan layarnya.
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/adzan.dart';
import 'package:muawanahqu/atur_sholat.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_atur_adzan.dart';
import 'package:muawanahqu/layar_atur_sholat.dart';
import 'package:muawanahqu/lokasi_sholat.dart';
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
    await Hp.tulis('mq:sholat-atur', null);
    pasangAturSholat();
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
    expect((panggil.lastWhere((m) => m.method == 'atur').arguments as Map)['tempat'], 'Metro, Lampung dan sekitarnya');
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
    expect(ketPengingat(), 'Lima waktu, juga 15 menit sebelumnya');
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

  test('pilihan per waktu: yang mati hilang dari jadwal, Imsak hanya bila diminta, sama dengan web', () async {
    final sejak = DateTime.utc(2027, 1, 3, 17); // 00.00 WIB 4 Januari
    List<List<String>> jadwal() => [for (final x in Adzan.jadwal(sejak, lokasi: lokasiPondok, hari: 1).split(',')) x.split(':')];
    expect(jadwal().map((x) => '${x[1]}${x[2]}'), ['02', '00', '12', '10', '22', '20', '32', '30', '42', '40']);
    await Hp.tulis('mq:adzan-pondok', {'biasa': {'versi': '1', 'nama': 'Contoh', 'ukuran': 1}});
    await ubahAturSholat({'jelang': false, 'waktu': {'Imsak': 1, 'Zuhur': 0, 'Ashar': 1}});
    expect(jadwal().map((x) => '${x[1]}${x[2]}'), ['50', '00', '20', '31', '41']); // Imsak ikut, Zuhur mati, Ashar tanpa adzan
    expect((Adzan.untuk('Ashar'), Adzan.untuk('Maghrib')), (false, true));
    expect(sholatUntukServer(true), {'lepas': ['jelang', 'Zuhur'], 'tambah': ['Imsak']});
    expect(sholatUntukServer(false)['lepas'], ['jelang', ...wajib]);
    expect(ketPengingat(), 'Imsak, Subuh, Ashar, Maghrib, Isya');
    // isi rusak kembali ke bawaan; Imsak tidak bisa beradzan
    final a = rapikanAtur({'waktu': {'Imsak': 2, 'Subuh': 9}, 'metode': 'lain', 'koreksi': {'Isya': 99}});
    expect((a.waktu['Imsak'], a.waktu['Subuh'], a.metode, a.koreksi['Isya']), (mati, suaraAdzan, 'kemenag', 10));
  });

  test('cara menghitung dan koreksi dipakai semua jadwal; otomatis mengembalikan Kemenag', () async {
    final d = DateTime.utc(2027, 1, 4), asli = jadwalLengkap(d, lokasiPondok);
    await ubahAturSholat({'otomatis': false, 'metode': 'tarjih', 'koreksi': {'Ashar': -2}});
    final j = jadwalLengkap(d, lokasiPondok);
    expect(j['Subuh']! - asli['Subuh']!, inInclusiveRange(7, 10));
    expect((j['Ashar']! - asli['Ashar']!, j['Imsak'], j['Terbit'], j['Isya']), (-2, j['Subuh']! - 10, asli['Terbit'], asli['Isya']));
    expect(jadwalLengkap(d, lokasiPondok, hitunganKemenag), asli);
    await ubahAturSholat({'otomatis': true});
    expect(jadwalLengkap(d, lokasiPondok), asli);
  });

  test('lokasi hanya ikut HP bila dinyalakan; latar belakang dipasang hanya bila diminta', () async {
    const gps = {'id': 'gps', 'nama': 'Contoh', 'pendek': 'Contoh', 'lat': -5.1, 'lng': 105.3, 'zona': 7, 'tinggi': 50, 'ts': 0, 'v': 3};
    var dibaca = 0;
    posisiUji = () async {
      dibaca++;
      return (lat: -5.1, lng: 105.3);
    };
    addTearDown(() => posisiUji = null);
    await Hp.tulis('muawanahqu:lokasi-sholat:v2', gps);
    Object? latar() => (panggil.lastWhere((m) => m.method == 'latar').arguments as Map)['nyala'];
    await ubahAturSholat({'ikut': false, 'latar': true});
    await segarkanLokasi();
    expect((dibaca, latar()), (0, false));
    await ubahAturSholat({'ikut': true});
    await segarkanLokasi();
    expect((dibaca, latar()), (1, true));
    await Hp.tulis('muawanahqu:lokasi-sholat:v2', null);
    lokasiSholat = lokasiPondok;
  });

  testWidgets('Notifikasi waktu sholat: pilih per waktu, izin yang kurang, dengarkan, hentikan', (t) async {
    await Hp.tulis('mq:adzan-pondok', {'biasa': {'versi': '1', 'nama': 'Ustadz Contoh', 'ukuran': 100}});
    keadaan = {'notif': false, 'tepat': false, 'suara': true, 'berbunyi': false, 'hemat': true};
    await tampil(t, const LayarNotifSholat(), ukuran: const Size(360, 2000));
    await t.pumpAndSettle();
    for (final x in ['Izinkan notifikasi', 'Izinkan alarm', 'Buka pengaturan baterai']) {
      await t.tap(find.text(x));
    }
    await t.pumpAndSettle();
    expect(panggil.map((m) => m.method), containsAll(['izinNotif', 'izinTepat', 'izinBaterai']));
    await t.tap(find.byKey(const Key('waktu-Imsak')));
    await t.pumpAndSettle();
    expect(find.byKey(const Key('mode-2')), findsNothing);
    await t.tap(find.byKey(const Key('mode-1')));
    await t.pumpAndSettle();
    expect(aturSholat.waktu['Imsak'], notifBiasa);
    await t.tapAt(const Offset(180, 20));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('waktu-Zuhur')));
    await t.pumpAndSettle();
    keadaan = {'notif': true, 'tepat': true, 'suara': true, 'berbunyi': true};
    await t.tap(find.text('Dengar adzan'));
    await t.pump(const Duration(milliseconds: 500));
    await t.pump();
    expect((panggil.lastWhere((m) => m.method == 'coba').arguments as Map)['ke'], 1);
    keadaan['berbunyi'] = false;
    await t.tap(find.text('Hentikan adzan'));
    await t.pump(const Duration(milliseconds: 500));
    await t.pumpAndSettle(const Duration(seconds: 1));
    expect(panggil.any((m) => m.method == 'henti'), isTrue);
    expect(find.text('Dengar adzan'), findsOneWidget);
    expect(t.takeException(), isNull);
  });

  testWidgets('Pengaturan waktu sholat: metode dan koreksi, tulisan besar tidak rusak', (t) async {
    await tampil(t, const LayarAturSholat(), ukuran: const Size(360, 2400), huruf: 1.5);
    await t.pumpAndSettle();
    expect(find.byKey(const Key('metode-tarjih')), findsNothing);
    await t.tap(find.byKey(const Key('otomatis')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('metode-mwl')));
    await t.pumpAndSettle();
    await t.scrollUntilVisible(find.byKey(const Key('koreksi-Isya1')), 300);
    await t.ensureVisible(find.byKey(const Key('koreksi-Isya1')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('koreksi-Isya1')));
    await t.pumpAndSettle();
    expect((hitunganSholat.metode, hitunganSholat.koreksi['Isya'], find.text('+1').evaluate().length), ('mwl', 1, 1));
    expect(caraHitung(), contains('Liga Muslim Dunia, Subuh −18°, Isya −17°'));
    expect(t.takeException(), isNull);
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
