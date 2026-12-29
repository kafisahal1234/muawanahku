// Menulis dengan jari: huruf, angka, atau satu kata diisi tinta sampai hampir penuh (src/tulis_huruf.js). Dipakai Petualangan dan Games Islami.
import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import 'karya.dart' show gambarkan;
import 'suara_kuis.dart';
import 'tema.dart';

const tintaTulis = <(String, List<Color>)>[
  ('pelangi', [Color(0xFFE5493B), Color(0xFFF59A2F), Color(0xFFF2C230), Color(0xFF4FB04A), Color(0xFF2F8FD0), Color(0xFF8A4FB8)]),
  ('api', [Color(0xFFFFC93C), Color(0xFFF2711C), Color(0xFFD8293A)]),
  ('laut', [Color(0xFF35C6C0), Color(0xFF2B86D9), Color(0xFF3B4BC0)]),
  ('hutan', [Color(0xFFA7D129), Color(0xFF3FA34D), Color(0xFF13705A)]),
  ('permen', [Color(0xFFFF8FB8), Color(0xFFD65DB1), Color(0xFF845EC2)]),
];

const _s = 300.0;

/// Bentuk huruf di kanvas dan titik-titik di dalamnya yang harus terkena tinta.
class _Huruf {
  _Huruf(this.teks, this.latin, this.lebar, this.skala, this.geser, this.titik);
  final String teks;
  final bool latin;
  final double lebar, skala;
  final Offset geser;
  final List<Offset> titik;

  static const _dasar = 200.0;

  static TextPainter _tp(String teks, bool latin, Paint p) => TextPainter(
        text: TextSpan(text: teks, style: TextStyle(fontFamily: latin ? null : 'LPMQ', fontFamilyFallback: latin ? null : const ['Naskh'], fontSize: _dasar, fontWeight: latin ? FontWeight.w800 : FontWeight.w400, height: 1.8, foreground: p)),
        textDirection: latin ? TextDirection.ltr : TextDirection.rtl,
      )..layout();

  void lukis(Canvas c, Color w) {
    c
      ..save()
      ..translate(geser.dx, geser.dy)
      ..scale(skala);
    _tp(teks, latin, Paint()..color = w).paint(c, Offset.zero);
    _tp(teks, latin, Paint()..color = w..style = PaintingStyle.stroke..strokeWidth = 9 / skala..strokeJoin = StrokeJoin.round).paint(c, Offset.zero);
    c.restore();
  }

  static Future<_Huruf> ukur(String teks, bool latin) async {
    final lebar = teks.length > 2 && latin ? 540.0 : _s, r = ui.PictureRecorder(), tp = _tp(teks, latin, Paint()), w = tp.width.ceil() + 80, h = tp.height.ceil() + 80;
    tp.paint(Canvas(r), const Offset(40, 40));
    final g = await r.endRecording().toImage(w, h), d = (await g.toByteData())!;
    g.dispose();
    var x0 = w, x1 = 0, y0 = h, y1 = 0;
    bool isi(int x, int y) => d.getUint8((y * w + x) * 4 + 3) > 120;
    for (var y = 0; y < h; y += 2) {
      for (var x = 0; x < w; x += 2) {
        if (!isi(x, y)) continue;
        x0 = min(x0, x);
        x1 = max(x1, x);
        y0 = min(y0, y);
        y1 = max(y1, y);
      }
    }
    if (x1 <= x0 || y1 <= y0) return _Huruf(teks, latin, lebar, 1, Offset.zero, const []);
    final k = min(2.1, min(230 / (y1 - y0), (lebar - 60) / (x1 - x0))), geser = Offset(lebar / 2 - ((x0 + x1) / 2 - 40) * k, _s / 2 - ((y0 + y1) / 2 - 40) * k);
    final titik = <Offset>[];
    for (var y = 4.0; y < _s; y += 6) {
      for (var x = 4.0; x < lebar; x += 6) {
        final a = ((x - geser.dx) / k + 40).round(), b = ((y - geser.dy) / k + 40).round();
        if (a >= 0 && b >= 0 && a < w && b < h && isi(a, b)) titik.add(Offset(x, y));
      }
    }
    return _Huruf(teks, latin, lebar, k, geser, titik);
  }
}

class BidangTulis extends StatefulWidget {
  const BidangTulis({super.key, required this.teks, this.latin = false, this.sudah = false, required this.selesai, this.muncul, this.jadi});
  final String teks;
  final bool latin, sudah;
  final VoidCallback selesai;
  final Widget? muncul; // gambar yang tampil sesudah selesai
  final void Function(ui.Image)? jadi; // hasil tulisannya sebagai gambar

  @override
  State<BidangTulis> createState() => _BidangTulisState();
}

class _BidangTulisState extends State<BidangTulis> {
  static int _tinta = 0;
  _Huruf? h;
  final goresan = <List<Offset>>[], _kena = <int>{};
  int _bunyi = 0;
  bool penuh = false;

  @override
  void initState() {
    super.initState();
    _ukur();
  }

  Future<void> _ukur() async {
    try {
      final x = await _Huruf.ukur(widget.teks, widget.latin);
      if (mounted) setState(() => h = x);
    } catch (e) {
      debugPrint('tulis: $e');
    }
  }

  double get _isi => h == null || h!.titik.isEmpty ? 0 : _kena.length / h!.titik.length;

  void _gores(Offset lokal, double lebar, bool baru) {
    final x = h;
    if (x == null || penuh || widget.sudah) return;
    final p = lokal * (x.lebar / lebar), tebal = x.lebar > _s ? 38.0 : 46.0;
    if (baru || goresan.isEmpty) goresan.add([]);
    final a = goresan.last.isEmpty ? p : goresan.last.last, d = p - a, pj = d.distanceSquared == 0 ? 1.0 : d.distanceSquared, jr = tebal * .52;
    goresan.last.add(p);
    for (final (i, t) in x.titik.indexed) {
      if (_kena.contains(i)) continue;
      final q = t - a, k = ((q.dx * d.dx + q.dy * d.dy) / pj).clamp(0.0, 1.0);
      if ((q - d * k).distanceSquared < jr * jr) _kena.add(i);
    }
    final f = (_isi * 8).floor();
    if (f > _bunyi) {
      _bunyi = f;
      SuaraKuis.bunyi('petik', f % 6);
    }
    setState(() {});
    if (_isi > .9) {
      setState(() => penuh = true);
      widget.selesai();
      if (widget.jadi != null) gambarkan(x.lebar.round(), _s.round(), (c) => _LukisTulis(x, const [], tintaTulis[_tinta].$2, true, 0, const Color(0x00FFFFFF)).paint(c, Size(x.lebar, _s))).then(widget.jadi!);
    }
  }

  @override
  Widget build(BuildContext context) {
    final lebar = widget.teks.length > 2 && widget.latin ? 540.0 : _s, jadi = penuh || widget.sudah;
    return Column(mainAxisSize: MainAxisSize.min, children: [
      ConstrainedBox(
        constraints: BoxConstraints(maxWidth: lebar > _s ? 480 : 340),
        child: AspectRatio(
          aspectRatio: lebar / _s,
          child: LayoutBuilder(
            builder: (context, b) => Semantics(
              label: '${lebar > _s ? 'Kata' : 'Huruf'} ${widget.teks}, warnai dengan jari',
              child: RawGestureDetector(
                gestures: {EagerGestureRecognizer: GestureRecognizerFactoryWithHandlers<EagerGestureRecognizer>(EagerGestureRecognizer.new, (_) {})},
                child: Listener(
                  key: const Key('tulis-papan'),
                  behavior: HitTestBehavior.opaque,
                  onPointerDown: (e) => _gores(e.localPosition, b.maxWidth, true),
                  onPointerMove: (e) => _gores(e.localPosition, b.maxWidth, false),
                  child: Container(
                    decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(28), border: Border.all(color: Warna.garisTipis, width: 2)),
                    child: Stack(alignment: Alignment.center, children: [
                      Positioned.fill(child: CustomPaint(painter: _LukisTulis(h, goresan, tintaTulis[_tinta].$2, jadi, _kena.length, Warna.rel))),
                      if (jadi && widget.muncul != null)
                        Positioned(right: 10, bottom: 10, child: TweenAnimationBuilder<double>(tween: Tween(begin: 0, end: 1), duration: gerak(context, 600), curve: Curves.elasticOut, builder: (_, v, a) => Transform.scale(scale: v, child: a), child: widget.muncul)),
                    ]),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
      const SizedBox(height: 14),
      ConstrainedBox(constraints: const BoxConstraints(maxWidth: 320), child: ClipRRect(borderRadius: BorderRadius.circular(10), child: LinearProgressIndicator(value: jadi ? 1 : min(1, _isi / .9), minHeight: 10, color: const Color(0xFF1F9A5F), backgroundColor: Warna.rel))),
      const SizedBox(height: 14),
      Row(mainAxisSize: MainAxisSize.min, children: [
        for (final (i, (n, w)) in tintaTulis.indexed)
          Semantics(
            button: true,
            selected: _tinta == i,
            label: 'Tinta $n',
            child: GestureDetector(
              onTap: () {
                SuaraKuis.bunyi('ketuk');
                setState(() => _tinta = i);
              },
              child: Container(width: 44, height: 44, margin: const EdgeInsets.symmetric(horizontal: 5), decoration: BoxDecoration(shape: BoxShape.circle, gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: w), border: Border.all(color: _tinta == i ? Warna.tinta : const Color(0x00FFFFFF), width: 3))),
            ),
          ),
      ]),
    ]);
  }
}

class _LukisTulis extends CustomPainter {
  const _LukisTulis(this.h, this.goresan, this.tinta, this.penuh, this.versi, this.dasar);
  final _Huruf? h;
  final List<List<Offset>> goresan;
  final List<Color> tinta;
  final bool penuh;
  final int versi;
  final Color dasar;

  @override
  void paint(Canvas c, Size z) {
    final x = h;
    if (x == null) return;
    c.scale(z.width / x.lebar);
    final kotak = Offset.zero & Size(x.lebar, _s);
    x.lukis(c, dasar);
    c.saveLayer(kotak, Paint());
    if (penuh) {
      c.drawRect(kotak, Paint());
    } else {
      final p = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = x.lebar > _s ? 38 : 46
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round;
      for (final g in goresan) {
        if (g.length == 1) {
          c.drawCircle(g.first, p.strokeWidth / 2, Paint());
        } else if (g.isNotEmpty) {
          c.drawPath(Path()..addPolygon(g, false), p);
        }
      }
    }
    c.saveLayer(kotak, Paint()..blendMode = BlendMode.srcIn);
    x.lukis(c, const Color(0xFF000000));
    c.drawRect(kotak, Paint()..blendMode = BlendMode.srcIn..shader = LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: tinta).createShader(kotak));
    c
      ..restore()
      ..restore();
  }

  @override
  bool shouldRepaint(_LukisTulis o) => true;
}
