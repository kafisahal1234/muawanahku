// Warna dan tema terpusat (Material 3). Nilai warna mengikuti rancangan Beranda HP; mode gelap mengikuti rumus tools/buat_gelap.py di web.
import 'package:flutter/material.dart';

import 'hp.dart';

/// Pilihan tema di HP ini: terang (bawaan, seperti web), gelap, atau mengikuti HP.
abstract final class Tema {
  static final pilihan = ValueNotifier('terang');

  /// Dibaca semua warna di bawah saat digambar.
  static bool gelap = false;

  /// Tab pembuka layar utama; 'Akun' sesaat setelah tema diganti dari sana.
  static String tabAwal = 'Beranda';

  static Future<void> muat() async {
    await Hp.siap();
    pilihan.value = Hp.teks('mk_tema') ?? 'terang';
  }

  static void atur(String v) {
    Hp.tulis('mk_tema', v);
    pilihan.value = v;
  }

  static bool hitung(Brightness hp) => pilihan.value == 'gelap' || (pilihan.value == 'sistem' && hp == Brightness.dark);
}

const pilihanTema = [
  ('terang', Icons.light_mode_outlined, 'Mode terang', 'Latar putih, cocok di siang hari'),
  ('gelap', Icons.dark_mode_outlined, 'Mode gelap', 'Latar gelap, nyaman di malam hari dan hemat baterai'),
  ('sistem', Icons.settings_outlined, 'Ikuti pengaturan HP', 'Berganti otomatis mengikuti HP'),
];

/// Warna gelap untuk [c] menurut perannya: 'l' latar, 'g' garis, 't' teks dan ikon.
Color warnaGelap(Color c, String peran) {
  final h = HSLColor.fromColor(c), l = h.lightness, s = h.saturation;
  switch (peran) {
    case 'l':
      if (l > .985) return const Color(0xFF17221C);
      if (l < .62 || (s > .55 && l < .86)) return c;
      // Abu kehijauan yang hampir tanpa rona diberi rona hijau supaya senada dengan kartu.
      final netral = s < .28;
      return HSLColor.fromAHSL(c.a, netral ? 150 : h.hue, netral ? .16 : s * .42, (.13 + (1 - l) * .85).clamp(0, 1)).toColor();
    case 'g':
      if (l < .6) return c;
      return HSLColor.fromAHSL(c.a, h.hue, s * .35, (.22 + (1 - l) * .5).clamp(0, 1)).toColor();
    default:
      if (l >= .55) return c;
      return HSLColor.fromAHSL(c.a, h.hue, s * (s > .25 ? .85 : .4), (.95 - l * .5).clamp(.66, 1)).toColor();
  }
}

/// Warna yang berganti sendiri pada mode gelap. Tetap boleh `const`, karena gelapnya dihitung saat dipakai.
abstract class _WarnaGanti extends Color {
  const _WarnaGanti(super.value);
  String get peran;
  static final _hasil = <(int, String), Color>{};

  Color get _kini => _hasil[(_asli, peran)] ??= warnaGelap(Color.from(alpha: super.a, red: super.r, green: super.g, blue: super.b), peran);
  int get _asli => (super.a * 255).round() << 24 | (super.r * 255).round() << 16 | (super.g * 255).round() << 8 | (super.b * 255).round();

  @override
  double get a => Tema.gelap ? _kini.a : super.a;
  @override
  double get r => Tema.gelap ? _kini.r : super.r;
  @override
  double get g => Tema.gelap ? _kini.g : super.g;
  @override
  double get b => Tema.gelap ? _kini.b : super.b;
}

/// Latar.
class Wl extends _WarnaGanti {
  const Wl(super.value);
  @override
  String get peran => 'l';
}

/// Garis.
class Wg extends _WarnaGanti {
  const Wg(super.value);
  @override
  String get peran => 'g';
}

/// Teks dan ikon.
class Wt extends _WarnaGanti {
  const Wt(super.value);
  @override
  String get peran => 't';
}

/// Warna untuk teks, garis, dan latar terang; berganti pada mode gelap.
abstract final class Warna {
  static const kartu = Wl(0xFFFFFFFF);
  static const latar = Wl(0xFFF1F6F3); // kartu ayat
  static const garisTipis = Wg(0xFFE3EAE5);
  static const tinta = Wt(0xFF16261D);
  static const redup = Wt(0xFF4F6257);
  static const hijau = Wt(0xFF0B5D3B);
  static const kepala = Color(0xFF0B6B43);
  static const bulatKepala = Color(0xFF08502F);
  static const dok = Color(0xFF08482E);
  static const emas = Color(0xFFE2A93B);
  static const teksEmas = Color(0xFFF7D78C);
  static const lewat = Wt(0xFFB3261E);
  static const lewatDasar = Wl(0xFFFDECEA);
  static const merah = Wt(0xFFC62F22);
  static const hijauMuda = Wl(0xFFE5F5EC);
  static const aktif = Wl(0xFFD7EBDF);
  static const rel = Wg(0xFFCFDDD4);
  static const selesai = Wt(0xFF0E8F52);
}

/// Warna Beranda dan tab tamu di web (toska, `--tb-*`): terang dan gelap ditulis berpasangan.
abstract final class WarnaTamu {
  static Color _w(int terang, int gelap) => Color(Tema.gelap ? gelap : terang);
  static Color get dasar => _w(0xFFE6F1ED, 0xFF11181F);
  static Color get muda => _w(0xFFCFE5DE, 0xFF1B302F); // pita pemisah dan "Hari ini"
  static Color get kartu => _w(0xFFFFFFFF, 0xFF1A242E);
  static Color get tinta => _w(0xFF17222D, 0xFFE8EDF2);
  static Color get redup => _w(0xFF4A6064, 0xFFA9B7C4);
  static Color get teks => _w(0xFF0C5F53, 0xFF8ADBC8); // tautan dan ikon
  static Color get tombol => _w(0xFF0E6B5D, 0xFF127866);
  static Color get u => _w(0xFF0B5F55, 0xFF0A4D45);
  static Color get u2 => _w(0xFF0F7466, 0xFF0E6055);
  static Color get garis => _w(0x210B3B3B, 0x1FFFFFFF);
}

/// Menandai bagian layar yang memakai warna tamu, supaya kartu Beranda yang sama bisa dipakai tamu dan akun pondok.
class Nuansa extends InheritedWidget {
  const Nuansa({super.key, required super.child});

  static bool tamu(BuildContext context) => context.getInheritedWidgetOfExactType<Nuansa>() != null;

  @override
  bool updateShouldNotify(Nuansa lama) => false;
}

/// Jarak huruf bawaan Material lebih renggang daripada web; semuanya dirapatkan.
TextTheme _rapat(TextTheme t) {
  TextStyle? r(TextStyle? s) => s?.copyWith(letterSpacing: -.09);
  return TextTheme(
    displayLarge: r(t.displayLarge), displayMedium: r(t.displayMedium), displaySmall: r(t.displaySmall),
    headlineLarge: r(t.headlineLarge), headlineMedium: r(t.headlineMedium), headlineSmall: r(t.headlineSmall),
    titleLarge: r(t.titleLarge), titleMedium: r(t.titleMedium), titleSmall: r(t.titleSmall),
    bodyLarge: r(t.bodyLarge), bodyMedium: r(t.bodyMedium), bodySmall: r(t.bodySmall),
    labelLarge: r(t.labelLarge), labelMedium: r(t.labelMedium), labelSmall: r(t.labelSmall),
  );
}

/// Warna pekat sebagai latar tombol dan lencana (teksnya putih); sama pada kedua mode.
abstract final class WarnaDasar {
  static const tinta = Color(0xFF16261D);
  static const redup = Color(0xFF4F6257);
  static const hijau = Color(0xFF0B5D3B);
  static const kepala = Warna.kepala;
  static const bulatKepala = Warna.bulatKepala;
  static const dok = Warna.dok;
  static const lewat = Color(0xFFB3261E);
  static const merah = Color(0xFFC62F22);
  static const selesai = Color(0xFF0E8F52);
}

ThemeData temaAplikasi([bool gelap = false]) {
  final skema = gelap
      ? ColorScheme.fromSeed(seedColor: Warna.kepala, brightness: Brightness.dark, primary: const Color(0xFF7FD3AE), surface: const Color(0xFF17221C), onSurface: const Color(0xFFE3EDE7), onSurfaceVariant: const Color(0xFF9DB3A6))
      : ColorScheme.fromSeed(seedColor: Warna.kepala, primary: Warna.kepala, surface: Colors.white);
  final lembar = gelap ? const Color(0xFF17221C) : Colors.white;
  final tema = ThemeData(
    useMaterial3: true,
    fontFamily: 'Inter',
    colorScheme: skema,
    scaffoldBackgroundColor: gelap ? const Color(0xFF0E1712) : const Color(0xFFF3F6F4),
    textTheme: TextTheme(bodyMedium: TextStyle(color: gelap ? const Color(0xFFE3EDE7) : const Color(0xFF0E1A13), fontSize: 15.5)),
    materialTapTargetSize: MaterialTapTargetSize.padded,
    filledButtonTheme: gelap ? FilledButtonThemeData(style: FilledButton.styleFrom(backgroundColor: Warna.kepala, foregroundColor: Colors.white)) : null,
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: lembar,
      surfaceTintColor: Colors.transparent,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
    ),
    snackBarTheme: SnackBarThemeData(behavior: SnackBarBehavior.floating, backgroundColor: gelap ? const Color(0xFF2B3B32) : const Color(0xFF22302A), actionTextColor: Warna.teksEmas, contentTextStyle: gelap ? const TextStyle(color: Color(0xFFE3EDE7), fontFamily: 'Inter') : null),
  );
  return tema.copyWith(textTheme: _rapat(tema.textTheme), primaryTextTheme: _rapat(tema.primaryTextTheme));
}

/// Animasi dimatikan bila HP memakai "kurangi gerakan".
Duration gerak(BuildContext context, [int ms = 200]) => MediaQuery.disableAnimationsOf(context) ? Duration.zero : Duration(milliseconds: ms);
