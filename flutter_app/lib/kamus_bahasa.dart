// Isi dan pencarian Kamus Bahasa (src/bahasa_kata.js): assets/bahasa.json dibuat uji/isi_bahasa.mjs.
import 'dart:convert';
import 'dart:math';

import 'package:flutter/services.dart';

import 'hp.dart';

class Kata {
  Kata(this.d)
      : k = '${d['k']}',
        id = '${d['id']}',
        ar = '${d['ar']}',
        lat = '${d['lat']}',
        en = '${d['en']}',
        jenis = '${d['jns']}',
        lain = [for (final x in (d['lain'] as List?) ?? const []) '$x'],
        satuAkar = [for (final x in (d['kel'] as List?) ?? const []) '$x'],
        di = switch (d['di']) { [final t, final r] => ('$t', '$r'), _ => null };
  final Map<String, dynamic> d;
  final String k, id, ar, lat, en, jenis;
  final List<String> lain, satuAkar;
  final (String, String)? di;

  String? operator [](String x) => d[x] as String?;
  String? get gambar => this['g'];
  List<String>? daftar(String x) => d[x] == null ? null : [for (final y in d[x] as List) '$y'];

  late final polosArab = KamusBahasa.polosAr(ar), polosLatin = KamusBahasa.polosLat(lat), polosEn = en.toLowerCase().replaceFirst(RegExp('^to '), '');
  String get polosAsliEn => en.replaceFirst(RegExp('^to '), '');
  late final nama = [for (final x in [id, ...lain]) x.toLowerCase()];
  late final bentuk = [for (final x in ['jm', 'ub', 'am', 'pr']) if (this[x] != null) KamusBahasa.polosAr(this[x]!)];
  late final bentukLatin = [for (final x in ['jl', 'ul', 'al', 'pl']) if (this[x] != null) KamusBahasa.polosLat(this[x]!)];
}

class Ruang {
  Ruang(Map<String, dynamic> d, Map<String, String> alih)
      : nama = '${d['nama']}',
        letak = d['letak'] == null ? null : {for (final e in (d['letak'] as Map).entries) '${e.key}': [for (final n in e.value as List) (n as num).toDouble()]},
        isi = {
          for (final x in ((d['letak'] as Map?) ?? const {}).keys) alih['$x'] ?? '$x',
          for (final x in (d['lain'] as List?) ?? const []) '$x',
        }.toList();
  final String nama;
  final Map<String, List<double>>? letak; // benda → x, y, skala, x label, y label
  final List<String> isi;
}

typedef Tempat = ({String nama, String ar, String gambar, Map<String, Ruang> ruang});
typedef Kelompok = ({String k, String nama, List<String> isi});
typedef Hasil = ({Kata w, String lewat, String? alias});

/// Satu goresan: jalur, warna isi (null = garis saja), tebal garis.
typedef Goresan = (String, Color?, double);

class KamusBahasa {
  KamusBahasa._(Map<String, dynamic> j) {
    kata = [for (final d in j['kata'] as List) Kata(d as Map<String, dynamic>)];
    peta = {for (final w in kata) w.k: w};
    alih = {for (final e in (j['alih'] as Map).entries) '${e.key}': '${e.value}'};
    tempat = {
      for (final e in (j['tempat'] as Map).entries)
        '${e.key}': (nama: '${e.value['nama']}', ar: '${e.value['ar']}', gambar: '${e.value['gb']}', ruang: {for (final r in (e.value['ruang'] as Map).entries) '${r.key}': Ruang(r.value as Map<String, dynamic>, alih)}),
    };
    kelompok = [for (final x in j['kumpul'] as List) (k: '${x['k']}', nama: '${x['nama']}', isi: [for (final y in x['isi'] as List) '$y'])];
    urut = {for (final e in (j['urut'] as Map).entries) '${e.key}': [for (final i in e.value as List) kata[i as int]]};
    Goresan g(List x) => ('${x[0]}', x[1] == null ? null : Color(int.parse('${x[1]}'.substring(1), radix: 16) | 0xFF000000), ((x[2] as num?) ?? 0).toDouble());
    gambar = {for (final e in (j['gambar'] as Map).entries) '${e.key}': (Size((e.value[0] as num).toDouble(), (e.value[1] as num).toDouble()), [for (final x in e.value[2] as List) g(x as List)])};
    latar = {for (final e in (j['latar'] as Map).entries) '${e.key}': [for (final x in e.value as List) g(x as List)]};
    tembok = {for (final e in (j['tembok'] as Map).entries) '${e.key}': [for (final x in e.value as List) ('${x[0]}', '${x[1]}', (x[2] as num).toDouble())]};
  }

  static KamusBahasa? _i;
  static Future<KamusBahasa> muat() async => _i ??= KamusBahasa._(jsonDecode(await rootBundle.loadString('assets/bahasa.json', cache: false)) as Map<String, dynamic>);
  static KamusBahasa? get siap => _i;

  late final List<Kata> kata;
  late final Map<String, Kata> peta;
  late final Map<String, String> alih;
  late final Map<String, Tempat> tempat;
  late final List<Kelompok> kelompok;
  late final Map<String, List<Kata>> urut;
  late final Map<String, (Size, List<Goresan>)> gambar;
  late final Map<String, List<Goresan>> latar;
  late final Map<String, List<(String, String, double)>> tembok;

  Kelompok get quran => kelompok.first;

  /// Kelompok tempat kata ini ditampilkan bersama saudaranya.
  Kelompok? kelompokDari(String k) => kelompok.skip(1).where((c) => c.isi.contains(k)).firstOrNull ?? (quran.isi.contains(k) ? quran : null);

  // ---------- kata yang terakhir dibuka di HP ini ----------
  static const _kunci = 'mq:kmb-buka';
  List<Kata> get dibuka => [for (final k in (Hp.peta(_kunci)['l'] as List?) ?? const []) if (peta['$k'] case final w?) w];
  void catat(String k) => Hp.tulis(_kunci, {'l': [k, for (final w in dibuka) if (w.k != k) w.k].take(30).toList()});

  // ---------- pencarian tiga bahasa, juga Arab yang ditulis dengan huruf Latin ----------
  static String polosAr(String s) => s.replaceAll(RegExp('[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]'), '').replaceAll(RegExp('[أإآٱ]'), 'ا').replaceAll('ى', 'ي').replaceAll('ة', 'ه').trim();
  static String polosLat(String s) => s.toLowerCase().replaceAll(RegExp('[^a-z ]'), '').replaceAllMapped(RegExp(r'(.)\1+'), (m) => m[1]!).trim();
  static bool adaArab(String s) => RegExp('[\u0600-\u06FF]').hasMatch(s);
  static String _buntut(String s) => s.replaceFirst(RegExp(r'(un|u|a)$'), '');

  static int _jarak(String a, String b) {
    final d = List.generate(b.length + 1, (i) => i);
    for (var i = 1; i <= a.length; i++) {
      var p = d[0];
      d[0] = i;
      for (var j = 1; j <= b.length; j++) {
        final t = d[j];
        d[j] = min(min(d[j] + 1, d[j - 1] + 1), p + (a[i - 1] == b[j - 1] ? 0 : 1));
        p = t;
      }
    }
    return d[b.length];
  }

  /// [mirip] = tidak ada yang cocok, yang ditampilkan ejaan yang dekat.
  ({List<Hasil> isi, bool mirip}) cari(String tulisan) {
    final q = tulisan.trim().toLowerCase();
    if (q.isEmpty) return (isi: const [], mirip: false);
    var skor = <(double, Hasil)>[];
    if (adaArab(q)) {
      final u = polosAr(q), a = u.length > 3 ? u.replaceFirst(RegExp('^ال'), '') : u;
      for (final w in kata) {
        final n = w.polosArab == u || w.polosArab == a ? 0.0 : w.polosArab.startsWith(a) ? 1.0 : w.bentuk.any((x) => x.startsWith(a)) ? 2.0 : a.length > 2 && w.polosArab.contains(a) ? 5.0 : 9.0;
        if (n < 9) skor.add((n, (w: w, lewat: n == 2 ? 'bentuk' : 'ar', alias: null)));
      }
    } else {
      final l = polosLat(q).replaceFirst(RegExp('^al '), '');
      for (final w in kata) {
        var s = 9.0, j = '';
        void p(double n, String b) {
          if (n < s) (s, j) = (n, b);
        }

        for (final (i, x) in w.nama.indexed) {
          if (x == q) {
            p(i > 0 ? 1 : 0, 'id');
          } else if (x.startsWith(q)) {
            p(i > 0 ? 3 : 2, 'id');
          }
        }
        if (w.polosEn == q || w.en.toLowerCase() == q) {
          p(.5, 'en');
        } else if (w.polosEn.startsWith(q)) {
          p(2.5, 'en');
        }
        if (l.length > 1) {
          if (w.polosLatin.startsWith(l)) {
            p(_buntut(w.polosLatin) == l ? .6 : 2.8, 'ar');
          } else if (l.length > 2 && w.bentukLatin.any((x) => x.startsWith(l))) {
            p(3.2, 'bentuk');
          }
        }
        if (q.length > 2 && w.nama.first.contains(q)) p(w.nama.first.contains(' $q') ? 4 : 5, 'id');
        if (s < 9) skor.add((s, (w: w, lewat: j, alias: j == 'id' && !w.nama.first.contains(q) ? w.nama.where((x) => x.startsWith(q)).firstOrNull : null)));
      }
    }
    // cocok di tengah kata (5) hanya tampil bila tidak ada yang lebih pas
    if (skor.any((x) => x.$1 < 5)) skor = [for (final x in skor) if (x.$1 <= 4) x];
    List<T> rapi<T>(List<T> l, int Function(T, T) banding) {
      final u = l.indexed.toList()..sort((a, b) => switch (banding(a.$2, b.$2)) { 0 => a.$1 - b.$1, final n => n });
      return [for (final x in u) x.$2];
    }

    if (skor.isNotEmpty) {
      return (isi: [for (final x in rapi(skor, (a, b) => switch (a.$1.compareTo(b.$1)) { 0 => a.$2.w.id.length - b.$2.w.id.length, final n => n })) x.$2], mirip: false);
    }
    if (q.length < 3 || adaArab(q)) return (isi: const [], mirip: false);
    final l = polosLat(q), dekat = <(int, Kata)>[];
    for (final w in kata) {
      final m = [for (final x in w.nama) _jarak(q, x), _jarak(q, w.polosEn), if (l.length > 2) _jarak(l, _buntut(w.polosLatin))].reduce(min);
      if (m <= (l.length > 5 ? 2 : 1)) dekat.add((m, w));
    }
    return (isi: [for (final x in rapi(dekat, (a, b) => a.$1 - b.$1).take(4)) (w: x.$2, lewat: 'id', alias: null)], mirip: true);
  }
}
