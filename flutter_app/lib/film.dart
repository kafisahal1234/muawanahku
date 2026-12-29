// Film pendek Games Islami: naskah dan lukisan bergeraknya (src/film_isi.js, sirah.js, dan lukisan di src/gi_film.js).
// Lukisan disusun uji/isi_film.mjs menjadi bentuk sederhana; di sini dilukis dan digerakkan seperti animasi web.
import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart' show PictureInfo;

import 'adegan.dart';
import 'berkas.dart';
import 'gi_tulis.dart' show gambarAdegan;
import 'kuis.dart';
import 'lukisan.dart';

/// Satu adegan: gambarnya (nama lukisan, nama tempat, atau adegan bertokoh), kalimat, dan yang mengucapkannya.
typedef AdeganFilm = ({Object g, String t, String siapa});

/// Satu soal: jenis pilih, gambar, bs, atau urut. Untuk pilih dan gambar, jawaban benarnya yang pertama; untuk urut, susunannya yang benar.
typedef SoalFilm = ({String t, String jns, List<String> l, String betul});

class Film {
  Film(Map m)
      : id = '${m['id']}',
        n = '${m['n']}',
        mode = '${m['m']}'.split(' ').toSet(),
        s = '${m['s']}',
        w = int.parse('FF${'${m['w']}'.substring(1)}', radix: 16),
        sb = '${m['sb'] ?? ''}',
        bk = (m['bk'] as List?)?.cast<Object?>(),
        ad = [for (final x in (m['ad'] as List).cast<List>()) (g: x[0] as Object, t: '${x[1]}', siapa: x.length > 2 ? '${x[2]}' : '')],
        soal = [
          for (final x in (m['tn'] as List).cast<List>())
            if (x[1] is bool)
              (t: '${x[0]}', jns: 'bs', l: const ['Benar', 'Salah'], betul: x[1] == true ? 'Benar' : 'Salah')
            else if (x[1] is Map)
              (t: '${x[0]}', jns: 'urut', l: List<String>.from((x[1] as Map)['u'] as List), betul: '')
            else
              (t: '${x[0]}', jns: '${(x[1] as List).first}'.startsWith('#') ? 'gambar' : 'pilih', l: List<String>.from(x[1] as List), betul: '${(x[1] as List).first}'),
        ];
  final String id, n, s, sb;
  final int w;
  final Set<String> mode;
  final List<Object?>? bk;
  final List<AdeganFilm> ad;
  final List<SoalFilm> soal;
  bool get sirah => id.startsWith('s-');
  bool get sudah => (MainKuis.data['gf'] as Map?)?[id] == 1;

  static List<Film> semua = const [];
  static final _lukis = <String, List<_Bentuk>>{};
  static Map _mentah = const {};
  static Future<void> muat() async {
    if (semua.isNotEmpty) return;
    final d = await Berkas.json<Map>('hp/film');
    _mentah = d['lukis'] as Map;
    semua = [for (final x in (d['film'] as List).cast<Map>()) Film(x)];
  }

  static List<Film> untuk(String m, {required bool sirah}) => [for (final f in semua) if (f.sirah == sirah && f.mode.contains(m)) f];
  static List<_Bentuk>? _lukisan(String n) => _mentah[n] == null ? null : _lukis[n] ??= [for (final x in _mentah[n] as List) _Bentuk.dari(x as Object)];
  static List<String> get namaLukisan => [for (final k in _mentah.keys) '$k'];

  /// Selesai ditonton dan soalnya dijawab: 15 poin pertama kali, sesudahnya 5.
  int catat() {
    final poin = sudah ? 5 : 15;
    MainKuis.data['gf'] = {...?(MainKuis.data['gf'] as Map?), id: 1};
    MainKuis.catatMain(poin);
    MainKuis.catatMisi('g');
    MainKuis.klaimMisi();
    return poin;
  }
}

Color? _warna(Object? w) {
  final t = '$w';
  if (!t.startsWith('#')) return null;
  final h = t.length == 4 ? '${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}' : t.substring(1);
  return Color(int.parse('FF$h', radix: 16));
}

double _d(Object? x) => (x as num).toDouble();

class _Bentuk {
  _Bentuk._({this.j = 'k', this.p, this.isi, this.garis, this.w = 1, this.pekat = 1, this.bulat = false, this.n = '', this.r = Rect.zero, this.gerak = const [], this.i = 0, this.h = 120, this.m, this.jepit, this.anak = const []});
  final String j, n; // p bentuk, g benda, a tempat, t tulisan, k kelompok
  final Path? p, jepit;
  final Color? isi, garis;
  final double w, pekat, h;
  final bool bulat;
  final Rect r;
  final List<String> gerak;
  final int i;
  final Matrix4? m;
  final List<_Bentuk> anak;

  static _Bentuk dari(Object x) {
    if (x is Map) {
      final b = (x['b'] as List?)?.map(_d).toList(), m = (x['m'] as List?)?.map(_d).toList();
      return _Bentuk._(
        gerak: x['k'] == null ? const [] : '${x['k']}'.split(' '),
        i: ((x['i'] as num?) ?? 0).toInt(),
        h: _d(x['h'] ?? 120),
        pekat: _d(x['o'] ?? 1),
        r: b == null ? Rect.zero : Rect.fromLTRB(b[0], b[1], b[2], b[3]),
        m: m == null ? null : Matrix4(m[0], m[1], 0, 0, m[2], m[3], 0, 0, 0, 0, 1, 0, m[4], m[5], 0, 1),
        jepit: x['j'] == null ? null : jalurRingkas('${x['j']}'),
        anak: [for (final y in x['c'] as List) _Bentuk.dari(y as Object)],
      );
    }
    final l = x as List;
    switch (l[0]) {
      case 'g':
        return _Bentuk._(j: 'g', n: '${l[1]}', r: Rect.fromLTWH(_d(l[2]), _d(l[3]), _d(l[4]), _d(l[4])));
      case 'a':
        return _Bentuk._(j: 'a', n: '${l[1]}');
      case 't':
        return _Bentuk._(j: 't', n: '${l[1]}', r: Rect.fromLTWH(_d(l[2]), _d(l[3]), 0, 0));
      default:
        final putus = '${l[6]}'.split(' '), p = jalurRingkas('${l[1]}');
        return _Bentuk._(j: 'p', p: putus.length == 2 ? putusPutus(p, isi: double.parse(putus[0]), sela: double.parse(putus[1])) : p, isi: _warna(l[2]), garis: _warna(l[3]), w: _d(l[4]), pekat: _d(l[5]), bulat: l[7] == 1);
    }
  }

  Iterable<(String, String)> get perlu sync* {
    if (j == 'g' || j == 'a') yield (j, n);
    for (final x in anak) {
      yield* x.perlu;
    }
  }
}

/// Lukisan film yang bergerak. [diam] = gambar kartu yang tidak bergerak.
class LukisanFilm extends StatefulWidget {
  const LukisanFilm(this.g, {super.key, this.siapa = '', this.ke = 0, this.kamera = false, this.diam = false, this.jeda = false, this.sudut = 0});
  final Object g;
  final String siapa;
  final int ke;
  final bool kamera, diam, jeda;
  final double sudut;

  @override
  State<LukisanFilm> createState() => _LukisanFilmState();
}

class _LukisanFilmState extends State<LukisanFilm> with SingleTickerProviderStateMixin {
  late final AnimationController _jam = AnimationController(vsync: this, duration: const Duration(seconds: 120));
  final benda = <String, PictureInfo>{}, tempat = <String, ui.Image>{};
  List<_Bentuk>? l;

  @override
  void initState() {
    super.initState();
    _pasang();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _atur();
  }

  @override
  void didUpdateWidget(LukisanFilm o) {
    super.didUpdateWidget(o);
    if (o.g != widget.g) {
      _jam.value = 0;
      _pasang();
    }
    _atur();
  }

  @override
  void dispose() {
    _jam.dispose();
    super.dispose();
  }

  void _atur() {
    final jalan = l != null && !widget.diam && !widget.jeda && !MediaQuery.disableAnimationsOf(context);
    if (jalan && !_jam.isAnimating) _jam.repeat(min: 0, max: 1);
    if (!jalan && _jam.isAnimating) _jam.stop();
  }

  Future<void> _pasang() async {
    final b = l = widget.g is String ? Film._lukisan('${widget.g}') : null;
    if (b == null) return;
    try {
      for (final (j, n) in {for (final x in b) ...x.perlu}) {
        if (j == 'g') {
          final g = await gambarBenda(n);
          if (g != null) benda[n] = g;
        } else {
          final g = await gambarAdegan(n);
          if (g != null) tempat[n] = g;
        }
      }
    } catch (e) {
      debugPrint('lukisan: $e');
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final g = widget.g, b = l;
    if (b == null) return Adegan(g is Map ? g : {'l': g, 'i': const []}, aktif: widget.diam || widget.jeda ? '' : widget.siapa, ke: widget.ke, kamera: widget.kamera, sudut: widget.sudut);
    final tetap = widget.diam || MediaQuery.disableAnimationsOf(context);
    return ExcludeSemantics(
      child: ClipRRect(
        borderRadius: BorderRadius.circular(widget.sudut),
        child: AspectRatio(aspectRatio: rasioAdegan, child: RepaintBoundary(child: AnimatedBuilder(animation: _jam, builder: (_, __) => CustomPaint(painter: _PelukisFilm(b, tetap ? 9 : _jam.value * 120, benda, tempat))))),
      ),
    );
  }
}

class _PelukisFilm extends CustomPainter {
  _PelukisFilm(this.l, this.t, this.benda, this.tempat);
  final List<_Bentuk> l;
  final double t; // detik sejak lukisannya tampil
  final Map<String, PictureInfo> benda;
  final Map<String, ui.Image> tempat;

  @override
  void paint(Canvas c, Size z) {
    c
      ..save()
      ..clipRect(Offset.zero & z)
      ..scale(z.width / 360, z.height / 210);
    for (final x in l) {
      _lukis(c, x, const []);
    }
    c.restore();
  }

  void _lukis(Canvas c, _Bentuk x, List<String> induk) {
    switch (x.j) {
      case 'p':
        if (x.isi != null) c.drawPath(x.p!, Paint()..color = x.isi!.withValues(alpha: x.pekat));
        if (x.garis != null) c.drawPath(x.p!, Paint()..color = x.garis!.withValues(alpha: x.pekat)..style = PaintingStyle.stroke..strokeWidth = x.w..strokeCap = x.bulat ? StrokeCap.round : StrokeCap.butt..strokeJoin = StrokeJoin.round);
      case 'g':
        if (benda[x.n] case final g?) tempelGambar(c, g, x.r);
      case 'a':
        if (tempat[x.n] case final g?) {
          c.drawImageRect(g, Rect.fromLTWH(0, 0, g.width.toDouble(), g.height.toDouble()), const Rect.fromLTWH(0, 0, 360, 210), Paint()..filterQuality = FilterQuality.medium);
        } else {
          c.drawRect(const Rect.fromLTWH(0, 0, 360, 210), Paint()..color = const Color(0xFFE8D9B8));
        }
      case 't':
        final tp = TextPainter(text: TextSpan(text: x.n, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Color(0xFFFFFFFF))), textDirection: TextDirection.ltr)..layout();
        tp.paint(c, x.r.topLeft - Offset(0, tp.height * .8));
      default:
        c.save();
        if (x.m != null) c.transform(x.m!.storage);
        final o = x.pekat * (x.gerak.isEmpty ? 1 : _gerak(c, x, induk));
        if (o > .004) {
          if (x.jepit != null) c.clipPath(x.jepit!);
          if (o < .996) c.saveLayer(null, Paint()..color = Color.fromRGBO(0, 0, 0, o));
          for (final y in x.anak) {
            _lukis(c, y, x.gerak.isEmpty ? induk : x.gerak);
          }
          if (o < .996) c.restore();
        }
        c.restore();
    }
  }

  /// Bolak-balik halus 0..1 selama [lama] detik sekali jalan.
  double _bolak(double lama, [double maju = 0]) => (1 - cos((t + maju) / lama * pi)) / 2;
  double _ulang(double lama, [double maju = 0]) => (t + maju) / lama % 1;

  /// Sekali jalan mulai detik ke-[tunda].
  double _sekali(double lama, double tunda, [Curve k = Curves.ease]) => k.transform(((t - tunda) / lama).clamp(0.0, 1.0));
  static double _antara(double a, double b, double v) => a + (b - a) * v;

  /// Menggerakkan satu kelompok menurut namanya; hasilnya kepekatannya.
  double _gerak(Canvas c, _Bentuk x, List<String> induk) {
    final k = x.gerak.first, i = x.i.toDouble(), b = x.r;
    void poros(Offset p, void Function() f) {
      c.translate(p.dx, p.dy);
      f();
      c.translate(-p.dx, -p.dy);
    }

    switch (k) {
      case 'fa-geser':
        c.translate(_antara(-8, 12, _bolak(7)), 0);
      case 'fa-tetes':
        final v = _ulang(.9, i * .13);
        c.translate(-18 * v, _antara(-10, x.h, v));
        return v < .2 ? v / .2 : v > .85 ? (1 - v) / .15 : 1;
      case 'fa-gigit':
        final v = _sekali(.3, .8 + i * .7);
        poros(b.center, () => c.scale(_antara(.3, 1, v)));
        return v;
      case 'ru':
        c.translate(0, -7 * _bolak(.7, i * .12));
      case 'fa-ulat':
        if (x.gerak.contains('jalan')) c.translate(_antara(-90, 50, (t / 7).clamp(0.0, 1.0)), 0);
        if (x.gerak.contains('makan')) c.translate(5 * _bolak(.5), -3 * _bolak(.5));
      case 'fa-ombak':
        c.translate(x.gerak.contains('b') ? _antara(60, -20, _ulang(4)) : 60 * _ulang(3), 0);
      case 'fa-lompat':
        c.translate(0, x.gerak.contains('naik') ? _antara(40, -70, _sekali(5, 0, Curves.easeIn)) : -10 * _bolak(.8));
      case 'fa-putar':
        poros(b.center, () => c.rotate(_ulang(x.gerak.contains('c') ? 1.2 : 24) * 2 * pi));
      case 'fa-tumbuh':
        final v = _sekali(1.8, .3, Curves.easeOut);
        poros(b.topCenter, () => c.scale(_antara(.4, 1, v), max(.001, v)));
        return v;
      case 'fa-mekar':
        final v = _sekali(1.6, x.gerak.contains('b') ? .2 : 1.2, const Cubic(.3, 1.4, .5, 1));
        poros(b.bottomCenter, () => c.scale(max(.001, v)));
      case 'fa-minum':
      case 'fa-tidur':
        final v = _bolak(k == 'fa-minum' ? .7 : 2);
        poros(b.center, () => c.scale(1 + .1 * v, 1 + .06 * v));
      case 'fa-zz':
        final v = _ulang(2.4), o = v < .5 ? v * 2 : 2 - v * 2;
        c.translate(v < .5 ? 0 : 8 * (v * 2 - 1), v < .5 ? 8 * (1 - v * 2) : -14 * (v * 2 - 1));
        return o;
      case 'fa-padi':
        poros(b.bottomCenter, () => c.rotate(_antara(-7, 8, _bolak(2, i * .3)) * pi / 180));
      case 'fa-kelip':
        return _antara(.25, 1, _bolak(1.8, i * .4));
      case 'fa-hilal':
        return _sekali(2.5, 0);
      case 'fa-lukis':
        return _sekali(.5, 0);
      case 'by':
        final v = _sekali(4, 1, Curves.easeInOut);
        c.translate(induk.contains('fa-terang') ? _antara(74, 124, v) : _antara(-116, -26, v), 0);
      case 'fa-sebar':
        final v = _sekali(.4, .3 + i * .25);
        poros(b.center, () => c.scale(_antara(.3, 1, v)));
        return v;
      case 'fa-getar':
        final v = (t - .3) / .5;
        if (v > 0 && v < 4) c.translate(-7 * sin(v % 1 * 4 * pi) * (v % 1 < .9 ? 1 : 0), 0);
      case 'fa-tekan':
      case 'fa-denyut':
        final v = _ulang(k == 'fa-tekan' ? 1.2 : 3);
        poros(b.center, () => c.scale(1 - .07 * sin(v * pi)));
      case 'fa-jari':
        final v = sin(_ulang(1.2) * pi);
        c.translate(-6 * v, -8 * v);
      case 'fa-ayun':
        poros(b.topCenter, () => c.rotate(_antara(-6, 6, _bolak(1.8)) * pi / 180));
      case 'fa-terbang':
        final v = _bolak(6);
        c.translate(v < .5 ? -50 * (1 - v * 2) : 60 * (v * 2 - 1), v < .5 ? _antara(18, -26, v * 2) : _antara(-26, 6, v * 2 - 1));
      case 'fa-kepak':
        poros(b.center, () => c.scale(_antara(1, .55, _bolak(.34)), 1));
      case 'fa-intip':
        c.translate(0, 46 * (1 - _sekali(3, 0, Curves.easeOut)));
      case 'fa-naik':
        final v = _ulang(2.6, i * .45);
        c.translate(0, _antara(20, -50, v));
        return v < .4 ? v * 2 : .8 * (1 - v) / .6;
      case 'fa-sinar':
        return _antara(.4, 1, sin(_ulang(1) * pi));
      case 'fa-bumi':
        c.translate(-256 * (1 - _ulang(9)), 0);
      case 'fa-truk':
        c.translate(0, -2 * _bolak(.24));
      case 'fa-jalan':
        c.translate(-44 * _ulang(.8), 0);
      case 'fa-robek':
        if (x.i >= 2) return 1;
        final v = _sekali(.7, 1.2 + i * 1.3, Curves.easeIn);
        c.translate(70 * v, 60 * v);
        poros(b.center, () => c.rotate(26 * v * pi / 180));
        return 1 - v;
      case 'fa-tulis':
        poros(b.centerLeft, () => c.scale(max(.001, _sekali(1, 0)), 1));
      case 'fa-pena':
        final v = _bolak(1.1);
        c.translate(-18 * v, 8 * v);
        poros(b.center, () => c.rotate(-6 * v * pi / 180));
      case 'fa-kawan':
        final v = _bolak(2.6, i * .31);
        c.translate(_antara(-9, 11, v), _antara(3, -5, v));
      case 'fa-batu':
        final v = Curves.easeIn.transform(_ulang(1.5, i * .27));
        c.translate(0, 118 * v);
        return _antara(1, .2, v);
    }
    return 1;
  }

  @override
  bool shouldRepaint(_PelukisFilm o) => true;
}
