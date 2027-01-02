// Nama tempat, zona waktu, dan ketinggian untuk jadwal sholat: salinan src/wilayah.js, berkasnya sama (assets/wilayah.json).
// Dicari di HP ini; posisinya tidak dikirim ke mana pun.
import 'dart:convert';
import 'dart:math';

import 'package:flutter/services.dart';

import 'waktu.dart';

abstract final class Wilayah {
  static List<dynamic>? _data;
  static Future<List<dynamic>> muat() async => _data ??= jsonDecode(await rootBundle.loadString('assets/wilayah.json', cache: false)) as List<dynamic>;

  static LokasiSholat _jadi(List<dynamic> kab, List<dynamic> k) {
    final nama = '${k[0]}, ${kab[0]}';
    return (id: 'w${k[1]},${k[2]}', nama: nama, pendek: nama, lat: (k[1] as num) / 1000, lng: (k[2] as num) / 1000, zona: (kab[1] as num).toInt(), tinggi: (k[3] as num).toDouble());
  }

  /// Kecamatan dari desa terdekat, sama dengan src/wilayah.js; null = lebih dari 150 km dari kecamatan mana pun (di luar Indonesia).
  static LokasiSholat? terdekat(List<dynamic> data, double lat, double lng) {
    var m = 150.0 * 150;
    LokasiSholat? h;
    for (final kab in data) {
      for (final k in (kab as List)[2] as List) {
        final titik = (k as List).length > 4 && (k[4] as List).isNotEmpty ? k[4] as List : const [0, 0];
        for (var i = 0; i < titik.length; i += 2) {
          final a = (k[1] as num) / 1000 + (titik[i] as num) / 500, b = (k[2] as num) / 1000 + (titik[i + 1] as num) / 500, x = (lng - b) * cos((lat + a) * pi / 360), y = lat - a, d = (x * x + y * y) * 12392;
          if (d >= m) continue;
          m = d;
          h = _jadi(kab, k);
        }
      }
    }
    return h;
  }

  static String _rapi(Object? t) => '$t'.toLowerCase().replaceAll(RegExp('[^a-z0-9 ]+'), ' ').replaceAll(RegExp(r'\b(kecamatan|kec|kabupaten|kab|kota)\b'), ' ').replaceAll(RegExp(r'\s+'), ' ').trim();

  /// Semua kata yang diketik harus ada di nama kecamatan atau kabupatennya; yang namanya diawali ketikan tampil dulu.
  static List<LokasiSholat> cari(List<dynamic> data, String teks, {int maks = 20}) {
    final q = _rapi(teks), kata = q.split(' ');
    if (q.length < 3) return const [];
    final l = [for (var i = 0; i < 5; i++) <LokasiSholat>[]];
    for (final kab in data) {
      final nk = _rapi((kab as List)[0]);
      for (final k in kab[2] as List) {
        final nc = _rapi((k as List)[0]), s = '$nc $nk';
        if (kata.every(s.contains)) l[nc == q ? 0 : nk == q ? 1 : nc.startsWith(q) ? 2 : nk.startsWith(q) ? 3 : 4].add(_jadi(kab, k));
      }
    }
    return [for (final x in l) ...x].take(maks).toList();
  }
}
