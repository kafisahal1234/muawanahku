// Navigasi bawah mengecil selama layar digulir jari dan kembali sesudah berhenti (src/nav_kecil.js, permintaan Kafi 31 Des 2026).
// Kembalinya menunggu [jeda]: orang menggulir beberapa kali berturut-turut, dan tanpa jeda navigasinya terlihat berkedip (Kafi, 1 Jan 2027).
// Gulirnya dibaca satu kali di Scaffold kita (bawah_hp.dart). Navigasi bawah yang baru: bungkus dengan [NavKecil].
import 'dart:async';

import 'package:flutter/material.dart';

class NavKecil extends StatefulWidget {
  /// Navigasi yang mengambang: mengecil ke tengah bawah.
  const NavKecil({super.key, required this.child}) : alas = null;

  /// Bilah selebar layar: turun sedikit dan isinya mengecil, tepinya tetap menempel.
  const NavKecil.rata({super.key, required Color this.alas, required this.child});
  final Widget child;
  final Color? alas;

  static final kecil = ValueNotifier(false);
  static const _skala = .82, _mulai = 10;
  static const jeda = Duration(milliseconds: 800);
  static double? _awal;
  static Timer? _diam;
  static int _terpasang = 0; // tanpa navigasi bawah di layar, gulirnya tidak perlu dihitung

  static void _berhenti() {
    _diam?.cancel();
    _diam = null;
    kecil.value = false;
  }

  /// Hanya gulir oleh jari (dan sisa lajunya): pindah tab dan perapian layar tidak dihitung.
  static bool gulir(ScrollNotification n) {
    if (_terpasang == 0 || n.metrics.axis != Axis.vertical) return false;
    final y = n.metrics.pixels.clamp(n.metrics.minScrollExtent, n.metrics.maxScrollExtent);
    if (n is ScrollStartNotification) {
      _awal = n.dragDetails == null ? null : y;
    } else if (n is ScrollUpdateNotification && _awal != null) {
      if (!kecil.value && (y - _awal!).abs() >= _mulai) kecil.value = true;
      _diam?.cancel();
      _diam = Timer(jeda, () {
        if (_awal != null) _awal = y; // jari masih di layar: dihitung dari sini lagi
        _berhenti();
      });
    } else if (n is ScrollEndNotification) {
      _awal = null; // ukurannya kembali lewat [jeda] di atas
    }
    return false;
  }

  @override
  State<NavKecil> createState() => _NavKecilState();
}

class _NavKecilState extends State<NavKecil> {
  @override
  void initState() {
    super.initState();
    NavKecil._terpasang++;
  }

  @override
  void dispose() {
    if (--NavKecil._terpasang == 0) {
      NavKecil._awal = null;
      NavKecil._berhenti();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final alas = widget.alas, tenang = MediaQuery.disableAnimationsOf(context);
    return ValueListenableBuilder(
      valueListenable: NavKecil.kecil,
      child: widget.child,
      builder: (_, k, anak) {
        final ya = k && !tenang;
        final isi = AnimatedScale(scale: ya ? NavKecil._skala : 1, alignment: alas == null ? Alignment.bottomCenter : Alignment.topCenter, duration: const Duration(milliseconds: 260), curve: const Cubic(.2, .8, .2, 1), child: anak);
        return alas == null ? isi : AnimatedSlide(offset: Offset(0, ya ? .18 : 0), duration: const Duration(milliseconds: 260), curve: const Cubic(.2, .8, .2, 1), child: ColoredBox(color: alas, child: isi));
      },
    );
  }
}
