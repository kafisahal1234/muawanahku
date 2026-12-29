// Penyusun PDF sederhana: tiap halaman satu gambar JPEG sepenuh kertas. Tanpa paket tambahan supaya aplikasi tetap kecil.
import 'dart:convert';
import 'dart:typed_data';

/// Kertas A4 dalam titik PDF.
const lebarA4 = 595.28, tinggiA4 = 841.89;

/// Tiap [halaman] = JPEG, lebar, dan tinggi pikselnya. [mendatar] memakai A4 rebah.
Uint8List pdfDariGambar(List<(Uint8List, int, int)> halaman, {bool mendatar = false}) {
  final b = BytesBuilder(copy: false), letak = <int>[], n = halaman.length;
  final w = (mendatar ? tinggiA4 : lebarA4).toStringAsFixed(2), h = (mendatar ? lebarA4 : tinggiA4).toStringAsFixed(2);
  void tulis(String s) => b.add(latin1.encode(s));
  void benda(int no, String isi, [Uint8List? data]) {
    letak.add(b.length);
    tulis('$no 0 obj\n$isi\n');
    if (data != null) {
      tulis('stream\n');
      b.add(data);
      tulis('\nendstream\n');
    }
    tulis('endobj\n');
  }

  tulis('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  benda(1, '<< /Type /Catalog /Pages 2 0 R >>');
  benda(2, '<< /Type /Pages /Kids [${[for (var i = 0; i < n; i++) '${3 + i * 3} 0 R'].join(' ')}] /Count $n >>');
  for (final (i, (j, lb, tg)) in halaman.indexed) {
    final no = 3 + i * 3, isi = latin1.encode('q $w 0 0 $h 0 0 cm /G Do Q');
    benda(no, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 $w $h] /Resources << /XObject << /G ${no + 1} 0 R >> >> /Contents ${no + 2} 0 R >>');
    benda(no + 1, '<< /Type /XObject /Subtype /Image /Width $lb /Height $tg /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>', j);
    benda(no + 2, '<< /Length ${isi.length} >>', isi);
  }
  final awal = b.length;
  tulis('xref\n0 ${letak.length + 1}\n0000000000 65535 f \n${[for (final x in letak) '${'$x'.padLeft(10, '0')} 00000 n \n'].join()}trailer\n<< /Size ${letak.length + 1} /Root 1 0 R >>\nstartxref\n$awal\n%%EOF\n');
  return b.takeBytes();
}
