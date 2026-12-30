// Keadaan sambungan ke database pondok, dilihat dari hasil baca dan kirim yang sungguh terjadi (bukan dari ikon sinyal HP).
import 'dart:async';

import 'package:flutter/foundation.dart';

abstract final class Sambungan {
  /// true = percobaan terakhir ke server gagal.
  static final putus = ValueNotifier(false);

  /// Bertambah setiap kali sambungan pulih; layar yang memakai data lama membaca ulang.
  static final pulih = ValueNotifier(0);

  /// Bertanya ke server. Selesai = tersambung, galat = belum. Dipasang saat akun terbuka.
  static Future<void> Function()? periksa;

  static Timer? _jam;
  static int _kali = 0;
  static bool _sedang = false;

  static void gagal() {
    putus.value = true;
    if (periksa != null) _jam ??= Timer(_jeda, coba);
  }

  /// Jeda memanjang supaya baterai tidak habis: 10, 20, 40, lalu tiap 60 detik.
  static Duration get _jeda => Duration(seconds: _kali > 2 ? 60 : 10 << _kali);

  static void berhasil() {
    _jam?.cancel();
    _jam = null;
    _kali = 0;
    if (!putus.value) return;
    putus.value = false;
    pulih.value++;
  }

  /// Mencoba sekarang juga (aplikasi dibuka lagi, tombol "Coba sambungkan").
  static Future<bool> coba() async {
    final f = periksa;
    if (f == null || _sedang) return !putus.value;
    _jam?.cancel();
    _jam = null;
    _sedang = true;
    try {
      await f();
      _sedang = false;
      if (periksa != null) berhasil();
      return true;
    } catch (e) {
      _sedang = false;
      _kali++;
      debugPrint('sambungan: $e');
      if (periksa != null) gagal();
      return false;
    }
  }

  static void tutup() {
    _jam?.cancel();
    _jam = null;
    _kali = 0;
    periksa = null;
    putus.value = false;
  }
}
