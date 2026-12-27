// Memahami pertanyaan: ejaan, salah ketik, kata dasar, dan soal yang dipilih sama dengan web (test/acuan_tanya.json, dibuat dari src/tanya_kitab.js).
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/tanya.dart';

import 'quran_test.dart' show dariRepo;

void main() {
  test('pertanyaan dipahami sama dengan web', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    Berkas.sumberUji = dariRepo;
    await Tanya.muat();
    final a = jsonDecode(File('test/acuan_tanya.json').readAsStringSync()) as Map, beda = <String>[];
    (a['dasar'] as Map).forEach((w, d) {
      if (Tanya.dasar('$w') != d) beda.add('dasar $w: ${Tanya.dasar('$w')}, web $d');
    });
    for (final x in a['tanya'] as List) {
      final [t, k, rapi, soal, tanda] = x as List;
      final l = Tanya.cari('$t', ketik: k == 1), p = Tanya.perbaiki('$t', ketik: k == 1).teks;
      if (p != rapi) beda.add('"$t" → "$p", web "$rapi"');
      final web = [for (final s in soal as List) ('${(s as List)[0]}', (s[1] as num).toStringAsFixed(3))], hp = [for (final s in l) (s.id, ((s.s * 1e4).round() / 1e4).toStringAsFixed(3))];
      // soal yang nilainya sama persis boleh bertukar tempat
      bool seri(int i) => web[i].$2 == web.last.$2 || web.where((x) => x.$2 == web[i].$2).length > 1;
      if (web.length != hp.length || [for (var i = 0; i < web.length; i++) web[i].$2 != hp[i].$2 || (web[i].$1 != hp[i].$1 && !seri(i))].contains(true)) beda.add('"$t": $hp, web $web');
      final c = [l.isNotEmpty && Tanya.dekat(l.first) ? 1 : 0, Tanya.tegas(l.firstOrNull) ? 1 : 0, Tanya.tepat(l) ? 1 : 0, Tanya.kira(l) ? 1 : 0];
      if ('$c' != '$tanda') beda.add('"$t" tanda $c, web $tanda');
    }
    expect(beda.take(25).join('\n'), '');
  });
}
