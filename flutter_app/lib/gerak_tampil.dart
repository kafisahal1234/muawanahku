// Gerak kecil yang dipakai bersama: kerangka berkilau saat memuat, tanda centang saat berhasil disimpan, isi yang muncul berurutan,
// dan layar tab yang memudar masuk. Semuanya berhenti bila HP diatur tanpa animasi.
import 'dart:math';

import 'material.dart';
import 'tema.dart';

/// Isi baru muncul dari bawah sambil memudar masuk; [urut] membuatnya bergantian.
class Muncul extends StatelessWidget {
  const Muncul({super.key, required this.child, this.urut = 0, this.jarak = 9});
  final Widget child;
  final int urut;
  final double jarak;

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context)) return child;
    final tunda = min(urut, 7) * 70, lama = tunda + 340;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: Duration(milliseconds: lama),
      curve: Interval(tunda / lama, 1, curve: Curves.easeOutCubic),
      builder: (_, v, anak) => Opacity(opacity: v, child: Transform.translate(offset: Offset(0, jarak * (1 - v)), child: anak)),
      child: child,
    );
  }
}

/// Layar tab memudar masuk tiap kali [kunci] berganti. Isinya tidak dibuat ulang.
class PudarGanti extends StatefulWidget {
  const PudarGanti({super.key, required this.kunci, required this.child});
  final Object kunci;
  final Widget child;
  @override
  State<PudarGanti> createState() => _PudarGantiState();
}

class _PudarGantiState extends State<PudarGanti> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 180), value: 1);
  late final Animation<double> pudar = Tween(begin: .35, end: 1.0).animate(CurvedAnimation(parent: a, curve: Curves.easeOut));

  @override
  void didUpdateWidget(PudarGanti lama) {
    super.didUpdateWidget(lama);
    if (lama.kunci != widget.kunci && !MediaQuery.disableAnimationsOf(context)) a.forward(from: 0);
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(opacity: pudar, child: widget.child);
}

/// Ikon yang baru dipilih membesar sebentar (tab bawah).
class Memantul extends StatelessWidget {
  const Memantul({super.key, required this.ya, required this.child});
  final bool ya;
  final Widget child;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 1, end: ya ? 1 : 0),
        duration: gerak(context, 380),
        builder: (_, v, anak) => Transform.scale(scale: ya ? 1 - .2 * sin(v * pi) * (1 - v) + .1 * sin(v * pi) * v : 1, child: anak),
        child: child,
      );
}

/// Bentuk isi yang akan tampil, berkilau pelan, selama datanya diambil. Digambar satu kali oleh satu pelukis supaya ringan.
class KerangkaMuat extends StatefulWidget {
  const KerangkaMuat({super.key, this.gelap});
  final bool? gelap;
  @override
  State<KerangkaMuat> createState() => _KerangkaMuatState();
}

class _KerangkaMuatState extends State<KerangkaMuat> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 1350));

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
  Widget build(BuildContext context) => Semantics(
        label: 'Memuat',
        child: RepaintBoundary(child: CustomPaint(size: Size.infinite, painter: _LukisKerangka(a, widget.gelap ?? Theme.of(context).brightness == Brightness.dark))),
      );
}

/// Bayangan isi di dalam daftar atau kartu selama datanya diambil.
class BayanganIsi extends StatelessWidget {
  const BayanganIsi({super.key, this.tinggi = 210});
  final double tinggi;
  @override
  Widget build(BuildContext context) => SizedBox(height: tinggi, child: const KerangkaMuat());
}

/// Bayangan isi memudar menjadi isinya, tidak berganti mendadak. [isi] baru disusun sesudah siap.
class GantiHalus extends StatelessWidget {
  const GantiHalus({super.key, required this.siap, required this.isi});
  final bool siap;
  final Widget Function() isi;
  @override
  Widget build(BuildContext context) => AnimatedSwitcher(
        duration: gerak(context, 200),
        switchInCurve: Curves.easeOut,
        layoutBuilder: (kini, lama) => Stack(fit: StackFit.expand, children: [...lama, if (kini != null) kini]),
        child: KeyedSubtree(key: ValueKey(siap), child: siap ? isi() : const KerangkaMuat()),
      );
}

class _LukisKerangka extends CustomPainter {
  _LukisKerangka(this.a, this.gelap) : super(repaint: a);
  final Animation<double> a;
  final bool gelap;

  @override
  void paint(Canvas c, Size s) {
    if (s.isEmpty || !s.isFinite) return;
    final kartu = Paint()..color = gelap ? const Color(0xFF17221C) : Colors.white;
    final x = s.width * (a.value * 2.4 - .7), dasar = gelap ? const Color(0xFF26332C) : const Color(0xFFE6EEE9), kilau = gelap ? const Color(0xFF324239) : const Color(0xFFF6FAF8);
    final isi = Paint()..shader = LinearGradient(colors: [dasar, kilau, dasar]).createShader(Rect.fromLTWH(x - s.width * .35, 0, s.width * .7, s.height));
    void balok(double kiri, double atas, double lebar, double tinggi, double r) => c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(kiri, atas, lebar, tinggi), Radius.circular(r)), isi);
    c.clipRect(Offset.zero & s);
    final l = min(s.width - 24, 720.0), k = (s.width - l) / 2;
    c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(k, 14, l, 104), const Radius.circular(18)), kartu);
    balok(k + 16, 32, l * .42, 14, 7);
    balok(k + 16, 60, l * .78, 11, 6);
    balok(k + 16, 82, l * .6, 11, 6);
    for (var y = 132.0, i = 0; y < s.height && i < 8; y += 82, i++) {
      c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(k, y, l, 72), const Radius.circular(18)), kartu);
      balok(k + 14, y + 15, 42, 42, 21);
      balok(k + 70, y + 20, l * const [.5, .42, .56, .46][i % 4], 12, 6);
      balok(k + 70, y + 42, l * const [.3, .36, .26, .33][i % 4], 10, 5);
    }
  }

  @override
  bool shouldRepaint(_LukisKerangka o) => o.gelap != gelap;
}

/// Tanda centang besar yang muncul sebentar di tengah layar sesudah sesuatu berhasil disimpan. Tidak menghalangi sentuhan.
void tandaBerhasil(BuildContext context) {
  if (MediaQuery.disableAnimationsOf(context)) return;
  final o = Overlay.maybeOf(context, rootOverlay: true);
  if (o == null) return;
  _centang?.remove();
  late final OverlayEntry e;
  e = OverlayEntry(
    builder: (_) => _Centang(habis: () {
      if (_centang != e) return;
      _centang = null;
      e.remove();
    }),
  );
  _centang = e;
  o.insert(e);
}

OverlayEntry? _centang;

class _Centang extends StatefulWidget {
  const _Centang({required this.habis});
  final VoidCallback habis;
  @override
  State<_Centang> createState() => _CentangState();
}

class _CentangState extends State<_Centang> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 950))
    ..addStatusListener((s) => s == AnimationStatus.completed ? widget.habis() : null)
    ..forward();

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => IgnorePointer(
        child: ExcludeSemantics(child: Center(child: RepaintBoundary(child: CustomPaint(key: const Key('tanda-berhasil'), size: const Size.square(150), painter: _LukisCentang(a))))),
      );
}

class _LukisCentang extends CustomPainter {
  _LukisCentang(this.a) : super(repaint: a);
  final Animation<double> a;

  @override
  void paint(Canvas c, Size s) {
    final v = a.value, p = s.center(Offset.zero);
    final skala = v < .25 ? .3 + .78 * Curves.easeOut.transform(v / .25) : v < .55 ? 1.08 - .08 * (v - .25) / .3 : v < .8 ? 1.0 : 1 - .1 * (v - .8) / .2;
    final nyata = v < .25 ? v / .25 : v < .8 ? 1.0 : 1 - (v - .8) / .2;
    if (v > .25 && v < .6) {
      final r = (v - .25) / .35;
      c.drawCircle(p, 42 + 30 * r, Paint()..color = const Color(0xFF0E8F52).withValues(alpha: .38 * (1 - r)));
    }
    c.save();
    c.translate(p.dx, p.dy);
    c.scale(skala);
    c.drawCircle(Offset.zero, 42, Paint()..shader = LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [const Color(0xFF1BB06B).withValues(alpha: nyata), const Color(0xFF0B5D3B).withValues(alpha: nyata)]).createShader(Rect.fromCircle(center: Offset.zero, radius: 42)));
    final g = ((v - .16) / .34).clamp(0.0, 1.0);
    if (g > 0) {
      final m = (Path()
            ..moveTo(-16, 1)
            ..lineTo(-5, 12)
            ..lineTo(17, -11))
          .computeMetrics()
          .first;
      c.drawPath(m.extractPath(0, m.length * Curves.easeOut.transform(g)), Paint()..color = Colors.white.withValues(alpha: nyata)..style = PaintingStyle.stroke..strokeWidth = 6..strokeCap = StrokeCap.round..strokeJoin = StrokeJoin.round);
    }
    c.restore();
  }

  @override
  bool shouldRepaint(_LukisCentang o) => false;
}

/// Membesar mengecil pelan untuk menunjukkan yang dikerjakan sekarang; diam bila gerak HP dimatikan.
class Denyut extends StatefulWidget {
  const Denyut({super.key, required this.child});
  final Widget child;

  @override
  State<Denyut> createState() => _DenyutState();
}

class _DenyutState extends State<Denyut> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 700));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    MediaQuery.disableAnimationsOf(context) ? a.stop() : a.repeat(reverse: true);
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => RepaintBoundary(child: ScaleTransition(scale: Tween(begin: 1.0, end: 1.1).animate(CurvedAnimation(parent: a, curve: Curves.easeInOut)), child: widget.child));
}
