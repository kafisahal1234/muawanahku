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

/// Membungkus tombol kembali di kepala layar. Di layar lebar tombol itu jauh dari ibu jari, jadi ditambah satu di tepi kiri.
class KembaliDekat extends StatefulWidget {
  const KembaliDekat({super.key, required this.child});
  final Widget child;

  static bool lebar(BuildContext context) => MediaQuery.sizeOf(context).shortestSide >= 600;

  @override
  State<KembaliDekat> createState() => _KembaliDekatState();
}

class _KembaliDekatState extends State<KembaliDekat> {
  final kendali = OverlayPortalController();

  @override
  Widget build(BuildContext context) {
    final rute = ModalRoute.of(context);
    if (!KembaliDekat.lebar(context) || rute == null || rute.isFirst || Overlay.maybeOf(context) == null) return widget.child;
    if (!kendali.isShowing) WidgetsBinding.instance.addPostFrameCallback((_) => mounted ? kendali.show() : null);
    final gelap = Theme.of(context).brightness == Brightness.dark || Tema.gelap;
    return OverlayPortal(
      controller: kendali,
      overlayChildBuilder: (c) {
        final q = MediaQuery.of(c);
        if (q.viewInsets.bottom > 0) return const SizedBox.shrink(); // sedang mengetik
        return Positioned(
          left: 0,
          top: q.size.height * .6,
          child: ExcludeSemantics(
            child: FadeTransition(
              opacity: rute.animation ?? kAlwaysCompleteAnimation,
              child: Material(
                key: const Key('kembali-dekat'),
                color: gelap ? const Color(0xB32A5A46) : const Color(0xB30B6B43),
                borderRadius: const BorderRadius.horizontal(right: Radius.circular(30)),
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: () => Navigator.of(context).maybePop(),
                  child: const SizedBox(width: 34, height: 76, child: Icon(Icons.chevron_left, color: Colors.white, size: 28)),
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
