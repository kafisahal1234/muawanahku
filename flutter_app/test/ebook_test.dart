// Ebook Info Pondok: susunan, daftar isi, dan pembagiannya sama dengan web (acuan dari uji/acuan_ebook.mjs), Word terbaca, layarnya rapi.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/ebook.dart';
import 'package:muawanahqu/impor.dart' show teksWord;
import 'package:muawanahqu/layar_info.dart';
import 'package:muawanahqu/layar_pdf.dart';
import 'package:muawanahqu/pilih_berkas.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

void main() {
  final a = jsonDecode(File('test/acuan_ebook.json').readAsStringSync()) as Map<String, dynamic>, adart = '${(a['pdf'] as Map)['teks']}';
  final kataSandi = (a['pindai'] as Map)['kurang'] as List;

  test('susunan dan daftar isi sama dengan web', () {
    for (final x in (a['susun'] as List).cast<Map>()) {
      final blok = susunBlok('${x['teks']}');
      expect([for (final (j, t, n) in blok) [j, t, n]], x['blok']);
      expect([for (final d in daftarIsiEbook(blok)) [d.i, d.t, d.s, d.utama]], x['daftar']);
    }
  });

  test('dokumen panjang dibagi sama dengan web, tidak ada kata yang hilang', () {
    String rapat(String t) => t.replaceAll(RegExp(r'\s+'), ' ');
    for (final x in (a['bagi'] as List).cast<List>()) {
      final l = bagiIsi(adart, x[0] as int);
      expect(l, x[1]);
      expect(rapat(l.join(' ')), rapat(adart));
    }
  });

  test('Word: judul, nomor, dan tabel ikut', () {
    final t = teksWord(File('../test/contoh/dokumen/Tata_Tertib.docx').readAsBytesSync());
    for (final x in ['# BAB I KETENTUAN', '1. Bangun', 'Senin | Kamar 1']) {
      expect(t, contains(x));
    }
  });

  group('layar', () {
    void masuk(String id, List<String> peran) => Data.aktif = Pengguna(id: id, wali: false, nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: peran);
    const u = 'data:application/pdf;base64,JVBERi0xLjQ=';
    setUp(() {
      SharedPreferences.setMockInitialValues({});
      L.tglUji = '2027-01-11';
      Toko.i.isiUji({
        'log': {},
        'dokumen': {
          'd1': {'judul': 'AD ART contoh', 'kategori': 'AD/ART', 'untuk': 'semua', 'isi': adart, 'ts': 3},
          'lama': {'judul': 'PDF lama', 'kategori': 'Aturan santri', 'untuk': 'staf', 'isi': '', 'namaFile': 'lama.pdf', 'ukuran': 8, 'ts': 2},
        },
        'dokumenFile': {'lama': {'file': u, 'untuk': 'staf'}},
      });
    });
    tearDown(() {
      teksPdfUji = null;
      PilihBerkas.uji = null;
    });

    testWidgets('daftar isi melompat ke pasalnya', (t) async {
      masuk('yudistira', ['guru_tahfidz']);
      await tampil(t, const LayarBacaDokumen(id: 'd1'), ukuran: const Size(360, 780));
      expect(find.text('Pasal 9'), findsNothing);
      await t.tap(find.byKey(const Key('ebook-isi')));
      await t.pumpAndSettle();
      final i = daftarIsiEbook(susunBlok(adart)).firstWhere((d) => d.t == 'Pasal 9').i;
      final tuju = find.byKey(Key('ebook-ke-$i'));
      await t.ensureVisible(tuju);
      await t.pumpAndSettle();
      await t.tap(tuju);
      await t.pumpAndSettle();
      expect(t.getTopLeft(find.text('Pasal 9')).dy, inInclusiveRange(40, 400));
      expect(t.takeException(), isNull);
    });

    testWidgets('PDF lama menjadi ebook saat pengelola membuka daftar', (t) async {
      teksPdfUji = (_) async => (teks: adart, kurang: const <int>[]);
      masuk('khanza', ['admin']);
      await tampil(t, const LayarDokumen(), ukuran: const Size(360, 1600));
      await jalan(t);
      await jalan(t);
      expect(L.get('dokumen', 'lama')!['isi'], adart);
      expect(L.get('dokumen', 'lama')!['namaFile'], 'lama.pdf'); // berkas aslinya tidak dihapus
    });

    testWidgets('PDF lama hasil pindai tetap memakai berkas aslinya', (t) async {
      teksPdfUji = (_) async => (teks: '', kurang: [for (final x in kataSandi) x as int]);
      masuk('khanza', ['admin']);
      await tampil(t, const LayarDokumen(), ukuran: const Size(360, 1600));
      await jalan(t);
      await jalan(t);
      expect(L.get('dokumen', 'lama')!['isi'], '');
      expect(t.takeException(), isNull);
    });
  });
}
