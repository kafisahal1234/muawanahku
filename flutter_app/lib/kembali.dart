// Kembali yang mudah dijangkau: geser dari tepi kiri di semua layar, dan di tablet ada tombol kecil di tepi kiri dekat ibu jari.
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
                child: Material(
                  key: const Key('kembali-dekat'),
                  color: gelap ? const Color(0xB32A5A46) : const Color(0xB30B6B43),
                  borderRadius: const BorderRadius.horizontal(right: Radius.circular(30)),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: () => Navigator.of(context).maybePop(),
                    child: SizedBox(width: besar ? 34 : 24, height: besar ? 76 : 60, child: Icon(Icons.chevron_left, color: Colors.white, size: besar ? 28 : 23)),
                  ),
                ),
              ),
            ),
          ),
        );
      },
      child: widget.child,
    );
  }
}
