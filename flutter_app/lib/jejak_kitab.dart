// Jejak pencarian Tanya Kitab (src/jejak_kitab.js): kitab terbuka yang lembarnya membalik dari kanan, stabilo menyapu baris yang dibaca,
// dan tiga langkahnya. Yang tampil adalah kata yang dicari dan bagian kitab yang benar-benar menjadi jawabannya, bukan hiasan.
import 'dart:math';

import 'fiqih.dart';
import 'material.dart';
import 'quran.dart';
import 'tema.dart';

class JejakKitab extends StatefulWidget {
  const JejakKitab({super.key, required this.kata, required this.dapat, required this.w});
  final List<String> kata;
  final List<DalilKitab> dapat;
  final WarnaQuran w;

  /// Lamanya kitab terbuka sebelum jawabannya tampil, sama dengan web.
  static const lama = Duration(seconds: 5), lamaPilihan = Duration(milliseconds: 2500);

  @override
  State<JejakKitab> createState() => _JejakKitabState();
}

class _JejakKitabState extends State<JejakKitab> with SingleTickerProviderStateMixin {
  static const _ms = 1250; // lama satu bagian: lembar membalik 0,82 detik, lalu terbaca sebentar
  int i = 0;
  late final AnimationController a = AnimationController(vsync: this, duration: const Duration(milliseconds: _ms))
    ..addStatusListener((s) {
      if (s != AnimationStatus.completed || !mounted) return;
      setState(() => i++);
      a.forward(from: 0);
    });

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      a.stop();
      a.value = .999;
    } else if (!a.isAnimating) {
      a.forward();
    }
  }

  @override
  void didUpdateWidget(JejakKitab lama) {
    super.didUpdateWidget(lama);
    if (lama.dapat.isEmpty && widget.dapat.isNotEmpty) {
      i = 0;
      if (a.isAnimating) a.forward(from: 0);
    }
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  static (String, String) _dua(DalilKitab? d) {
    final w = (d?.ar ?? '').split(RegExp(r'\s+')).where((x) => x.isNotEmpty).take(110).toList(), t = w.length > 56 ? 56 : w.length > 14 ? (w.length / 2).ceil() : w.length;
    return (w.take(t).join(' '), w.skip(t).join(' '));
  }

  @override
  Widget build(BuildContext context) {
    final l = [for (final d in widget.dapat) if (d.ar.isNotEmpty) d], n = l.length, w = widget.w;
    final d = n > 0 ? l[i % n] : null, kini = _dua(d), lalu = _dua(n > 0 && i > 0 ? l[(i - 1) % n] : null), tenang = MediaQuery.disableAnimationsOf(context);
    final susun = n > 0 && i >= min(n, 3), langkah = susun ? 2 : widget.kata.isNotEmpty || n > 0 ? 1 : 0;
    return Column(key: const Key('jejak-kitab'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      ClipRRect(
        borderRadius: BorderRadius.circular(22),
        child: CustomPaint(
          painter: const _LatarMeja(),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 26, 22, 12),
            child: Column(children: [
              TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: 1),
                duration: gerak(context, 600),
                curve: Curves.easeOutCubic,
                builder: (_, v, anak) => Opacity(
                  opacity: v,
                  child: Transform(alignment: Alignment.center, transform: Matrix4.identity()..setEntry(3, 2, .0009)..rotateX(.42 * (1 - v))..scaleByDouble(.93 + .07 * v, .93 + .07 * v, 1, 1), child: anak),
                ),
                child: RepaintBoundary(child: _Buku(a: a, kini: kini, lalu: lalu, gelap: w.gelap)),
              ),
              const SizedBox(height: 18),
              SizedBox(
                height: 72,
                child: AnimatedSwitcher(
                  duration: gerak(context, 260),
                  child: Column(key: ValueKey(d == null ? 'x' : i % n), children: [
                    Text(d?.kitab ?? 'Membuka kitab', maxLines: 1, overflow: TextOverflow.ellipsis, textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.15), style: const TextStyle(fontSize: 16.5, height: 1.35, fontWeight: FontWeight.w800, color: Colors.white)),
                    Text(d?.judul ?? 'Mencari bagian yang membahas pertanyaan ini', maxLines: 2, textAlign: TextAlign.center, overflow: TextOverflow.ellipsis, textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.15), style: const TextStyle(fontSize: 13.5, height: 1.4, color: Color(0xFFCFE5D9))),
                  ]),
                ),
              ),
            ]),
          ),
        ),
      ),
      const SizedBox(height: 14),
      _Langkah(
        'Memahami pertanyaan',
        n: 0,
        kini: langkah,
        w: w,
        tenang: tenang,
        ket: widget.kata.isEmpty
            ? null
            : SizedBox(
                height: 27,
                child: ListView(scrollDirection: Axis.horizontal, physics: const NeverScrollableScrollPhysics(), children: [
                  for (final k in widget.kata)
                    Container(
                      margin: const EdgeInsets.only(right: 6),
                      padding: const EdgeInsets.symmetric(horizontal: 9),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: w.gelap ? const Color(0xFF1F3A2C) : const Color(0xFFE2F0E9), borderRadius: BorderRadius.circular(8)),
                      child: Text(k, textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: w.gelap ? const Color(0xFF8FE0B5) : const Color(0xFF0B5A3E))),
                    ),
                ]),
              ),
      ),
      _Langkah(
        n == 0 ? 'Mencari di kitab' : 'Menemukan $n bagian di ${{for (final x in l) x.kitab}.length} kitab',
        n: 1,
        kini: langkah,
        w: w,
        tenang: tenang,
        ket: d == null ? null : Text('${d.kitab}, ${d.judul}', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, height: 1.7, color: w.redup)),
      ),
      _Langkah('Menyusun jawaban', n: 2, kini: langkah, w: w, tenang: tenang),
    ]);
  }
}

class _Langkah extends StatelessWidget {
  const _Langkah(this.judul, {required this.n, required this.kini, required this.w, required this.tenang, this.ket});
  final String judul;
  final int n, kini;
  final WarnaQuran w;
  final bool tenang;
  final Widget? ket;

  @override
  Widget build(BuildContext context) {
    final sudah = n < kini, ini = n == kini, hijau = w.tautan;
    return ConstrainedBox(
      constraints: BoxConstraints(minHeight: n == 2 ? 28 : 62),
      child: Stack(children: [
        if (n < 2)
          Positioned(
            left: 11,
            top: 27,
            bottom: 3,
            width: 2,
            child: ColoredBox(
              color: w.garis,
              child: TweenAnimationBuilder<double>(
                tween: Tween(end: sudah ? 1 : 0),
                duration: gerak(context, 500),
                curve: Curves.ease,
                builder: (_, v, garis) => Transform.scale(alignment: Alignment.topCenter, scaleY: v, child: garis),
                child: ColoredBox(color: hijau),
              ),
            ),
          ),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          AnimatedContainer(
            duration: gerak(context, 220),
            width: 24,
            height: 24,
            alignment: Alignment.center,
            decoration: BoxDecoration(shape: BoxShape.circle, color: hijau.withValues(alpha: sudah ? 1 : 0), border: Border.all(width: 2, color: sudah || ini ? hijau : w.garis)),
            child: sudah ? Icon(Icons.check, size: 14, color: w.kertas) : ini ? _Denyut(warna: hijau, tenang: tenang) : null,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(judul, style: TextStyle(fontSize: 14.5, height: 1.6, fontWeight: sudah || ini ? FontWeight.w700 : FontWeight.w600, color: sudah || ini ? w.tinta : w.redup)),
              if (ket case final k?) k,
            ]),
          ),
        ]),
      ]),
    );
  }
}

class _Denyut extends StatefulWidget {
  const _Denyut({required this.warna, required this.tenang});
  final Color warna;
  final bool tenang;
  @override
  State<_Denyut> createState() => _DenyutState();
}

class _DenyutState extends State<_Denyut> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 700), value: 1);

  @override
  void initState() {
    super.initState();
    if (!widget.tenang) a.repeat(reverse: true);
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(opacity: Tween(begin: .25, end: 1.0).animate(a), child: Container(width: 10, height: 10, decoration: BoxDecoration(color: widget.warna, shape: BoxShape.circle)));
}

class _Buku extends StatelessWidget {
  const _Buku({required this.a, required this.kini, required this.lalu, required this.gelap});
  final Animation<double> a;
  final (String, String) kini, lalu;
  final bool gelap;
  static const _tinggi = 196.0, _ms = _JejakKitabState._ms;
  static double _antara(double v, int dari, int lama) => ((v * _ms - dari) / lama).clamp(0.0, 1.0);

  @override
  Widget build(BuildContext context) => SizedBox(
        height: _tinggi,
        child: LayoutBuilder(builder: (context, b) {
          final t = b.maxWidth / 2, kertas = gelap ? const Color(0xFF2B2517) : const Color(0xFFF7EDD0);
          Widget hal(String teks, bool kanan, {bool sapu = false}) => SizedBox(width: t, height: _tinggi, child: _Halaman(teks: teks, kanan: kanan, gelap: gelap, a: sapu ? a : null));
          final balik = hal(kini.$1, true, sapu: kini.$1.isNotEmpty), muka = hal(lalu.$2, false);
          return Stack(clipBehavior: Clip.none, children: [
            Positioned(left: -5, right: -5, top: 4, bottom: -6, child: DecoratedBox(decoration: BoxDecoration(color: gelap ? const Color(0xFF4A2F17) : const Color(0xFF7A4B22), borderRadius: BorderRadius.circular(9), boxShadow: const [BoxShadow(color: Color(0x66000000), blurRadius: 18, offset: Offset(0, 12), spreadRadius: -8)]))),
            Positioned(left: -3, right: -3, top: 3, bottom: -2, child: DecoratedBox(decoration: BoxDecoration(color: gelap ? const Color(0xFF3C3421) : const Color(0xFFDCCB9C), borderRadius: BorderRadius.circular(7)))),
            Positioned(left: 0, top: 0, child: hal(kini.$2, false)),
            Positioned(right: 0, top: 0, child: hal(lalu.$1, true)),
            // bayangan lembar yang jatuh ke halaman kanan
            Positioned(
              right: 0,
              top: 0,
              width: t,
              height: _tinggi,
              child: AnimatedBuilder(
                animation: a,
                builder: (_, __) {
                  final v = _antara(a.value, 40, 820);
                  return Opacity(opacity: v < .55 ? .9 * v / .55 : .9 * (1 - v) / .45, child: Transform.scale(alignment: Alignment.centerLeft, scaleX: min(1, .2 + 1.45 * v), child: const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0x57321E05), Color(0x00321E05)], stops: [0, .7])))));
                },
              ),
            ),
            AnimatedBuilder(
              animation: a,
              builder: (_, __) {
                final v = const Cubic(.55, .06, .22, 1).transform(_antara(a.value, 40, 820)), s = v * pi, depan = v < .5;
                return Positioned(
                  left: 0,
                  top: 0,
                  width: t,
                  height: _tinggi,
                  child: Transform(
                    alignment: Alignment.centerRight,
                    transform: Matrix4.identity()..setEntry(3, 2, -1 / 1100)..rotateY(s)..setEntry(1, 0, -.05 * sin(s)),
                    child: Stack(fit: StackFit.expand, children: [
                      if (depan) muka else Transform.flip(flipX: true, child: balik),
                      Opacity(opacity: sin(s).clamp(0.0, 1.0), child: const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0x6B50340C), Color(0x2EFFFFFF), Color(0x3850340C)], stops: [0, .46, 1])))),
                    ]),
                  ),
                );
              },
            ),
            // punggung dan pita pembatas
            Positioned(left: t - 9, width: 18, top: 0, bottom: 0, child: const IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0x00462D0A), Color(0x33462D0A), Color(0x52462D0A), Color(0x33462D0A), Color(0x00462D0A)], stops: [0, .45, .5, .55, 1]))))),
            Positioned(left: t + 12, top: -5, width: 11, height: 46, child: CustomPaint(painter: _Pita(kertas))),
          ]);
        }),
      );
}

class _Halaman extends StatelessWidget {
  const _Halaman({required this.teks, required this.kanan, required this.gelap, this.a});
  final String teks;
  final bool kanan, gelap;
  final Animation<double>? a; // ada = stabilo menyapu barisnya

  static final _harakat = RegExp('[\u064B-\u0670]');

  @override
  Widget build(BuildContext context) {
    final r = Radius.circular(teks.isEmpty && !kanan ? 6 : 6), dalam = gelap ? const Color(0xFF17130A) : const Color(0xFFDCCB9C), kertas = gelap ? const Color(0xFF2B2517) : const Color(0xFFF7EDD0);
    final baris = (teks.replaceAll(_harakat, '').length / 24).round().clamp(1, 3);
    return ClipRRect(
      borderRadius: kanan ? BorderRadius.horizontal(left: const Radius.circular(1), right: r) : BorderRadius.horizontal(left: r, right: const Radius.circular(1)),
      child: DecoratedBox(
        decoration: BoxDecoration(gradient: LinearGradient(begin: kanan ? Alignment.centerLeft : Alignment.centerRight, end: kanan ? Alignment.centerRight : Alignment.centerLeft, colors: [dalam, kertas], stops: const [0, .15])),
        child: CustomPaint(
          painter: _Coretan(a: a, baris: baris, kosong: teks.isEmpty, gelap: gelap),
          child: teks.isEmpty
              ? null
              : ClipRect(
                  child: OverflowBox(
                    alignment: Alignment.topCenter,
                    maxHeight: double.infinity,
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(13, 14, 13, 0),
                      child: Text(teks, textDirection: TextDirection.rtl, textAlign: TextAlign.right, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'Naskh', fontSize: 15, height: 28 / 15, color: gelap ? const Color(0xFFEADFC4) : const Color(0xFF3A2C12))),
                    ),
                  ),
                ),
        ),
      ),
    );
  }
}

/// Garis pengganti di halaman kosong, atau stabilo yang menyapu dari kanan.
class _Coretan extends CustomPainter {
  _Coretan({required this.a, required this.baris, required this.kosong, required this.gelap}) : super(repaint: a);
  final Animation<double>? a;
  final int baris;
  final bool kosong, gelap;

  @override
  void paint(Canvas c, Size s) {
    if (kosong) {
      final p = Paint()..color = gelap ? const Color(0x29EADFC4) : const Color(0x29604614);
      for (var i = 0; i < 5; i++) {
        final k = i % 3 == 2 ? s.width * .3 : 13.0;
        c.drawRRect(RRect.fromLTRBR(k, 24 + 28.0 * i, s.width - 13, 31 + 28.0 * i, const Radius.circular(4)), p);
      }
      return;
    }
    final v = a?.value;
    if (v == null) return;
    final p = Paint()..color = gelap ? const Color(0x998A6D14) : const Color(0x9EF6D65C);
    for (var i = 0; i < baris; i++) {
      final g = _Buku._antara(v, const [760, 870, 980][i], 240);
      if (g > 0) c.drawRRect(RRect.fromLTRBR(s.width - 10 - (s.width - 20) * g, 17 + 28.0 * i, s.width - 10, 40 + 28.0 * i, const Radius.circular(4)), p);
    }
  }

  @override
  bool shouldRepaint(_Coretan o) => o.a != a || o.kosong != kosong || o.baris != baris || o.gelap != gelap;
}

class _Pita extends CustomPainter {
  const _Pita(this.kertas);
  final Color kertas;
  @override
  void paint(Canvas c, Size s) => c.drawPath(
      Path()
        ..lineTo(s.width, 0)
        ..lineTo(s.width, s.height)
        ..lineTo(s.width / 2, s.height * .84)
        ..lineTo(0, s.height)
        ..close(),
      Paint()..shader = const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFB8363A), Color(0xFF8E2024)]).createShader(Offset.zero & s));
  @override
  bool shouldRepaint(_Pita o) => false;
}

class _LatarMeja extends CustomPainter {
  const _LatarMeja();
  @override
  void paint(Canvas c, Size s) {
    c.drawRect(Offset.zero & s, Paint()..color = const Color(0xFF0B4A34));
    final g = Paint()..color = const Color(0x21F3D488)..style = PaintingStyle.stroke;
    for (var y = 0.0; y < s.height; y += 64) {
      for (var x = 0.0; x < s.width; x += 64) {
        c.drawRect(Rect.fromLTWH(x + 18, y + 18, 28, 28), g);
        c.drawPath(Path()..addPolygon([Offset(x + 32, y + 12.2), Offset(x + 51.8, y + 32), Offset(x + 32, y + 51.8), Offset(x + 12.2, y + 32)], true), g);
      }
    }
  }

  @override
  bool shouldRepaint(_LatarMeja o) => false;
}
