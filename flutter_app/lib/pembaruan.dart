// Kabar "Versi baru siap" saat aplikasi dibuka, sekali tiap versi, untuk semua akun dan tamu (permintaan pemilik 31 Des 2026: "oo iya update app").
// Kalimatnya sama dengan src/pembaruan.js di web. Tanpa Firebase.
// Versi Play Store: ditanyakan ke Play, lalu dibuka halaman Play Store-nya. Aturan Google melarang aplikasi memperbarui diri lewat jalan lain,
// jadi alamat APK hanya ada di versi uji (TOKO_HP tidak diisi) dan tidak ikut terbangun di versi toko.
import 'dart:async';
import 'dart:convert';
import 'dart:ffi' show Abi;
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:in_app_update/in_app_update.dart';
import 'package:url_launcher/url_launcher.dart';

import 'bagian.dart';
import 'berkas.dart';
import 'hp.dart';
import 'layar_akun.dart' show versiHp;
import 'material.dart';

abstract final class Pembaruan {
  /// Nomor bangunan, naik tiap link (nomor urut alur GitHub). 0 = dibangun di komputer, tidak memeriksa apa pun.
  static const nomorIni = int.fromEnvironment('NOMOR_HP'), _toko = bool.fromEnvironment('TOKO_HP'), _emulator = String.fromEnvironment('EMULATOR') != '';
  static const _paket = 'com.muawanahqu.app.asli', _tawar = 'mq:versi-tawar', _pasang = 'mq:versi-terpasang';

  @visibleForTesting
  static ({int ini, Future<int?> Function() terbaru, Future<void> Function() buka})? uji;
  static int get _ini => uji?.ini ?? nomorIni;

  static Future<int?> _terbaru() async {
    if (uji != null) return uji!.terbaru();
    if (_toko) {
      final x = await InAppUpdate.checkForUpdate();
      return x.updateAvailability == UpdateAvailability.updateAvailable ? x.availableVersionCode : null;
    }
    final k = HttpClient()..connectionTimeout = const Duration(seconds: 10);
    try {
      final j = await (await k.getUrl(Berkas.alamatHp('versi.json'))).close().timeout(const Duration(seconds: 15));
      if (j.statusCode != 200) return null;
      return (jsonDecode(await j.transform(utf8.decoder).join()) as Map)['nomor'] as int?;
    } finally {
      k.close();
    }
  }

  static Future<void> _buka() async {
    if (uji != null) return uji!.buka();
    if (_toko) {
      final ada = await launchUrl(Uri.parse('market://details?id=$_paket'), mode: LaunchMode.externalApplication).catchError((_) => false);
      if (!ada) await launchUrl(Uri.parse('https://play.google.com/store/apps/details?id=$_paket'), mode: LaunchMode.externalApplication);
    } else {
      await launchUrl(Berkas.alamatHp('muawanahqu-uji-${Abi.current() == Abi.androidArm ? 'hp-lama-armv7' : 'hp-arm64'}.apk'), mode: LaunchMode.externalApplication);
    }
  }

  /// Dipanggil sekali beberapa detik sesudah Beranda tampil. Tidak pernah menahan layar, dan diam saja tanpa internet.
  static Future<void> kabari(BuildContext context) async {
    if (_ini == 0 || (uji == null && (_emulator || !Platform.isAndroid))) return;
    final lama = Hp.teks(_pasang);
    await Hp.tulis(_pasang, '$_ini');
    if (lama != null && lama != '$_ini' && context.mounted) return pesan(context, 'Aplikasi diperbarui ke $versiHp');
    try {
      final n = await _terbaru();
      if (n == null || n <= _ini || Hp.teks(_tawar) == '$n' || !context.mounted) return;
      if (!(ModalRoute.of(context)?.isCurrent ?? true)) return; // sedang membuka layar lain: ditawarkan saat aplikasi dibuka lagi
      await Hp.tulis(_tawar, '$n');
      if (!context.mounted) return;
      ScaffoldMessenger.of(context)
        ..clearSnackBars()
        ..showSnackBar(SnackBar(
          content: const Text('Versi baru siap'),
          duration: const Duration(seconds: 15),
          persist: false,
          action: SnackBarAction(label: 'Perbarui', onPressed: () => _buka().catchError((Object e) => debugPrint('pembaruan: $e'))),
        ));
    } catch (e) {
      debugPrint('pembaruan: $e');
    }
  }
}
