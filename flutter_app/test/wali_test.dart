// Akun wali: semua layar rapi, dan pengajuan izin, simakan, biodata, serta saran tersimpan persis menurut aturan database.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_bap.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/layar_wali.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/pesan_izin.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan;

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final santri = data['santriEdit']!.keys.toList(), izin = data['izin']!.entries.first, bap = data['bap']!.entries.first;

  void masuk(String sid) => Data.aktif = Pengguna(id: 'w_$sid', wali: true, nama: 'Ananda', keterangan: 'Wali santri', menu: menuWali(), tab: tabWali);

  void isi({String hp = '081200000000', Map<String, Map<String, dynamic>> staf = const {}, Map<String, dynamic>? aju}) {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = (j['hasil'] as Map)['hari'] as String;
    final kosong = {for (final k in [...kolAnanda, 'izinAju', 'simakRumah', 'saran', 'survei', 'surveiJawab', 'cekSehat', 'log', 'profil', 'kalender']) k: <String, Map<String, dynamic>>{}};
    Toko.i.isiUji({
      ...kosong,
      ...data,
      'staffEdit': {for (final e in data['staffEdit']!.entries) e.key: {...e.value, 'hp': hp}, ...staf},
      'survei': {'v1': {'judul': 'Survei contoh', 'soal': [{'t': 'Bagaimana pelayanan pondok?', 'j': 'bintang'}, {'t': 'Kabar mana yang paling dibaca?', 'j': 'pilih', 'o': ['Izin', 'Hafalan']}, {'t': 'Saran', 'j': 'isian'}], 'ts': 1}},
      'cekSehat': {'${santri.first}_2027-02': {'santri': santri.first, 'bulan': '2027-02', 'tanggal': '2027-02-05', 'bb': 40, 'tb': 150.5, 'tdSis': 125, 'tdDia': 82}},
      'prestasi': {'p1': {'santri': santri.first, 'tanggal': '2027-01-20', 'lomba': "Musabaqah Hifdzil Qur'an", 'capaian': 'Juara 1', 'tingkat': 'Kabupaten/Kota', 'ts': 2}},
      'saran': {'s1': {'santri': santri.first, 'oleh': 'w_${santri.first}', 'kat': 'Makan', 'teks': 'Contoh saran', 'ts': 1802400000000, 'status': 'dibaca', 'balas': {'teks': 'Terima kasih', 'ts': 1802400000000}}},
      'izinAju': {'a1': aju ?? {'santri': santri.first, 'jenis': 'Perpulangan', 'status': 'ditolak', 'putusan': {'catatan': 'Tunggu libur'}, 'keluar': '2027-02-12T03:00:00.000Z', 'kembali': '2027-02-14T10:00:00.000Z', 'alasan': 'Acara keluarga', 'ts': 1}},
    });
  }

  setUp(isi);

  Future<void> tampil(WidgetTester t, Widget w, {double huruf = 1, Size ukuran = const Size(360, 780)}) async {
    t.view.physicalSize = ukuran;
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: MediaQuery(data: MediaQueryData(size: ukuran, textScaler: TextScaler.linear(huruf), disableAnimations: true), child: w)));
    await jalan(t);
  }

  for (final h in const [1.0, 1.5]) {
    testWidgets('layar wali rapi (huruf $h)', (t) async {
      final gagal = <String>[];
      for (final sid in santri) {
        masuk(sid);
        final l = <String, Widget>{
          'beranda': Scaffold(body: ListView(children: [KartuAnanda(keTab: (_) {})])),
          'hafalan': const LayarHafalanAnanda(),
          'ananda': const LayarAnanda(),
          'ringkasan': const LayarRingkasBulan(),
          'izin': const LayarIzinWali(),
          'ajukan': const Scaffold(body: LayarFormAju()),
          'kontak': const LayarKontakUstadz(),
          'biodata': const LayarBiodataAnanda(),
          'ubah biodata': const LayarUbahBiodata(),
          'saran': const LayarSaran(),
          'survei': const LayarSurveiIsi(id: 'v1'),
          if (izin.value['santri'] == sid) 'surat izin': LayarIzinSantri(id: izin.key),
          if (bap.value['santri'] == sid) 'bap': LayarBap(id: bap.key),
        };
        for (final e in l.entries) {
          await tampil(t, e.value, huruf: h, ukuran: Size(360, h == 1 ? 6000 : 780));
          for (var i = 0; h > 1 && i < 5; i++) {
            await t.dragFrom(const Offset(180, 560), const Offset(0, -420));
            await t.pump(const Duration(milliseconds: 60));
          }
          final x = t.takeException();
          if (x != null) gagal.add('$sid ${e.key}: ${'$x'.split('\n').first}');
          if (find.byType(ErrorWidget).evaluate().isNotEmpty) gagal.add('$sid ${e.key}: gagal dibuat');
          await t.pumpWidget(const SizedBox());
        }
      }
      expect(gagal, isEmpty);
    });
  }

  testWidgets('ringkasan dibagikan sebagai gambar PNG', (t) async {
    masuk(santri.first);
    final dikirim = <String>[];
    const kanal = MethodChannel('dev.fluttercommunity.plus/share'), folder = MethodChannel('plugins.flutter.io/path_provider');
    final tmp = Directory.systemTemp.createTempSync('ringkas');
    addTearDown(() => tmp.deleteSync(recursive: true));
    t.binding.defaultBinaryMessenger.setMockMethodCallHandler(kanal, (c) async {
      dikirim.addAll([for (final x in (c.arguments as Map)['paths'] as List) '$x']);
      return '';
    });
    t.binding.defaultBinaryMessenger.setMockMethodCallHandler(folder, (_) async => tmp.path);
    await tampil(t, const LayarRingkasBulan(), ukuran: const Size(400, 3000));
    await t.runAsync(() async {
      await t.tap(find.byKey(const Key('ringkas-gambar')));
      for (var i = 0; i < 20 && dikirim.isEmpty; i++) {
        await t.pump(const Duration(milliseconds: 20));
        await Future<void>.delayed(const Duration(milliseconds: 50));
      }
    });
    await jalan(t);
    expect(dikirim.single, endsWith('.png'));
    expect(File(dikirim.single).readAsBytesSync().take(4), [0x89, 0x50, 0x4E, 0x47]);
    expect(find.byType(GambarRingkas), findsNothing);
  });

  testWidgets('pengajuan izin: pesan yang tersusun terbuka di WhatsApp Kesantrian pondok ananda', (t) async {
    final sid = santri.first;
    masuk(sid);
    final pondok = L.pondokSantriDok(L.santri(sid)!);
    isi(hp: '', staf: {
      'k1': {'id': 'k1', 'nama': 'Ust. Contoh Satu', 'pendek': 'Ust. Contoh', 'roles': ['wadir_kesantrian'], 'pondok': pondok, 'hp': '081200000001'},
      'k2': {'id': 'k2', 'nama': 'Ust. Lain', 'pendek': 'Ust. Lain', 'roles': ['wadir_kesantrian'], 'pondok': pondok == '29' ? '21' : '29', 'hp': '081200000002'},
    });
    String? dibuka;
    const wa = MethodChannel('plugins.flutter.io/url_launcher'); // pengganti pembuka WhatsApp
    t.binding.defaultBinaryMessenger.setMockMethodCallHandler(wa, (c) async {
      dibuka = '${(c.arguments as Map)['url']}';
      return true;
    });
    await tampil(t, const LayarIzinWali(), ukuran: const Size(400, 6000));
    await t.tap(find.byKey(const Key('ajukan-izin')));
    await jalan(t);
    await t.enterText(find.descendant(of: find.byKey(const Key('alasan-izin')), matching: find.byType(EditableText)), 'acara keluarga');
    await t.tap(find.byKey(const Key('lihat-pesan')));
    await jalan(t);
    expect(find.byKey(const Key('isi-pesan')), findsOneWidget);
    expect(find.textContaining('Kepada Yth. Ustadz Contoh', findRichText: true), findsOneWidget);
    expect(find.textContaining('*', findRichText: true), findsNothing);
    await t.tap(find.byKey(const Key('kirim-izin')));
    await jalan(t);
    final a = L.all('izinAju').firstWhere((x) => x['id'] != 'a1');
    expect(a['alasan'], 'acara keluarga');
    expect(dibuka, startsWith('https://wa.me/6281200000001?text='));
    expect(Uri.parse(dibuka!).queryParameters['text'], allOf(startsWith("Assalamu'alaikum warahmatullahi wabarakatuh\n\nKepada Yth."), contains('*Keperluan:* Acara keluarga'), contains('Kesantrian Pondok $pondok')));
  });

  testWidgets('Kesantrian memutuskan: pilihan wali sudah terisi, dan sakitnya tidak ikut bila diputuskan izin biasa', (t) async {
    final sid = santri.first, pondok = L.pondokSantriDok(L.santri(sid)!);
    for (final (biasa, sebab, alasan) in const [(false, 'sakit', 'demam contoh'), (true, 'biasa', 'Sakit')]) {
      isi(staf: {'k1': {'nama': 'Ust. Contoh', 'pendek': 'Ust. Contoh', 'roles': ['wadir_kesantrian'], 'pondok': pondok}}, aju: {'santri': sid, 'oleh': 'w_$sid', 'jenis': 'Perpulangan', 'status': 'menunggu', 'keluar': '2027-02-20T03:00:00.000Z', 'kembali': '2027-02-22T10:00:00.000Z', 'alasan': 'Sakit: demam contoh', 'penjemput': '', 'ts': 5});
      Data.aktif = Pengguna(id: 'k1', wali: false, nama: 'Ust. Contoh', keterangan: '', menu: const [], tab: const [], peran: const ['wadir_kesantrian'], pondok: pondok);
      await tampil(t, LayarPengajuanIzin(key: ValueKey(biasa)), ukuran: const Size(400, 3000));
      expect((find.textContaining('demam contoh').evaluate().length, find.text('Karena').evaluate().isNotEmpty), (0, true)); // rincian sakit tidak tampil di HP
      if (biasa) await t.tap(find.text('Izin biasa'));
      await jalan(t);
      await t.tap(find.text('Setujui & buat surat izin'));
      await jalan(t);
      final i = L.all('izin').singleWhere((x) => x['aju'] == 'a1');
      expect((i['sebab'], i['alasan'], L.get('izinAju', 'a1')!['status']), (sebab, alasan, 'disetujui'));
    }
  });

  testWidgets('izin, simakan, saran, survei, dan biodata tersimpan', (t) async {
    final sid = santri.first;
    masuk(sid);
    const layar = Size(400, 6000);
    isi(hp: '');
    await tampil(t, const LayarIzinWali(), ukuran: layar);
    await t.tap(find.byKey(const Key('ajukan-izin')));
    await jalan(t);
    // Kesantrian pondok ananda belum punya nomor: tetap bisa mengajukan, tanpa WhatsApp
    expect(find.text('Kirim pengajuan'), findsOneWidget);
    await t.tap(find.text('Sakit'));
    await jalan(t);
    expect(find.byKey(const Key('alasan-izin')), findsNothing); // tidak meminta sakit apa
    await t.tap(find.byKey(const Key('kirim-izin')));
    await jalan(t);
    final a = L.all('izinAju').firstWhere((x) => x['id'] != 'a1');
    expect({...a.keys}..remove('id'), {'santri', 'oleh', 'jenis', 'keluar', 'kembali', 'alasan', 'penjemput', 'status', 'ts'});
    expect((a['santri'], a['oleh'], a['jenis'], a['status']), (sid, 'w_$sid', 'Perpulangan', 'menunggu'));
    expect(('${a['alasan']}'.trim(), bacaAlasan(a['alasan']).sebab), ('Sakit:', 'sakit'));
    expect(a['keluar'], '${L.today()}T01:00:00.000Z'.replaceFirst(L.today(), L.addDays(L.today(), 1)));
    await jalan(t);
    await t.tap(find.byKey(Key('aju-${a['id']}')));
    await jalan(t);
    await t.tap(find.byKey(const Key('ya')));
    await jalan(t);
    expect(L.get('izinAju', '${a['id']}'), isNull);

    await tampil(t, const LayarHafalanAnanda(), ukuran: layar);
    await t.tap(find.byKey(const Key('catat-simak')));
    await jalan(t);
    await t.tap(find.byKey(const Key('simpan-simak')));
    await jalan(t);
    final s = L.all('simakRumah').single;
    expect({...s.keys}..remove('id'), {'santri', 'oleh', 'tanggal', 'juz', 'dari', 'sampai', 'hasil', 'penyimak', 'catatan', 'ts'});
    expect((s['oleh'], s['hasil'], s['juz'] is int), ('w_$sid', 'lancar', true));

    await tampil(t, const LayarSaran(), ukuran: layar);
    await t.tap(find.text('Kesehatan'));
    await t.enterText(find.byType(EditableText).first, 'Contoh saran untuk pondok');
    await t.tap(find.byKey(const Key('kirim-saran')));
    await jalan(t);
    final r = L.all('saran').firstWhere((x) => x['id'] != 's1');
    expect({...r.keys}..remove('id'), {'santri', 'oleh', 'kat', 'teks', 'ts', 'status'});

    await tampil(t, const LayarSurveiIsi(id: 'v1'), ukuran: layar);
    await t.tap(find.byTooltip('4 dari 5'));
    await t.pump();
    await t.tap(find.text('Hafalan'));
    await t.pump();
    await t.tap(find.text('Kirim jawaban'));
    await jalan(t);
    expect(L.get('surveiJawab', 'v1__$sid')?['j'], [4, 'Hafalan', '']);

    final lama = {...L.get('santriEdit', sid)!};
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarUbahBiodata(), ukuran: layar);
    await t.enterText(find.descendant(of: find.byKey(const Key('bio-hobi')), matching: find.byType(EditableText)), 'Membaca');
    await t.tap(find.byKey(const Key('simpan-biodata')));
    await jalan(t);
    final baru = L.get('santriEdit', sid)!;
    expect(baru['hobi'], 'Membaca');
    for (final k in ['nama', 'panggilan', 'nis', 'lahir', 'hpWali', 'kode', 'wali', 'kelas', 'asrama', 'halaqah', 'hapus', 'tambahan']) {
      expect(baru[k], lama[k], reason: k);
    }
    expect(L.all('log').last['oleh'], 'w:$sid');
  });
}
