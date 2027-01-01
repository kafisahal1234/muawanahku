// Soal Games Islami harus sama persis dengan web untuk pengacak yang sama; kemajuan, tugas harian, dan pemain disimpan di HP.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/kuis.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo;

void main() {
  final a = jsonDecode(File('test/acuan_kuis.json').readAsStringSync()) as Map<String, dynamic>;
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await IsiKuis.muat();
    Data.aktif = null;
    L.tglUji = '2027-01-11';
  });

  test('soal bertingkat sama dengan web', () {
    final beda = <String>[];
    for (final x in a['level'] as List) {
      final [t as String, l as int, b as int, ...sisa] = x as List;
      final mode = t == 'campur' ? sisa.first as String : 'anak', acuan = t == 'campur' ? sisa.skip(1).toList() : sisa;
      final q = susunSoal(t, l, b, mode: mode), cap = [for (final s in q) s.cap];
      for (var i = 0; i < acuan.length || i < cap.length; i++) {
        if (i < acuan.length && i < cap.length && sidik(cap[i]) == acuan[i]) continue;
        final contoh = b == 7 && t != 'campur' ? (a['contoh']['$t$l'] as List).elementAtOrNull(i) : '';
        beda.add('$t$l/$b soal $i\n  hp : ${cap.elementAtOrNull(i)}\n  web: $contoh');
        break;
      }
    }
    expect(beda.length, 0, reason: beda.take(12).join('\n'));
  });

  test('soal permainan bergerak persis web, berganti, dan pilihannya lengkap', () {
    for (final x in a['seru'] as List) {
      final [m as String, tk as int, ...acuan] = x as List;
      final q = soalSeru(m, tk, 12, 77 + tk);
      expect([for (final s in q) sidik([s['t'], s['kutip'], (s['opsi'] as List).join('|'), s['benar'], s['j'], s['s'], s['kunci'], s['tema']].join('#'))], acuan, reason: '$m $tk ${q.map((s) => s['t'])}');
      final lihat = {for (final s in q) s['kunci']: 1}, baru = soalSeru(m, tk, 12, 77 + tk, lihat: lihat);
      expect(baru.where((s) => lihat.containsKey(s['kunci'])).length, lessThan(4), reason: '$m $tk berulang');
    }
  });

  test('poin, pangkat, tugas harian, dan pemain', () {
    expect(MainKuis.mode, 'anak');
    expect(MainKuis.terbuka('fiqih', 2), isFalse);
    MainKuis.catatBintang('fiqih', 1, 2);
    expect(MainKuis.terbuka('fiqih', 2), isTrue);
    expect(MainKuis.berikut('fiqih'), 2);
    expect(MainKuis.catatMain(60), 'Penjelajah');
    expect(MainKuis.beruntun, 1);
    expect(MainKuis.pekan.last.main, isTrue);
    MainKuis.catatMisi('l');
    MainKuis.catatMisi('g');
    MainKuis.catatMisi('g');
    expect(MainKuis.klaimMisi(), isFalse);
    MainKuis.catatMisi('r', 3);
    expect(MainKuis.klaimMisi(), isTrue);
    expect(MainKuis.poin, 90);
    expect(MainKuis.klaimMisi(), isFalse);
    expect(MainKuis.simpanNama(null, 'A'), isNotNull);
    expect(MainKuis.simpanNama(null, 'Adik'), isNull);
    expect(MainKuis.namaPemain, 'Adik');
    expect(MainKuis.poin, 0);
    MainKuis.pilih('');
    expect(MainKuis.poin, 90);
    expect(pangkatDari(2600).ke, isNull);
  });
}
