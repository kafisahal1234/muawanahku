// Simpanan kecil di HP ini (pilihan tampilan, penanda bacaan, posisi terakhir). Bukan data pondok.
import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

abstract final class Hp {
  static SharedPreferences? _p;

  static Future<void> siap() async => _p ??= await SharedPreferences.getInstance();

  static String? teks(String kunci) => _p?.getString(kunci);

  /// Semua simpanan berbentuk teks milik aplikasi ini.
  static Map<String, String> semua() => {
        for (final k in _p?.getKeys() ?? const <String>{})
          if (k.startsWith('mq:') && _p!.get(k) is String) k: _p!.getString(k)!,
      };

  static Map<String, Object?> peta(String kunci) {
    try {
      return Map<String, Object?>.from(jsonDecode(_p?.getString(kunci) ?? '{}') as Map);
    } catch (_) {
      return {};
    }
  }

  static Future<void> tulis(String kunci, Object? isi) async {
    if (_p == null) await siap(); // sudah siap: langsung tertulis, jadi beberapa simpanan beruntun tidak saling menimpa
    if (isi == null) {
      await _p!.remove(kunci);
    } else {
      await _p!.setString(kunci, isi is String ? isi : jsonEncode(isi));
    }
  }
}
