// Memahami pertanyaan tanpa AI: ejaan dan salah ketik dirapikan, ungkapan yang searti disamakan, lalu dicocokkan dengan bank soal.
// Pindahan src/paham.js dan cariTanya di src/tanya_kitab.js; kosa kata dan indeksnya disiapkan uji/isi_fiqih.mjs dari fungsi web.
import 'dart:math' as math;

import 'berkas.dart';
import 'cari_teks.dart' show hurufDasar;

typedef Pikiran = ({String k, String a, bool r});
typedef Rapian = ({List<String> kata, String teks, List<(String, String)> ganti, List<String> ragu});

class CocokSoal {
  CocokSoal({required this.id, required this.c, required this.p, required this.t, required this.kurang, required this.dalam, required this.beda, required this.sama, required this.asp, required this.utama, required this.n, required this.ragu, required this.s, required this.jd});
  final String id;
  final double c, p, t, asp, s, jd;
  final List<String> kurang, ragu;
  final int dalam, n;
  final bool beda, sama, utama;
  bool umum = false;
}

class _Soal {
  _Soal(Map m)
      : id = '${m['id']}',
        persis = {for (final x in m['x'] as List) '$x'},
        inti = {for (final x in m['n'] as List) '$x'},
        f = [for (final x in m['f'] as List) _angka(x as Map)],
        soal = _angka(m['s'] as Map),
        semua = _angka(m['a'] as Map),
        asp = {for (final x in m['p'] as List) '$x'},
        isi = {for (final x in m['i'] as List) '$x'},
        mazhab = m['mz'] == 1;
  static Map<String, double> _angka(Map m) => {for (final e in m.entries) '${e.key}': (e.value as num).toDouble()};
  final String id;
  final Set<String> persis, inti, asp, isi;
  final List<Map<String, double>> f;
  final Map<String, double> soal, semua;
  final bool mazhab;
}

abstract final class Tanya {
  static bool siap = false;
  static final _kenal = <String, int>{}, _nama = <String>{}, _gaul = <String, String>{}, _tetap = <String, String>{}, _ungkap = <String, String>{};
  static final _varian = <String, List<String>>{}, _bagian = <String, List<String>>{}, _sin = <String, List<String>>{}, _kelBeda = <String, List<int>>{};
  static var _ejaan = <(RegExp, String)>[], _aspek = <(String, RegExp)>[], _beda = <List<String>>[], _soal = <_Soal>[];
  static late RegExp _awalP, _awalT, _awalK;
  static var _henti = <String>{}, _ringan = <String>{};
  static int _panjang = 1;
  static final _df = <String, int>{}, _pemilik = <String, _Soal?>{}; // null = inti kalimatnya dimiliki lebih dari satu soal

  static Future<void> muat() async {
    if (siap) return;
    final d = await Berkas.json<Map>('hp/tanya');
    Berkas.lupakan('hp/tanya');
    if (siap) return;
    Map<String, String> teks(Object? m) => {for (final e in (m as Map).entries) '${e.key}': '${e.value}'};
    Map<String, List<String>> larik(Object? m) => {for (final e in (m as Map).entries) '${e.key}': [for (final x in e.value as List) '$x']};
    final kata = '${d['kenal']}'.split(' '), urut = d['urut'] as List;
    for (final (i, w) in kata.indexed) {
      _kenal[w] = (urut[i] as num).toInt();
    }
    _nama.addAll('${d['nama']}'.split(' '));
    _gaul.addAll(teks(d['gaul']));
    _tetap.addAll(teks(d['tetap']));
    _ungkap.addAll(teks(d['ungkap']));
    _varian.addAll(larik(d['varian']));
    _bagian.addAll(larik(d['bagian']));
    _sin.addAll(larik(d['sin']));
    _ejaan = [for (final x in d['ejaan'] as List) (RegExp('${(x as List)[0]}'), '${x[1]}')];
    _aspek = [for (final x in d['aspek'] as List) ('${(x as List)[0]}', RegExp('${x[1]}'))];
    _beda = [for (final g in d['beda'] as List) [for (final x in g as List) '$x']];
    for (final (i, g) in _beda.indexed) {
      for (final x in g) {
        (_kelBeda[x] ??= []).add(i);
      }
    }
    final awal = d['awal'] as List;
    _awalP = RegExp('${awal[0]}');
    _awalT = RegExp('${awal[1]}');
    _awalK = RegExp('${awal[2]}');
    _henti = '${d['henti']}'.split(' ').toSet();
    _ringan = '${d['ringan']}'.split(' ').toSet();
    _panjang = _ungkap.keys.fold(1, (a, k) => math.max(a, k.split(' ').length));
    _soal = [for (final x in d['soal'] as List) _Soal(x as Map)];
    for (final e in _soal) {
      for (final k in e.semua.keys) {
        _df[k] = (_df[k] ?? 0) + 1;
      }
      for (final k in e.inti) {
        _pemilik[k] = _pemilik.containsKey(k) ? null : e;
      }
    }
    siap = true;
  }

  // ---------- ejaan ----------
  static final _tanda = RegExp('[\u0300-\u036f\'’‘`ʼʿʾ"“”]');
  static String bersih(String t) => hurufDasar(t).replaceAll(_tanda, '').replaceAll('-', ' ');
  static final _frasa = <(RegExp, String Function(Match))>[
    (RegExp(r'qur an\b'), (_) => 'quran'),
    (RegExp(r'\b(nun|mim|lam|huruf|harakat|ra|ro|dal|qaf) mati\b'), (m) => '${m[1]} sukun'),
    (RegExp(r'\bta marbuth?ah?\b'), (_) => 'ta marbuthah'),
  ];
  static String _rapikanFrasa(String t) {
    for (final (r, g) in _frasa) {
      t = t.replaceAllMapped(r, g);
    }
    return t;
  }

  static String _ganti(String t, RegExp r, String g) => t.replaceAllMapped(r, (m) => g.replaceAllMapped(RegExp(r'\$(\d)'), (x) => m[int.parse(x[1]!)] ?? ''));
  static final _simpanEja = <String, String>{};
  static final _az = RegExp('[a-z]+'), _az09 = RegExp('[a-z0-9]+');
  static String _ejaKata(String w) => _simpanEja[w] ??= w.length > 2 ? _ejaan.fold(w, (x, e) => _ganti(x, e.$1, e.$2)) : w;
  static String _eja(String t) => _rapikanFrasa(bersih(t)).replaceAllMapped(RegExp(r'\bal (qur|fatih)'), (m) => m[1]!).replaceAllMapped(_az, (m) => _ejaKata(m[0]!));

  // ---------- salah ketik ----------
  static final _pola = <(RegExp, String Function(Match))>[
    (RegExp('^(kh|h)(?=[aiueo])'), (_) => 'h'),
    (RegExp('(dz|zh|dh(?=[z])|j(?=ikir|akat|ina))'), (_) => 'z'),
    (RegExp('([dstg])h|dl'), (m) => m[1] ?? 'd'),
    (RegExp('sy|ts'), (_) => 's'),
    (RegExp('kh'), (_) => 'h'),
    (RegExp('q'), (_) => 'k'),
    (RegExp('[vp]'), (_) => 'f'),
    (RegExp('x'), (_) => 's'),
    (RegExp('oe'), (_) => 'u'),
    (RegExp(r'([a-z])\1+'), (m) => m[1]!),
    (RegExp(r'[kh]$'), (_) => ''),
  ];
  static String _bunyi(String w) => _pola.fold(w, (x, e) => x.replaceAllMapped(e.$1, e.$2));
  static final _hidup = RegExp('[aiueo]');
  static const _mirip = {'bp', 'pb', 'dt', 'td', 'gk', 'kg', 'sz', 'zs', 'zj', 'jz', 'sc', 'cs', 'fv', 'vf', 'fp', 'pf', 'mn', 'nm', 'lr', 'rl', 'qk', 'kq', 'yi', 'iy', 'wu', 'uw', 'hk', 'kh', 'gh', 'hg'};
  static const _papan = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  static bool _dekatTombol(String a, String b) {
    for (var i = 0; i < 3; i++) {
      final x = _papan[i].indexOf(a), y = _papan[i].indexOf(b);
      if (x >= 0 && y >= 0) {
        if ((x - y).abs() == 1) return true;
        continue;
      }
      if (x < 0) continue;
      for (final j in [i - 1, i + 1]) {
        if (j < 0 || j > 2) continue;
        final z = _papan[j].indexOf(b);
        if (z >= 0 && (z - x).abs() <= 1) return true;
      }
    }
    return false;
  }

  static double _gantiHuruf(String a, String b) => a == b ? 0 : _hidup.hasMatch(a) && _hidup.hasMatch(b) || _mirip.contains('$a$b') ? .6 : _dekatTombol(a, b) ? .75 : 1;

  static double jarak(String s, String k, double maks) {
    final n = s.length, m = k.length;
    List<double>? p2;
    var p1 = [0.0];
    double tambah(String c) => _hidup.hasMatch(c) ? .45 : c == 'h' ? .35 : .9;
    for (var j = 1; j <= m; j++) {
      p1.add(p1[j - 1] + tambah(k[j - 1]));
    }
    for (var i = 1; i <= n; i++) {
      final c = s[i - 1], lalu = i > 1 ? s[i - 2] : '';
      final p = [p1[0] + (c == lalu ? .2 : .9)];
      var kecil = p[0];
      for (var j = 1; j <= m; j++) {
        final d = k[j - 1], sbl = j > 1 ? k[j - 2] : '';
        var v = p1[j - 1] + _gantiHuruf(c, d);
        v = math.min(v, math.min(p1[j] + (c == lalu ? .2 : c == 'h' ? .35 : .9), p[j - 1] + (_hidup.hasMatch(d) ? .45 : d == 'h' ? .35 : d == sbl ? .2 : .9)));
        if (p2 != null && j > 1 && c == sbl && lalu == d) v = math.min(v, p2[j - 2] + .6);
        p.add(v);
        if (v < kecil) kecil = v;
      }
      if (kecil > maks) return 9;
      p2 = p1;
      p1 = p;
    }
    return p1[m];
  }

  static const _huruf1 = {'q': 'k', 'v': 'f', 'p': 'f', 'b': 'f', 'x': 's', 'z': 's', 'j': 's', 'c': 's', 't': 'd', 'w': 'u', 'y': 'i', 'g': 'k', 'e': 'a', 'o': 'u'};
  static String _h1(String w) => w.isEmpty ? '' : _huruf1[w[0]] ?? w[0];
  static Map<String, List<(String, int, String)>>? _emberIsi;
  static Map<String, List<(String, int, String)>> get _ember {
    if (_emberIsi case final e?) return e;
    final m = <String, List<(String, int, String)>>{};
    for (final e in _kenal.entries) {
      if (e.key.length >= 3) (m[_h1(e.key)] ??= []).add((e.key, e.value, _bunyi(e.key)));
    }
    return _emberIsi = m;
  }

  static final _betul = <String, ({String w, double j})?>{};
  static ({String w, double j})? betulkan(String w) {
    if (_betul.containsKey(w)) return _betul[w];
    final n = w.length, maks = n <= 3 ? .5 : n == 4 ? .95 : n <= 6 ? 1.25 : n <= 9 ? 1.75 : 2.3, b = _bunyi(w);
    ({String w, double j})? hasil;
    var nilai = 99.0;
    void coba(List<(String, int, String)> l, double tambah) {
      for (final (k, r, kb) in l) {
        if (k.length < n - 2 || k.length > n + (n < 5 ? 2 : 3)) continue;
        final j = (kb == b ? .1 : math.min(jarak(w, k, maks), jarak(b, kb, maks) + .15)) + tambah;
        if (j > maks) continue;
        final v = j + (r == 0 ? 0 : r < 1500 ? .12 : .22) + math.min(r, 8000) / 1e5;
        if (v < nilai) {
          nilai = v;
          hasil = (w: k, j: j);
        }
      }
    }

    if (!RegExp(r'^\d+$').hasMatch(w)) {
      coba(_ember[_h1(w)] ?? const [], 0);
      if (n >= 4 && nilai > .7) {
        for (final h in {_h1(w.substring(1)), if (_hidup.hasMatch(w[0])) 'h'}) {
          if (h != _h1(w)) coba(_ember[h] ?? const [], .35);
        }
      }
    }
    if (_betul.length > 3000) _betul.clear();
    return _betul[w] = hasil;
  }

  static final _nb = <String, String?>{};
  static String? _lisan(String w) {
    if (_nb.containsKey(w)) return _nb[w];
    List<String> depan(String x) {
      final o = [x], m = RegExp(r'^(nge|ng|ny|n|m)(.+)$').firstMatch(x);
      if (m != null) {
        final b = m[2]!;
        o.addAll(switch (m[1]) { 'nge' => ['me$b', 'menge$b', b, 'meng$b'], 'ng' => ['meng$b', 'me$b', 'k$b', b], 'ny' => ['meny$b', 's$b', 'c$b'], 'n' => ['men$b', 't$b'], _ => ['mem$b', 'p$b'] });
      }
      if (RegExp('^ke[a-z]{4,}').hasMatch(x)) o.add('ter${x.substring(2)}');
      return o;
    }

    final n = w.length;
    final akhir = w.endsWith('in') && n > 5 ? ['${w.substring(0, n - 2)}kan', '${w.substring(0, n - 2)}i', w.substring(0, n - 2)] : (w.endsWith('ku') || w.endsWith('mu')) && n > 4 ? [w.substring(0, n - 2), w] : [w];
    for (final x in akhir) {
      for (final y in depan(x)) {
        if (y != w && y.length > 2 && (_kenal[y] ?? 1 << 30) < 6000) return _nb[w] = y;
      }
    }
    return _nb[w] = null;
  }

  static Set<String>? _akarIsi;
  static bool _akar(String w) {
    if (w.length < 6) return false;
    final d = dasar(w);
    if (d == w || d.length < 4) return false;
    return (_akarIsi ??= {for (final x in _kenal.keys) dasar(x), for (final x in _nama) dasar(x)}).contains(d);
  }

  static final _ekor = RegExp(r'(nya|kah|lah|pun)$');
  static bool _dikenal(String w) => _kenal.containsKey(w) || _akar(w) || _nama.contains(w) || _gaul.containsKey(w) || w.length < 3 || RegExp(r'\d').hasMatch(w) || (_ekor.hasMatch(w) && _kenal.containsKey(w.replaceFirst(_ekor, '')));

  static List<String>? _belah(String w) {
    if (w.length < 8) return null;
    for (var i = 4; i <= w.length - 4; i++) {
      final a = w.substring(0, i), b = w.substring(i);
      if ((_kenal[a] ?? 9999) < 2500 && (_kenal[b] ?? 9999) < 2500) return [a, b];
    }
    return null;
  }

  static String? _lengkapi(String w) {
    if (w.length < 3) return null;
    String? best;
    var r0 = 1 << 30;
    for (final (k, r, _) in _ember[_h1(w)] ?? const <(String, int, String)>[]) {
      if (k.startsWith(w) && (r < r0 || (r == r0 && k.length < best!.length))) {
        best = k;
        r0 = r;
      }
    }
    return best == null ? null : (_gaul[best] ?? best).split(' ').first;
  }

  /// Pertanyaan yang sudah dirapikan. [ketik] = kata terakhir masih ditulis: dilengkapi, bukan dianggap salah.
  static Rapian perbaiki(String t, {bool ketik = false}) {
    final s = _eja(t).replaceAllMapped(RegExp(r'([a-z])\1{2,}'), (m) => '${m[1]}${m[1]}').replaceAllMapped(RegExp(r'([a-z]{3,})2(an|nya|in|kan)?\b'), (m) => '${m[1]}${m[2] ?? ''}');
    final kata = [for (final m in _az09.allMatches(s)) m[0]!], out = <String>[], ganti = <(String, String)>[], ragu = <String>[];
    void taruh(String x) => out.addAll(x.split(' '));
    for (var i = 0; i < kata.length; i++) {
      final w = kata[i], nanti = i + 1 < kata.length ? kata[i + 1] : '';
      if (nanti.isNotEmpty && (w.length < 4 && !_dikenal(nanti) || RegExp(r'^(ah|i|iyah|at|an|ie)$').hasMatch(nanti) && !_kenal.containsKey(w)) && _kenal.containsKey('$w$nanti')) {
        out.add('$w$nanti');
        kata[i + 1] = 'ya';
        continue;
      }
      final g = _gaul[w] ?? (w.endsWith('nya') ? _gaul[w.substring(0, w.length - 3)] : null);
      if (g != null) {
        if (g.isNotEmpty) taruh(g);
        continue;
      }
      if (_dikenal(w)) {
        out.add(w);
        continue;
      }
      if (ketik && i == kata.length - 1 && !RegExp(r'\s$').hasMatch(t)) {
        if (_lengkapi(w) case final c?) {
          out.add(c);
          continue;
        }
      }
      if (_lisan(w) case final ls?) {
        ganti.add((w, ls));
        taruh(_eja(_gaul[ls] ?? ls));
        continue;
      }
      if (nanti.isNotEmpty && !_dikenal(nanti) && _kenal.containsKey('$w$nanti')) {
        ganti.add((w, '$w$nanti'));
        out.add('$w$nanti');
        kata[i + 1] = 'ya';
        continue;
      }
      final p = betulkan(w), b = p == null || p.j > .6 ? _belah(w) : null;
      if (b != null) {
        ganti.add((w, b.join(' ')));
        out.addAll(b);
        continue;
      }
      if (p == null) {
        out.add(w);
        continue;
      }
      final hasil = _gaul[p.w] ?? p.w;
      ganti.add((w, hasil));
      if (p.j > .9) ragu.add(w);
      taruh(_eja(hasil));
    }
    return (kata: out, teks: out.join(' '), ganti: ganti, ragu: ragu);
  }

  static final _simpanRapi = <String, String>{};
  static String rapi(String t) => _rapikanFrasa(bersih(t)).replaceAllMapped(_az, (m) => _simpanRapi[m[0]!] ??= _ejaKata(m[0]!).replaceAllMapped(_az, (y) => _gaul[y[0]!] ?? y[0]!));

  /// Kata yang dicari, untuk ditampilkan: kata pertanyaan yang bermakna.
  static List<String> kataDicari(String q, [int maks = 5]) => {
        ...RegExp('[\u0621-\u0652]{3,}').allMatches(q).map((m) => m[0]!).take(2),
        for (final w in perbaiki(q).kata) if (w.length > 2 && !_henti.contains(w) && !_ringan.contains(w)) w,
      }.take(maks).toList();

  // ---------- kata dasar ----------
  static final _suku = RegExp('^[^aiueo]?[aiueo]'), _suku2 = RegExp('^(sy|kh|gh|dh|th|zh|sh|dz|ts|ny|pr|kr|tr|br|kl)[aiueo]');
  static bool _sukuAwal(String x) => _suku.hasMatch(x) || _suku2.hasMatch(x);
  static final _simpanDasar = <String, String>{};
  static final _memper = RegExp(r'^(memper|diper|keber|berke|member|pember|menge(?=c|t[iy]))'), _meny = RegExp('^(meny|peny)[aiueo]'), _meng = RegExp('^(meng|peng)'), _mem = RegExp('^(mem|pem)[aiueo]'), _men = RegExp('^(men|pen)[aiueo]');
  static final _ber = RegExp('^(mem|pem|men|pen|ber|ter|per)[^aiueo]?[a-z]'), _me = RegExp('^(me|pe)[lrwymn]'), _di = RegExp('^(di|ke|se|be|pe)');
  static String dasar(String w) {
    if (w.length < 5) return w;
    if (_simpanDasar[w] case final c?) return c;
    var x = w.endsWith('nya') ? w.substring(0, w.length - 3) : w;
    if ((x.endsWith('ku') || x.endsWith('mu')) && !_tetap.containsKey(x) && _kenal.containsKey(x.substring(0, x.length - 2)) && !RegExp('^(ber|per|pe|me)').hasMatch(x)) x = x.substring(0, x.length - 2);
    if (x.length == 3 && x != w && _kenal.containsKey(x)) return x;
    if (!_tetap.containsKey(x) && x.length > 7) x = x.replaceFirst(RegExp(r'(kah|lah|pun)$'), '');
    if (x.length < 4) x = w;
    var h = _tetap[x];
    if (h == null) {
      var p = x.replaceFirst(_memper, '');
      if (p.length < 4) p = x;
      if (p == x) {
        final v = p.length > 3 ? p.substring(3) : '', y = p.length > 4 ? p.substring(4) : '';
        if (_meny.hasMatch(p)) {
          p = 's$y';
        } else if (_meng.hasMatch(p)) {
          p = _awalK.hasMatch(y) ? 'k$y' : y;
        } else if (_mem.hasMatch(p)) {
          p = (_awalP.hasMatch(v) ? 'm' : 'p') + v;
        } else if (_men.hasMatch(p)) {
          p = (_awalT.hasMatch(v) ? 'n' : 't') + v;
        } else if (_ber.hasMatch(p)) {
          p = v;
        } else if (_me.hasMatch(p) || _di.hasMatch(p)) {
          p = _sukuAwal(p.substring(2)) ? p.substring(2) : p;
        }
      }
      if (p.length >= 4 && _sukuAwal(p)) x = p;
      h = _tetap[x];
      if (h == null) {
        if (x.endsWith('kan') && x.length >= 7) {
          x = x.substring(0, x.length - 3);
        } else if (x.endsWith('an') && x.length >= 6) {
          x = x.substring(0, x.length - 2);
        }
        if (x.endsWith('i') && x.length >= 5) x = x.substring(0, x.length - 1);
        h = _tetap[x] ?? x;
      }
    }
    return _simpanDasar[w] = h;
  }

  // ---------- pokok pikiran ----------
  static List<int> _kb(String k) => _kelBeda[k] ?? const [];
  static List<Pikiran> makna(List<String> kata) {
    final d = [for (final w in kata) dasar(w)], out = <Pikiran>[];
    for (var i = 0; i < kata.length; i++) {
      var n = 0, t = '';
      for (var l = math.min(_panjang, kata.length - i); l > 0; l--) {
        final u = _ungkap[d.sublist(i, i + l).join(' ')];
        if (u != null) {
          n = l;
          t = u;
          break;
        }
      }
      if (n > 0) {
        out.add((k: t, a: kata.sublist(i, i + n).join(' '), r: n == 1 && _ringan.contains(kata[i])));
        i += n - 1;
        continue;
      }
      if (kata[i].length < 2 || _henti.contains(kata[i]) || _henti.contains(d[i])) continue;
      out.add((k: d[i], a: kata[i], r: _ringan.contains(kata[i]) || _ringan.contains(d[i])));
    }
    final ada = <String>{};
    return [for (final o in out) if (ada.add(o.k)) o];
  }

  static List<Pikiran> maknaTeks(String t) => makna([for (final m in _az09.allMatches(rapi(t))) m[0]!]);

  static final _daftar1 = RegExp(r'\b(rukun|syarat|macam|golongan|sunnah|pembatal|wajib)\b.*\b(ada berapa|berapa saja)\b|\b(ada berapa|berapa) (macam|jenis|syarat|rukun|golongan)\b');
  static List<String> aspek(String teks) {
    final t = ' $teks ', l = [for (final (k, r) in _aspek) if (r.hasMatch(t)) k];
    return _daftar1.hasMatch(t) ? [...l.where((k) => k != 'jumlah'), 'daftar'] : l;
  }

  // ---------- mencocokkan ----------
  static final _polos = RegExp(r'[^\p{L}\p{N}]+', unicode: true);
  static String _datar(String t) => t.toLowerCase().replaceAll(_polos, ' ').trim();

  /// Inti kalimat: urutan kata dijaga dan hanya kata pengisi yang dibuang ("ustadz mau tanya, ikan mati dong" = "ikan mati").
  static const _balik = {'tidak', 'bukan', 'belum', 'sudah', 'sebelum', 'setelah', 'sesudah', 'tanpa', 'lebih', 'habis', 'sampai', 'hingga', 'ke', 'dari', 'banyak', 'sedikit', 'semua'};
  static String _inti(String t) => [for (final m in _az09.allMatches(rapi(t))) if (_balik.contains(m[0]) || !_henti.contains(m[0])) m[0]!].join(' ');
  static final _dekat = <String, Map<String, double>>{};
  static bool _lawan(String a, String b) => a != b && _kb(a).any(_kb(b).contains);
  static Map<String, double> _yangDekat(String k) {
    if (_dekat[k] case final s?) return s;
    final s = <String, double>{for (final x in _bagian[k] ?? const <String>[]) x: .6};
    for (final e in _bagian.entries) {
      if (e.value.first == k || (e.value.contains(k) && e.value.length == 2 && !_ringan.contains(k))) s[e.key] = math.max(s[e.key] ?? 0, .55);
    }
    for (final v in [k, ...?_varian[k]]) {
      for (final x in _sin[v] ?? const <String>[]) {
        for (final y in maknaTeks(x)) {
          if (y.k != k && !y.r && !_lawan(k, y.k) && !s.containsKey(y.k) && !x.contains(' ')) s[y.k] = .45;
        }
      }
    }
    return _dekat[k] = s;
  }

  static const _khusus = ['lama', 'waktu', 'jumlah', 'cara', 'siapa', 'alasan', 'arti'];

  static List<CocokSoal> cari(String q, {int maks = 5, bool ketik = false}) {
    if (!siap) return const [];
    final pb = perbaiki(q, ketik: ketik), ms = makna(pb.kata), tulis = _datar(q), rap = _datar(pb.teks);
    if (ms.isEmpty) {
      if (tulis.isEmpty) return const [];
      return [
        for (final e in _soal)
          if (e.persis.contains(tulis) || e.persis.contains(rap)) CocokSoal(id: e.id, c: 1, p: 1, t: 1, kurang: const [], dalam: 0, n: 1, jd: 1, beda: false, sama: true, utama: true, asp: 1, ragu: const [], s: 1.15),
      ].take(maks).toList();
    }
    double berat(String k) {
      final n = _df[k];
      return n != null ? math.min(1.5, math.log(1 + _soal.length / n) / 2.4) : (_kenal[k] ?? 1000000) < 500 ? .45 : 1.1;
    }

    final ks = [for (final x in ms) (k: x.k, r: x.r, b: (x.r ? .28 : 1) * berat(x.k), dk: _yangDekat(x.k))], total = ks.fold(0.0, (a, k) => a + k.b), at = aspek(pb.teks), adaBerapa = RegExp(r'\bada berapa\b').hasMatch(pb.teks);
    String? pokok;
    var bp = -1.0;
    for (final k in ks) {
      if (!k.r && k.b > bp) {
        pokok = k.k;
        bp = k.b;
      }
    }
    final khusus = [...at.where(_khusus.contains), if (adaBerapa) 'daftar'], mintaHukum = khusus.isEmpty && at.contains('hukum'), punya = {for (final k in ks) k.k}, nInti = ks.where((k) => !k.r).length;
    double cocok(({String k, bool r, double b, Map<String, double> dk}) k, Map<String, double> s) {
      if (s.containsKey(k.k)) return 1;
      var x = 0.0;
      k.dk.forEach((y, v) {
        if (v > x && s.containsKey(y)) x = v;
      });
      return x;
    }

    // satu kata hasil pembetulan ejaan belum cukup kuat ("tarot" bukan "tato")
    final it = _inti(pb.teks), pas = _pemilik[_inti(q)] ?? (it.contains(' ') || pb.ganti.isEmpty ? _pemilik[it] : null);
    final out = <CocokSoal>[];
    for (final e in _soal) {
      var n = 0.0, kena = 0, dalam = 0;
      final kurang = <String>[];
      for (final k in ks) {
        var x = cocok(k, e.semua);
        if (x < .55 && e.isi.contains(k.k)) {
          x = .55;
          if (!k.r) dalam++;
        }
        if (x > 0 && !k.r) kena++;
        if (x < .5 && !k.r && k.b > .3) kurang.add(k.k);
        n += x * k.b;
      }
      if (kena == 0 && !(nInti == 0 && n > 0)) continue;
      final c = n / total;
      if (c < .28) continue;
      var p = 0.0, fr = 0.0, fm = e.soal;
      for (final f in e.f) {
        var z = 0.0, tot = 0.0, r = 0.0;
        f.forEach((y, w) {
          final g = w * berat(y);
          tot += g;
          if (punya.contains(y)) {
            z += g;
          } else {
            var v = 0.0;
            for (final k in ks) {
              v = math.max(v, k.dk[y] ?? 0);
            }
            z += g * v;
          }
        });
        for (final k in ks) {
          r += cocok(k, f) * k.b;
        }
        final pf = z / (tot == 0 ? 1 : tot), rf = r / total, h = pf + rf == 0 ? 0.0 : 2 * pf * rf / (pf + rf);
        if (h > fr) {
          fr = h;
          p = pf;
          fm = f;
        }
      }
      var beda = false;
      for (final k in ks) {
        if (beda) break;
        for (final g in _kb(k.k)) {
          if (fm.containsKey(k.k) || (_bagian[k.k] ?? const []).any((x) => e.soal.containsKey(x) && x != k.k && _kb(x).contains(g))) continue;
          if (e.soal.keys.any((y) => y != k.k && _kb(y).contains(g) && !punya.contains(y))) beda = true;
        }
      }
      var sj = 0.0, st = 0.0;
      e.soal.forEach((y, w) {
        final g = w * berat(y);
        st += g;
        if (punya.contains(y)) sj += g;
      });
      final asp = khusus.isEmpty ? (mintaHukum && !e.asp.contains('hukum') && e.asp.contains('cara') ? .93 : 1.0) : khusus.any(e.asp.contains) ? 1.04 : .88;
      final sama = e.persis.contains(tulis) || e.persis.contains(rap) || identical(e, pas);
      out.add(CocokSoal(
        id: e.id, c: c, p: sama ? 1 : p, t: fr, kurang: kurang, dalam: dalam, beda: beda, sama: sama, asp: asp, utama: pokok == null || !kurang.contains(pokok), n: nInti, ragu: pb.ragu,
        s: (sama ? 1.15 : (.45 * c + .55 * fr) * asp * (beda ? .45 : 1)) * (sj > 0 ? .89 + .11 * (sj / st) : .82),
        jd: (st > 0 ? sj / st : 0) + (e.mazhab ? .16 : 0),
      ));
    }
    final satu = ks.length == 1 && at.isEmpty && !out.any((x) => x.sama), nUmum = satu ? out.where((x) => x.jd > .25).length : 0;
    if (nUmum > 1) {
      for (final x in out) {
        x.umum = true;
      }
    }
    // urutan yang nilainya sama mengikuti urutan bank, seperti di web
    final l = out.indexed.toList()
      ..sort((a, b) {
        if (satu && a.$2.jd != b.$2.jd) return b.$2.jd.compareTo(a.$2.jd);
        final x = b.$2.s + .02 * b.$2.p - a.$2.s - .02 * a.$2.p;
        return x > 0 ? 1 : x < 0 ? -1 : a.$1 - b.$1;
      });
    return [for (final x in l.take(maks)) x.$2];
  }

  static bool dekat(CocokSoal x) =>
      (x.sama || !(x.jd < .05 && (x.kurang.isNotEmpty || x.dalam > 0 || x.t < .6)) && !(x.dalam > 0 && x.t < .45)) &&
      (x.s >= .4 && x.c >= .45 && (x.p >= .5 || x.c >= .6) && !(x.kurang.length > 1 && x.c < .55) || x.p >= .98 && x.c >= .28 && x.s >= .36);

  static bool tegas(CocokSoal? x) => x != null && !x.umum && (x.sama || (!x.beda && x.kurang.isEmpty && !(x.dalam > 0 && x.jd < .05) && x.asp >= 1 && x.s >= .6 && x.c >= .72 && x.t >= .55 && x.p >= (x.dalam > 0 ? .7 : .5)));

  static bool tepat(List<CocokSoal> l) {
    final x = l.firstOrNull;
    if (x == null || x.umum || x.beda || x.kurang.isNotEmpty || x.p < .9 || x.c < .82 || x.t < .88 || x.s < .6) return false;
    if (l.length < 2) return true;
    final y = l[1];
    return x.s - y.s >= .08 || (x.s - y.s >= .02 && x.jd - y.jd >= .3);
  }

  static bool _unggulJauh(List<CocokSoal> l) {
    final x = l.firstOrNull;
    if (x == null || x.beda || x.asp < .93 || x.ragu.isNotEmpty) return false;
    final sela = x.s - l.skip(1).fold(0.0, (a, z) => math.max(a, z.s));
    return x.umum ? x.p >= .98 && x.t >= .98 && sela >= .15 : x.s >= .6 && x.p >= .44 && (x.c >= .98 ? sela >= .14 : x.c >= .7 && sela >= .3);
  }

  static final _namaOrang = RegExp(r'^(isa|musa|harun|ibrahim|ismail|ishaq|yaqub|yusuf|nuh|adam|hawa|idris|hud|sholeh|luth|ayub|daud|sulaiman|ilyas|yunus|zakariya|yahya|khidir|syafi\w*|hanafi|malik\w*|hambal\w*|umar|utsman|usman|ali|bilal|hamzah|maryam|ghazali|nawawi|bukhari|muslim)$');
  static bool kira(List<CocokSoal> l) {
    final x = l.firstOrNull;
    if (x == null) return false;
    if (!x.sama && x.kurang.isNotEmpty && (x.n < 3 || x.c < .64 || x.kurang.length > 1 || x.kurang.any(_namaOrang.hasMatch))) return false;
    if (_unggulJauh(l)) return true;
    final y = l.length > 1 ? l[1] : null;
    return !x.umum && !x.beda && x.p >= .95 && x.c >= .48 && x.t >= .6 && x.s >= .5 && x.asp >= .93 && (y == null || x.s - y.s >= (y.p < .8 ? .06 : .1));
  }
}
