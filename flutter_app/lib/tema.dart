// Warna dan tema terpusat (Material 3). Nilai warna mengikuti rancangan Beranda HP.
import 'package:flutter/material.dart';

abstract final class Warna {
  static const latar = Color(0xFFF1F6F3); // pita pemisah, kartu ayat
  static const garisTipis = Color(0xFFE3EAE5);
  static const tinta = Color(0xFF16261D);
  static const redup = Color(0xFF4F6257);
  static const hijau = Color(0xFF0B5D3B);
  static const kepala = Color(0xFF0B6B43);
  static const bulatKepala = Color(0xFF08502F);
  static const dok = Color(0xFF08482E);
  static const emas = Color(0xFFE2A93B);
  static const teksEmas = Color(0xFFF7D78C);
  static const lewat = Color(0xFFB3261E);
  static const lewatDasar = Color(0xFFFDECEA);
  static const merah = Color(0xFFC62F22);
  static const hijauMuda = Color(0xFFE5F5EC);
  static const aktif = Color(0xFFD7EBDF);
  static const rel = Color(0xFFCFDDD4);
  static const selesai = Color(0xFF0E8F52);
}

ThemeData temaAplikasi() {
  final skema = ColorScheme.fromSeed(seedColor: Warna.kepala, primary: Warna.kepala, surface: Colors.white);
  return ThemeData(
    useMaterial3: true,
    fontFamily: 'Inter',
    colorScheme: skema,
    scaffoldBackgroundColor: const Color(0xFFF3F6F4),
    textTheme: const TextTheme(bodyMedium: TextStyle(color: Color(0xFF0E1A13), fontSize: 15.5)),
    materialTapTargetSize: MaterialTapTargetSize.padded,
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: Colors.white,
      surfaceTintColor: Colors.transparent,
      showDragHandle: true,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating, backgroundColor: Color(0xFF22302A), actionTextColor: Warna.teksEmas),
  );
}

/// Animasi dimatikan bila HP memakai "kurangi gerakan".
Duration gerak(BuildContext context, [int ms = 200]) => MediaQuery.disableAnimationsOf(context) ? Duration.zero : Duration(milliseconds: ms);
