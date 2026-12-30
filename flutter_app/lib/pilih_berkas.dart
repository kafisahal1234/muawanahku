// Memilih berkas dari HP (dokumen pondok yang dijadikan ebook, data impor, video poster tamu). Batas ukurannya sama dengan web.
import 'dart:typed_data';

import 'package:file_selector/file_selector.dart';

typedef BerkasPilihan = ({String nama, String jalur, Uint8List isi});

const maksDokumen = 25000000, maksVideo = 660000, maksDetikVideo = 15;

/// "350 KB" atau "1,2 MB" (ukuranTeks di src/dokumen.js).
String ukuranTeks(int n) => n >= 1000000 ? '${(n / 1e6).toStringAsFixed(1).replaceAll('.', ',')} MB' : '${n < 1500 ? 1 : (n / 1e3).round()} KB';

class PilihBerkas {
  static Future<BerkasPilihan?> Function(String jenis)? uji; // tes: pengganti jendela berkas HP

  /// [jenis] 'dokumen' (PDF, Word, TXT), 'mp4', atau 'tabel' (Excel, Word, CSV); null bila batal.
  static Future<BerkasPilihan?> ambil(String jenis) async {
    if (uji != null) return uji!(jenis);
    final f = await openFile(acceptedTypeGroups: [
      jenis == 'tabel'
          ? const XTypeGroup(label: 'Dokumen', extensions: ['xlsx', 'xlsm', 'docx', 'csv', 'tsv', 'txt'], mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel.sheet.macroEnabled.12', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/csv', 'text/comma-separated-values', 'text/tab-separated-values', 'text/plain'], uniformTypeIdentifiers: ['org.openxmlformats.spreadsheetml.sheet', 'org.openxmlformats.wordprocessingml.document', 'public.comma-separated-values-text', 'public.plain-text'])
          : jenis == 'dokumen'
          ? const XTypeGroup(label: 'Dokumen', extensions: ['pdf', 'docx', 'txt'], mimeTypes: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'], uniformTypeIdentifiers: ['com.adobe.pdf', 'org.openxmlformats.wordprocessingml.document', 'public.plain-text'])
          : const XTypeGroup(label: 'Video', extensions: ['mp4'], mimeTypes: ['video/mp4'], uniformTypeIdentifiers: ['public.mpeg-4']),
    ]);
    return f == null ? null : (nama: f.name, jalur: f.path, isi: await f.readAsBytes());
  }
}
