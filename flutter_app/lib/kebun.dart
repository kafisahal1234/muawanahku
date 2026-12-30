// Gambar Games Islami (src/kebun.js, kuis_papan.js, arena_tangga.js): tiap tema satu tanaman yang disebut dalam Al-Qur'an.
// Satu level lulus = satu dahan tumbuh, satu bintang = satu buah di dahan itu. Semua gambar buatan sendiri.
import 'dart:math' show cos, pi;

import 'package:flutter_svg/flutter_svg.dart';

import 'kuis.dart';
import 'material.dart';
import 'tema.dart';

/// (nama tanaman, surah, ayat, keterangan ayat)
const tanamanTema = <String, (String, int, int, String)>{
  'fiqih': ('zaitun', 95, 1, 'At-Tin: 1'), 'quran': ('kurma', 19, 25, 'Maryam: 25'), 'tajwid': ('anggur', 16, 11, 'An-Nahl: 11'),
  'adab': ('delima', 55, 68, 'Ar-Rahman: 68'), 'asma': ('tin', 95, 1, 'At-Tin: 1'), 'doa': ('bidara', 56, 28, "Al-Waqi'ah: 28"),
  'rukun': ('zaitun', 24, 35, 'An-Nur: 35'), 'sholatku': ('anggur', 16, 67, 'An-Nahl: 67'), 'adabku': ('delima', 6, 99, "Al-An'am: 99"),
  'hurufku': ('tin', 95, 1, 'At-Tin: 1'), 'surahku': ('kurma', 50, 10, 'Qaf: 10'), 'hitungku': ('delima', 6, 99, "Al-An'am: 99"),
  'hewanku': ('pisang', 56, 29, "Al-Waqi'ah: 29"), 'warnaku': ('anggur', 16, 67, 'An-Nahl: 67'), 'inggris': ('kurma', 19, 25, 'Maryam: 25'),
  'tahukah': ('zaitun', 24, 35, 'An-Nur: 35'), 'pergaulan': ('pisang', 56, 29, "Al-Waqi'ah: 29"), 'harian': ('pisang', 56, 29, "Al-Waqi'ah: 29"),
  'bekal': ('bidara', 56, 28, "Al-Waqi'ah: 28"),
};

String _n(num x) => x is int ? '$x' : x.toStringAsFixed(2);
String _elips(num x, num y, num rx, num ry, String w, [String lain = '']) => '<ellipse cx="${_n(x)}" cy="${_n(y)}" rx="${_n(rx)}" ry="${_n(ry)}" fill="$w" $lain/>';
String _bulat(num x, num y, num r, String w) => '<circle cx="${_n(x)}" cy="${_n(y)}" r="${_n(r)}" fill="$w"/>';
String _isi(String d, String w) => '<path d="$d" fill="$w"/>';
String _garis(String d, String w, num t, [String lain = '']) => '<path d="$d" stroke="$w" stroke-width="$t" fill="none" stroke-linecap="round" $lain/>';

const _besar = [0.0, .66, .76, .85, .93, 1.0];
const _dahan = [(60, 60), (35, 66), (85, 66), (43, 38), (77, 38)], _buah = [(-10, 5), (9, 9), (2, -8)];
const _rupa = <String, (String, String, String, String, String, double, double)>{
  'zaitun': ('#84705A', '#6B5946', '#5C8C68', '#84B184', '#C6DEB2', 23, 20),
  'delima': ('#7D5338', '#64402A', '#23754A', '#3F9A5F', '#86CB86', 23, 22),
  'tin': ('#988571', '#7D6B59', '#2F7A45', '#549F55', '#9ACB78', 24, 21),
  'bidara': ('#7F6242', '#674E33', '#5F8A2F', '#82AE45', '#BDD977', 27, 17),
};

String _satuBuah(String n, num x, num y) => switch (n) {
      'delima' => '${_bulat(x, y, 5.6, '#D93A35')}${_isi('M${_n(x - 2.6)} ${_n(y + 4.6)}l-.8 3.4 2-1.2 1.4 1.8 1.4-1.8 2 1.2-.8-3.4z', '#B3261F')}${_bulat(x - 1.8, y - 1.9, 1.5, '#FF9C8F')}',
      'tin' => '${_isi('M$x ${y - 7}c1.6 2.6 6 4.4 6 8.4a6 5.4 0 0 1-12 0c0-4 4.4-5.8 6-8.4z', '#6D3C86')}${_garis('M${_n(x - 2.8)} ${y + 1}q.2-2.4 2-3.8', '#B98BCB', 1.5)}',
      'bidara' => '${_bulat(x, y, 4.7, '#F0B429')}${_bulat(x - 1.4, y - 1.5, 1.3, '#FFE59A')}',
      _ => '${_elips(x, y, 4.3, 5.6, '#4B2F5E')}${_elips(x - 1.3, y - 1.8, 1.1, 1.7, '#A88BB8')}',
    };

String _tumbuh(double s, num x, num y, String isi) => s <= 0 ? '' : s == 1 ? isi : '<g transform="translate($x $y) scale(${_n(s)}) translate(${-x} ${-y})">$isi</g>';
String _dahanKe(double isi, int bt, num x, num y, String daun, String Function(int) buah) => _tumbuh(isi, x, y, '$daun${[for (var k = 0; k < bt && k < 3; k++) buah(k)].join()}');

String _rindang(String n, List<double> isi, List<int> bt) {
  final (b, b2, g, m, t, rx, ry) = _rupa[n]!;
  final batang = n == 'zaitun' ? 'M52 123c5-12-3-20 1-33 2-8 2-14 3-24h8c1 10-1 16 2 25 4 13-3 20 4 32z' : n == 'tin' ? 'M50 123c5-9 4-20 4-31l1-30h9l1 30c0 11 1 22 6 31z' : 'M53 123c3-12 3-22 3-33V62h8v28c0 11 0 21 4 33z';
  final o = StringBuffer(_isi(batang, b))..write(_garis('M60 122c-1-14 1-24 0-40', b2, 2, 'opacity=".6"'));
  for (final i in const [1, 2, 3, 4]) {
    final (x, y) = _dahan[i];
    if (isi[i] > 0) o.write(_garis('M60 ${i < 3 ? 88 : 74}Q${(60 + x) / 2} ${i < 3 ? 80 : 58} $x $y', b, 5));
  }
  for (final i in const [3, 4, 1, 2, 0]) {
    final (x, y) = _dahan[i];
    final d = StringBuffer()
      ..write(_isi(
          'M${_n(x - rx)} ${y + 4}a${_n(rx * .5)} ${_n(ry * .62)} 0 0 1 ${_n(rx * .36)} ${_n(-ry * .86)}a${_n(rx * .66)} ${_n(ry * .7)} 0 0 1 ${_n(rx * 1.28)} 0a${_n(rx * .5)} ${_n(ry * .62)} 0 0 1 ${_n(rx * .36)} ${_n(ry * .86)}a${_n(rx * .5)} ${_n(ry * .56)} 0 0 1 ${_n(-rx * .6)} ${_n(ry * .5)}a${_n(rx * .6)} ${_n(ry * .5)} 0 0 1 ${_n(-rx * .8)} 0a${_n(rx * .5)} ${_n(ry * .56)} 0 0 1 ${_n(-rx * .6)} ${_n(-ry * .5)}z',
          g))
      ..write(_elips(x - 2.5, y - 3.5, rx * .76, ry * .72, m));
    for (final (p, q) in n == 'tin' ? const [(-9, -9), (4, -12), (12, -2)] : const [(-10, -8), (-2, -13), (8, -9), (-14, 0), (13, 0)]) {
      d.write(n == 'tin' ? _isi('M${x + p} ${y + q + 4}q-5-1-5-5 3 0 4 1-1-4 1-6 2 2 1 6 1-1 4-1 0 4-5 5z', t) : _elips(x + p, y + q, 3.4, 1.7, t, 'transform="rotate(${p * 4} ${x + p} ${y + q})"'));
    }
    o.write(_dahanKe(isi[i], bt[i], x, y, '$d', (k) => _satuBuah(n, x + _buah[k].$1, y + _buah[k].$2)));
  }
  return '$o';
}

const _pelepah = [[(24, 36, 34, 18), (96, 36, 86, 18)], [(12, 62, 22, 28), (108, 62, 98, 28)], [(34, 16, 46, 18), (86, 16, 74, 18)], [(22, 82, 26, 46), (98, 82, 94, 46)], [(52, 6, 56, 22), (70, 7, 65, 22)]];
const _tandan = [(60, 60), (48, 58), (72, 58), (53, 66), (67, 66)];
String _kurma(List<double> isi, List<int> bt) {
  final o = StringBuffer(_isi('M52 123c4-22 5-46 5-77h7c0 31 1 55 6 77z', '#A57C4F'));
  for (final (i, y) in const [54, 65, 76, 87, 98, 109].indexed) {
    o.write(_garis('M${_n(57 - i * .7)} ${y}q4 4 ${_n(7 + i * 1.5)} 0', '#7E5B36', 2));
  }
  for (final i in const [4, 2, 0, 1, 3]) {
    final d = StringBuffer();
    for (final (ex, ey, cx, cy) in _pelepah[i]) {
      d
        ..write(_isi('M60 46Q$cx ${cy - 7} $ex ${ey}Q${_n(cx + (60 - cx) * .24)} ${cy + 13} 60 46z', i.isOdd ? '#2B8352' : '#3E9E60'))
        ..write(_garis('M60 46Q${_n(cx + (60 - cx) * .1)} ${cy + 1} $ex $ey', '#9AD49B', 1.4));
    }
    o.write(_tumbuh(isi[i], 60, 46, '$d'));
  }
  o.write(_bulat(60, 46, 6, '#7E5B36'));
  for (final (i, (x, y)) in _tandan.indexed) {
    o.write(_dahanKe(isi[i], bt[i], x, y, bt[i] > 0 ? _garis('M60 46Q$x 50 $x ${y + 2}', '#E0A33A', 1.8) : '', (k) {
      final a = x + const [-3.4, 3.4, 0.0][k], b = y + const [2, 3, 8][k];
      return '${_elips(a, b, 3.1, 4.3, const ['#B4521B', '#C9691F', '#9C4315'][k])}${_elips(a - .9, b - 1.3, .8, 1.3, '#F5B777')}';
    }));
  }
  return '$o';
}

String _anggur(List<double> isi, List<int> bt) {
  final o = StringBuffer()
    ..write(_garis('M14 123V44M106 123V44', '#9A6F45', 6))
    ..write(_garis('M6 44H114', '#B0824F', 6))
    ..write(_garis('M17 58 30 46M103 58 90 46', '#9A6F45', 4))
    ..write(_garis('M27 123c-6-14 7-24 0-38s5-22 2-42', '#6B4A2E', 4.5))
    ..write(_isi('M25 96q9-1 10-9-9-1-10 9zM28 72q-9-2-9-10 9 1 9 10z', '#5FA04E'));
  for (final (i, (x, y)) in const [(22, 40), (41, 35), (60, 40), (79, 35), (98, 40)].indexed) {
    final daun = '${_isi('M${x - 14} ${y + 2}q-1-11 7-12 1-8 8-7 8-1 8 7 8 1 6 12 1 8-7 8-3 5-8 3-6 2-8-3-6 0-6-8z', '#3D8A47')}${_isi('M${x - 8} ${y - 1}q1-9 8-10 7 1 8 10-3 7-8 7-6 0-8-7z', '#62AC57')}${_garis('M$x ${y + 5}V${y - 7}M$x ${y}l-5-4M$x ${y}l5-4', '#B4DC8C', 1.4)}';
    o.write(_dahanKe(isi[i], bt[i], x, y, daun, (k) => [
          for (final (a, b) in const [[(-6, 21), (0, 20), (6, 21)], [(-3, 27), (3, 27), (0, 33)], [(-9, 27), (9, 27), (0, 26)]][k]) '${_bulat(x + a, y + b, 3.9, const ['#7A3E96', '#8D4DAA', '#6A3386'][k])}${_bulat(x + a - 1.2, y + b - 1.3, 1, '#D2A8E0')}'
        ].join()));
  }
  return '$o';
}

String _pisang(List<double> isi, List<int> bt) {
  final o = StringBuffer(_isi('M50 123c3-20 4-50 5-76h11c1 26 1 56 5 76z', '#9DBB62'))..write(_garis('M57 122c1-24 2-48 3-74M65 122c0-22-1-46-2-70', '#7C9A48', 2));
  for (final i in const [3, 4, 0, 1, 2]) {
    final (x, y) = const [(60, 8), (22, 24), (98, 24), (12, 54), (108, 54)][i];
    final kx = x < 60 ? 24 : 96;
    o.write(_tumbuh(isi[i], 60, 46,
        '${_isi(i > 0 ? 'M60 48Q$kx ${y - 14} $x ${y + 4}Q$kx ${y + 22} 60 48z' : 'M60 48Q41 26 60 ${y}Q79 26 60 48z', i.isOdd ? '#3A9A50' : '#57B25C')}${_garis(i > 0 ? 'M60 48Q$kx ${y + 2} $x ${y + 4}' : 'M60 48V${y + 3}', '#BFE39A', 1.6)}'));
  }
  o.write(_bulat(60, 48, 6, '#7C9A48'));
  for (final (i, (x, y)) in const [(60, 62), (50, 60), (70, 60), (54, 71), (66, 71)].indexed) {
    o.write(_dahanKe(isi[i], bt[i], x, y, '', (k) {
      final a = x + const [-4, 4, 0][k], b = y + const [0, 0, 4][k];
      return '<path d="M${a - 1.5} ${b - 5}q-4 6 1 11 3 1 4-1-3-5 0-10z" fill="${const ['#F3C435', '#E9B21C', '#F8D65A'][k]}" stroke="#B98A12" stroke-width=".7"/>';
    }));
  }
  return '$o';
}

/// Gambar pohon satu tema. [bt] = bintang tiap level; [isi] = dahan yang sedang tumbuh saat bermain (nomor level mulai 0, 0–1).
String svgPohon(String tema, List<int> bt, [(int, double)? isi]) {
  final n = tanamanTema[tema]?.$1 ?? 'bidara', d = [for (var i = 0; i < 5; i++) bt[i] > 0 ? 1.0 : 0.0];
  if (isi != null && isi.$2 > d[isi.$1]) d[isi.$1] = isi.$2;
  final jml = d.where((x) => x > 0).length, anggur = n == 'anggur' && jml > 0, s = n == 'anggur' ? .86 + .14 * _besar[jml] : _besar[jml];
  final pohon = switch (n) { 'kurma' => _kurma(d, bt), 'pisang' => _pisang(d, bt), 'anggur' => _anggur(d, bt), _ => _rindang(n, d, bt) };
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130">${_elips(60, 124, anggur ? 56 : 14 + 22 * _besar[jml], 4.5, '#123B2A', 'opacity=".2"')}${_isi('M${anggur ? 12 : 42} 125q4-8 18-8t18 8z', '#8A6242')}'
      '${jml > 0 ? '<g transform="translate(60 123) scale(${_n(s)}) translate(-60 -123)">$pohon</g>' : '${_garis('M60 120V101', '#5F9A4B', 3.6)}${_isi('M60 104C48 104 43 97 43 89c10 0 17 5 17 15z', '#5FAE58')}${_isi('M60 101c0-11 7-16 17-16 0 9-6 16-17 16z', '#86C96B')}'}</svg>';
}

/// Pohon satu tema. Saat dahannya bertambah, gambarnya membesar sebentar.
class Pohon extends StatelessWidget {
  const Pohon(this.tema, {super.key, required this.bt, this.isi, this.lebar = 88, this.bayangan = false});
  final String tema;
  final List<int> bt;
  final (int, double)? isi;
  final double lebar;
  final bool bayangan; // pohon jadinya terlihat samar di belakang

  @override
  Widget build(BuildContext context) {
    final svg = svgPohon(tema, bt, isi);
    Widget gambar(String s) => SvgPicture.string(s, width: lebar, height: lebar * 13 / 12, excludeFromSemantics: true);
    return SizedBox(
      width: lebar,
      height: lebar * 13 / 12,
      child: Stack(children: [
        if (bayangan && bt.any((b) => b == 0)) Opacity(opacity: .22, child: gambar(svgPohon(tema, const [3, 3, 3, 3, 3]))),
        AnimatedSwitcher(
          duration: gerak(context, 700),
          switchInCurve: Curves.elasticOut,
          switchOutCurve: const Interval(.7, 1),
          transitionBuilder: (w, a) => ScaleTransition(scale: Tween(begin: .86, end: 1.0).animate(a), alignment: Alignment.bottomCenter, child: FadeTransition(opacity: CurvedAnimation(parent: a, curve: const Interval(0, .25)), child: w)),
          child: KeyedSubtree(key: ValueKey(svg.hashCode), child: gambar(svg)),
        ),
      ]),
    );
  }
}

/// Pohon yang bisa digoyang dengan sentuhan.
class PohonGoyang extends StatefulWidget {
  const PohonGoyang(this.tema, {super.key, required this.bt, this.lebar = 148, this.saatGoyang});
  final String tema;
  final List<int> bt;
  final double lebar;
  final VoidCallback? saatGoyang;

  @override
  State<PohonGoyang> createState() => _PohonGoyangState();
}

class _PohonGoyangState extends State<PohonGoyang> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 700));

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: 'Goyangkan pohon ${tanamanTema[widget.tema]?.$1 ?? ''}',
        child: GestureDetector(
          onTap: () {
            widget.saatGoyang?.call();
            if (!MediaQuery.disableAnimationsOf(context)) a.forward(from: 0);
          },
          child: AnimatedBuilder(
            animation: a,
            builder: (_, w) => Transform.rotate(alignment: Alignment.bottomCenter, angle: a.isAnimating ? .1 * (1 - a.value) * (((a.value * 6).floor().isEven) ? 1 : -1) * (1 - ((a.value * 6) % 1 - .5).abs() * 2) : 0, child: w),
            child: Pohon(widget.tema, bt: widget.bt, lebar: widget.lebar),
          ),
        ),
      );
}

// ---------- langit dan bukit di kepala Games Islami ----------
enum WaktuLangit { pagi, siang, sore, malam }

WaktuLangit waktuLangit(DateTime t) => t.hour < 5 || t.hour >= 19 ? WaktuLangit.malam : t.hour < 8 ? WaktuLangit.pagi : t.hour < 16 ? WaktuLangit.siang : WaktuLangit.sore;
const _langit = {
  WaktuLangit.pagi: (Color(0xFFFFD9A0), Color(0xFFFFF0CF), Color(0xFF4A2E05)),
  WaktuLangit.siang: (Color(0xFF9ADBF5), Color(0xFFDDF5EC), Color(0xFF0B3A46)),
  WaktuLangit.sore: (Color(0xFFF7A766), Color(0xFFFFE0B0), Color(0xFF4A2204)),
  WaktuLangit.malam: (Color(0xFF12284A), Color(0xFF2B4A6B), Color(0xFFF2F7FF)),
};
Color teksLangit(WaktuLangit w) => _langit[w]!.$3;

class Langit extends StatelessWidget {
  const Langit({super.key, required this.waktu, required this.child, this.tamu = false});
  final WaktuLangit waktu;
  final Widget child;

  /// lebah (dan kupu-kupu di waktu siang) yang terbang melintas
  final bool tamu;

  @override
  Widget build(BuildContext context) {
    final (a, b, _) = _langit[waktu]!;
    final tanah = Warna.latar;
    return Stack(children: [
      Positioned.fill(child: JamLangit(lukis: (t) => _LukisLangit(waktu, a, b, tanah, t, tamu && !MediaQuery.disableAnimationsOf(context)))),
      child,
    ]);
  }
}

/// Satu jam untuk semua gerak pemandangan: awan, bintang, dan lebah digambar oleh satu pelukis di lapisannya sendiri,
/// jadi tombol dan tulisan di atasnya tidak ikut digambar ulang. Berhenti bila animasi HP dimatikan atau layarnya tertutup.
class JamLangit extends StatefulWidget {
  const JamLangit({super.key, required this.lukis});
  final CustomPainter Function(Animation<double> detik) lukis;

  @override
  State<JamLangit> createState() => _JamLangitState();
}

class _JamLangitState extends State<JamLangit> with SingleTickerProviderStateMixin {
  // dalam detik; satu jam sekali berputar, jauh lebih lama dari orang membuka layar ini
  late final a = AnimationController(vsync: this, upperBound: 3600, duration: const Duration(hours: 1));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    MediaQuery.disableAnimationsOf(context) ? a.stop() : a.repeat();
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ExcludeSemantics(child: IgnorePointer(child: RepaintBoundary(child: CustomPaint(size: Size.infinite, painter: widget.lukis(a)))));
}

/// Geseran bolak-balik yang halus: 0 sampai [jauh], sekali jalan [detik] detik.
double ayun(double t, double detik, double jauh) => (1 - cos(t / detik * pi)) / 2 * jauh;

/// Titik di sepanjang jalan terbang: [jalan] berisi (waktu 0..1, x sebagai bagian lebar, y dalam piksel).
(double, double) _diJalan(List<(double, double, double)> jalan, double p) {
  for (var i = 1; i < jalan.length; i++) {
    final (w0, x0, y0) = jalan[i - 1];
    final (w1, x1, y1) = jalan[i];
    if (p <= w1) {
      final k = Curves.easeInOut.transform(((p - w0) / (w1 - w0)).clamp(0, 1));
      return (x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
    }
  }
  return (jalan.last.$2, jalan.last.$3);
}

const _jalanLebah = [(0.0, .06, 0.0), (.12, .2, -26.0), (.25, .33, 10.0), (.38, .35, 16.0), (.5, .58, -30.0), (.64, .78, 4.0), (.76, .78, 12.0), (.88, .42, -38.0), (1.0, .06, 0.0)];
const _jalanKupu = [(0.0, .84, 0.0), (.2, .64, -34.0), (.42, .4, 20.0), (.6, .12, -18.0), (.8, .5, -46.0), (1.0, .84, 0.0)];

/// Lebah kecil, menghadap ke kanan; [t] detik untuk kepak sayap.
void lukisLebah(Canvas c, Offset o, double t, {bool kiri = false}) {
  c
    ..save()
    ..translate(o.dx, o.dy + ayun(t, 1.3, 7) - 3.5)
    ..scale(kiri ? -.8 : .8, .8);
  final kepak = .55 + .45 * cos(t / .13 * pi).abs(), sayap = Paint()..color = const Color(0xE6E8F5FF), tepi = Paint()
    ..color = const Color(0xFF9CC4DC)
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.2;
  for (final (x, r) in const [(-3.0, -.35), (4.0, .4)]) {
    c
      ..save()
      ..translate(x, -5)
      ..rotate(r)
      ..scale(1, kepak);
    final p = Rect.fromCenter(center: const Offset(0, -7), width: 9, height: 15);
    c
      ..drawOval(p, sayap)
      ..drawOval(p, tepi)
      ..restore();
  }
  final badan = Path()..addOval(Rect.fromCenter(center: Offset.zero, width: 26, height: 17.2)), gelap = Paint()..color = const Color(0xFF4A3110);
  c
    ..drawPath(badan, Paint()..color = const Color(0xFFF6B92C))
    ..save()
    ..clipPath(badan)
    ..drawRect(const Rect.fromLTWH(-6.5, -9, 4.6, 18), gelap)
    ..drawRect(const Rect.fromLTWH(3, -9, 4.4, 18), gelap)
    ..restore()
    ..drawPath(Path()..addPolygon(const [Offset(-12.6, -2), Offset(-16.5, 0), Offset(-12.6, 2)], true), gelap);
  final garis = Paint()
    ..color = const Color(0xFF4A3110)
    ..style = PaintingStyle.stroke
    ..strokeCap = StrokeCap.round
    ..strokeWidth = 1.7;
  c
    ..drawPath(
        Path()
          ..moveTo(12, -5)
          ..quadraticBezierTo(13, -11, 17, -11)
          ..moveTo(12.6, -3)
          ..quadraticBezierTo(15.6, -7, 18.6, -6),
        garis)
    ..restore();
}

void _lukisKupu(Canvas c, Offset o, double t, Color w) {
  c
    ..save()
    ..translate(o.dx, o.dy);
  final kepak = .35 + .65 * cos(t / .34 * pi).abs(), sayap = Paint()..color = w;
  for (final s in const [-1.0, 1.0]) {
    c
      ..save()
      ..scale(s * kepak, 1)
      ..drawOval(const Rect.fromLTWH(.5, -8.5, 10, 9), sayap)
      ..drawOval(const Rect.fromLTWH(.5, -1, 7, 8), sayap)
      ..restore();
  }
  c
    ..drawLine(
        const Offset(0, -5),
        const Offset(0, 6),
        Paint()
          ..color = const Color(0xFF3A2A1C)
          ..strokeCap = StrokeCap.round
          ..strokeWidth = 1.8)
    ..restore();
}

class _LukisLangit extends CustomPainter {
  _LukisLangit(this.w, this.a, this.b, this.tanah, this.t, this.tamu) : super(repaint: t);
  final WaktuLangit w;
  final Color a, b, tanah;
  final Animation<double> t;
  final bool tamu;

  @override
  void paint(Canvas c, Size z) {
    final d = t.value;
    c
      ..clipRect(Offset.zero & z)
      ..drawRect(Offset.zero & z, Paint()..shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [a, b]).createShader(Offset.zero & z));
    final malam = w == WaktuLangit.malam;
    if (malam) {
      final p = Paint();
      for (var i = 0; i < 22; i++) {
        p.color = Colors.white.withValues(alpha: .8 - (i.isEven ? ayun(d + i * .37, 1.4, .5) : 0));
        c.drawCircle(Offset((i * 73 + 21) % z.width, (i * 41 + 13) % (z.height * .7)), i % 4 == 0 ? 1.6 : 1, p);
      }
    }
    final awan = Paint()..color = malam ? const Color(0x1FFFFFFF) : const Color(0xB3FFFFFF);
    for (final (x, y, s) in [(z.width * .72 + ayun(d, 26, 26), z.height * .3, 1.0), (z.width * .12 + ayun(d, 34, 22), z.height * .62, .7)]) {
      c
        ..drawCircle(Offset(x, y), 13 * s, awan)
        ..drawCircle(Offset(x + 17 * s, y - 6 * s), 17 * s, awan)
        ..drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(x - 13 * s, y, 56 * s, 13 * s), Radius.circular(8 * s)), awan)
        ..drawCircle(Offset(x + 36 * s, y + 1), 12 * s, awan);
    }
    final h = z.height, l = z.width;
    c.drawPath(
        Path()
          ..moveTo(0, h - 16)
          ..cubicTo(l * .18, h - 40, l * .33, h - 36, l * .5, h - 22)
          ..cubicTo(l * .68, h - 8, l * .84, h - 4, l, h - 28)
          ..lineTo(l, h + 1)
          ..lineTo(0, h + 1)
          ..close(),
        Paint()..color = tanah);
    if (!tamu) return;
    // lewat di atas bukit, di bawah nama dan tombol, supaya tidak menutupi tulisan
    final p = (d / 17) % 1;
    final (x, y) = _diJalan(_jalanLebah, p);
    final (x2, _) = _diJalan(_jalanLebah, (p + .01) % 1);
    lukisLebah(c, Offset(l * x + 10, h - 40 + y * .45), d, kiri: x2 < x);
    if (malam) return;
    final (kx, ky) = _diJalan(_jalanKupu, (d / 21) % 1);
    final (kx2, ky2) = _diJalan(_jalanKupu, (d / 28 + .46) % 1);
    _lukisKupu(c, Offset(l * kx + 8, h - 30 + ky * .4), d, const Color(0xFFE5679A));
    _lukisKupu(c, Offset(l * kx2 + 8, h * .34 + ky2 * .5), d + .1, const Color(0xFF7C6BE0));
  }

  @override
  bool shouldRepaint(_LukisLangit o) => o.w != w || o.tanah != tanah || o.tamu != tamu;
}

// ---------- lencana pangkat ----------
String _hex(int w) => '#${(w & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';

class Emblem extends StatelessWidget {
  const Emblem(this.g, {super.key, this.s = 46, this.redup = false, this.no, this.kelas});
  final Pangkat? g;
  final int? no;
  final String? kelas;
  final double s;
  final bool redup;

  @override
  Widget build(BuildContext context) {
    final k = kelas ?? g!.kelas, no = this.no ?? g!.no;
    final (_, a, c) = kelasPangkat[k]!;
    return Opacity(
      opacity: redup ? .4 : 1,
      child: SizedBox(
        width: s,
        height: s * 1.1,
        child: Stack(alignment: Alignment.center, children: [
          SvgPicture.string(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 44"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${_hex(c)}"/><stop offset="1" stop-color="${_hex(a)}"/></linearGradient></defs><path d="M20 2l17 10v20L20 42 3 32V12z" fill="url(#g)" stroke="${_hex(a)}" stroke-width="1.6"/><path d="M20 7l12.5 7.3v14.4L20 36 7.5 28.7V14.3z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>${k == 'berlian' || k == 'emas' ? '<path d="M12 9l2 3 2-3M24 9l2 3 2-3" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>' : ''}</svg>',
            width: s, height: s * 1.1, excludeFromSemantics: true),
          Text('$no', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: s * .34, fontWeight: FontWeight.w800, color: Colors.white, shadows: [Shadow(color: Color(a), blurRadius: 2)])),
        ]),
      ),
    );
  }
}

/// Guci madu tugas harian. [isi] 0–1.
class Guci extends StatelessWidget {
  const Guci(this.isi, {super.key, this.s = 88});
  final double isi, s;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: isi),
        duration: gerak(context, 900),
        curve: Curves.easeOutCubic,
        builder: (_, v, __) => CustomPaint(size: Size(s, s * 1.06), painter: _LukisGuci(v)),
      );
}

class _LukisGuci extends CustomPainter {
  const _LukisGuci(this.isi);
  final double isi;

  @override
  void paint(Canvas c, Size z) {
    c.scale(z.width / 100);
    final badan = Path()
      ..moveTo(22, 34)
      ..quadraticBezierTo(8, 48, 10, 68)
      ..relativeQuadraticBezierTo(2, 20, 20, 32)
      ..lineTo(70, 100)
      ..relativeQuadraticBezierTo(18, -12, 20, -32)
      ..quadraticBezierTo(92, 48, 78, 34)
      ..close();
    c.drawPath(badan, Paint()..color = const Color(0xFFEAF4F2));
    c.save();
    c.clipPath(badan);
    final y = 38 + (1 - isi) * 66;
    c.drawRect(Rect.fromLTRB(0, y, 100, 112), Paint()..color = const Color(0xFFF2A81D));
    c.drawRect(Rect.fromLTRB(0, y, 100, y + 6), Paint()..color = const Color(0xFFFFD05E));
    c.restore();
    c
      ..drawPath(badan, Paint()..style = PaintingStyle.stroke..strokeWidth = 4..color = const Color(0xFF8A5E2C))
      ..drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(18, 18, 64, 17), const Radius.circular(7)), Paint()..color = const Color(0xFFA9682C))
      ..drawLine(const Offset(21, 52), const Offset(20, 74), Paint()..strokeWidth = 5..strokeCap = StrokeCap.round..color = const Color(0xCCFFFFFF));
  }

  @override
  bool shouldRepaint(_LukisGuci o) => o.isi != isi;
}

/// Kelopak berguguran sekali di seluruh layar (hasil 3 bintang).
class Kelopak extends StatefulWidget {
  const Kelopak({super.key});

  @override
  State<Kelopak> createState() => _KelopakState();
}

class _KelopakState extends State<Kelopak> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 4200));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (a.value == 0 && !MediaQuery.disableAnimationsOf(context)) a.forward();
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => IgnorePointer(child: CustomPaint(size: Size.infinite, painter: _LukisKelopak(a)));
}

class _LukisKelopak extends CustomPainter {
  _LukisKelopak(this.a) : super(repaint: a);
  final Animation<double> a;
  static const _w = [Color(0xFFF7A1B5), Color(0xFFFFD45E), Color(0xFFFFFFFF), Color(0xFF9FE0A8), Color(0xFFF2B8E0)];

  @override
  void paint(Canvas c, Size z) {
    if (a.value == 0 || a.value == 1) return;
    for (var i = 0; i < 26; i++) {
      final t = ((a.value * 4.2 - ((i * 53) % 90) / 100) / (2.4 + ((i * 29) % 14) / 10));
      if (t <= 0 || t >= 1) continue;
      c
        ..save()
        ..translate(((i * 37 + 5) % 100) / 100 * z.width + (((i * 41) % 120) - 60) * t, z.height * (t * 1.1 - .05))
        ..rotate(i + t * 7)
        ..drawOval(const Rect.fromLTWH(-5, -8, 10, 16), Paint()..color = _w[i % 5].withValues(alpha: t > .8 ? (1 - t) * 5 : 1))
        ..restore();
    }
  }

  @override
  bool shouldRepaint(_LukisKelopak o) => false;
}

/// Gambar mode: balok susun (balita), kubus huruf (anak), ransel (remaja), lentera (dewasa).
String svgMode(String g) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${switch (g) {
      'balita' => '<rect x="45" y="14" width="6" height="66" rx="3" fill="#C98A45"/><rect x="10" y="70" width="76" height="17" rx="8.5" fill="#2F8FCB"/><rect x="18" y="53" width="60" height="17" rx="8.5" fill="#3FA35B"/><rect x="26" y="36" width="44" height="17" rx="8.5" fill="#F3BE52"/><circle cx="48" cy="22" r="14" fill="#E4572E"/>',
      'anak' => '<g transform="rotate(-5 28 66)"><rect x="8" y="48" width="38" height="38" rx="8" fill="#F3BE52"/><rect x="13" y="53" width="28" height="28" rx="5" fill="#FFF3D6"/></g><g transform="rotate(4 70 66)"><rect x="50" y="48" width="38" height="38" rx="8" fill="#E4572E"/><rect x="55" y="53" width="28" height="28" rx="5" fill="#FFE7DE"/></g><g transform="rotate(3 48 28)"><rect x="29" y="9" width="38" height="38" rx="8" fill="#55B05B"/><rect x="34" y="14" width="28" height="28" rx="5" fill="#E8F7E4"/></g><path d="M48 20v16" stroke="#2C7A3A" stroke-width="4" stroke-linecap="round"/><path d="M18 64q9 8 18 0" stroke="#9A6A0B" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="27" cy="74" r="2.4" fill="#9A6A0B"/><path d="M60 66q9 8 18 0" stroke="#B0361A" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="66" cy="61" r="2.2" fill="#B0361A"/><circle cx="72" cy="61" r="2.2" fill="#B0361A"/>',
      'remaja' => '<path d="M33 22q0-14 15-14t15 14" fill="none" stroke="#3E3277" stroke-width="6" stroke-linecap="round"/><rect x="8" y="46" width="14" height="32" rx="6" fill="#4A3D8F"/><rect x="74" y="46" width="14" height="32" rx="6" fill="#4A3D8F"/><path d="M18 42q0-24 30-24t30 24v38q0 8-8 8H26q-8 0-8-8z" fill="#7A69C9"/><path d="M26 57h44v22q0 5-5 5H31q-5 0-5-5z" fill="#EDE9FB"/><path d="M26 63h44" stroke="#7A69C9" stroke-width="3"/><rect x="43" y="59" width="10" height="10" rx="3" fill="#F3BE52"/><path d="M36 38h24" stroke="#EDE9FB" stroke-width="5" stroke-linecap="round"/>',
      _ => '<path d="M48 4v10" stroke="#5E3812" stroke-width="4" stroke-linecap="round"/><circle cx="48" cy="8" r="6" fill="none" stroke="#5E3812" stroke-width="4"/><path d="M28 30q4-14 20-16 16 2 20 16z" fill="#B97A3E"/><path d="M26 30h44l4 42H22z" fill="#FFE9B0"/><path d="M48 38q12 14 6 24-2 5-6 5t-6-5q-6-10 6-24z" fill="#F29F1F"/><path d="M48 49q5 7 3 12-1 3-3 3t-3-3q-2-5 3-12z" fill="#FFF3C4"/><path d="M26 30h44l4 42H22zM40 30l-3 42M56 30l3 42" fill="none" stroke="#5E3812" stroke-width="3.5" stroke-linejoin="round"/><path d="M18 72h60l4 14H14z" fill="#5E3812"/>',
    }}</svg>';
