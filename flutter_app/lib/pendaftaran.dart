// Nomor pendaftaran aplikasi HP di Firebase. Diisi oleh `uji/daftarkan.py` dari berkas yang diunduh pemilik di Firebase Console
// (langkahnya di PENDAFTARAN.md), jangan dengan tangan. Isinya bukan rahasia: nomor yang sama ikut di dalam setiap APK.
// Selama kosong, notifikasi, masuk dengan Google, dan Asisten AI tidak tampak di mana pun.
import 'dart:io';

import 'package:flutter/foundation.dart';

typedef Daftar = ({String appIdAndroid, String appIdIos, String kunciAndroid, String kunciIos, String googleServer, String googleIos, bool pushIos, bool ai});

abstract final class Pendaftaran {
  static const Daftar isi = (
    appIdAndroid: '1:520791575014:android:19f51a6963a641899dae27',
    appIdIos: '',
    kunciAndroid: 'AIzaSyDBYOqS6rADLV5Cwlzn_7e4jSo9ZPwtJEw',
    kunciIos: '',
    googleServer: '520791575014-2jbas6pv4bn7vqdk0q6akppefrqd69f1.apps.googleusercontent.com', // OAuth client "web"; sidik SHA-1 kunci tetap sudah terdaftar; APK dengan kunci lain pasti ditolak Google
    googleIos: '',
    pushIos: false, // iPhone juga butuh kunci APNs dari akun Apple Developer
    ai: false, // dinyalakan sesudah App Check aplikasi ini terdaftar
  );

  @visibleForTesting
  static Daftar? uji;
  static Daftar get kini => uji ?? isi;

  static bool get _ios => !kIsWeb && Platform.isIOS;
  static String get appId => _ios ? kini.appIdIos : kini.appIdAndroid;
  static String get kunci => _ios ? kini.kunciIos : kini.kunciAndroid;

  /// Uji otomatis di emulator tidak boleh membuat alamat notifikasi di Firebase yang sebenarnya.
  static const _emulator = String.fromEnvironment('EMULATOR') != '';
  static bool get terdaftar => appId.isNotEmpty && (uji != null || !_emulator);

  static bool get push => terdaftar && (!_ios || kini.pushIos);
  static bool get google => terdaftar && kini.googleServer.isNotEmpty && (!_ios || kini.googleIos.isNotEmpty);
  static bool get ai => terdaftar && kini.ai;
}
