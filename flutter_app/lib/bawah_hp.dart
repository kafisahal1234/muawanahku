// Bagian paling bawah layar di HP Android: tombol navigasi HP (tiga tombol atau garis geser) tidak pernah menutupi isi aplikasi.
// Permintaan Kafi 30 Des 2026: "Nanti saja" di lembar infaq tertutup tombol HP. Tingginya diambil dari HP-nya, bukan jarak tetap.
import 'package:flutter/material.dart' as m;
import 'package:flutter/services.dart';

import 'nav_kecil.dart';

/// Lembar bawah: warnanya sampai ke tepi layar, isinya selalu di atas tombol HP. Pengganti [m.showModalBottomSheet] di seluruh aplikasi.
Future<T?> showModalBottomSheet<T>({
  required m.BuildContext context,
  required m.WidgetBuilder builder,
  bool isScrollControlled = false,
  bool useSafeArea = false,
  bool? showDragHandle,
  m.Color? backgroundColor,
}) =>
    m.showModalBottomSheet<T>(
      context: context,
      isScrollControlled: isScrollControlled,
      useSafeArea: useSafeArea,
      showDragHandle: showDragHandle,
      backgroundColor: backgroundColor,
      builder: (c) => m.Stack(children: [
        // yang sudah memakai SafeArea sendiri tidak mendapat jarak dua kali
        m.SafeArea(top: false, left: false, right: false, child: m.Builder(builder: builder)),
        AlasNavigasi(backgroundColor ?? m.Theme.of(c).bottomSheetTheme.backgroundColor ?? m.Theme.of(c).colorScheme.surfaceContainerLow, alas: false),
      ]),
    );

/// Jarak tambahan di akhir daftar supaya baris terakhirnya tidak tertutup. Pada mode tiga tombol [Scaffold] sudah berhenti di atasnya.
double ruangBawah(m.BuildContext c) => AlasNavigasi.tigaTombol(c) && !AlasNavigasi.diTab(c) ? 0 : m.MediaQuery.paddingOf(c).bottom;

/// Kerangka layar dengan alas polos di belakang tombol HP, sewarna layarnya.
class Scaffold extends m.Scaffold {
  Scaffold({super.key, super.appBar, m.Widget? body, super.floatingActionButton, m.Widget? bottomNavigationBar, super.backgroundColor, super.extendBody, super.resizeToAvoidBottomInset})
      : super(
          body: body == null ? null : _Badan(warna: backgroundColor, lewat: extendBody, child: body),
          bottomNavigationBar: bottomNavigationBar == null ? null : _Bilah(warna: backgroundColor, alas: extendBody, child: bottomNavigationBar),
        );
}

/// Bilah bawah layar. Yang mengambang mendapat alas di belakang tombol HP; yang polos sudah berwarna sampai ke tepi.
class _Bilah extends m.StatelessWidget {
  const _Bilah({required this.child, required this.alas, this.warna});
  final m.Widget child;
  final m.Color? warna;
  final bool alas;

  @override
  m.Widget build(m.BuildContext context) => m.Stack(fit: m.StackFit.passthrough, children: [AlasNavigasi(warna ?? m.Theme.of(context).scaffoldBackgroundColor, alas: alas), child]);
}

class _Badan extends m.StatelessWidget {
  const _Badan({required this.child, required this.lewat, this.warna});
  final m.Widget child;
  final m.Color? warna;
  final bool lewat; // isi lewat di belakang tab bawah yang mengambang

  @override
  m.Widget build(m.BuildContext context) => m.Stack(fit: m.StackFit.passthrough, children: [
        // tiga tombol: isinya berhenti tepat di atas tombol HP, jadi layar mana pun tidak bisa tertutup
        m.SafeArea(top: false, left: false, right: false, bottom: !lewat && AlasNavigasi.tigaTombol(context) && !AlasNavigasi.diTab(context), child: m.NotificationListener<m.ScrollNotification>(onNotification: NavKecil.gulir, child: child)),
        AlasNavigasi(warna ?? m.Theme.of(context).scaffoldBackgroundColor),
      ]);
}

/// Alas di belakang tombol HP. Mode tiga tombol: polos sewarna layar, supaya tulisan yang lewat tidak bercampur dengan tombolnya.
/// Mode geser: tetap tembus, hanya garis kecilnya yang tampak. Warna tombolnya mengikuti terang atau gelapnya alas.
class AlasNavigasi extends m.StatelessWidget {
  const AlasNavigasi(this.warna, {super.key, this.alas = true});
  final m.Color warna;
  final bool alas;

  /// Bilah tiga tombol tingginya 48; garis geser 16 sampai 34.
  static bool tigaTombol(m.BuildContext c) => m.MediaQuery.viewPaddingOf(c).bottom >= 40;

  /// Di dalam tab: jarak bawahnya sudah termasuk tab yang mengambang, jadi lebih tinggi dari tombol HP saja.
  static bool diTab(m.BuildContext c) => m.MediaQuery.paddingOf(c).bottom > m.MediaQuery.viewPaddingOf(c).bottom + .5;

  @override
  m.Widget build(m.BuildContext context) {
    final t = m.MediaQuery.paddingOf(context).bottom == 0 ? 0.0 : m.MediaQuery.viewPaddingOf(context).bottom;
    if (t == 0) return const m.SizedBox.shrink();
    final gelap = m.ThemeData.estimateBrightnessForColor(warna) == m.Brightness.dark;
    return m.Positioned(
      left: 0,
      right: 0,
      bottom: 0,
      height: t,
      child: m.IgnorePointer(
        child: m.AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle(
            systemNavigationBarColor: m.Colors.transparent,
            systemNavigationBarDividerColor: m.Colors.transparent,
            systemNavigationBarContrastEnforced: false,
            systemNavigationBarIconBrightness: gelap ? m.Brightness.light : m.Brightness.dark,
          ),
          child: alas && tigaTombol(context) ? m.ColoredBox(color: warna.withValues(alpha: 1)) : const m.SizedBox.expand(),
        ),
      ),
    );
  }
}
