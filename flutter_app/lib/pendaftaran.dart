// Nomor pendaftaran aplikasi HP di Firebase. Diisi oleh `uji/daftarkan.py` dari berkas yang diunduh pemilik di Firebase Console
// (langkahnya di PENDAFTARAN.md), jangan dengan tangan. Isinya bukan rahasia: nomor yang sama ikut di dalam setiap APK.
// Selama kosong, notifikasi, masuk dengan Google, dan Asisten AI tidak tampak di mana pun.
import 'dart:io';

import 'package:flutter/foundation.dart';

typedef Daftar = ({String appIdAndroid, String appIdIos, String kunciAndroid, String kunciIos, String googleServer, String googleIos, bool pushIos, bool ai});

abstract final class Pendaftaran {
  static const Daftar isi = (
    appIdAndroid: '',
    appIdIos: '',
    kunciAndroid: '',
    kunciIos: '',
    googleServer: '', // OAuth client "web" di proyek yang sama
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
  static bool get terdaftar => uji != null || appId.isNotEmpty;

  static bool get push => terdaftar && (!_ios || kini.pushIos);
  static bool get google => terdaftar && kini.googleServer.isNotEmpty && (!_ios || kini.googleIos.isNotEmpty);
  static bool get ai => terdaftar && kini.ai;
}
