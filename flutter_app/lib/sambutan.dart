// Layar pembuka, sama dengan animasi sambutan web yang dipilih Kafi (Splash di src/main.js): tali emas mengelilingi logo, menyusut ke
// titik di bawahnya, lalu tulisan MuawanahQu mekar dari titik itu. Logonya diam di tempat yang sama dengan layar pembuka Android
// (uji/pembuka), jadi dari ikon ditekan sampai Beranda tampak sebagai satu gerakan.
import 'dart:math';

import 'package:flutter/services.dart';

import 'kepala_beranda.dart' show logoAplikasi;
import 'material.dart';

const latarSambutan = Color(0xFF0B5D3B); // sama dengan warna layar pembuka Android

class Sambutan extends StatefulWidget {
  const Sambutan({super.key, required this.siap, required this.gerakHabis, required this.habis, this.masuk = false});

  /// Layar di belakangnya sudah boleh dilihat.
  final bool siap;

  /// Gerakannya selesai dan tulisannya sedang diam: saat yang tepat untuk membangun layar yang berat, supaya animasinya tidak patah.
  final VoidCallback gerakHabis;
  final VoidCallback habis;

  /// true = sesudah masuk akun (muncul di atas layar masuk), false = saat aplikasi dibuka.
  final bool masuk;

  @override
  State<Sambutan> createState() => _SambutanState();
}

class _SambutanState extends State<Sambutan> with TickerProviderStateMixin {
  late final int lama = widget.masuk ? 1500 : 1250;
  late final gerak = AnimationController(vsync: this, duration: Duration(milliseconds: (lama * .88).round() + 560));
  late final diam = AnimationController(vsync: this, duration: const Duration(milliseconds: 600)); // tulisannya sempat terbaca
  late final keluar = AnimationController(vsync: this, duration: const Duration(milliseconds: 300));
  late final lambat = AnimationController(vsync: this, duration: const Duration(milliseconds: 4300));
  bool mulai = false, tanpaGerak = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (mulai) return;
    mulai = true;
    tanpaGerak = MediaQuery.disableAnimationsOf(context);
    lambat.forward();
    if (tanpaGerak) {
      gerak.value = diam.value = 1;
      WidgetsBinding.instance.addPostFrameCallback((_) => _gerakHabis());
    } else {
      gerak.forward().whenComplete(_gerakHabis);
    }
  }

  void _gerakHabis() {
    if (!mounted) return;
    widget.gerakHabis();
    if (diam.isCompleted) return _pergi();
    diam.forward().whenComplete(_pergi);
  }

  @override
  void didUpdateWidget(Sambutan lama) {
    super.didUpdateWidget(lama);
    if (widget.siap && !lama.siap) WidgetsBinding.instance.addPostFrameCallback((_) => _pergi());
  }

  void _pergi() {
    if (!mounted || !widget.siap || !diam.isCompleted || keluar.isAnimating || keluar.isCompleted) return;
    if (tanpaGerak) return widget.habis();
    keluar.forward().whenComplete(() => mounted ? widget.habis() : null);
  }

  /// Diketuk: langsung ke aplikasi.
  void _lewati() {
    if (!gerak.isCompleted) {
      gerak.value = 1; // whenComplete tetap berjalan
      _gerakHabis();
    }
    diam.value = 1;
    _pergi();
  }

  @override
  void dispose() {
    for (final a in [gerak, diam, keluar, lambat]) {
      a.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnnotatedRegion(
        value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
        child: Semantics(
          label: 'MuawanahQu',
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: _lewati,
            child: FadeTransition(
              opacity: ReverseAnimation(CurvedAnimation(parent: keluar, curve: Curves.easeIn)),
              child: LayoutBuilder(builder: (context, k) {
                final tengah = _tengah(context, k.biggest), logo = logoAplikasi(92);
                return Stack(children: [
                  Positioned.fill(child: RepaintBoundary(child: CustomPaint(painter: _Latar(gerak, tengah.dy / k.maxHeight, widget.masuk, lama)))),
                  Positioned(
                    left: tengah.dx - 46,
                    top: tengah.dy - 46,
                    child: widget.masuk ? ScaleTransition(scale: Tween(begin: .6, end: 1.0).animate(_awal(Curves.easeOutBack)), child: FadeTransition(opacity: _awal(Curves.easeOut), child: logo)) : logo,
                  ),
                  Positioned.fill(child: RepaintBoundary(child: CustomPaint(painter: _Tali(gerak, tengah, lama)))),
                  Positioned(
                    left: 24,
                    right: 24,
                    top: tengah.dy + 170,
                    child: FadeTransition(
                      opacity: CurvedAnimation(parent: lambat, curve: const Interval(.93, 1)),
                      child: const Text('Menyambungkan…', textAlign: TextAlign.center, style: TextStyle(color: Color(0xFFD7EDE0), fontSize: 14, decoration: TextDecoration.none, fontWeight: FontWeight.w500)),
                    ),
                  ),
                ]);
              }),
            ),
          ),
        ),
      );

  Animation<double> _awal(Curve c) => CurvedAnimation(parent: gerak, curve: Interval(0, .28, curve: c));

  /// Tengah layar HP, bukan tengah jendela: di Android 14 ke bawah tombol HP tidak termasuk jendela aplikasi.
  static Offset _tengah(BuildContext context, Size s) {
    final v = View.of(context), layar = v.display.size.height / v.devicePixelRatio, beda = layar - s.height;
    return Offset(s.width / 2, (beda > 0 && beda < 100 ? layar : s.height) / 2);
  }
}

double _halus(double t) => t * t * (3 - 2 * t);
double _bagi(double a, double b) => (a / b).clamp(0, 1);

/// Latar polos (sama dengan layar pembuka Android) yang perlahan mendapat cahaya.
class _Latar extends CustomPainter {
  _Latar(this.a, this.y, this.masuk, this.lama) : super(repaint: a);
  final AnimationController a;
  final double y;
  final bool masuk;
  final int lama;

  @override
  void paint(Canvas c, Size s) {
    final r = Offset.zero & s, e = a.value * a.duration!.inMilliseconds;
    final muncul = masuk ? _halus(_bagi(e, 260)) : 1.0, cahaya = _halus(_bagi(e, 500)) * muncul;
    if (cahaya < 1) c.drawRect(r, Paint()..color = latarSambutan.withValues(alpha: muncul));
    if (cahaya <= 0) return;
    Color w(int x) => Color(x).withValues(alpha: Color(x).a * cahaya);
    c.drawRect(r, Paint()..shader = LinearGradient(begin: const Alignment(-.35, -1), end: const Alignment(.35, 1), colors: [w(0xFF12804F), w(0xFF0B5D3B), w(0xFF063D27)], stops: const [0, .55, 1]).createShader(r));
    c.drawRect(r, Paint()..shader = RadialGradient(center: Alignment(0, y * 2 - 1), radius: .95, colors: [w(0x42F2C55E), const Color(0x00F2C55E)], stops: const [0, .6]).createShader(r));
  }

  @override
  bool shouldRepaint(_Latar o) => o.y != y;
}

/// Tali emas tiga helai, tulisan, dan goresan gelombang. Hitungannya sama dengan web.
class _Tali extends CustomPainter {
  _Tali(this.a, this.tengah, this.lama) : super(repaint: a);
  final AnimationController a;
  final Offset tengah;
  final int lama;
  static const _r = 64.0, _kata = 'MuawanahQu';

  static final _huruf = [
    for (var i = 0; i < _kata.length; i++)
      TextPainter(
        textDirection: TextDirection.ltr,
        text: TextSpan(text: _kata[i], style: TextStyle(fontFamily: 'Montserrat', fontSize: 31, height: 1, letterSpacing: -.5, fontWeight: FontWeight.w800, color: Color(i < 8 ? 0xFFFFFFFF : 0xFFF2C55E))),
      )..layout()
  ];
  static final _gelombang = [
    Path()..moveTo(8, 15)..cubicTo(52, 2, 92, 25, 136, 11)..quadraticBezierTo(165, 1.5, 194, 9),
    Path()..moveTo(28, 20)..cubicTo(66, 12, 104, 25, 144, 17),
  ];

  void _helai(Canvas c, double mid, double busur, double ayun, double fase, Paint p) {
    final d = Path();
    for (var k = 0; k <= 48; k++) {
      final u = k / 48, s = mid - busur / 2 + busur * u, r = _r + ayun * sin(pi * u) * sin(14 * s + fase);
      final x = tengah.dx + cos(s) * r, y = tengah.dy + sin(s) * r;
      k == 0 ? d.moveTo(x, y) : d.lineTo(x, y);
    }
    c.drawPath(d, p);
  }

  @override
  void paint(Canvas c, Size s) {
    final e = a.value * a.duration!.inMilliseconds, t = _bagi(e, lama.toDouble());
    final tampak = t < 1 ? 1.0 : 1 - _bagi(e - lama, 180);
    if (tampak > 0) {
      final phi = pi / 2 - pow(1 - t, 3) * 4 * pi, busur = pi * 1.35 * _halus(_bagi(e, 420)) * (1 - _halus(_bagi(max(0, t - .7), .3))) + .02, fase = e / 90;
      Paint p(int w, double tebal) => Paint()
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = tebal
        ..color = Color(w).withValues(alpha: Color(w).a * tampak * _bagi(e, 120));
      _helai(c, phi, busur, 5, fase, p(0xFFF2C55E, 3.2));
      _helai(c, phi, busur, -5, fase, p(0xFFFFE7A6, 2));
      _helai(c, phi, busur, 2.5, fase + 1.5, p(0xB3FFFFFF, 1));
    }
    final tt = _halus(_bagi(max(0, e - lama * .88), 520));
    if (tt <= 0) return;
    final yT = tengah.dy + _r + 26, total = _huruf.fold(0.0, (n, h) => n + h.width);
    var x = tengah.dx - total / 2;
    final lapis = tt < 1;
    if (lapis) c.saveLayer(Rect.fromCenter(center: Offset(tengah.dx, yT), width: total + 20, height: 60), Paint()..color = Color.fromRGBO(0, 0, 0, tt));
    for (final h in _huruf) {
      final akhir = x + h.width / 2, sk = .4 + .6 * tt;
      c
        ..save()
        ..translate(tengah.dx + (akhir - tengah.dx) * tt, yT)
        ..scale(sk);
      h.paint(c, Offset(-h.width / 2, -h.height / 2));
      c.restore();
      x += h.width;
    }
    if (lapis) c.restore();
    c
      ..save()
      ..translate(tengah.dx - 100, yT + 20);
    for (final (i, g) in _gelombang.indexed) {
      final v = Curves.easeInOutCubic.transform(_bagi(max(0, e - lama * .88 - 300 - 50 * i), 210));
      if (v <= 0) continue;
      final m = g.computeMetrics().first;
      c.drawPath(
          m.extractPath(0, m.length * v),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeCap = StrokeCap.round
            ..strokeWidth = i == 0 ? 4 : 2
            ..color = i == 0 ? const Color(0xFFF2C55E) : const Color(0x99FFFFFF));
    }
    c.restore();
  }

  @override
  bool shouldRepaint(_Tali o) => o.tengah != tengah;
}
