// Alat pencarian bersama: menyamakan ejaan, mencari kata utuh, dan membetulkan salah ketik (aturan src/paham.js dan src/tajwid_cari.js).
import 'dart:math' as math;

final _huruf = RegExp('[a-z]'), _hidup = RegExp('[aiueo]');
final _imbuhan = RegExp(r'^(mem|men|meng|meny|me|ber|be|di|ke|pem|pen|peng|peny|per|pe|ter|se|al|ar|as|at|an|ad|az|asy|ath|adh)+$');

/// Letak kata [x] di teks [s]: di awal kata atau setelah imbuhan; kata pendek harus berdiri sendiri. -1 bila tidak ada.
int letakKata(String s, String x) {
  if (x.isEmpty) return -1;
  for (var i = s.indexOf(x); i >= 0; i = s.indexOf(x, i + 1)) {
    var a = i;
    while (a > 0 && _huruf.hasMatch(s[a - 1])) {
      a--;
    }
    final sesudah = i + x.length < s.length ? s[i + x.length] : ' ';
    if (x.length > 3 ? a == i || _imbuhan.hasMatch(s.substring(a, i)) : a == i && !_huruf.hasMatch(sesudah)) return i;
  }
  return -1;
}

bool memuat(String s, String x) => letakKata(s, x) >= 0;

const _mirip = {'bp', 'dt', 'gk', 'sz', 'zj', 'sc', 'fv', 'fp', 'mn', 'lr', 'qk', 'yi', 'wu', 'hk', 'gh'};
const _papan = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
bool _dekat(String a, String b) {
  for (var i = 0; i < 3; i++) {
    final x = _papan[i].indexOf(a), y = _papan[i].indexOf(b);
    if (x >= 0 && y >= 0) return (x - y).abs() == 1;
    if (x < 0) continue;
    for (final j in [i - 1, i + 1]) {
      if (j < 0 || j > 2) continue;
      final z = _papan[j].indexOf(b);
      if (z >= 0 && (z - x).abs() <= 1) return true;
    }
    return false;
  }
  return false;
}

double _ganti(String a, String b) => a == b
    ? 0
    : _hidup.hasMatch(a) && _hidup.hasMatch(b)
        ? .6
        : _mirip.contains('$a$b') || _mirip.contains('$b$a')
            ? .6
            : _dekat(a, b)
                ? .75
                : 1;

/// Jarak ketikan [s] ke kata [k]: huruf hidup yang hilang dan huruf dobel murah, huruf mati yang berbeda mahal.
double jarakKata(String s, String k, double maks) {
  final n = s.length, m = k.length;
  double tambah(int j) => _hidup.hasMatch(k[j]) ? .45 : k[j] == 'h' ? .35 : .9;
  List<double>? p2;
  var p1 = [0.0];
  for (var j = 1; j <= m; j++) {
    p1.add(p1[j - 1] + tambah(j - 1));
  }
  for (var i = 1; i <= n; i++) {
    final c = s[i - 1], lalu = i > 1 ? s[i - 2] : '';
    final p = [p1[0] + (c == lalu ? .2 : .9)];
    var kecil = p[0];
    for (var j = 1; j <= m; j++) {
      final d = k[j - 1], sebelum = j > 1 ? k[j - 2] : '';
      var v = p1[j - 1] + _ganti(c, d);
      v = math.min(v, math.min(p1[j] + (c == lalu ? .2 : c == 'h' ? .35 : .9), p[j - 1] + (_hidup.hasMatch(d) ? .45 : d == 'h' ? .35 : d == sebelum ? .2 : .9)));
      if (p2 != null && j > 1 && c == sebelum && lalu == d) v = math.min(v, p2[j - 2] + .6);
      p.add(v);
      if (v < kecil) kecil = v;
    }
    if (kecil > maks) return 9;
    p2 = p1;
    p1 = p;
  }
  return p1[m];
}

const _asal = {
  'a': 'āáàâäãåăạ', 'i': 'īíìîïịĭ', 'u': 'ūúùûüụŭ', 'e': 'ēéèêëĕ', 'o': 'ōóòôöõŏ', 'h': 'ḥḫĥ', 's': 'ṣśšṡşŝ', 'd': 'ḍḏď', 't': 'ṭṯťţ', 'z': 'ẓżžźẕ', 'g': 'ġǧğĝ', 'k': 'ḳķ', 'n': 'ñṇńň', 'r': 'ṛřŕ', 'j': 'ǰĵ', 'c': 'çćč', 'y': 'ýÿ', 'l': 'ḷľ',
};
final _peta = {for (final e in _asal.entries) for (final c in e.value.split('')) c: e.key};

/// Huruf kecil tanpa tanda transliterasi: "Fātiḥah" menjadi "fatihah". Panjang teks tetap sama.
String hurufDasar(String t) {
  final b = StringBuffer();
  for (final c in t.toLowerCase().split('')) {
    b.write(_peta[c] ?? c);
  }
  return b.toString();
}

String gantiPola(String t, List<(RegExp, String Function(Match))> pola) {
  var x = t;
  for (final (r, f) in pola) {
    x = x.replaceAllMapped(r, f);
  }
  return x;
}

final _pola = <(RegExp, String Function(Match))>[
  (RegExp('[\u0300-\u036f\'\u2019\u2018`\u02bc\u02bf\u02be"\u201c\u201d]'), (_) => ''),
  (RegExp('sh[ao]l(a|aw)'), (m) => 'sol${m[1]}'),
  (RegExp('shal|salat'), (m) => m[0] == 'salat' ? 'solat' : 'sol'),
  (RegExp(r'\bhutang'), (_) => 'utang'),
  (RegExp('dz'), (_) => 'z'),
  (RegExp('sy'), (_) => 's'),
  (RegExp('sh'), (_) => 's'),
  (RegExp('ts'), (_) => 's'),
  (RegExp('th'), (_) => 't'),
  (RegExp('dh'), (_) => 'd'),
  (RegExp('q'), (_) => 'k'),
  (RegExp('aa'), (_) => 'a'),
  (RegExp('[^a-z0-9]+'), (_) => ' '),
];

/// Ejaan disamakan: sholat/shalat/salat menjadi solat, do'a menjadi doa, dzikir menjadi zikir.
String lipatEjaan(String t) => gantiPola(hurufDasar(t), _pola).trim();
