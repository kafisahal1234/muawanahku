// Geser kiri dan kanan: pindah tab dengan jari, dan deretan kartu yang selalu berhenti tepat di awal kartu.
import 'package:flutter/services.dart';

import 'material.dart';

/// Isi tab yang mengikuti jari. Hanya tab yang tampil yang dibuat, jadi tetap ringan. Sesudah dilepas isinya selalu
/// kembali tepat ke tempatnya. Yang memang bergeser mendatar di dalamnya (tabel, deret kartu) tetap didahulukan.
class GeserTab extends StatefulWidget {
  const GeserTab({super.key, required this.ke, required this.banyak, required this.pindah, required this.child});
  final int ke, banyak;
  final void Function(int) pindah;
  final Widget child;

  @override
  State<GeserTab> createState() => _GeserTabState();
}

class _GeserTabState extends State<GeserTab> with SingleTickerProviderStateMixin {
  late final _x = AnimationController.unbounded(vsync: this, value: 0)..addStatusListener(_selesai);
  int? _tuju; // tab yang sedang didatangi, selama isi lama masih keluar layar
  double _lebar = 1;

  bool _ada(int i) => i >= 0 && i < widget.banyak;

  void _selesai(AnimationStatus s) {
    if (s == AnimationStatus.completed && _tuju != null) _masuk(gerak: true);
  }

  /// Ganti ke tab tujuan, lalu isinya masuk dari sisi seberang.
  void _masuk({required bool gerak}) {
    final t = _tuju!, arah = t > widget.ke ? 1 : -1;
    _tuju = null;
    if (!mounted || !_ada(t)) {
      _x.value = 0;
      return;
    }
    HapticFeedback.selectionClick();
    widget.pindah(t);
    if (gerak) {
      _x.value = arah * _lebar * .3;
      _x.animateTo(0, duration: const Duration(milliseconds: 200), curve: Curves.easeOutCubic);
    } else {
      _x.value = 0;
    }
  }

  void _mulai(DragStartDetails _) => _tuju == null ? _x.stop() : _masuk(gerak: false);

  void _tarik(DragUpdateDetails d) {
    final baru = _x.value + d.delta.dx;
    // di tab paling ujung hanya memantul kecil
    _x.value = _ada(widget.ke + (baru < 0 ? 1 : -1)) ? baru.clamp(-_lebar, _lebar) : (_x.value + d.delta.dx * .25).clamp(-36.0, 36.0);
  }

  void _lepas(double laju) {
    final x = _x.value, arah = x < 0 ? 1 : -1, tenang = MediaQuery.disableAnimationsOf(context);
    final cukup = (x.abs() > _lebar * .24 && laju * x >= 0) || (laju.abs() > 420 && laju * x > 0 && x.abs() > 12);
    if (cukup && _ada(widget.ke + arah)) {
      _tuju = widget.ke + arah;
      if (tenang) return _masuk(gerak: false);
      _x.animateTo(-arah * _lebar, duration: const Duration(milliseconds: 130), curve: Curves.easeOut);
    } else if (tenang) {
      _x.value = 0;
    } else if (x != 0) {
      _x.animateTo(0, duration: const Duration(milliseconds: 180), curve: Curves.easeOutCubic);
    }
  }

  @override
  void didUpdateWidget(GeserTab lama) {
    super.didUpdateWidget(lama);
    // tab diganti dari tempat lain selagi isi lama keluar
    if (lama.ke != widget.ke && _tuju != null) {
      _tuju = null;
      _x.value = 0;
    }
  }

  @override
  void dispose() {
    _x.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, b) {
        if (b.maxWidth.isFinite && b.maxWidth > 0) _lebar = b.maxWidth;
        return GestureDetector(
          behavior: HitTestBehavior.translucent,
          excludeFromSemantics: true, // pembaca layar memakai tombol tabnya
          onHorizontalDragStart: widget.banyak < 2 ? null : _mulai,
          onHorizontalDragUpdate: widget.banyak < 2 ? null : _tarik,
          onHorizontalDragEnd: widget.banyak < 2 ? null : (d) => _lepas(d.primaryVelocity ?? 0),
          onHorizontalDragCancel: widget.banyak < 2 ? null : () => _tuju == null && !_x.isAnimating && _x.value != 0 ? _lepas(0) : null,
          child: AnimatedBuilder(
            animation: _x,
            builder: (_, isi) => ClipRect(
              clipBehavior: _x.value == 0 ? Clip.none : Clip.hardEdge,
              child: Transform.translate(offset: Offset(_x.value, 0), child: isi),
            ),
            child: RepaintBoundary(child: widget.child),
          ),
        );
      });
}

/// Deretan kartu mendatar: berhenti tepat di awal kartu. [langkah] = lebar kartu ditambah jaraknya.
class FisikaPas extends ScrollPhysics {
  const FisikaPas(this.langkah, {super.parent});
  final double langkah;

  @override
  FisikaPas applyTo(ScrollPhysics? ancestor) => FisikaPas(langkah, parent: buildParent(ancestor));

  @override
  Simulation? createBallisticSimulation(ScrollMetrics p, double velocity) {
    if ((velocity <= 0 && p.pixels <= p.minScrollExtent) || (velocity >= 0 && p.pixels >= p.maxScrollExtent)) return super.createBallisticSimulation(p, velocity);
    // sejauh lemparan biasa, lalu dibulatkan ke kartu terdekat; lemparan kecil tetap maju satu kartu
    final wajar = super.createBallisticSimulation(p, velocity)?.x(double.infinity);
    var kartu = ((wajar != null && wajar.isFinite ? wajar : p.pixels) / langkah).roundToDouble();
    if (velocity.abs() > 250 && (kartu * langkah - p.pixels) * velocity <= 0) kartu += velocity.sign;
    final tujuan = (kartu * langkah).clamp(p.minScrollExtent, p.maxScrollExtent), tol = toleranceFor(p);
    if ((tujuan - p.pixels).abs() < tol.distance) return null;
    return ScrollSpringSimulation(spring, p.pixels, tujuan, velocity, tolerance: tol);
  }

  @override
  bool get allowImplicitScrolling => false;
}
