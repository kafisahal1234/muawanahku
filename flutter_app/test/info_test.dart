// Info Pondok, Pengumuman, Data Alumni, serta saran dan survei wali sisi pimpinan: rapi, hak akses benar, simpanan benar.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/ebook.dart';
import 'package:muawanahqu/layar_info.dart';
import 'package:muawanahqu/layar_pdf.dart';
import 'package:muawanahqu/layar_saran.dart';
import 'package:muawanahqu/layar_situs.dart' show LayarPosterTamu;
import 'package:muawanahqu/pilih_berkas.dart';
import 'package:muawanahqu/quran.dart' show WarnaQuran;
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final sid = data['santriEdit']!.keys.first;
  const tinggi = Size(400, 6000);

  void masuk(String id, {List<String>? peran, bool wali = false}) => Data.aktif = Pengguna(id: id, wali: wali, nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: peran ?? const []);

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = (j['hasil'] as Map)['hari'] as String;
    Toko.i.isiUji({
      for (final k in ['log', 'setoran', 'dataAwal', 'dokumenFile', 'arsip', 'kalender', 'slide']) k: <String, Map<String, dynamic>>{},
      ...data,
      'dokumen': {
        'd1': {'judul': 'Tata tertib contoh', 'kategori': 'Aturan santri', 'untuk': 'semua', 'isi': 'TATA TERTIB\nSantri datang tepat waktu\nuntuk sholat berjamaah.\n\n1. Rapi\n2. Bersih\n- Disiplin', 'ts': 1802400000000},
        'd2': {'judul': 'SOP contoh ustadz', 'kategori': 'SOP & panduan ustadz', 'untuk': 'staf', 'isi': 'Panduan contoh.', 'namaFile': 'sop.pdf', 'ukuran': 1000, 'ts': 1802300000000},
      },
      'pengumuman': {'p1': {'judul': 'Pengumuman contoh', 'isi': 'Isi contoh', 'link': 'https://contoh.id/a', 'oleh': 'khanza', 'ts': 1802400000000}},
      'alumni': {
        'a1': {'nama': 'Alumni Contoh Satu', 'lulus': '2026', 'nis': '101', 'kelas': '9A', 'hafalan': '10 juz', 'lanjut': 'MA contoh', 'kota': 'Metro', 'hp': '081200000000', 'catatan': 'Catatan contoh', 'santri': sid, 'ts': 1},
        'a2': {'nama': 'Alumni Contoh Dua', 'lulus': '2025', 'ts': 2},
      },
      'alumniKabar': {'k1': {'alumni': 'a1', 'nama': 'Alumni Contoh Satu', 'judul': 'Kabar contoh', 'isi': 'Isi kabar contoh', 'publik': false, 'ts': 1802400000000}},
      'saran': {'s1': {'santri': sid, 'oleh': 'w_$sid', 'kat': 'Makan', 'teks': 'Contoh saran dari wali', 'status': 'baru', 'ts': 1802400000000}},
      'survei': {'v1': {'judul': 'Survei contoh', 'ket': '', 'pondok': '', 'sampai': '', 'soal': [{'t': 'Bagaimana pelayanan pondok?', 'j': 'bintang'}, {'t': 'Kabar mana yang dibaca?', 'j': 'pilih', 'o': ['Izin', 'Hafalan']}, {'t': 'Saran', 'j': 'isian'}], 'oleh': 'khanza', 'ts': 1}},
      'surveiJawab': {'v1__$sid': {'survei': 'v1', 'santri': sid, 'j': [4, 'Izin', 'Sudah baik'], 'ts': 1802400000000}},
    });
  });

  test('teks dokumen dirapikan seperti web', () {
    expect(susunBlok('BAB I KETENTUAN\nSantri wajib hadir\ntepat waktu.\nSanksi:\n1. Teguran\n- Catatan'), [
      ('hm', 'BAB I KETENTUAN', ''), ('p', 'Santri wajib hadir tepat waktu.', ''), ('h', 'Sanksi', ''), ('ol', 'Teguran', '1.'), ('li', 'Catatan', ''), //
    ]);
  });

  for (final h in const [1.0, 1.5]) {
    testWidgets('layar info, alumni, dan saran rapi (huruf $h)', (t) async {
      final gagal = <String>[];
      for (final (id, peran) in [('khanza', ['admin']), ('syamsul', ['mudir']), ('yudistira', ['guru_tahfidz']), ('w_$sid', <String>[])]) {
        masuk(id, peran: peran, wali: id.startsWith('w_'));
        for (final e in <String, Widget>{
          'info': const LayarDokumen(),
          'baca': const LayarBacaDokumen(id: 'd1'),
          'baca staf': const LayarBacaDokumen(id: 'd2'),
          'ubah dokumen': const LayarUbahDokumen(id: 'd2'),
          'pengumuman': const LayarPengumuman(),
          if (!id.startsWith('w_')) ...{
            'alumni': const LayarAlumni(),
            'ubah alumni': const LayarUbahAlumni(id: 'a1'),
            'kabar alumni': const LayarKabarAlumni(alumni: 'a1'),
            'saran': const LayarSaranPimpinan(),
            'survei': const LayarSaranPimpinan(tab: 'survei'),
            'baca saran': const LayarBacaSaran(id: 's1'),
            'buat survei': const LayarBuatSurvei(),
            'hasil survei': const LayarSurveiHasil(id: 'v1'),
          },
        }.entries) {
          await tampil(t, e.value, huruf: h, ukuran: Size(360, h == 1 ? 6000 : 780));
          for (var i = 0; h > 1 && i < 6; i++) {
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

  testWidgets('hak akses: wali tidak melihat dokumen staf, guru tidak mengelola apa pun', (t) async {
    masuk('w_$sid', wali: true);
    await tampil(t, const LayarDokumen(), ukuran: tinggi);
    expect(find.text('Tata tertib contoh'), findsOneWidget);
    expect(find.text('SOP contoh ustadz'), findsNothing);
    expect(find.byKey(const Key('dokumen-baru')), findsNothing);
    await tampil(t, const LayarBacaDokumen(id: 'd2'), ukuran: tinggi);
    expect(find.text('Informasi tidak ditemukan.'), findsOneWidget);
    masuk('yudistira', peran: ['guru_tahfidz']);
    for (final (w, kunci) in const <(Widget, String)>[(LayarDokumen(), 'dokumen-baru'), (LayarPengumuman(), 'kirim-pengumuman'), (LayarAlumni(), 'alumni-baru'), (LayarUbahAlumni(id: 'a1'), 'al-nama'), (LayarSaranPimpinan(), 'saran-s1')]) {
      await t.pumpWidget(const SizedBox());
      await tampil(t, w, ukuran: tinggi);
      expect(find.byKey(Key(kunci)), findsNothing, reason: kunci);
    }
  });

  testWidgets('kitab berupa foto: hanya yang belum menjadi bacaan dan beralamat aman', (t) async {
    masuk('khanza', peran: ['admin']);
    const u = 'https://firebasestorage.googleapis.com/v0/b/contoh/o/a.pdf?alt=media';
    Toko.i.isiUji({
      'kalender': {
        'setelan': {
          'bukuPdf': [
            {'id': 'b1', 'menu': 'fiqih', 'judul': 'Kitab contoh', 'url': u, 'hal': 12, 'b': 2097152},
            {'id': 'b2', 'menu': 'fiqih', 'judul': 'Alamat lain', 'url': 'https://contoh.id/a.pdf'},
            {'id': 'b3', 'menu': 'iqra', 'judul': "Iqro Jilid 1", 'url': u},
            {'id': 'b4', 'menu': 'iqra', 'judul': "Tahapan Pembelajaran Metode Iqro'", 'url': u},
          ],
        },
      },
    });
    expect([for (final b in daftarBukuPdf('fiqih')) b.judul], ['Kitab contoh']);
    expect([for (final b in daftarBukuPdf('iqra')) b.id], ['b3']);
    await tampil(t, Scaffold(body: ListView(children: [RakBukuPdf(menu: 'fiqih', w: WarnaQuran.terang)])), ukuran: const Size(360, 640));
    expect(find.text('12 halaman, 2,0 MB'), findsOneWidget);
  });

  testWidgets('dokumen PDF dan poster tamu ditambahkan dari HP', (t) async {
    addTearDown(() => PilihBerkas.uji = teksPdfUji = null);
    teksPdfUji = (_) async => (teks: 'Jadwal piket kamar contoh.', kurang: const <int>[]);
    var isi = Uint8List.fromList(utf8.encode('bukan pdf'));
    PilihBerkas.uji = (_) async => (nama: 'Jadwal piket.pdf', jalur: '', isi: isi);
    masuk('khanza', peran: ['admin']);
    await tampil(t, const LayarUbahDokumen(), ukuran: tinggi);
    await t.tap(find.byKey(const Key('berkas-dokumen')));
    await jalan(t);
    expect(find.text('Jadwal piket.pdf'), findsNothing);
    isi = Uint8List.fromList(utf8.encode('%PDF-1.4 contoh'));
    await t.tap(find.byKey(const Key('berkas-dokumen')));
    await jalan(t);
    expect(find.text('Jadwal piket.pdf'), findsOneWidget);
    await t.tap(find.byKey(const Key('simpan-dokumen')));
    await jalan(t);
    final d = L.all('dokumen').firstWhere((x) => x['judul'] == 'Jadwal piket');
    expect((d['namaFile'], d['isi']), (null, 'Jadwal piket kamar contoh.')); // hanya teksnya yang disimpan
    expect(L.all('dokumenFile'), isEmpty);

    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarPosterTamu(), ukuran: tinggi);
    await t.tap(find.byKey(const Key('tambah-poster')));
    await jalan(t);
    expect(find.byKey(const Key('poster-berkas')), findsOneWidget);
    await t.tap(find.text('Simpan'));
    await jalan(t);
    expect(L.all('slide'), isEmpty); // gambarnya belum dipilih
    masuk('yudistira', peran: ['wadir_kesantrian']);
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarPosterTamu(), ukuran: tinggi);
    expect(find.byKey(const Key('tambah-poster')), findsNothing);
  });

  testWidgets('dokumen, pengumuman, alumni, tanggapan, dan survei tersimpan', (t) async {
    Finder isian(String k) => find.descendant(of: find.byKey(Key(k)), matching: find.byType(EditableText));
    Set<String> kolom(Dok d) => {...d.keys}..remove('id');
    masuk('khanza', peran: ['admin']);
    await tampil(t, const LayarUbahDokumen(), ukuran: tinggi);
    await t.enterText(isian('judul-dokumen'), 'Dokumen baru');
    await t.enterText(isian('isi-dokumen'), 'Isi dokumen');
    await t.tap(find.byKey(const Key('simpan-dokumen')));
    await jalan(t);
    final d = L.all('dokumen').firstWhere((x) => x['judul'] == 'Dokumen baru');
    expect(kolom(d), {'judul', 'kategori', 'untuk', 'isi', 'oleh', 'ts'});
    expect((d['kategori'], d['untuk'], d['oleh']), ('Aturan santri', 'staf', 'khanza'));

    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarPengumuman(), ukuran: tinggi);
    await t.enterText(find.byType(EditableText).first, 'Libur contoh');
    await t.tap(find.byKey(const Key('kirim-pengumuman')));
    await jalan(t);
    final p = L.all('pengumuman').firstWhere((x) => x['judul'] == 'Libur contoh');
    expect(kolom(p), {'judul', 'isi', 'lampiran', 'link', 'poster', 'oleh', 'ts'});
    await t.tap(find.byKey(Key('hapus-${p['id']}')));
    await jalan(t);
    await t.tap(find.byKey(const Key('ya')));
    await jalan(t);
    expect(L.all('pengumuman').length, 1);

    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarUbahAlumni(id: 'a1'), ukuran: tinggi);
    await t.enterText(isian('al-kota'), 'Lampung');
    await t.tap(find.byKey(const Key('simpan-alumni')));
    await jalan(t);
    final a = L.get('alumni', 'a1')!;
    expect(kolom(a), {'nama', 'nis', 'lulus', 'kelas', 'hafalan', 'lanjut', 'kota', 'hp', 'catatan', 'santri', 'ts'});
    expect((a['kota'], a['nama'], a['santri']), ('Lampung', 'Alumni Contoh Satu', sid));

    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarBacaSaran(id: 's1'), ukuran: tinggi);
    await t.enterText(isian('balas-saran'), 'Terima kasih, kami perbaiki');
    await t.tap(find.byKey(const Key('kirim-balas')));
    await jalan(t);
    final s = L.get('saran', 's1')!;
    expect((s['status'], (s['balas'] as Map)['teks'], (s['balas'] as Map)['oleh'], s['teks']), ('selesai', 'Terima kasih, kami perbaiki', 'khanza', 'Contoh saran dari wali'));

    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarBuatSurvei(), ukuran: tinggi);
    await t.enterText(isian('judul-survei'), 'Survei baru');
    await t.tap(find.byKey(const Key('kirim-survei')));
    await jalan(t);
    final v = L.all('survei').firstWhere((x) => x['judul'] == 'Survei baru');
    expect(kolom(v), {'judul', 'ket', 'pondok', 'sampai', 'soal', 'oleh', 'ts'});
    expect([for (final q in v['soal'] as List) (q as Map)['j']], ['bintang', 'isian']);
  });

  testWidgets('hasil survei tanpa nama wali', (t) async {
    masuk('syamsul', peran: ['mudir']);
    await tampil(t, const LayarSurveiHasil(id: 'v1'), ukuran: tinggi);
    expect(find.text('4 dari 5'), findsOneWidget);
    expect(find.text('Sudah baik'), findsOneWidget);
    expect(find.textContaining('${data['santriEdit']![sid]!['nama']}'), findsNothing);
  });
}
