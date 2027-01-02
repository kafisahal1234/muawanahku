// Suara pendek (contoh bacaan, contoh huruf, efek permainan): satu pemutar terpisah dari murottal.
import 'package:flutter/foundation.dart';
import 'package:just_audio/just_audio.dart';

abstract final class SuaraKecil {
  static AudioPlayer? _p;

  /// True bila suara berhasil dimulai.
  static Future<bool> putar(Uri alamat) async {
    try {
      final p = _p ??= AudioPlayer();
      await p.stop();
      await p.setAudioSource(AudioSource.uri(alamat));
      p.play();
      return true;
    } catch (e) {
      debugPrint('suara: $e');
      return false;
    }
  }

  static Future<bool> putarBerkas(String jalan) => putar(Uri.file(jalan));

  /// Menunggu suara yang sedang diputar selesai atau dihentikan.
  static Future<void> habis() async {
    final p = _p;
    if (p != null) await p.playerStateStream.firstWhere((x) => !x.playing || x.processingState == ProcessingState.completed || x.processingState == ProcessingState.idle);
  }

  static void henti() => _p?.stop();
}
