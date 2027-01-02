// Kembali yang mudah dijangkau: geser dari tepi kiri di semua layar, dan di tablet ada tombol kecil di tepi kiri dekat ibu jari.
import 'package:flutter/cupertino.dart' show CupertinoPageTransition, CupertinoPageTransitionsBuilder;
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';

import 'material.dart';
import 'tema.dart';

/// Layar yang halamannya digeser menyamping (mushaf): geseran dari tepi tetap membalik halaman, tidak menutup layarnya.
abstract interface class GeserSendiri {}

class RuteLayar<T> extends MaterialPageRoute<T> {
  RuteLayar(this.layar) : super(builder: (_) => layar);
  final Widget layar;

  @override
  bool get popGestureEnabled => layar is! GeserSendiri && super.popGestureEnabled;
}

/// Perpindahan layar: layar baru meluncur dari kanan, dan bisa ditarik kembali dari sisi kiri mengikuti jari.
/// Bawaan Flutter hanya peka 20 titik dari tepi dan harus ditarik lebih dari separuh layar, jadi di HP bersarung hampir tidak terasa.
class PindahLayar extends CupertinoPageTransitionsBuilder {
  const PindahLayar();

  @override
  Widget buildTransitions<T>(PageRoute<T> route, BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation, Widget child) => route.fullscreenDialog
      ? super.buildTransitions(route, context, animation, secondaryAnimation, child)
      : CupertinoPageTransition(primaryRouteAnimation: animation, secondaryRouteAnimation: secondaryAnimation, linearTransition: route.popGestureInProgress, child: GeserKembali(rute: route, child: child));
}

/// Sentuhan di dalamnya tidak dipakai untuk geser kembali: bidang gambar, kartu yang digeser, dan penggeser nilai.
class TanpaGeserKembali extends StatelessWidget {
  const TanpaGeserKembali({super.key, required this.child});
  final Widget child;
  static int _jari = -1;

  @override
  Widget build(BuildContext context) => Listener(onPointerDown: (e) => _jari = e.pointer, child: child);
}

class GeserKembali extends StatefulWidget {
  const GeserKembali({super.key, required this.rute, required this.child});
  final PageRoute<dynamic> rute;
  final Widget child;

  /// Lebar daerah peka dari tepi kiri.
  static const tepi = 48.0;

  @override
  State<GeserKembali> createState() => GeserKembaliState();
}

class GeserKembaliState extends State<GeserKembali> {
  late final _jari = _GeserKanan(debugOwner: this)
    ..onStart = _mulai
    ..onUpdate = _tarik
    ..onEnd = ((d) => _lepas(d.velocity.pixelsPerSecond.dx))
    ..onCancel = (() => _lepas(0));
  NavigatorState? _nav;

  AnimationController get _jalan => widget.rute.controller!; // ignore: invalid_use_of_protected_member

  /// Dipakai juga oleh tombol kembali kiri bawah, yang letaknya di atas layar ini.
  void sentuh(PointerDownEvent e) {
    if (widget.rute.popGestureEnabled) _jari.addPointer(e);
  }

  void _mulai(DragStartDetails _) {
    _nav = widget.rute.navigator?..didStartUserGesture();
    FocusManager.instance.primaryFocus?.unfocus();
  }

  void _tarik(DragUpdateDetails d) {
    if (_nav != null) _jalan.value -= d.delta.dx / context.size!.width;
  }

  /// Cukup ditarik seperempat layar, atau disentak pendek.
  void _lepas(double laju) {
    final nav = _nav;
    if (nav == null) return;
    _nav = null;
    final c = _jalan, kembali = widget.rute.isCurrent && laju > -200 && (laju > 350 || c.value < .74);
    if (!kembali) {
      if (widget.rute.isActive) c.animateTo(1, duration: const Duration(milliseconds: 260), curve: Curves.easeOutCubic);
    } else {
      HapticFeedback.lightImpact();
      nav.pop();
      if (c.isAnimating) c.animateBack(0, duration: Duration(milliseconds: 120 + (180 * c.value).round()), curve: Curves.easeOutCubic);
    }
    if (!c.isAnimating) return nav.didStopUserGesture();
    late final AnimationStatusListener habis;
    habis = (_) {
      nav.didStopUserGesture();
      c.removeStatusListener(habis);
    };
    c.addStatusListener(habis);
  }

  @override
  void dispose() {
    _jari.dispose();
    if (_nav case final n?) WidgetsBinding.instance.addPostFrameCallback((_) => n.mounted ? n.didStopUserGesture() : null);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Listener(
        onPointerDown: (e) {
          if (e.pointer != TanpaGeserKembali._jari && e.localPosition.dx < GeserKembali.tepi + MediaQuery.paddingOf(context).left) sentuh(e);
        },
        child: widget.child,
      );
}

/// Hanya menerima geseran ke kanan yang jelas mendatar, sedikit lebih cepat daripada penggeser lain di bawah jari.
/// Geseran ke kiri dan ke atas tetap milik isi layar.
class _GeserKanan extends HorizontalDragGestureRecognizer {
  _GeserKanan({super.debugOwner});
  Offset _awal = Offset.zero, _kini = Offset.zero;

  @override
  void addAllowedPointer(PointerDownEvent event) {
    _awal = _kini = event.position;
    super.addAllowedPointer(event);
  }

  @override
  void handleEvent(PointerEvent event) {
    if (event is PointerMoveEvent) _kini = event.position;
    super.handleEvent(event);
  }

  @override
  bool hasSufficientGlobalDistanceToAccept(PointerDeviceKind pointerDeviceKind, double? deviceTouchSlop) {
    final d = _kini - _awal;
    return d.dx > 12 && d.dx > d.dy.abs() * 1.3;
  }
}

/// Membungkus tombol kembali di kepala layar, dan menambah satu lagi di kiri bawah dekat ibu jari (HP dan tablet).
/// Letaknya di atas bilah bawah mana pun. Bersembunyi selama menggulir ke bawah dan saat mengetik, supaya tidak menutupi bacaan.
class KembaliDekat extends StatefulWidget {
  const KembaliDekat({super.key, required this.child});
  final Widget child;

  static bool lebar(BuildContext context) => MediaQuery.sizeOf(context).shortestSide >= 600;

  @override
  State<KembaliDekat> createState() => _KembaliDekatState();
}

class _KembaliDekatState extends State<KembaliDekat> {
  final kendali = OverlayPortalController();
  final tampil = ValueNotifier(true);
  ScrollNotificationObserverState? pengamat;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final p = ScrollNotificationObserver.maybeOf(context);
    if (p != pengamat) {
      pengamat?.removeListener(_gulir);
      pengamat = p?..addListener(_gulir);
    }
  }

  void _gulir(ScrollNotification n) {
    if (n.metrics.axis != Axis.vertical || n is! ScrollUpdateNotification) return;
    final d = n.scrollDelta ?? 0;
    if (n.metrics.pixels <= 40 || d < -1) {
      tampil.value = true;
    } else if (d > 1) {
      tampil.value = false;
    }
  }

  @override
  void dispose() {
    pengamat?.removeListener(_gulir);
    tampil.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final rute = ModalRoute.of(context);
    if (rute == null || rute.isFirst || Overlay.maybeOf(context) == null) return widget.child;
    if (!kendali.isShowing) WidgetsBinding.instance.addPostFrameCallback((_) => mounted ? kendali.show() : null);
    final gelap = Theme.of(context).brightness == Brightness.dark || Tema.gelap;
    return OverlayPortal(
      controller: kendali,
      overlayChildBuilder: (c) {
        final q = MediaQuery.of(c), besar = KembaliDekat.lebar(c);
        if (q.viewInsets.bottom > 0) return const SizedBox.shrink(); // sedang mengetik
        return Positioned(
          left: 0,
          bottom: q.viewPadding.bottom + (besar ? 150 : 104),
          child: ExcludeSemantics(
            child: FadeTransition(
              opacity: rute.animation ?? kAlwaysCompleteAnimation,
              child: ValueListenableBuilder(
                valueListenable: tampil,
                builder: (_, ya, isi) => IgnorePointer(ignoring: !ya, child: AnimatedSlide(offset: Offset(ya ? 0 : -1.1, 0), duration: gerak(c, 180), curve: Curves.easeOut, child: isi)),
                child: Listener(onPointerDown: (e) => context.findAncestorStateOfType<GeserKembaliState>()?.sentuh(e), child: Material(
                  key: const Key('kembali-dekat'),
                  color: gelap ? const Color(0xB32A5A46) : const Color(0xB30B6B43),
                  borderRadius: const BorderRadius.horizontal(right: Radius.circular(30)),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: () => Navigator.of(context).maybePop(),
                    child: SizedBox(width: besar ? 34 : 24, height: besar ? 76 : 60, child: Icon(Icons.chevron_left, color: Colors.white, size: besar ? 28 : 23)),
                  ),
                )),
              ),
            ),
          ),
        );
      },
      child: widget.child,
    );
  }
}
