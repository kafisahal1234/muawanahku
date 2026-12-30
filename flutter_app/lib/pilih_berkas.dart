// Memilih berkas dari HP (PDF dokumen pondok, video poster tamu). Batas ukurannya sama dengan web, supaya muat di satu dokumen database.
import 'dart:typed_data';

import 'package:file_selector/file_selector.dart';

typedef BerkasPilihan = ({String nama, String jalur, Uint8List isi});

const maksPdf = 690000, maksVideo = 660000, maksDetikVideo = 15;

/// "350 KB" atau "1,2 MB" (ukuranTeks di src/dokumen.js).
String ukuranTeks(int n) => n >= 1000000 ? '${(n / 1e6).toStringAsFixed(1).replaceAll('.', ',')} MB' : '${n < 1500 ? 1 : (n / 1e3).round()} KB';

class PilihBerkas {
  static Future<BerkasPilihan?> Function(String jenis)? uji; // tes: pengganti jendela berkas HP

  /// Berkas PDF tanpa memuat isinya ke memori: nama, tempatnya di HP, dan ukurannya.
  static Future<({String nama, String jalur, int besar})?> pdf() async {
    if (uji != null) {
      final b = await uji!('pdf');
      return b == null ? null : (nama: b.nama, jalur: b.jalur, besar: b.isi.length);
    }
    final f = await openFile(acceptedTypeGroups: const [_pdf]);
    return f == null ? null : (nama: f.name, jalur: f.path, besar: await f.length());
  }

  static const _pdf = XTypeGroup(label: 'PDF', extensions: ['pdf'], mimeTypes: ['application/pdf'], uniformTypeIdentifiers: ['com.adobe.pdf']);

  /// [jenis] 'pdf', 'mp4', atau 'tabel' (Excel, Word, CSV); null bila batal.
  static Future<BerkasPilihan?> ambil(String jenis) async {
    if (uji != null) return uji!(jenis);
    final f = await openFile(acceptedTypeGroups: [
      jenis == 'tabel'
          ? const XTypeGroup(label: 'Dokumen', extensions: ['xlsx', 'xlsm', 'docx', 'csv', 'tsv', 'txt'], mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel.sheet.macroEnabled.12', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/csv', 'text/comma-separated-values', 'text/tab-separated-values', 'text/plain'], uniformTypeIdentifiers: ['org.openxmlformats.spreadsheetml.sheet', 'org.openxmlformats.wordprocessingml.document', 'public.comma-separated-values-text', 'public.plain-text'])
          : jenis == 'pdf'
          ? _pdf
          : const XTypeGroup(label: 'Video', extensions: ['mp4'], mimeTypes: ['video/mp4'], uniformTypeIdentifiers: ['public.mpeg-4']),
    ]);
    return f == null ? null : (nama: f.name, jalur: f.path, isi: await f.readAsBytes());
  }
}
