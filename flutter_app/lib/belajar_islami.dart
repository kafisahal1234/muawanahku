// Isi tab Belajar di Games Islami (src/arena_belajar.js): materi dan lembar kerja disusun dari langkah perhentian Petualangan,
// tanpa isi agama baru. Pengacaknya sama dengan web, jadi soal di HP dan lembar cetak web tetap sama.
import 'dart:math';

import 'adegan.dart' show titikSujud, urutWudhu;
import 'kuis.dart';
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

typedef SoalA = ({String t, List<String> o, String b, String kt});
typedef SoalB = ({String t, String kat, bool ar, bool bk, bool b, String j});
typedef SoalC = ({String t, List<String> i, List<String> u});
typedef LembarKerja = ({List<SoalA> a, List<SoalB> b, SoalC? c, List<String> d});

LembarKerja lembarKerja(Lakon p) {
  final r = pengacak(p.id.codeUnits.fold(7, (h, c) => h * 31 + c));
  final a = <SoalA>[], b = <SoalB>[], d = <String>[];
  SoalC? c;
  List<T> acak<T>(Iterable<T> l) => acakDaftar(l, (r() * 1e9).floor());
  for (final x in p.l) {
    final k = '${x['k']}', ar = x['ar'] == 1 || x['ar'] == true;
    if (k == 'pilih' || (k == 'peraga' && x['o'] != null)) {
      final o = [for (final y in x['o'] as List) '$y'];
      a.add((t: '${x['t']}', o: acak(o), b: o.first, kt: ''));
    }
    if (k == 'adegan' && x['o'] != null) {
      final o = _baris(x['o']), benar = '${o.firstWhere((y) => _ya(y[1]))[0]}';
      a.add((t: '${x['t']}', o: acak([for (final y in o) '${y[0]}']), b: benar, kt: [for (final y in _baris(x['d'])) y[0] == 'narator' ? '${y[1]}' : '“${y[1]}”'].join(' ')));
    }
    if (k == 'buka' && (x['i'] as List).length > 2) {
      final l = _baris(x['i']);
      for (final (i, y) in l.take(3).indexed) {
        final lain = [for (final z in l) if (z[0] != y[0]) z];
        a.add((t: 'Manakah yang dimaksud dengan ${y[0]}?', o: acak(['${y[1]}', '${lain[i % lain.length][1]}', '${lain[(i + 1) % lain.length][1]}']), b: '${y[1]}', kt: ''));
      }
    }
    if (k == 'pilah') {
      for (final (i, y) in acak(_baris(x['i'])).take(6).indexed) {
        final balik = i.isOdd, satu = _ya(y[1]), kat = balik ? (satu ? x['a'] : x['b']) : (satu ? x['b'] : x['a']);
        b.add((t: '${y[0]}', kat: '$kat', ar: ar, bk: false, b: !balik, j: y.length > 2 ? '${y[2] ?? ''}' : ''));
      }
    }
    if (k == 'urut' && c == null) {
      final o = [for (final y in x['o'] as List) '$y'];
      c = (t: '${x['t']}', i: o, u: acak(o));
    }
    if (k == 'wudhu' && c == null) {
      final o = [for (final (_, n, _) in urutWudhu.take(6)) _besar(n)];
      c = (t: 'Urutkan langkah wudhu berikut', i: o, u: acak(o));
    }
    if (k == 'tindak') d.add('${x['t']}');
  }
  for (final x in p.l) {
    if (x['k'] != 'pilah' || x['ar'] == 1 || x['ar'] == true) continue;
    for (final satu in const [false, true]) {
      if (a.length >= 4) break;
      final l = _baris(x['i']), ya = [for (final y in l) if (_ya(y[1]) == satu) y], tdk = [for (final y in l) if (_ya(y[1]) != satu) y];
      if (ya.isEmpty || tdk.length < 2) continue;
      final benar = '${acak(ya).first[0]}', salah = [for (final y in acak(tdk).take(2)) '${y[0]}'], kt = '${satu ? x['b'] : x['a']}';
      a.add((
        t: RegExp(r'^(Batal|Tetap sah)$').hasMatch(kt) ? 'Manakah yang ${kt.toLowerCase()}?' : 'Manakah yang termasuk ${kt[0].toLowerCase()}${kt.substring(1)}?',
        o: acak([benar, ...salah]),
        b: benar,
        kt: '',
      ));
    }
  }
  if (b.isEmpty) {
    for (final x in p.l) {
      if (x['k'] != 'buka') continue;
      final l = _baris(x['i']);
      for (final (i, y) in l.take(4).indexed) {
        final salah = i.isOdd, lain = l[(i + 2) % l.length];
        b.add((t: '${y[0]}', kat: '${salah ? lain[1] : y[1]}', ar: false, bk: true, b: !salah, j: '${y[0]}: ${y[1]}'));
      }
    }
  }
  return (a: a.take(5).toList(), b: b.take(6).toList(), c: c, d: d);
}

/// Kalimat "… termasuk …" untuk soal benar atau salah.
String kalimatKat(SoalB q) {
  final k = q.kat[0].toLowerCase() + q.kat.substring(1);
  return RegExp(r'^(batal|tetap sah)$').hasMatch(k) ? '${q.t}: $k' : '${q.t} termasuk $k';
}

typedef LetakKata = ({String k, int x, int y, int dx, int dy});
typedef CariKata = ({int n, List<List<String>> petak, List<LetakKata> letak});

/// Petak cari kata (buatCari di src/lk_cetak.js).
CariKata? buatCari(List<String> kata, int n, int benih) {
  for (var c = 0; c < 60; c++) {
    final r = pengacak(benih + c * 97), t = [for (var i = 0; i < n; i++) List.filled(n, '')], l = <LetakKata>[];
    final urut = acakTetap(kata);
    var semua = true;
    for (final k in urut) {
      var jadi = false;
      for (var i = 0; i < 160 && !jadi; i++) {
        final (dx, dy) = const [(1, 0), (0, 1), (1, 1)][(r() * 3).floor()];
        final x = (r() * (n - dx * (k.length - 1))).floor(), y = (r() * (n - dy * (k.length - 1))).floor();
        if (x < 0 || y < 0 || x + dx * (k.length - 1) >= n || y + dy * (k.length - 1) >= n) continue;
        var muat = true;
        for (var j = 0; j < k.length && muat; j++) {
          final h = t[y + dy * j][x + dx * j];
          muat = h.isEmpty || h == k[j];
        }
        if (!muat) continue;
        for (var j = 0; j < k.length; j++) {
          t[y + dy * j][x + dx * j] = k[j];
        }
        l.add((k: k, x: x, y: y, dx: dx, dy: dy));
        jadi = true;
      }
      if (!jadi) {
        semua = false;
        break;
      }
    }
    if (semua) return (n: n, petak: [for (final b in t) [for (final h in b) h.isEmpty ? 'AIUEOBDGKLMNPRSTHY'[(r() * 18).floor()] : h]], letak: l);
  }
  return null;
}

/// Kata terpanjang dulu; yang sama panjang tetap menurut urutan semula (List.sort di Dart tidak menjaganya).
List<String> acakTetap(List<String> kata) {
  final l = [for (final (i, k) in kata.indexed) (i, k)]..sort((a, b) => a.$2.length != b.$2.length ? b.$2.length - a.$2.length : a.$1 - b.$1);
  return [for (final x in l) x.$2];
}

/// Ujung tarikan diluruskan ke mendatar, menurun, atau miring yang terdekat. Null bila keluar petak.
(int, int)? luruskan((int, int) dari, (int, int) ke, int n) {
  final dx = ke.$1 - dari.$1, dy = ke.$2 - dari.$2, j = max(dx.abs(), dy.abs());
  if (j == 0) return dari;
  final s = (atan2(dy, dx) / (pi / 4)).round() * pi / 4, x = dari.$1 + cos(s).round() * j, y = dari.$2 + sin(s).round() * j;
  return x < 0 || y < 0 || x >= n || y >= n ? null : (x, y);
}

int? nilaiLk(String id) => ((MainKuis.data['lk'] as Map?)?[id] as num?)?.toInt();
