// Isi tab Belajar di Games Islami (src/arena_belajar.js): materi dan lembar kerja disusun dari langkah perhentian Petualangan,
// tanpa isi agama baru. Pengacaknya sama dengan web, jadi soal di HP dan lembar cetak web tetap sama.
import 'dart:math';

import 'adegan.dart' show titikSujud, urutWudhu;
import 'layar_petualang.dart' show waktuMatahari;
import 'petualang.dart';

String _besar(String s) => s.isEmpty ? s : s[0].toUpperCase() + s.substring(1);
List<List> _baris(Object? x) => [for (final y in (x as List?) ?? const []) y as List];

/// Satu kartu materi. k: ajar, poin, urut, banding, tahu, praktik, daftar.
typedef KartuMateri = ({String k, String t, String x, String b, bool ar, List<(String, String)> i, Map? g, String gb});
KartuMateri _km(String k, String t, {String x = '', String b = '', bool ar = false, List<(String, String)> i = const [], Map? g, String gb = ''}) => (k: k, t: t, x: x, b: b, ar: ar, i: i, g: g, gb: gb);

List<KartuMateri> materiBelajar(Lakon p) => [
      for (final x in p.l)
        ...switch ('${x['k']}') {
          'ajar' => [_km('ajar', '${x['t']}', x: '${x['x']}', g: x['g'] as Map?, gb: '${x['gb'] ?? ''}')],
          'buka' => [_km('poin', '${x['t']}'.replaceFirst(RegExp(r'\s*(Ketuk|Buka) .*$'), ''), i: [for (final y in _baris(x['i'])) ('${y[0]}', '${y[1]}')])],
          'urut' => [_km('urut', 'Urutan ${'${x['t']}'.replaceFirst(RegExp(r'^.*?Susun (kembali )?', caseSensitive: false), '').replaceFirst(RegExp(r'^Urutkan ', caseSensitive: false), '')}', i: [for (final y in x['o'] as List) ('$y', '')])],
          'pilah' => [_km('banding', '${x['a']}', b: '${x['b']}', ar: x['ar'] == 1 || x['ar'] == true, i: [for (final y in _baris(x['i'])) ('${y[0]}', '${y[1]}')])],
          'pilih' => [_km('tahu', '${x['t']}', b: '${(x['o'] as List)[0]}', x: '${x['j'] ?? ''}')],
          'peraga' when x['o'] != null => [_km('tahu', '${x['t']}', b: '${(x['o'] as List)[0]}', x: '${x['j'] ?? ''}')],
          'adegan' when x['o'] != null => [
              if (_baris(x['o']).where((o) => _ya(o[1])).firstOrNull case final b?) _km('tahu', '${x['t']}', b: '${b[0]}', x: b.length > 2 ? '${b[2]}' : ''),
            ],
          'wudhu' => [_km('daftar', 'Urutan wudhu', i: [for (final (_, n, wajib) in urutWudhu) (_besar(n), wajib ? 'Wajib' : 'Sunnah')])],
          'matahari' => [_km('daftar', 'Lima waktu sholat', i: [for (final (n, _, _, k) in waktuMatahari) if (n.isNotEmpty) (n, k)])],
          'sujud' => [_km('daftar', 'Tujuh anggota sujud', i: [for (final s in titikSujud.values) (s.$1, '')])],
          'tindak' => [_km('praktik', '${x['t']}')],
          _ => const <KartuMateri>[],
        },
    ];

bool _ya(Object? v) => v == true || (v is num && v != 0);

/// Ujung tarikan diluruskan ke mendatar, menurun, atau miring yang terdekat. Null bila keluar petak.
(int, int)? luruskan((int, int) dari, (int, int) ke, int n) {
  final dx = ke.$1 - dari.$1, dy = ke.$2 - dari.$2, j = max(dx.abs(), dy.abs());
  if (j == 0) return dari;
  final s = (atan2(dy, dx) / (pi / 4)).round() * pi / 4, x = dari.$1 + cos(s).round() * j, y = dari.$2 + sin(s).round() * j;
  return x < 0 || y < 0 || x >= n || y >= n ? null : (x, y);
}

