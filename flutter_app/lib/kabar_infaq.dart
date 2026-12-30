// Pemberitahuan infaq yang masuk: tiga kapsul kecil terpisah di atas menu bawah, langsung terlihat tanpa menggulir (Kafi 30 Des 2026).
// 3 infaq terbaru dalam 7 hari terakhir, tampil bersamaan 5 detik lalu mengecil dan memudar, tanpa tombol X. Melayang di atas isi
// layar, jadi tidak ada yang bergeser. Kapsulnya kaca buram; buramnya dibuat sekali untuk ketiganya (BackdropGroup) dan hanya
// seluas kapsul selama 5 detik, supaya tetap ringan di HP RAM kecil.
import 'dart:async';
import 'dart:ui' show ImageFilter;

import 'data.dart';
import 'infaq.dart';
import 'material.dart';
import 'tema.dart';

/// Diletakkan di dalam [Stack] layar Beranda. Tampil sekali setiap aplikasi dibuka.
class KabarInfaq extends StatefulWidget {
  const KabarInfaq({super.key, required this.buka});
  final VoidCallback buka;

  static bool sudah = false; // sudah tampil sejak aplikasi dibuka
  static const umur = Duration(days: 7);
  static const tunggu = Duration(milliseconds: 900), lama = Duration(seconds: 5);

  @override
  State<KabarInfaq> createState() => _KabarInfaqState();
}

class _KabarInfaqState extends State<KabarInfaq> with SingleTickerProviderStateMixin {
  // 0 = tidak tampak, 1 = di tempatnya
  late final _naik = AnimationController(vsync: this, duration: const Duration(milliseconds: 320), reverseDuration: const Duration(milliseconds: 260));
  late final _gerak = CurvedAnimation(parent: _naik, curve: Curves.easeOutCubic, reverseCurve: Curves.easeInCubic);
  final _tarik = ValueNotifier(Offset.zero);
  List<Dok> _x = const [];
  Timer? _waktu;

  @override
  void initState() {
    super.initState();
    if (infaqDiAplikasi && !KabarInfaq.sudah) _muat();
  }

  Future<void> _muat() async {
    final semua = await Data.infaqTerbaru(sejak: DateTime.now().subtract(KabarInfaq.umur).millisecondsSinceEpoch);
    if (!mounted || semua == null || semua.isEmpty) return;
    _waktu = Timer(KabarInfaq.tunggu, () => _tampilkan(semua.take(3).toList())); // urut dari yang paling baru
  }

  void _tampilkan(List<Dok> x) {
    if (!mounted) return;
    // sedang di layar lain: tunggu sampai kembali ke Beranda, supaya tidak terlewat
    if (ModalRoute.of(context)?.isCurrent == false) {
      _waktu = Timer(KabarInfaq.lama, () => _tampilkan(x));
      return;
    }
    KabarInfaq.sudah = true;
    _tarik.value = Offset.zero;
    setState(() => _x = x);
    MediaQuery.disableAnimationsOf(context) ? _naik.value = 1 : _naik.forward(from: 0);
    _waktu = Timer(KabarInfaq.lama, _tutup);
  }

  Future<void> _tutup() async {
    _waktu?.cancel();
    if (!mounted || _x.isEmpty) return;
    MediaQuery.disableAnimationsOf(context) ? _naik.value = 0 : await _naik.reverse().orCancel.catchError((_) {});
    if (mounted) setState(() => _x = const []);
  }

  void _lepas(DragEndDetails d) {
    final t = _tarik.value, v = d.velocity.pixelsPerSecond;
    if (t.dy > 18 || t.dx.abs() > 60 || v.dy > 300 || v.dx.abs() > 600) {
      _tutup();
    } else {
      _tarik.value = Offset.zero;
      _waktu = Timer(KabarInfaq.lama, _tutup);
    }
  }

  @override
  void dispose() {
    _waktu?.cancel();
    _gerak.dispose();
    _naik.dispose();
    _tarik.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final x = _x;
    return Positioned(
      left: 16,
      right: 16,
      bottom: MediaQuery.paddingOf(context).bottom + 6, // tepat di atas menu bawah (dan kartu tugas, bila ada)
      child: x.isEmpty
          ? const SizedBox.shrink()
          : Center(
              heightFactor: 1,
              child: ScaleTransition(
                scale: Tween(begin: .8, end: 1.0).animate(_gerak),
                child: ValueListenableBuilder(
                  valueListenable: _tarik,
                  builder: (_, t, anak) => Transform.translate(offset: t, child: anak),
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () {
                      _tutup();
                      widget.buka();
                    },
                    onPanStart: (_) => _waktu?.cancel(),
                    onPanUpdate: (d) {
                      final t = _tarik.value + d.delta;
                      _tarik.value = Offset(t.dx, t.dy < 0 ? 0 : t.dy);
                    },
                    onPanEnd: _lepas,
                    child: Padding(
                      key: const Key('kabar-infaq'),
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: BackdropGroup(
                        child: Column(mainAxisSize: MainAxisSize.min, spacing: 4, children: [for (final d in x) FittedBox(fit: BoxFit.scaleDown, child: _Kapsul(d, _gerak))]),
                      ),
                    ),
                  ),
                ),
              ),
            ),
    );
  }
}

class _Kapsul extends StatelessWidget {
  const _Kapsul(this.x, this.gerak);
  final Dok x;
  final Animation<double> gerak;

  @override
  Widget build(BuildContext context) {
    final jumlah = rupiah(x['jml'] as num);
    const huruf = TextStyle(fontSize: 11.5, height: 1.2, fontWeight: FontWeight.w600, color: Colors.white), emas = Color(0xFFFFD479);
    final sudut = BorderRadius.circular(99);
    return MediaQuery.withClampedTextScaling(
      maxScaleFactor: 1.3,
      child: Semantics(
        liveRegion: true,
        button: true,
        label: '${x['nama']} berinfaq $jumlah. Buka Infaq',
        excludeSemantics: true,
        child: ClipRRect(
          borderRadius: sudut,
          child: AnimatedBuilder(
            animation: gerak,
            // buram dan isinya memudar sendiri-sendiri: kaca buram di dalam lapisan pudar tidak melihat layar di belakangnya
            builder: (_, isi) => BackdropFilter.grouped(filter: ImageFilter.blur(sigmaX: 9 * gerak.value, sigmaY: 9 * gerak.value), child: isi),
            child: FadeTransition(
              opacity: gerak,
              child: Container(
                constraints: const BoxConstraints(minHeight: 24),
                padding: const EdgeInsets.fromLTRB(3, 2, 10, 2),
                decoration: BoxDecoration(
                  // cukup gelap supaya tulisannya terbaca di atas latar putih sekalipun
                  color: Color(Tema.gelap ? 0xA30E2E26 : 0xC70B2C23),
                  borderRadius: sudut,
                  border: Border.all(color: const Color(0x47FFFFFF)),
                ),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Container(
                    width: 17,
                    height: 17,
                    decoration: const BoxDecoration(shape: BoxShape.circle, color: Color(0xFF176B58)),
                    child: const Icon(Icons.favorite_rounded, size: 10, color: emas),
                  ),
                  const SizedBox(width: 6),
                  ConstrainedBox(constraints: const BoxConstraints(maxWidth: 170), child: Text('${x['nama']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: huruf)),
                  Text(' infaq ', style: huruf.copyWith(fontWeight: FontWeight.w500, color: const Color(0xFFDCE9E3))),
                  Text(jumlah, style: huruf.copyWith(fontWeight: FontWeight.w700, color: emas, fontFeatures: const [FontFeature.tabularFigures()])),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
