// Tulisan sempit yang katanya tidak pernah terpotong di tengah ("Pengaju an"): bila kata terpanjangnya tidak muat, hurufnya mengecil sedikit.
import 'dart:math';

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

final _lebar = <(String, double, int, double), double>{};

double _lebarKata(String kata, TextStyle gaya, double skala) {
  if (_lebar.length > 900) _lebar.clear();
  return _lebar[(kata, gaya.fontSize ?? 14, (gaya.fontWeight ?? FontWeight.w400).value, skala)] ??= () {
    final p = TextPainter(text: TextSpan(text: kata, style: gaya), textDirection: TextDirection.ltr, textScaler: TextScaler.linear(skala), maxLines: 1)..layout();
    final w = p.width;
    p.dispose();
    return w;
  }();
}

/// Ukuran huruf supaya semua kata di [teks] muat pada [lebar]; paling kecil 70 persen dari ukuran di HP itu. [sebaris] = seluruh tulisannya harus muat.
TextScaler skalaUtuh(BuildContext context, Iterable<String> teks, TextStyle gaya, double lebar, {double maks = 3, bool sebaris = false}) {
  final g = DefaultTextStyle.of(context).style.merge(gaya), f = g.fontSize ?? 14, asal = MediaQuery.textScalerOf(context).clamp(maxScaleFactor: maks), s = asal.scale(f) / f;
  if (!lebar.isFinite || lebar <= 0) return asal;
  var w = 0.0;
  for (final t in teks) {
    for (final k in sebaris ? [t] : t.split(RegExp(r'\s+'))) {
      w = max(w, _lebarKata(k, g, s));
    }
  }
  return w <= lebar ? asal : TextScaler.linear(s * max(.7, (lebar - .5) / w));
}

class TeksUtuh extends StatelessWidget {
  const TeksUtuh(this.teks, {super.key, required this.gaya, this.rata = TextAlign.center, this.baris = 2});
  final String teks;
  final TextStyle gaya;
  final TextAlign rata;
  final int? baris;

  @override
  Widget build(BuildContext context) => MuatKata(rata: rata, child: Text(teks, textAlign: rata, maxLines: baris, overflow: baris == null ? null : TextOverflow.ellipsis, style: gaya));
}

/// Mengecilkan isinya sampai kata terpanjangnya muat, paling kecil 70 persen. Boleh di dalam baris yang tingginya disamakan.
class MuatKata extends SingleChildRenderObjectWidget {
  const MuatKata({super.key, super.child, this.rata = TextAlign.start});
  final TextAlign rata;
  @override
  RenderObject createRenderObject(BuildContext context) => _RenderMuatKata(rata);
  @override
  void updateRenderObject(BuildContext context, covariant RenderObject renderObject) => (renderObject as _RenderMuatKata).rata = rata;
}

class _RenderMuatKata extends RenderProxyBox {
  _RenderMuatKata(this._rata);
  TextAlign _rata;
  set rata(TextAlign v) {
    if (v == _rata) return;
    _rata = v;
    markNeedsLayout();
  }

  double _skala = 1;
  Offset _geser = Offset.zero;

  double _untuk(double lebar) {
    if (child == null || !lebar.isFinite || lebar <= 0) return 1;
    final perlu = child!.getMinIntrinsicWidth(double.infinity);
    return perlu <= lebar + .01 ? 1 : max(.7, lebar / perlu);
  }

  @override
  double computeMinIntrinsicWidth(double height) => (child?.getMinIntrinsicWidth(height) ?? 0) * .7;
  @override
  double computeMinIntrinsicHeight(double width) => computeMaxIntrinsicHeight(width);
  @override
  double computeMaxIntrinsicHeight(double width) {
    final s = _untuk(width);
    return (child?.getMaxIntrinsicHeight(width / s) ?? 0) * s;
  }

  @override
  Size computeDryLayout(BoxConstraints constraints) {
    final s = _untuk(constraints.maxWidth);
    return child == null ? constraints.smallest : constraints.constrain(child!.getDryLayout(BoxConstraints(minWidth: constraints.minWidth / s, maxWidth: constraints.maxWidth / s)) * s);
  }

  @override
  double? computeDryBaseline(BoxConstraints constraints, TextBaseline baseline) {
    final s = _untuk(constraints.maxWidth), b = child?.getDryBaseline(BoxConstraints(minWidth: constraints.minWidth / s, maxWidth: constraints.maxWidth / s), baseline);
    return b == null ? null : b * s;
  }

  @override
  double? computeDistanceToActualBaseline(TextBaseline baseline) {
    final b = child?.getDistanceToActualBaseline(baseline);
    return b == null ? null : b * _skala;
  }

  @override
  void performLayout() {
    if (child == null) {
      size = constraints.smallest;
      return;
    }
    final s = _skala = _untuk(constraints.maxWidth);
    child!.layout(BoxConstraints(minWidth: constraints.minWidth / s, maxWidth: constraints.maxWidth / s), parentUsesSize: true);
    size = constraints.constrain(child!.size * s);
    final sisa = size.width - child!.size.width * s;
    _geser = Offset(_rata == TextAlign.center ? sisa / 2 : 0, 0);
  }

  Matrix4 get _ubah => Matrix4.translationValues(_geser.dx, _geser.dy, 0)..scaleByDouble(_skala, _skala, 1, 1);

  @override
  void paint(PaintingContext context, Offset offset) {
    if (child == null) return;
    if (_skala == 1) {
      layer = null;
      return context.paintChild(child!, offset + _geser);
    }
    layer = context.pushTransform(needsCompositing, offset, _ubah, (c, o) => c.paintChild(child!, o), oldLayer: layer is TransformLayer ? layer as TransformLayer : null);
  }

  @override
  void applyPaintTransform(RenderObject child, Matrix4 transform) => transform.multiply(_ubah);

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) => child != null && result.addWithPaintTransform(transform: _ubah, position: position, hitTest: (r, p) => child!.hitTest(r, position: p));
}
