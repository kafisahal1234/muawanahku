// Memilih berkas dari HP (PDF dokumen pondok, video poster tamu). Batas ukurannya sama dengan web, supaya muat di satu dokumen database.
import 'dart:typed_data';

import 'package:file_selector/file_selector.dart';

typedef BerkasPilihan = ({String nama, String jalur, Uint8List isi});

const maksPdf = 690000, maksVideo = 660000, maksDetikVideo = 15;

/// "350 KB" atau "1,2 MB" (ukuranTeks di src/dokumen.js).
String ukuranTeks(int n) => n >= 1000000 ? '${(n / 1e6).toStringAsFixed(1).replaceAll('.', ',')} MB' : '${n < 1500 ? 1 : (n / 1e3).round()} KB';

class PilihBerkas {
  static Future<BerkasPilihan?> Function(String jenis)? uji; // tes: pengganti jendela berkas HP

  /// [jenis] 'pdf' atau 'mp4'; null bila batal.
  static Future<BerkasPilihan?> ambil(String jenis) async {
    if (uji != null) return uji!(jenis);
    final f = await openFile(acceptedTypeGroups: [
      jenis == 'pdf'
          ? const XTypeGroup(label: 'PDF', extensions: ['pdf'], mimeTypes: ['application/pdf'], uniformTypeIdentifiers: ['com.adobe.pdf'])
          : const XTypeGroup(label: 'Video', extensions: ['mp4'], mimeTypes: ['video/mp4'], uniformTypeIdentifiers: ['public.mpeg-4']),
    ]);
    return f == null ? null : (nama: f.name, jalur: f.path, isi: await f.readAsBytes());
  }
}
