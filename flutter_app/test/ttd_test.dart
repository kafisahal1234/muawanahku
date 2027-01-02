// Tanda tangan: tinta diambil dari foto kertas berbayang, noda dibuang, dan hasil tulisan tersimpan dengan kolom yang sama seperti web.
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_ttd.dart';
import 'package:muawanahqu/ttd.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = '2027-01-11';
    Toko.i.isiUji({'staffEdit': {'contoh': {'nama': 'Ust. Contoh Nama', 'pendek': 'Ust. Contoh', 'roles': ['musyrif']}}, 'ttd': {}, 'log': {}});
    Data.aktif = Pengguna(id: 'contoh', wali: false, nama: 'Ust. Contoh Nama', keterangan: '', menu: const [], tab: const [], peran: const ['musyrif']);
  });

  test('foto kertas berbayang menjadi goresan hitam', () {
    const w = 300, h = 200;
    final d = Uint8List(w * h * 4);
    void isi(int x, int y, int v) => d.setAll(4 * (y * w + x), [v, v, v, 255]);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        isi(x, y, 230 - x ~/ 3); // kertas makin gelap ke kanan
      }
    }
    for (var x = 60; x < 240; x++) {
      for (var y = 98; y < 103; y++) {
        isi(x, y, 40);
      }
    }
    isi(20, 20, 30); // noda satu titik
    final p = siapkanFoto((d, w, h)), r = hasilFoto((p, .8))!;
    expect((r.w, r.h), (180 + 16, 5 + 16));
    expect(r.rgba[4 * (10 * r.w + 100) + 3], 255);
    expect(r.rgba[4 * (2 * r.w + 100) + 3], 0);
    final kosong = siapkanFoto((Uint8List(w * h * 4)..fillRange(0, w * h * 4, 220), w, h));
    expect(hasilFoto((kosong, .8)), isNull);
  });

  testWidgets('menulis di layar, tersimpan, lalu dihapus', (t) async {
    for (final h in [1.5, 1.0]) {
      await tampil(t, const LayarTtd(), huruf: h, ukuran: const Size(360, 2400));
      expect(t.takeException(), isNull);
      await t.pumpWidget(const SizedBox());
      await tampil(t, const LayarPadTtd(), huruf: h);
      expect(t.takeException(), isNull);
      await t.pumpWidget(const SizedBox());
    }
    await tampil(t, const LayarTtd(), ukuran: const Size(400, 2400));
    await t.tap(find.byKey(const Key('tulis-ttd')));
    await jalan(t);
    final g = await t.startGesture(t.getCenter(find.byKey(const Key('area-ttd'))));
    for (var i = 0; i < 12; i++) {
      await g.moveBy(Offset(i.isEven ? 9 : -4, 14));
      await t.pump(const Duration(milliseconds: 16));
    }
    await g.up();
    await t.pump();
    await t.runAsync(() async {
      await t.tap(find.byKey(const Key('simpan-ttd')));
      await Future<void>.delayed(const Duration(milliseconds: 400));
    });
    await jalan(t);
    final d = L.get('ttd', 'contoh')!;
    expect({...d.keys}..remove('id'), {'img', 'w', 'h', 'cara', 'hitam', 'ts'});
    expect((d['cara'], d['hitam'], '${d['img']}'.startsWith('data:image/png;base64,'), (d['w'] as int) > (d['h'] as int)), ('tulis', 1, true, true));
    expect(L.all('log').single['aksi'], 'ubah');
    await t.tap(find.byKey(const Key('hapus-ttd')));
    await jalan(t);
    await t.tap(find.byKey(const Key('ya')));
    await jalan(t);
    expect(L.get('ttd', 'contoh'), isNull);
  });
}
