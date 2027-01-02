// Impor dari berkas: pembaca pendataan hafalan sama dengan web (acuan_impor.json dari uji/acuan_impor.mjs), Excel dan Word
// terbaca, lalu hasilnya tersimpan lewat layar sungguhan. Semua nama fiktif.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:archive/archive.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/impor.dart';
import 'package:muawanahqu/layar_impor.dart';
import 'package:muawanahqu/pilih_berkas.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

Uint8List _zip(Map<String, String> isi) {
  final a = Archive();
  for (final e in isi.entries) {
    final b = utf8.encode(e.value);
    a.addFile(ArchiveFile(e.key, b.length, b));
  }
  return Uint8List.fromList(ZipEncoder().encode(a));
}

void main() {
  final acuan = jsonDecode(File('test/acuan_impor.json').readAsStringSync()) as Map;

  test('pendataan hafalan terbaca sama dengan web', () {
    final l = bacaFormatHafalan('${acuan['teks']}'), w = acuan['baris'] as List;
    expect(l.length, w.length);
    for (final (i, r) in l.indexed) {
      final x = w[i] as Map, a = r.awal, t = r.tahsin;
      expect([r.nama, r.halaqah, r.asrama, r.catatan], [x['nama'], x['halaqah'], x['asrama'], x['catatan']], reason: r.nama);
      expect(a == null ? null : {'selesai': a.selesai, 'aktif': a.aktif, 'baris': a.baris, 'awalSemHal': a.awalSemHal, 'totalLapor': a.totalLapor}, x['awal'], reason: r.nama);
      expect(t == null ? null : {'tingkat': 'iqra', 'jilid': t.jilid, 'hal': t.hal, 'awalSem': t.awalSem == null ? null : {'jilid': t.awalSem!.jilid, 'hal': t.awalSem!.hal}, 'lulus': t.lulus}, x['tahsin'], reason: r.nama);
    }
    for (final x in acuan['halaman'] as List) {
      expect(keHalaman('${x[0]}'), x[1], reason: '${x[0]}');
    }
    for (final x in acuan['juz'] as List) {
      expect(daftarJuz('${x[0]}'), x[1], reason: '${x[0]}');
    }
    for (final x in acuan['iqro'] as List) {
      final q = keIqro('${x[0]}');
      expect(q == null ? null : {'jilid': q.jilid, 'hal': q.hal}, x[1], reason: '${x[0]}');
    }
  });

  test('juz yang tidak ada ditandai, tidak tersimpan apa adanya', () {
    final r = bacaFormatHafalan('1. Santri\nJuz yang sudah dihafal : 30\nHafalan sekarang : Juz 45 halaman 90').single;
    expect(r.awal!.aktif, 29);
    expect(r.awal!.baris, 300);
    expect(r.catatan, isNotEmpty);
  });

  test('Excel: teks bersama, sel kosong, dan jam sebagai angka', () {
    const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
    final d = bacaDokumen(('jadwal.xlsx', _zip({
      'xl/workbook.xml': '<workbook $ns xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="A" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/sharedStrings.xml': '<sst $ns><si><t>Hari</t></si><si><r><t>Ja</t></r><r><t>m</t></r></si><si><t>Kelas</t></si><si><t>Mapel</t></si><si><t>Senin</t></si></sst>',
      'xl/worksheets/sheet1.xml': '<worksheet $ns><sheetData>'
          '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>'
          '<row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2"><v>0.427083333333333</v></c><c r="C2"><v>7</v></c><c r="D2" t="inlineStr"><is><t>Fiqih</t></is></c></row>'
          '<row r="3"><c r="C3"><v>8</v></c><c r="D3" t="inlineStr"><is><t>Bahasa Inggris</t></is></c></row></sheetData></worksheet>',
    })));
    expect(d.tabel, [['Hari', 'Jam', 'Kelas', 'Mapel'], ['Senin', '0.427083333333333', '7', 'Fiqih'], ['', '', '8', 'Bahasa Inggris']]);
    final j = jadwalDariTabel(d.tabel, kelas: ['7', '8'], guru: const [], pengampu: (m, k) => 'g$k');
    expect([for (final r in j) '${r.hari} ${r.mulai} ${r.selesai} ${r.kelas} ${r.mapel} ${r.guru}'], ['Senin 10.15 11.45 7 fiqih g7', 'Senin 10.15 11.45 8 bing g8']);
  });

  test('Word dan CSV terbaca; yang belum didukung ditolak dengan pesan jelas', () {
    const w = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    String p(String t) => '<w:p><w:r><w:t>$t</w:t></w:r></w:p>';
    final d = bacaDokumen(('a.docx', _zip({'word/document.xml': '<w:document $w><w:body>${p('1. Santri Satu')}${p('Hafalan sekarang : Juz 30')}<w:tbl><w:tr><w:tc>${p('Nama')}</w:tc><w:tc>${p('Juz selesai')}</w:tc></w:tr><w:tr><w:tc>${p('Santri Dua')}</w:tc><w:tc>${p('30, 29')}</w:tc></w:tr></w:tbl></w:body></w:document>'})));
    expect(cocokFormat(d.teks), isTrue);
    expect(bacaFormatHafalan(d.teks).single.awal!.aktif, 30);
    expect(hafalanDariTabel(d.tabel).single.awal!.selesai, [30, 29]);
    expect(parseCsv('Nama;Juz\r\n"Santri; Satu";"30 ""x"""\r\n;\r\n'), [['Nama', 'Juz'], ['Santri; Satu', '30 "x"']]);
    for (final n in ['a.pdf', 'a.xls', 'a.jpg', 'a.xlsx']) {
      expect(() => bacaDokumen((n, Uint8List(4))), throwsA(isA<GagalBaca>()), reason: n);
    }
  });

  test('jam, mapel, dan hari dikenali', () {
    expect([for (final x in ['1', 'Jam ke-2', '10.15', '7.30 - 9:00', '0.3125', '08.00', '']) keJam(x)], [('10.15', '11.45'), ('13.00', '14.30'), ('10.15', '11.45'), ('07.30', '09.00'), ('07.30', ''), ('08.00', ''), ('', '')]);
    expect([for (final x in ['Fiqih', 'English', 'TIK', 'Pend. Karakter', 'Kitab', 'Halaqah']) keMapel(x)], ['fiqih', 'bing', 'it', 'karakter', '', '']);
    expect([for (final x in ["Jum'at", 'SENIN', 'Ahad', '-']) keHari(x)], ['Jumat', 'Senin', '', '']);
  });

  group('layar', () {
    final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
    setUp(() {
      SharedPreferences.setMockInitialValues({});
      L.tglUji = (j['hasil'] as Map)['hari'] as String;
      Toko.i.isiUji({for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}});
      final s = L.staf('yudistira')!;
      Data.aktif = Pengguna(id: 'yudistira', wali: false, nama: '${s['nama']}', keterangan: '', menu: const [], tab: const [], peran: L.peran(s), pondok: s['pondok'] as String?, ajar: L.ajar(s));
    });

    Future<void> buka(WidgetTester t, Widget w) async {
      t.view.physicalSize = const Size(400, 3200);
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.reset);
      addTearDown(() => PilihBerkas.uji = null);
      final nav = GlobalKey<NavigatorState>();
      await t.pumpWidget(MaterialApp(theme: temaAplikasi(), navigatorKey: nav, home: const Scaffold(body: Text('dasar'))));
      nav.currentState!.push(MaterialPageRoute<void>(builder: (_) => w));
      await t.pumpAndSettle();
    }

    testWidgets('rekap hafalan tersimpan tanpa pertanyaan ulang', (t) async {
      final s = L.daftarSantri.first, lain = {for (final x in L.all('dataAwal')) x['id']};
      PilihBerkas.uji = (_) async => (nama: 'rekap.txt', jalur: '', isi: Uint8List.fromList(utf8.encode('1. ${s['nama']}\nJuz yang sudah dihafal : 30,29\nHafalan sekarang : Juz 1 halaman 4\n2. Zzqx Wvyk\nHafalan sekarang : Juz 30 halaman 1')));
      await buka(t, const LayarImporAwal());
      await t.tap(find.textContaining('Pilih berkas Excel'));
      await t.pumpAndSettle();
      expect(find.text('Tidak ada'), findsOneWidget);
      await t.tap(find.text('Simpan 1 santri'));
      await t.pumpAndSettle();
      expect(find.text('dasar'), findsOneWidget);
      final d = L.get('dataAwal', '${s['id']}')!;
      expect([d['selesai'], d['aktif'], d['baris'], d['oleh']], [[30, 29], 1, 60, 'yudistira']);
      expect({for (final x in L.all('dataAwal')) x['id']}, {...lain, s['id']}); // santri yang tidak dikenali tidak ikut tertulis
      expect(L.all('log').where((x) => x['id_'] == 'impor' || '${x['ket']}'.contains('Impor data awal')), isNotEmpty);
    });

    testWidgets('jadwal tersimpan di kotak yang benar; yang kurang bisa dilengkapi', (t) async {
      final g = L.daftarStaf.firstWhere((x) => L.peran(x).contains('guru_mapel'));
      PilihBerkas.uji = (_) async => (nama: 'jadwal.csv', jalur: '', isi: Uint8List.fromList(utf8.encode('Hari;Jam;Kelas;Mapel;Guru\nSenin;1;7;Fiqih;${g['id']}\nSelasa;2;8;Entahlah;${g['id']}')));
      await buka(t, const LayarImporJadwal());
      await t.tap(find.textContaining('Pilih berkas Excel'));
      await t.pumpAndSettle();
      expect(find.text('Lengkapi'), findsOneWidget);
      await t.tap(find.text('Simpan 1 jadwal'));
      await t.pumpAndSettle();
      final d = L.jadwalAll.where((x) => x['hari'] == 'Senin' && x['mulai'] == '10.15' && x['kelas'] == '7').single;
      expect([d['mapel'], d['guru']], ['fiqih', g['id']]);
    });

    testWidgets('huruf besar tidak meluber', (t) async {
      PilihBerkas.uji = (_) async => (nama: 'x.txt', jalur: '', isi: Uint8List.fromList(utf8.encode('${acuan['teks']}')));
      await buka(t, const LayarImporAwal());
      t.platformDispatcher.textScaleFactorTestValue = 2;
      addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
      t.view.physicalSize = const Size(320, 6000);
      await t.pumpAndSettle();
      await t.tap(find.textContaining('Pilih berkas Excel'));
      await t.pumpAndSettle();
      expect(t.takeException(), isNull);
    });
  });
}
