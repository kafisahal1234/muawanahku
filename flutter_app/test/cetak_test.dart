// Lembar cetak: data yang dikirim ke halaman lembar hanya milik santri yang dicetak, dan isi unduhannya lengkap.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_cetak.dart';

import 'layar_test.dart' show tampil;

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final sid = data['santriEdit']!.keys.first;
  void masuk() {
    L.tglUji = (j['hasil'] as Map)['hari'] as String;
    Toko.i.isiUji(data);
  }

  test('hanya data santri itu yang ikut', () {
    masuk();
    final d = Cetakan.rapor(sid, 'smt', null).data();
    expect((d['santriEdit'] as Map).keys, [sid]);
    for (final v in (d['setoran'] as Map).values) {
      expect((v as Map)['santri'], sid);
    }
    expect((d['setoran'] as Map).length, L.setoranSantri(sid).length);
    expect((d['absenHalaqah'] as Map), isNotEmpty);
    expect((d['staffEdit'] as Map).length, data['staffEdit']!.length);
    jsonEncode(d);
  });

  testWidgets('tanpa penampil halaman ada penjelasan, bukan layar kosong', (t) async {
    masuk();
    await tampil(t, LayarCetak(judul: 'Surat izin', cetakan: Cetakan.surat('izin', data['izin']!.keys.first, sid)));
    expect(find.text('Lembar cetak tidak bisa ditampilkan di perangkat ini.'), findsOneWidget);
    expect(t.takeException(), isNull);
  });

  test('isi unduhan lembar lengkap', () {
    final f = File('../isi-hp/cetak.json.gz');
    if (!f.existsSync() && Platform.environment['CI'] == null) return; // di luar GitHub Actions paket situs tidak dipasang
    final x = jsonDecode(utf8.decode(gzip.decode(f.readAsBytesSync()))) as Map;
    expect((x['berkas'] as Map).keys, containsAll(['index.html', 'isi.js', 'dok.js', 'poster.js', 'pdfkit.js', 'docxkit.js']));
    expect('${(x['berkas'] as Map)['isi.js']}'.length, greaterThan(50000));
    // ignore: avoid_print
    print('LEMBAR ${f.lengthSync() ~/ 1024} KB ${{for (final e in (x['berkas'] as Map).entries) e.key: '${e.value}'.length ~/ 1024}}');
  });
}
