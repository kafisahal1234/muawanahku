// Unggah berkas silabus sampai masuk, jurnal (pilih, tulis sendiri, atau keduanya), dan garis besar sepekan untuk orang tua.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_silabus.dart';
import 'package:muawanahqu/pilih_berkas.dart';
import 'package:muawanahqu/silabus.dart';
import 'package:muawanahqu/silabus_baca.dart';
import 'package:muawanahqu/silabus_berkas.dart';
import 'package:muawanahqu/tema.dart';
import 'package:muawanahqu/tema_pekan.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final staf = {for (final d in ((j['data'] as Map)['staffEdit'] as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()};
  final guru = {'nama': 'Ust. Contoh', 'pendek': 'Ust. Contoh', 'roles': ['guru_mapel'], 'ajar': [['fiqih', '7'], ['fiqih', '8']]};
  void isi({Map<String, Dok> silabus = const {}, Map<String, Dok> absen = const {}, Map<String, Dok> kalender = const {}}) => Toko.i.isiUji({
        for (final k in ['santriEdit', 'jadwal', 'log', 'izin']) k: <String, Dok>{},
        'staffEdit': {...staf, 'g1': guru},
        'kalender': {...kalender},
        'silabus': {...silabus},
        'absenKelas': {...absen},
      });
  Uint8List berkas(String n) => File('../test/contoh/silabus/$n').readAsBytesSync();
  SusunanSilabus susun(String n, String kelas, String smt) {
    final h = bacaBlok(bacaSilabus((n, berkas(n))).blok);
    return susunMateriBerkas(h, OpsiSilabus(pakai: pilihAwal(h, kelas), smt: smt, jumlahPekan: 25));
  }

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = '2027-01-05';
    isi();
    Data.aktif = Pengguna(id: 'g1', wali: false, nama: 'Ust. Contoh', keterangan: '', menu: const [], tab: const [], peran: const ['guru_mapel'], ajar: const [('fiqih', '7'), ('fiqih', '8')]);
  });
  tearDown(() => PilihBerkas.uji = null);

  test('JP satu pertemuan: dari berkas, dari jadwal, atau ditanyakan', () {
    expect(lamaPertemuan('fiqih', '7'), 90);
    expect(lamaPertemuan('fiqih', 'x'), isNull);
    final k13 = susun('k13.docx', '7', 'genap');
    expect(k13.satuan, 'jp');
    expect(saranJp(k13, 90), (jp: 2, kira: true, lama: 90, satu: 40));
    expect([saranJp(k13, null), saranJp(k13, 20)?.jp, saranJp(k13, 25)?.jp], [null, null, 1]);
    SusunanSilabus w(List<String> t, [String s = 'jp']) => (butir: const [], lompat: const [], dua: false, ganjil: 0, genap: 0, smtBerkas: '', pekanAda: 0, pekanBisa: false, pekanDipakai: false, tanyaJp: true, satuan: s, contohWaktu: t.first, nPecah: 0, waktu: t);
    expect(saranJp(w(['3 x (2 x 40 menit)', '1 x (2 x 40 menit)']), 45)?.jp, 2);
    expect(saranJp(w(['3 x (2 x 40 menit)']), null)?.kira, isFalse); // tertulis di berkas, tidak perlu jadwal
    expect(saranJp(w(['3 x (2 x 40 menit)', '1 x (3 x 40 menit)']), 90), (jp: 2, kira: true, lama: 90, satu: 40));
    expect([saranJp(w(['2 x 45 menit']), 90)?.jp, saranJp(w(['4 x 30 menit']), 90)?.jp], [2, 3]);
    expect(saranJp(w(['4'], 'angka'), 90), isNull);
  });

  test('tema besar untuk orang tua', () {
    Dok b(String id, String bab, String m) => {'id': id, 'bab': bab, 'materi': m};
    final l = [b('1', 'Bab 1 Thaharah', 'Air'), b('2', 'BAB I. thaharah', 'Najis'), b('3', 'Unit 2', 'Tayammum'), b('4', '', 'Shalat')];
    expect(temaDari(l, ['1', '2', '3', '4']), ['Thaharah', 'Tayammum', 'Shalat']);
    expect([pekanSelesai('2027-01-15').dari, pekanSelesai('2027-01-16').dari, pekanSelesai('2027-01-17').dari, pekanSelesai('2027-01-18').dari], ['2027-01-04', '2027-01-11', '2027-01-11', '2027-01-11']);
    Dok a(String t, List<String> tema, [String s = 'x']) => {'mapel': 'fiqih', 'kelas': '7', 'tanggal': t, 'tema': tema, 'status': {s: 'H'}};
    isi(absen: {'1': a('2027-01-04', ['Thaharah']), '2': a('2027-01-08', ['thaharah', 'Shalat', 'Zakat', 'Haji']), '3': a('2027-01-11', ['Puasa']), '4': a('2027-01-05', ['Lain'], 'y')});
    expect(temaPekan('x', '2027-01-10').baris.map((r) => (r.mapel, r.tema.join('|'))), [('Fiqih', 'Thaharah|Shalat|Zakat')]);
    expect(temaNyala, isFalse);
  });

  test('jurnal hilang dan materi kembar', () {
    Dok b(String id, String m) => {'id': id, 'bab': '', 'materi': m};
    expect(materiBaru([b('1', 'Tayammum')], [b('2', 'tayammum.'), b('3', 'Wudhu')]).map((x) => x['id']), ['3']);
    expect(kemajuanHilang([b('1', 'A'), b('2', 'B'), b('3', 'C')], [b('9', 'a')], {'1', '2'}).map((x) => x['id']), ['2']);
  });

  Future<void> jalan(WidgetTester t, [int n = 10]) async {
    for (var i = 0; i < n; i++) {
      await t.pump(const Duration(milliseconds: 80));
    }
  }

  Future<void> ketuk(WidgetTester t, String k) async {
    await t.ensureVisible(find.byKey(Key(k)).last);
    await t.pump();
    await t.tap(find.byKey(Key(k)).last);
    await jalan(t);
  }

  Future<void> unggah(WidgetTester t, String n, {String kelas = '7', Size ukuran = const Size(400, 5200)}) async {
    PilihBerkas.uji = (_) async => (nama: n, jalur: '', isi: berkas(n));
    t.view.physicalSize = ukuran;
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: LayarSilabusEdit(mapel: 'fiqih', kelas: kelas, smt: 'genap')));
    await jalan(t);
    if (find.byKey(const Key('tambah-materi')).evaluate().isNotEmpty) await ketuk(t, 'tambah-materi');
    await ketuk(t, 'cara-unggah');
    await t.runAsync(() async {
      for (var i = 0; i < 100 && find.text('Membaca isi berkas').evaluate().isNotEmpty; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 50));
        await t.pump();
      }
    });
    await jalan(t);
  }

  List<(String, int)> tersimpan([String kelas = '7']) => [for (final b in butirDari(L.get('silabus', silabusId('fiqih', kelas, 'genap')))) ('${b['materi']}', b['jp'] as int)];

  testWidgets('Word dengan JP: diperkirakan dari jadwal, diperiksa, lalu masuk', (t) async {
    await unggah(t, 'k13.docx');
    expect(find.text('Periksa isinya'), findsOneWidget);
    final jumlah = susun('k13.docx', '7', 'genap').butir.length;
    expect(find.text('$jumlah materi terbaca'), findsOneWidget);
    expect(find.textContaining('1 pertemuan = 2 JP (perkiraan)'), findsOneWidget);
    expect(find.text('Satu pertemuan berapa JP?'), findsNothing, reason: 'sudah punya jawaban: ada di Cara membaca');
    // yang ditandai diperiksa satu per satu
    await ketuk(t, 'slu-saring');
    expect(find.text('Tampilkan semua'), findsOneWidget);
    await t.tap(find.textContaining('Penilaian Akhir').first);
    await jalan(t);
    await ketuk(t, 'slu-hapus');
    await ketuk(t, 'slu-masuk');
    expect(tersimpan().map((x) => x.$1), isNot(contains(contains('Penilaian Akhir'))));
    expect(tersimpan().length, jumlah - 1);
    expect(tersimpan().first.$2, 3, reason: '6 JP = 3 pertemuan');
    expect(find.byKey(const Key('silabus-lanjut')), findsOneWidget);
    // diunggah lagi: yang sama tidak dobel
    await unggah(t, 'k13.docx');
    expect(find.text('Masukkan 1 materi'), findsOneWidget);
    await t.tap(find.text('Ganti semua'));
    await jalan(t);
    expect(find.text('Ganti dengan $jumlah materi'), findsOneWidget);
    expect(t.takeException(), isNull);
  });

  testWidgets('kolom tidak dikenal: satu pertanyaan, tombol tertahan sampai dijawab', (t) async {
    await unggah(t, 'kolom_asing.docx', ukuran: const Size(360, 5200));
    expect(find.text('Kolom mana yang berisi materi?'), findsOneWidget);
    expect(find.text('Pilih dulu kolom materinya'), findsOneWidget);
    expect(find.byKey(const Key('slu-cara')), findsNothing);
    await ketuk(t, 'slu-kolom-1');
    expect(find.text('Kolom mana yang berisi materi?'), findsNothing);
    expect(find.textContaining('materi terbaca'), findsOneWidget);
    expect(t.takeException(), isNull);
  });

  testWidgets('baris digabung ke atas dan diubah', (t) async {
    await unggah(t, 'daftar.docx', kelas: '8');
    final n = susun('daftar.docx', '8', 'genap').butir;
    await ketuk(t, 'slu-${n[1].kunci}');
    await ketuk(t, 'slu-gabung');
    expect(find.text('${n.length - 1} materi terbaca'), findsOneWidget);
    await ketuk(t, 'slu-${n[2].kunci}');
    await t.enterText(find.descendant(of: find.byKey(const Key('slu-jp-isi')), matching: find.byType(TextField)), '4');
    await ketuk(t, 'slu-selesai');
    await ketuk(t, 'slu-masuk');
    expect(tersimpan('8').first, ('${n[0].materi}, ${n[1].materi}', n[0].jp + n[1].jp));
    expect(tersimpan('8')[1], (n[2].materi, 4));
  });

  testWidgets('hasil scan: penjelasan dan jalan lain', (t) async {
    await unggah(t, 'scan.pdf');
    expect(find.textContaining('hasil scan'), findsWidgets);
    await ketuk(t, 'slu-tempel');
    expect(find.byKey(const Key('tempel')), findsOneWidget);
  });
}
