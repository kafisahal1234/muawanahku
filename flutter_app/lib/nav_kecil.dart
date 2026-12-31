// Navigasi bawah mengecil selama layar digulir jari dan kembali begitu berhenti (src/nav_kecil.js, permintaan Kafi 31 Des 2026).
// Gulirnya dibaca satu kali di Scaffold kita (bawah_hp.dart). Navigasi bawah yang baru: bungkus dengan [NavKecil].
import 'dart:async';

import 'package:flutter/material.dart';

class NavKecil extends StatelessWidget {
  /// Navigasi yang mengambang: mengecil ke tengah bawah.
  const NavKecil({super.key, required this.child}) : alas = null;

  /// Bilah selebar layar: turun sedikit dan isinya mengecil, tepinya tetap menempel.
  const NavKecil.rata({super.key, required Color this.alas, required this.child});
  final Widget child;
  final Color? alas;

  static final kecil = ValueNotifier(false);
  static const _skala = .82, _mulai = 10;
  static double? _awal;
  static Timer? _diam;

  static void _berhenti() {
    _diam?.cancel();
    _diam = null;
    kecil.value = false;
  }

  /// Hanya gulir oleh jari (dan sisa lajunya): pindah tab dan perapian layar tidak dihitung.
  static bool gulir(ScrollNotification n) {
    if (n.metrics.axis != Axis.vertical) return false;
    final y = n.metrics.pixels.clamp(n.metrics.minScrollExtent, n.metrics.maxScrollExtent);
    if (n is ScrollStartNotification) {
      _awal = n.dragDetails == null ? null : y;
    } else if (n is ScrollUpdateNotification && _awal != null) {
      if (!kecil.value && (y - _awal!).abs() >= _mulai) kecil.value = true;
      _diam?.cancel();
      _diam = Timer(const Duration(milliseconds: 200), () {
        _awal = y;
        _berhenti();
      });
    } else if (n is ScrollEndNotification) {
      _awal = null;
      _berhenti();
    }
    return false;
  }

  @override
  Widget build(BuildContext context) {
    final tenang = MediaQuery.disableAnimationsOf(context);
    return ValueListenableBuilder(
      valueListenable: kecil,
      child: child,
      builder: (_, k, anak) {
        final ya = k && !tenang;
        final isi = AnimatedScale(scale: ya ? _skala : 1, alignment: alas == null ? Alignment.bottomCenter : Alignment.topCenter, duration: const Duration(milliseconds: 260), curve: const Cubic(.2, .8, .2, 1), child: anak);
        return alas == null ? isi : AnimatedSlide(offset: Offset(0, ya ? .18 : 0), duration: const Duration(milliseconds: 260), curve: const Cubic(.2, .8, .2, 1), child: ColoredBox(color: alas!, child: isi));
      },
    );
  }
}
