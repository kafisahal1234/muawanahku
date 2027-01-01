// Tab Belajar: materi dan video tiap topik.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/belajar_islami.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:muawanahqu/layar_belajar.dart';
import 'package:muawanahqu/petualang.dart';
import 'package:muawanahqu/terkait.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, tampil;

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await IsiKuis.muat();
    await Petualang.muat();
    await Terkait.muat();
    Data.aktif = null;
    Toko.i.isiUji({});
    L.tglUji = '2027-01-11';
    await MainKuis.ulang();
    MainKuis.aturMode('anak');
  });

  test('setiap topik punya materi dan terkait', () {
    for (final p in Petualang.peta) {
      expect(materiBelajar(p), isNotEmpty, reason: p.id);
      final tk = p.tk.isEmpty ? null : Terkait.dari(p.tk);
      if (tk != null) expect(tk.v.length + tk.a.length, greaterThan(0), reason: '${p.id} terkait');
    }
  });

  testWidgets('semua topik terbuka rapi', (t) async {
    await tampil(t, const Scaffold(body: SingleChildScrollView(child: TabBelajar())), huruf: 1.3, ukuran: const Size(360, 2600));
    expect(t.takeException(), isNull);
    for (final p in Petualang.peta) {
      for (final b in ['materi', if (p.tk.isNotEmpty) 'video']) {
        await t.pumpWidget(const SizedBox());
        await tampil(t, LayarMateri(id: p.id, bagian: b), huruf: 1.3, ukuran: const Size(360, 6400));
        expect(t.takeException(), isNull, reason: '${p.id} $b');
      }
    }
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });
}
