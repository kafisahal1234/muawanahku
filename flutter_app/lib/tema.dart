// Warna dan tema terpusat (Material 3). Nilai warna mengikuti rancangan Beranda HP; mode gelap mengikuti rumus tools/buat_gelap.py di web.
import 'kembali.dart' show PindahLayar;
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

/// Warna pokok yang gelapnya ditulis tetap di web (tinta, redup, garis tipis).
const _gelapPasti = {0xFF0E1A13: 0xFFE3EDE7, 0xFF3E4C44: 0xFF9DB3A6, 0xFF14251B: 0xFFD9E8DF, 0xFF5D6C64: 0xFF9DB3A6, 0xFFE3EAE5: 0xFF3D433E, 0xFFD6E1DA: 0xFF26352C, 0xFFEEF2EF: 0xFF3D433E};

/// Warna gelap untuk [c] menurut perannya: 'l' latar, 'g' garis, 't' teks dan ikon.
Color warnaGelap(Color c, String peran) {
  if (_gelapPasti[c.toARGB32()] case final p? when peran != 'l') return Color(p);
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
  static const tinta = Wt(0xFF0E1A13);
  static const redup = Wt(0xFF3E4C44);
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
  static Color get isian => Tema.gelap ? const Color(0xFF232B25) : const Color(0xFFF7FAF8);
  static Color get tepiIsian => Tema.gelap ? const Color(0xFF57605A) : const Color(0xFFAFC2B6);
  static const selesai = Wt(0xFF0E8F52);
}

/// Warna Beranda dan tab tamu di web (toska, `--tb-*`): terang dan gelap ditulis berpasangan.
abstract final class WarnaTamu {
  static Color _w(int terang, int gelap) => Color(Tema.gelap ? gelap : terang);
  static Color get dasar => _w(0xFFFFFFFF, 0xFF11181F);
  static Color get muda => _w(0xFFEEF4F2, 0xFF1B302F); // pita pemisah dan "Hari ini"
  static Color get kartu => _w(0xFFFFFFFF, 0xFF1A242E);
  static Color get tinta => _w(0xFF17222D, 0xFFE8EDF2);
  static Color get redup => _w(0xFF4A6064, 0xFFA9B7C4);
  static Color get teks => _w(0xFF0C5F53, 0xFF8ADBC8); // tautan dan ikon
  static Color get tombol => _w(0xFF0E6B5D, 0xFF127866);
  static Color get u => _w(0xFF0B5F55, 0xFF0A4D45);
  static Color get u2 => _w(0xFF0F7466, 0xFF0E6055);
  static Color get garis => _w(0x210B3B3B, 0x1FFFFFFF);
  static Color get garisKartu => _w(0xFFE1EBE8, 0x00000000); // kartu putih di atas latar putih
  static BoxBorder get tepi => Border.all(color: garisKartu);
  // Kotak sholat: toska lembut saat terang, hijau tua bergaris emas saat gelap
  static List<Color> get sholat => [_w(0xFFD3F0EB, 0xFF0F6054), _w(0xFFB3E1DA, 0xFF0A473F)];
  static Color get sholatTepi => _w(0x00000000, 0xFFE3B355);
  static Color get sholatTinta => _w(0xFF0E3B36, 0xFFFFFFFF);
  static Color get sholatRedup => _w(0xFF2F5D57, 0xFFCDE6DF);
  static Color get sholatUtama => _w(0xFF0B6B60, 0xFFFFD580);
  static Color get sholatAlur => _w(0x2E0B6B60, 0x33FFFFFF);
  static Color get sholatJejak => _w(0xFF16897C, 0xFFF3BE52);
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
    // geser dari tepi kiri = kembali, juga di Android bertombol tiga
    pageTransitionsTheme: const PageTransitionsTheme(builders: {TargetPlatform.android: PindahLayar(), TargetPlatform.iOS: PindahLayar()}),
    fontFamily: 'Inter',
    fontFamilyFallback: const ['Naskh', 'LPMQ', 'Inter'],
    colorScheme: skema,
    scaffoldBackgroundColor: gelap ? const Color(0xFF272F2A) : const Color(0xFFF3F6F4),
    textTheme: TextTheme(bodyMedium: TextStyle(color: gelap ? const Color(0xFFE3EDE7) : const Color(0xFF0E1A13), fontSize: 15.5)),
    materialTapTargetSize: MaterialTapTargetSize.padded,
    chipTheme: temaPil(gelap: gelap),
    textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(textStyle: const TextStyle(fontFamily: 'Inter', fontSize: 14, letterSpacing: -.09, fontWeight: FontWeight.w700))),
    filledButtonTheme: gelap ? FilledButtonThemeData(style: FilledButton.styleFrom(backgroundColor: Warna.kepala, foregroundColor: Colors.white)) : null,
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: lembar,
      surfaceTintColor: Colors.transparent,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
    ),
    switchTheme: SwitchThemeData(
      trackOutlineColor: const WidgetStatePropertyAll(Colors.transparent),
      trackColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? const Color(0xFF0E8F52) : (gelap ? const Color(0xFF3A4540) : const Color(0xFFD3DCD6))),
      thumbColor: const WidgetStatePropertyAll(Colors.white),
      thumbIcon: const WidgetStatePropertyAll(Icon(Icons.circle, size: 0, color: Colors.transparent)), // ibu jari tetap sama besar, seperti web
    ),
    snackBarTheme: SnackBarThemeData(behavior: SnackBarBehavior.floating, backgroundColor: gelap ? const Color(0xFF2B3B32) : const Color(0xFF22302A), actionTextColor: Warna.teksEmas, contentTextStyle: gelap ? const TextStyle(color: Color(0xFFE3EDE7), fontFamily: 'Inter') : null),
  );
  return tema.copyWith(textTheme: _rapat(tema.textTheme), primaryTextTheme: _rapat(tema.primaryTextTheme));
}

/// Ciri kelompok layar yang berbeda dari bawaan, dibaca bagian bersama seperti pilihan berderet.
class GayaRuang extends ThemeExtension<GayaRuang> {
  const GayaRuang({this.pilihanHijau = false});
  final bool pilihanHijau; // Fiqih, Kitab, Tajwid
  @override
  GayaRuang copyWith() => this;
  @override
  GayaRuang lerp(GayaRuang? lain, double t) => this;
}

/// Pil pilihan di web: yang dipilih hijau penuh dengan teks putih.
ChipThemeData temaPil({required bool gelap, Color? dasar, Color? garis, Color? tinta, double sudut = 999}) {
  final pilih = gelap ? const Color(0xFF1A7A55) : const Color(0xFF0B6B43);
  final d = dasar ?? (gelap ? const Color(0xFF17221C) : Colors.white), g = garis ?? (gelap ? const Color(0xFF2B3B32) : const Color(0xFFD6E1DA));
  return ChipThemeData(
    showCheckmark: false,
    color: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? pilih : d),
    side: WidgetStateBorderSide.resolveWith((s) => BorderSide(color: s.contains(WidgetState.selected) ? pilih : g)),
    labelStyle: TextStyle(fontFamily: 'Inter', fontSize: 13.5, letterSpacing: -.09, fontWeight: FontWeight.w600, color: WidgetStateColor.resolveWith((s) => s.contains(WidgetState.selected) ? Colors.white : tinta ?? (gelap ? const Color(0xFFE3EDE7) : const Color(0xFF0E1A13)))),
    shape: sudut > 100 ? const StadiumBorder() : RoundedRectangleBorder(borderRadius: BorderRadius.circular(sudut)),
    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
    surfaceTintColor: Colors.transparent,
  );
}

/// Animasi dimatikan bila HP memakai "kurangi gerakan".
Duration gerak(BuildContext context, [int ms = 200]) => MediaQuery.disableAnimationsOf(context) ? Duration.zero : Duration(milliseconds: ms);
