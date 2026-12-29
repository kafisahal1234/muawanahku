// Unduhan: Excel (isi, lembar, persen) dan PDF rekap serta laporan ziyadah dari data contoh.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/evaluasi.dart';
import 'package:muawanahqu/layar_laporan.dart';
import 'package:muawanahqu/layar_rekap.dart';
import 'package:muawanahqu/layar_unduh.dart';
import 'package:muawanahqu/unduh.dart';
import 'package:muawanahqu/unduh_ziyadah.dart';

/// Membaca kembali isi ZIP lewat daftar isinya di akhir berkas.
Map<String, String> bukaZip(Uint8List b) {
  final d = ByteData.sublistView(b), out = <String, String>{};
  final akhir = b.length - 22;
  expect(d.getUint32(akhir, Endian.little), 0x06054b50);
  var p = d.getUint32(akhir + 16, Endian.little);
  for (var i = 0; i < d.getUint16(akhir + 10, Endian.little); i++) {
    expect(d.getUint32(p, Endian.little), 0x02014b50);
    final crc = d.getUint32(p + 16, Endian.little), padat = d.getUint32(p + 20, Endian.little), nn = d.getUint16(p + 28, Endian.little), di = d.getUint32(p + 42, Endian.little);
    final nama = utf8.decode(b.sublist(p + 46, p + 46 + nn)), mulai = di + 30 + d.getUint16(di + 26, Endian.little) + d.getUint16(di + 28, Endian.little);
    final isi = ZLibCodec(raw: true).decode(b.sublist(mulai, mulai + padat));
    expect(crc32(isi), crc, reason: nama);
    out[nama] = utf8.decode(isi);
    p += 46 + nn;
  }
  return out;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final acuan = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;

  setUp(() {
    L.tglUji = (acuan['hasil'] as Map)['hari'] as String;
    Toko.i.isiUji({
      for (final e in (acuan['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
    });
  });

  test('Excel: kolom, angka, persen, dan nama lembar', () {
    expect([for (final i in [0, 25, 26, 51, 52, 701, 702]) kolomExcel(i)], ['A', 'Z', 'AA', 'AZ', 'BA', 'ZZ', 'AAA']);
    expect(crc32(utf8.encode('123456789')), 0xCBF43926);
    final z = bukaZip(buatExcel(const [
      BagianTabel('Kelas 7A: nilai/akhir', ['Nama', 'Nilai', 'Hadir'], [['Contoh <Satu> & "Dua"', 90, '87%'], ['Contoh Dua', null, '—']]),
      BagianTabel('Kelas 7A: nilai/akhir', ['Nama'], []),
    ], judul: (b) => 'Judul ${b.judul}'));
    expect(z.keys, containsAll(['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml']));
    expect(z['xl/workbook.xml'], allOf(contains('name="Kelas 7A nilai akhir"'), contains('name="Kelas 7A nilai akhir 2"')));
    final s = z['xl/worksheets/sheet1.xml']!;
    expect(s, allOf(contains('Contoh &lt;Satu&gt; &amp; "Dua"'), contains('<c r="B4"><v>90</v></c>'), contains('<c r="C4" s="2"><v>0.87</v></c>'), contains('autoFilter ref="A3:C5"')));
    expect(s, isNot(contains('r="B5"')));
  });

  test('nama berkas dan jabatan penanda tangan', () {
    expect(namaAman('Rekap 7A/7B: Juli'), 'Rekap 7A-7B- Juli');
    expect(jabatanTtd(['guru_tahfidz', 'wadir_tahfidz'], 'tahfidz'), 'Wakil Mudir Bidang Tahfidz');
    expect(jabatanTtd(['musyrif'], 'tahfidz'), 'Wali Asrama');
    expect(tanpaGelar('Ust. Contoh'), 'Contoh');
  });

  test('PDF rekap keempat bidang, laporan berkala, dan laporan ziyadah jadi', () async {
    final rg = L.periodeRange('semester', L.today()), hq = L.daftarHalaqah, asr = L.daftarAsrama;
    final mapel = {for (final j in L.jadwalSemua) ('${j['mapel']}', '${j['kelas']}')}.take(4).toList();
    for (final (n, t) in [('tahfidz', tabelTahfidz(hq, rg)), ('mapel', tabelMapel(mapel, rg)), ('asrama', tabelAsrama(asr, rg)), ('kesantrian', tabelKesantrian(asr, rg))]) {
      expect(t.bagian, isNotEmpty, reason: n);
      for (final b in t.bagian) {
        expect(b.rows.every((r) => r.length == b.kol.length), isTrue, reason: '$n ${b.judul}');
      }
      final pdf = await tabelKePdf(judul: 'Rekap $n', sub: rg.label, catatan: t.catatan, bagian: t.bagian);
      expect(latin1.decode(pdf.sublist(0, 5)), '%PDF-', reason: n);
      expect(bukaZip(buatExcel(t.bagian)), isNotEmpty);
    }
    Data.aktif = Pengguna(id: 'hidayat', wali: false, nama: 'Ust. Hidayat (contoh)', keterangan: '', menu: const [], tab: const [], peran: const ['mudir', 'wadir_tahfidz'], pondok: null, mudirPondok: null, ajar: const []);
    addTearDown(() => Data.aktif = null);
    final ev = evTahfidz([for (final h in hq) ...L.santriHalaqahId(h['id'])], rg, halaqah: [for (final h in hq) h['id']]), bg = bagianPdf([ev], rinci: true);
    for (final b in bg) {
      expect(b.rows.every((r) => r.length == b.kol.length), isTrue, reason: b.judul);
    }
    const semua = (semua: true, admin: true, ps: ['29', '21'], pb: ['29', '21'], tahfidz: true, mapel: true, santun: true);
    for (final d in daftarUnduh(semua)) {
      if (d.kunci == 'riwayat') continue;
      final l = d.isi(semua, rg, const []);
      for (final b in l) {
        expect(b.rows.every((r) => r.length == b.kol.length), isTrue, reason: '${d.kunci} ${b.judul}');
        expect('${b.kol} ${b.rows}'.toLowerCase(), isNot(contains('sandi')), reason: d.kunci);
      }
      if (l.isNotEmpty) expect(bukaZip(buatExcel(l)), isNotEmpty);
    }
    expect((await laporanZiyadahPdf(hq, rg, "Laporan Semester Ziyadah Hafalan Al-Qur'an", 'Semester')).length, greaterThan(20000));
  });
}
