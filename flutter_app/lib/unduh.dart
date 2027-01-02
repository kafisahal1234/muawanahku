// Unduhan dokumen: tabel PDF berkop pondok (tabelKePdf di src/pdf.js) dan Excel (src/excel.js). Dibuat di HP, lalu disimpan atau
// dikirim lewat lembar bawaan HP. Tidak pernah memuat kata sandi atau kode masuk.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/services.dart' show rootBundle;
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import 'alat_layar.dart';
import 'bagian.dart' show pesan;
import 'data.dart';
import 'karya.dart' show kirimBerkas;
import 'material.dart';
import 'teks_ai.dart';
import 'tema.dart';

/// Satu tabel: judul bagian (nama lembar di Excel), judul kolom, dan isinya.
class BagianTabel {
  const BagianTabel(this.judul, this.kol, this.rows);
  final String judul;
  final List<String> kol;
  final List<List<Object?>> rows;
}

// ---------------- Excel ----------------
String _xml(String t) => const HtmlEscape(HtmlEscapeMode.element).convert(t.replaceAll(RegExp(r'[\x00-\x08\x0B\x0C\x0E-\x1F]'), ''));

String kolomExcel(int i) {
  var s = '';
  for (var n = i + 1; n > 0; n = (n - 1) ~/ 26) {
    s = String.fromCharCode(65 + (n - 1) % 26) + s;
  }
  return s;
}

String namaLembar(String n, Set<String> ada) {
  var b = n.replaceAll(RegExp(r'[\\/?*\[\]:]'), ' ').replaceAll(RegExp(r'\s+'), ' ').trim();
  if (b.length > 28) b = b.substring(0, 28).trim();
  if (b.isEmpty) b = 'Data';
  var x = b, i = 2;
  while (ada.contains(x.toLowerCase())) {
    x = '${b.length > 25 ? b.substring(0, 25) : b} ${i++}';
  }
  ada.add(x.toLowerCase());
  return x;
}

String _sel(String alamat, Object? v, [int gaya = 0]) {
  if (v == null || v == '—' || v == '') return '';
  final g = gaya > 0 ? ' s="$gaya"' : '';
  if (v is num) return '<c r="$alamat"$g><v>$v</v></c>';
  final t = '$v', p = RegExp(r'^(\d{1,3}(?:[.,]\d{1,2})?)%$').firstMatch(t);
  if (p != null) return '<c r="$alamat" s="2"><v>${double.parse(p.group(1)!.replaceAll(',', '.')) / 100}</v></c>';
  return '<c r="$alamat"$g t="inlineStr"><is><t xml:space="preserve">${_xml(t)}</t></is></c>';
}

/// Berkas .xlsx asli; tiap [BagianTabel] satu lembar. [judul]: baris pertama tiap lembar.
Uint8List buatExcel(List<BagianTabel> lembar, {String Function(BagianTabel)? judul}) {
  final ada = <String>{}, nama = [for (final b in lembar) namaLembar(b.judul, ada)], isi = <String, String>{};
  for (final (n, b) in lembar.indexed) {
    final atas = judul == null ? 0 : 2, x = StringBuffer();
    if (judul != null) x.write('<row r="1">${_sel('A1', judul(b), 1)}</row>');
    x.write('<row r="${atas + 1}">${[for (final (i, k) in b.kol.indexed) _sel('${kolomExcel(i)}${atas + 1}', k, 1)].join()}</row>');
    for (final (r, row) in b.rows.indexed) {
      x.write('<row r="${atas + 2 + r}">${[for (final (i, v) in row.indexed) _sel('${kolomExcel(i)}${atas + 2 + r}', v)].join()}</row>');
    }
    int lebar(int i) => [b.kol[i].length + 2, for (final r in b.rows.take(300)) if (i < r.length) '${r[i] ?? ''}'.length + 1].fold(6, (a, c) => c > a ? c : a).clamp(6, 48);
    isi['xl/worksheets/sheet${n + 1}.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>'
        '${[for (var i = 0; i < b.kol.length; i++) '<col min="${i + 1}" max="${i + 1}" width="${lebar(i)}" customWidth="1"/>'].join()}</cols><sheetData>$x</sheetData>'
        '${b.rows.isEmpty ? '' : '<autoFilter ref="A${atas + 1}:${kolomExcel(b.kol.length - 1)}${atas + 1 + b.rows.length}"/>'}</worksheet>';
  }
  const kepala = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ns = 'http://schemas.openxmlformats.org', jenis = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return zip({
    '[Content_Types].xml': '$kepala<Types xmlns="$ns/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="$jenis.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="$jenis.styles+xml"/>'
        '${[for (var i = 1; i <= lembar.length; i++) '<Override PartName="/xl/worksheets/sheet$i.xml" ContentType="$jenis.worksheet+xml"/>'].join()}</Types>',
    '_rels/.rels': '$kepala<Relationships xmlns="$ns/package/2006/relationships"><Relationship Id="rId1" Type="$ns/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': '$kepala<workbook xmlns="$ns/spreadsheetml/2006/main" xmlns:r="$ns/officeDocument/2006/relationships"><sheets>'
        '${[for (final (i, n) in nama.indexed) '<sheet name="${const HtmlEscape(HtmlEscapeMode.attribute).convert(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>'].join()}</sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '$kepala<Relationships xmlns="$ns/package/2006/relationships">'
        '${[for (var i = 1; i <= lembar.length; i++) '<Relationship Id="rId$i" Type="$ns/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet$i.xml"/>'].join()}'
        '<Relationship Id="rId${lembar.length + 1}" Type="$ns/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml': '$kepala<styleSheet xmlns="$ns/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
        '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>',
    ...isi,
  });
}

final _crcTabel = Uint32List.fromList([
  for (var n = 0; n < 256; n++)
    () {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = c.isOdd ? 0xEDB88320 ^ (c >> 1) : c >> 1;
      }
      return c;
    }()
]);

int crc32(List<int> b) {
  var c = 0xFFFFFFFF;
  for (final x in b) {
    c = _crcTabel[(c ^ x) & 0xFF] ^ (c >> 8);
  }
  return c ^ 0xFFFFFFFF;
}

/// Wadah ZIP sederhana (isi dimampatkan) untuk berkas Office.
Uint8List zip(Map<String, Object> berkas) {
  final out = BytesBuilder(), pusat = BytesBuilder();
  List<int> u(int v, int n) => [for (var i = 0; i < n; i++) (v >> (8 * i)) & 0xFF];
  for (final MapEntry(:key, :value) in berkas.entries) {
    final isi = value is List<int> ? value : utf8.encode('$value'), padat = ZLibCodec(raw: true).encode(isi), nama = utf8.encode(key), awal = out.length;
    final kepala = [...u(20, 2), ...u(0x0800, 2), ...u(8, 2), ...u(0, 2), ...u(0x21, 2), ...u(crc32(isi), 4), ...u(padat.length, 4), ...u(isi.length, 4), ...u(nama.length, 2), ...u(0, 2)];
    out
      ..add(u(0x04034b50, 4))
      ..add(kepala)
      ..add(nama)
      ..add(padat);
    pusat
      ..add(u(0x02014b50, 4))
      ..add(u(20, 2))
      ..add(kepala)
      ..add([...u(0, 2), ...u(0, 2), ...u(0, 2), ...u(0, 4), ...u(awal, 4)])
      ..add(nama);
  }
  final p = pusat.toBytes(), di = out.length;
  out
    ..add(p)
    ..add([...u(0x06054b50, 4), ...u(0, 4), ...u(berkas.length, 2), ...u(berkas.length, 2), ...u(p.length, 4), ...u(di, 4), ...u(0, 2)]);
  return out.toBytes();
}

// ---------------- PDF ----------------
const _tinta = PdfColor.fromInt(0xFF18191F), _biruAbu = PdfColor.fromInt(0xFF3D6178), _kencana = PdfColor.fromInt(0xFFE5A848), _abu = PdfColor.fromInt(0xFF464E5A);
const mm = PdfPageFormat.mm;

/// Gambar apa pun yang dikenal Flutter (webp, png, jpg) menjadi titik warna untuk PDF.
Future<pw.RawImage> gambarPdf(Uint8List b, {int? lebar}) async {
  final k = await ui.instantiateImageCodec(b, targetWidth: lebar), g = (await k.getNextFrame()).image, d = await g.toByteData(format: ui.ImageByteFormat.rawStraightRgba);
  final x = pw.RawImage(bytes: d!.buffer.asUint8List(), width: g.width, height: g.height);
  g.dispose();
  return x;
}

class AlatPdf {
  AlatPdf._(this.tema, this.kop, this.kaki);
  final pw.ThemeData tema;
  final pw.RawImage kop, kaki;
  static AlatPdf? _i;

  static Future<AlatPdf> siap() async {
    if (_i != null) return _i!;
    Future<pw.Font> h(String n) async => pw.Font.ttf(await rootBundle.load('assets/huruf/$n.ttf'));
    Future<pw.RawImage> g(String n) async => gambarPdf((await rootBundle.load('assets/surat/$n.webp')).buffer.asUint8List(), lebar: 1400);
    return _i = AlatPdf._(pw.ThemeData.withFont(base: await h('inter-400'), bold: await h('inter-700'), fontFallback: [await h('amiri')]), await g('kepala'), await g('kaki'));
  }
}

typedef TtdPdf = ({pw.RawImage gambar, String nama, String jabatan});

/// Jabatan yang tertulis di atas tanda tangan, menurut jenis dokumennya (jabatanTtd di src/s_ttd.js).
String jabatanTtd(List<String> peran, String modul) {
  const m = ('mudir', 'Mudir'), t = ('wadir_tahfidz', 'Wakil Mudir Bidang Tahfidz'), k = ('wadir_kurikulum', 'Wakil Mudir Bidang Kurikulum'), s = ('wadir_kesantrian', 'Wakil Mudir Bidang Kesantrian'), w = ('musyrif', 'Wali Asrama');
  final urut = switch (modul) {
    'tahfidz' => const [t, m, ('guru_tahfidz', 'Guru Tahfidz')],
    'mapel' => const [k, m, ('guru_mapel', 'Guru Mata Pelajaran')],
    'kesantrian' => const [s, m, w],
    'asrama' => const [w, s, m],
    _ => const <(String, String)>[],
  };
  for (final (p, l) in [...urut, m, t, k, s, w]) {
    if (peran.contains(p)) return l;
  }
  return '';
}

String tanpaGelar(String n) => n.replaceFirst(RegExp(r'^Ust(dzh)?\.\s*'), '');

/// Tanda tangan seorang staf, atau null bila belum ada.
Future<pw.RawImage?> gambarTtd(String id) async {
  try {
    final d = L.get('ttd', id) ?? await Data.satu('ttd', id), t = '${d?['img'] ?? ''}', i = t.indexOf('base64,');
    if (i < 0) return null;
    return await gambarPdf(base64Decode(t.substring(i + 7)));
  } catch (_) {
    return null;
  }
}

/// Tanda tangan akun ini untuk rekap yang diunduhnya; null bila belum punya.
Future<TtdPdf?> ttdUntukPdf(String modul) async {
  final a = Data.aktif;
  if (a == null || a.wali) return null;
  final g = await gambarTtd(a.id);
  return g == null ? null : (gambar: g, nama: a.nama, jabatan: jabatanTtd(a.peran, modul));
}

String tempatTanggal([DateTime? d]) {
  final x = d ?? DateTime.parse('${L.today()}T00:00:00Z');
  return 'Metro, ${x.day} ${L.namaBulan[x.month - 1]} ${x.year}';
}

/// Rekap berupa tabel: kop pondok dan nomor halaman di tiap halaman; mendatar bila kolomnya lebih dari delapan.
Future<Uint8List> tabelKePdf({required String judul, String sub = '', String catatan = '', String oleh = '', required List<BagianTabel> bagian, TtdPdf? ttd}) async {
  final a = await AlatPdf.siap(), lebar = bagian.any((b) => b.kol.length > 8), hal = lebar ? PdfPageFormat.a4.landscape : PdfPageFormat.a4;
  final doc = pw.Document(theme: a.tema, title: judul, author: "Kampung Qur'an Al Muawanah");
  final u = lebar ? 7.4 : 8.1;
  pw.Widget tulisan(String t, double s, {PdfColor w = _tinta, bool tebal = false, pw.TextAlign rata = pw.TextAlign.left}) =>
      pw.Text(t, textAlign: rata, style: pw.TextStyle(fontSize: s, color: w, fontWeight: tebal ? pw.FontWeight.bold : pw.FontWeight.normal, lineSpacing: 1.2));
  final utama = [
    pw.Center(child: tulisan(judul.toUpperCase(), 14, tebal: true, rata: pw.TextAlign.center)),
    pw.Center(child: pw.Container(margin: const pw.EdgeInsets.only(top: 4, bottom: 5), width: 26 * mm, height: 1.3 * mm, decoration: pw.BoxDecoration(color: _kencana, borderRadius: pw.BorderRadius.circular(2)))),
    if (sub.isNotEmpty) pw.Center(child: pw.Padding(padding: const pw.EdgeInsets.only(bottom: 6), child: tulisan(sub, 9.3, w: _biruAbu, tebal: true, rata: pw.TextAlign.center))),
    if (catatan.isNotEmpty) pw.Padding(padding: const pw.EdgeInsets.only(bottom: 4), child: tulisan(catatan, 8, w: _abu)),
    if (oleh.isNotEmpty) tulisan(oleh, 7.8, w: _abu),
  ];
  doc.addPage(pw.MultiPage(
    maxPages: 2000,
    pageTheme: pw.PageTheme(pageFormat: hal, margin: const pw.EdgeInsets.fromLTRB(14 * mm, 0, 14 * mm, 6 * mm)),
    header: (_) => pw.Container(
      height: 34 * mm,
      alignment: lebar ? pw.Alignment.topLeft : pw.Alignment.topCenter,
      child: pw.Image(a.kop, height: (lebar ? 27 : 30) * mm),
    ),
    footer: (c) => pw.Container(
      margin: const pw.EdgeInsets.only(top: 8),
      padding: const pw.EdgeInsets.only(top: 4),
      decoration: const pw.BoxDecoration(border: pw.Border(top: pw.BorderSide(color: _kencana, width: 2))),
      child: pw.Row(children: [
        pw.Expanded(child: tulisan("Kampung Qur'an Al Muawanah · $judul${sub.isEmpty ? '' : ' · $sub'}", 7, w: _abu)),
        pw.SizedBox(width: 10),
        tulisan('Halaman ${c.pageNumber} dari ${c.pagesCount}', 7, w: _abu),
      ]),
    ),
    build: (_) => [
      ...utama,
      for (final b in bagian) ...[
        pw.Padding(padding: const pw.EdgeInsets.only(top: 12, bottom: 4), child: tulisan(b.judul, 10.3, tebal: true)),
        if (b.rows.isEmpty)
          pw.Container(
            width: double.infinity,
            padding: const pw.EdgeInsets.all(8),
            decoration: pw.BoxDecoration(border: pw.Border.all(color: PdfColors.blueGrey200, width: .5)),
            child: tulisan('Tidak ada data pada periode ini.', u, w: _abu, rata: pw.TextAlign.center),
          )
        else
          _tabel(b, u),
      ],
      if (ttd != null) pw.Padding(padding: const pw.EdgeInsets.only(top: 14), child: pw.Align(alignment: pw.Alignment.centerRight, child: kotakTtd(gambar: ttd.gambar, nama: ttd.nama, jabatan: ttd.jabatan, atas: tempatTanggal()))),
    ],
  ));
  return doc.save();
}

/// Jawaban Asisten AI: tulisan bersih tanpa kop, dengan tabel (jawabanKePdf di src/pdf.js).
Future<Uint8List> jawabanKePdf(List<BlokAi> blok) async {
  final a = await AlatPdf.siap(), doc = pw.Document(theme: a.tema);
  pw.Widget isi(String t, {double u = 10.5, bool tebal = false, double kiri = 0, String tanda = ''}) => pw.Padding(
        padding: pw.EdgeInsets.only(left: kiri, bottom: 4),
        child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
          if (tanda.isNotEmpty) pw.SizedBox(width: 16, child: pw.Text(tanda, style: pw.TextStyle(fontSize: u))),
          pw.Expanded(
            child: pw.RichText(text: pw.TextSpan(style: pw.TextStyle(fontSize: u, color: _tinta, lineSpacing: 2), children: [for (final (x, b, _) in penggalAi(t)) pw.TextSpan(text: x, style: tebal || b ? pw.TextStyle(fontWeight: pw.FontWeight.bold) : null)])),
          ),
        ]),
      );
  doc.addPage(pw.MultiPage(
    maxPages: 200,
    pageFormat: PdfPageFormat.a4,
    margin: const pw.EdgeInsets.all(18 * mm),
    build: (_) => [
      for (final b in blok)
        switch (b.jenis) {
          'tabel' => pw.Padding(padding: const pw.EdgeInsets.symmetric(vertical: 5), child: _tabel(BagianTabel('', [for (final x in b.tabel.first) polosAi(x)], [for (final r in b.tabel.skip(1)) [for (final x in r) polosAi(x)]]), 9)),
          'judul' => pw.Padding(padding: const pw.EdgeInsets.only(top: 6), child: isi(b.teks, u: 12, tebal: true)),
          'garis' => pw.Divider(thickness: .5),
          'butir' => isi(b.teks, tanda: '•', kiri: b.dalam ? 14 : 0),
          'nomor' => isi(b.teks, tanda: b.tanda, kiri: b.dalam ? 14 : 0),
          _ => isi(b.teks),
        },
    ],
  ));
  return doc.save();
}

pw.Widget _tabel(BagianTabel b, double u) {
  final nomor = b.kol.first == 'No';
  return pw.TableHelper.fromTextArray(
    headers: b.kol,
    data: [for (final r in b.rows) [for (var i = 0; i < b.kol.length; i++) i < r.length ? '${r[i] ?? ''}' : '']],
    border: pw.TableBorder.all(color: const PdfColor.fromInt(0xFF8C96A2), width: .5),
    headerStyle: pw.TextStyle(fontSize: u, color: PdfColors.white, fontWeight: pw.FontWeight.bold),
    headerDecoration: const pw.BoxDecoration(color: _tinta),
    headerAlignment: pw.Alignment.centerLeft,
    cellStyle: pw.TextStyle(fontSize: u, color: _tinta),
    cellPadding: const pw.EdgeInsets.symmetric(horizontal: 4, vertical: 3.4),
    cellAlignment: pw.Alignment.centerLeft,
    cellAlignments: nomor ? const {0: pw.Alignment.center} : null,
    oddRowDecoration: const pw.BoxDecoration(color: PdfColor.fromInt(0xFFF5F7F9)),
    columnWidths: nomor ? const {0: pw.FixedColumnWidth(9 * mm)} : null,
    textStyleBuilder: (i, _, r) => r > 0 && i == (nomor ? 1 : 0) ? pw.TextStyle(fontSize: u, color: _tinta, fontWeight: pw.FontWeight.bold) : null,
  );
}

/// Tempat tanggal, jabatan, tanda tangan, lalu nama bergaris bawah.
pw.Widget kotakTtd({pw.RawImage? gambar, required String nama, required String jabatan, String atas = '', double lebar = 70 * mm}) => pw.SizedBox(
      width: lebar,
      child: pw.Column(children: [
        if (atas.isNotEmpty) pw.Text(atas, style: const pw.TextStyle(fontSize: 9, color: _tinta), textAlign: pw.TextAlign.center),
        pw.Text(jabatan, style: const pw.TextStyle(fontSize: 9, color: _tinta), textAlign: pw.TextAlign.center),
        pw.SizedBox(height: 20 * mm, child: gambar == null ? pw.SizedBox() : pw.Center(child: pw.Image(gambar, width: 46 * mm, height: 19 * mm, fit: pw.BoxFit.contain))),
        pw.Text(tanpaGelar(nama), textAlign: pw.TextAlign.center, style: pw.TextStyle(fontSize: 9, color: _tinta, fontWeight: pw.FontWeight.bold, decoration: pw.TextDecoration.underline)),
      ]),
    );

// ---------------- menyimpan ----------------
bool _sibuk = false;

String namaAman(String n) => n.replaceAll(RegExp(r'[\\/:*?"<>|]'), '-').replaceAll(RegExp(r'\s+'), ' ').trim();

Future<void> _unduh(BuildContext context, String jenis, String nama, String mime, Future<Uint8List> Function() buat) async {
  if (_sibuk) return;
  _sibuk = true;
  pesan(context, 'Menyiapkan $jenis…');
  try {
    await Future<void>.delayed(const Duration(milliseconds: 80)); // pesannya sempat tampil
    final b = await buat();
    if (context.mounted) await kirimBerkas(context, b, nama, mime);
  } on GagalUnduh catch (e) {
    if (context.mounted) pesan(context, e.pesan);
  } catch (e, s) {
    debugPrint('unduh $jenis: $e\n$s');
    if (context.mounted) pesan(context, '$jenis gagal dibuat. Coba lagi.');
  } finally {
    _sibuk = false;
  }
}

class GagalUnduh implements Exception {
  GagalUnduh(this.pesan);
  final String pesan;
}

Future<void> unduhPdf(BuildContext context, String nama, Future<Uint8List> Function() buat) => _unduh(context, 'PDF', '${namaAman(nama)}.pdf', 'application/pdf', buat);

Future<void> unduhExcel(BuildContext context, String nama, List<BagianTabel> Function() lembar, {String Function(BagianTabel)? judul}) =>
    _unduh(context, 'Excel', '${namaAman(nama)}.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', () async => buatExcel(lembar(), judul: judul));

/// "Dicetak oleh …" di bawah judul rekap.
String dicetakOleh() => 'Dicetak oleh ${Data.aktif?.nama ?? ''}, ${L.fmtTgl(L.today())} · MuawanahQu';

/// Tombol "Unduh rekap" dengan pilihan PDF atau Excel (Unduhan di src/s_rekapmodul.js).
class UnduhRekap extends StatelessWidget {
  const UnduhRekap({super.key, required this.judul, required this.rg, required this.tabel, required this.ttd, this.ekstra = const []});
  final String judul, ttd;
  final Rentang rg;
  final ({String catatan, List<BagianTabel> bagian}) Function() tabel;
  final List<({String judul, String ket, void Function(BuildContext) ketuk})> ekstra;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 6, bottom: 10),
        child: TombolUtama(
          key: const Key('unduh-rekap'),
          garis: true,
          teks: 'Unduh rekap',
          ikon: Icons.download_outlined,
          ketuk: () async => lembar<void>(context, 'Unduh rekap', (c, _) {
            final nama = '$judul - ${rg.label}', rh = L.rentangHitung(rg);
            Widget pilih(String kunci, IconData i, String t, String k, void Function() f) => BarisDaftar(
                  key: Key(kunci),
                  ikon: i,
                  judul: t,
                  ket: k,
                  ketuk: () {
                    Navigator.pop(c);
                    f();
                  },
                );
            return [
              Text('$judul · ${rg.label}', style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
              const SizedBox(height: 6),
              for (final (i, x) in ekstra.indexed) pilih('unduh-ekstra-$i', Icons.workspace_premium_outlined, x.judul, x.ket, () => x.ketuk(context)),
              pilih('unduh-pdf', Icons.picture_as_pdf_outlined, 'Dokumen PDF', 'Siap dicetak atau dikirim, dengan kop pondok', () {
                unduhPdf(context, nama, () async {
                  final t = tabel();
                  return tabelKePdf(
                    judul: judul,
                    sub: '${rg.label}${rh.kosong ? '' : ' · ${L.fmtTgl(rh.dari, false)} – ${L.fmtTgl(rh.sampai, false)}'}',
                    catatan: t.catatan,
                    oleh: dicetakOleh(),
                    bagian: t.bagian,
                    ttd: await ttdUntukPdf(ttd),
                  );
                });
              }),
              pilih('unduh-excel', Icons.table_chart_outlined, 'File Excel', 'Tiap bagian satu lembar, bisa diolah lagi', () => unduhExcel(context, nama, () => tabel().bagian, judul: (b) => '$judul · ${rg.label} · ${b.judul}')),
            ];
          }),
        ),
      );
}
