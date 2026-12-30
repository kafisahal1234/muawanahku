// Hemat memori supaya lancar di HP dengan RAM kecil: gambar dibuka sebesar tampilnya, dan jumlah yang disimpan dibatasi.
import 'dart:collection';
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';

import 'berkas.dart';
import 'material.dart';

abstract final class Memori {
  /// Batas simpanan gambar mengikuti RAM HP. Bawaan Flutter 100 MB terlalu besar untuk HP 2 atau 3 GB.
  static Future<void> atur() async {
    final c = PaintingBinding.instance.imageCache;
    c.maximumSizeBytes = batasGambar(await _ram()) << 20;
    c.maximumSize = 300;
  }

  /// [ram] dalam MB, 0 bila tidak diketahui (iPhone tidak memberitahukannya).
  @visibleForTesting
  static int batasGambar(int ram) => ram == 0 ? 60 : ram < 2300 ? 24 : ram < 4300 ? 40 : 80;

  static Future<int> _ram() async {
    if (!Platform.isAndroid) return 0;
    try {
      final m = RegExp(r'MemTotal:\s+(\d+) kB').firstMatch(await File('/proc/meminfo').readAsString());
      return m == null ? 0 : int.parse(m[1]!) ~/ 1024;
    } catch (_) {
      return 0;
    }
  }
}

/// Gambar yang dibuka cukup untuk tempat bersisi [sisi] titik (yang terpanjang). Foto 1280×720 untuk kotak kecil 90 titik memakai
/// 3,5 MB bila dibuka utuh, 0,6 MB dengan ini. Dikali 1,8 karena foto yang memenuhi kotak bisa selebar 16:9.
ImageProvider gambarPas(BuildContext context, ImageProvider g, double sisi) {
  final p = (sisi * MediaQuery.devicePixelRatioOf(context) * 1.8).round();
  return ResizeImage(g, width: p, height: p, policy: ResizeImagePolicy.fit);
}

/// Gambar dari situs pondok yang tersimpan di HP (diunduh sendiri di belakang layar), misalnya 'artikel/c1.webp'.
@immutable
class FotoSitus extends ImageProvider<FotoSitus> {
  const FotoSitus(this.alamat);
  final String alamat;

  @override
  Future<FotoSitus> obtainKey(ImageConfiguration configuration) => SynchronousFuture(this);

  @override
  ImageStreamCompleter loadImage(FotoSitus key, ImageDecoderCallback decode) => MultiFrameImageStreamCompleter(codec: _buka(decode), scale: 1, debugLabel: alamat);

  Future<ui.Codec> _buka(ImageDecoderCallback decode) async {
    final f = await Berkas.gambar(alamat);
    return decode(await ui.ImmutableBuffer.fromUint8List(await f.readAsBytes()));
  }

  @override
  bool operator ==(Object other) => other is FotoSitus && other.alamat == alamat;
  @override
  int get hashCode => alamat.hashCode;
}

final _bita = LinkedHashMap<String, Uint8List>();

/// Isi "data:…;base64,…". Yang baru dibuka diingat, supaya layar yang digambar ulang tidak membuka gambar yang sama lagi.
Uint8List? bitaGambar(String t) {
  final i = t.indexOf('base64,');
  if (!t.startsWith('data:image') || i < 0) return null;
  if (_bita.remove(t) case final ada?) return _bita[t] = ada;
  try {
    final b = base64Decode(t.substring(i + 7));
    if (_bita.length >= 12) _bita.remove(_bita.keys.first);
    return _bita[t] = b;
  } on FormatException {
    return null;
  }
}
