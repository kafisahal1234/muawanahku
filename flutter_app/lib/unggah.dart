// Mengunggah berkas ke penyimpanan pondok (unggahBerkas dan unggahBesar di src/cloud.js). Memakai alamat resmi penyimpanan langsung
// dengan sesi akun yang sedang masuk, jadi aplikasi tidak perlu pustaka tambahan. Yang boleh mengunggah tetap diputuskan storage.rules.
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';

class GagalUnggah implements Exception {
  const GagalUnggah(this.pesan);
  final String pesan;
  @override
  String toString() => pesan;
}

abstract final class Unggah {
  static const _wadah = 'muawanahku-15687.firebasestorage.app';
  static String dasar = 'https://firebasestorage.googleapis.com';

  /// Tes: pengganti kiriman sungguhan, dan pengganti sesi akun.
  @visibleForTesting
  static Future<String> Function(String jalur, String jenis, Map<String, String> meta)? uji;
  @visibleForTesting
  static Future<String?> Function()? tokenUji;

  /// Alamat berkas yang boleh dibaca siapa saja (adzan/…): keterangannya, atau isinya bila [isi].
  static Uri alamat(String jalur, {bool isi = false, String? versi}) => Uri.parse('$dasar/v0/b/$_wadah/o/${Uri.encodeComponent(jalur)}${isi ? '?alt=media' : ''}${versi == null ? '' : '&v=$versi'}');

  /// Mengirim [berkas] ke [jalur], sepotong demi sepotong sehingga berkas besar tidak dimuat utuh ke memori. Hasil: alamat unduhannya.
  static Future<String> kirim(String jalur, File berkas, String jenis, {Map<String, String> meta = const {}, void Function(double)? maju}) async {
    if (uji != null) return uji!(jalur, jenis, meta);
    final h = HttpClient()..connectionTimeout = const Duration(seconds: 20);
    try {
      final t = await (tokenUji ?? () async => FirebaseAuth.instance.currentUser?.getIdToken())();
      if (t == null) throw const GagalUnggah('Sesi akun sudah habis. Keluar lalu masuk lagi.');
      final batas = 'mq${List.generate(24, (_) => Random.secure().nextInt(16).toRadixString(16)).join()}', n = await berkas.length();
      final isi = jsonEncode({'name': jalur, 'contentType': jenis, 'cacheControl': 'public, max-age=31536000, immutable', if (meta.isNotEmpty) 'metadata': meta});
      final awal = utf8.encode('--$batas\r\nContent-Type: application/json; charset=utf-8\r\n\r\n$isi\r\n--$batas\r\nContent-Type: $jenis\r\n\r\n'), akhir = utf8.encode('\r\n--$batas--');
      final r = await h.postUrl(Uri.parse('$dasar/v0/b/$_wadah/o?name=${Uri.encodeQueryComponent(jalur)}'));
      r.headers
        ..set('Authorization', 'Firebase $t')
        ..set('X-Goog-Upload-Protocol', 'multipart')
        ..set('Content-Type', 'multipart/related; boundary=$batas');
      r.contentLength = awal.length + n + akhir.length;
      r.add(awal);
      var kirim = 0;
      await r.addStream(berkas.openRead().map((b) {
        kirim += b.length;
        maju?.call(n == 0 ? 0 : kirim / n);
        return b;
      })).timeout(const Duration(minutes: 15));
      r.add(akhir);
      final j = await r.close().timeout(const Duration(minutes: 2)), teks = await j.transform(utf8.decoder).join();
      if (j.statusCode == 401 || j.statusCode == 403) throw const GagalUnggah('Akun ini tidak berhak mengunggah berkas tersebut.');
      if (j.statusCode != 200) throw GagalUnggah('Unggah gagal (${j.statusCode}). Coba lagi.');
      final d = jsonDecode(teks) as Map, token = '${d['downloadTokens'] ?? ''}'.split(',').first;
      if (token.isEmpty) throw const GagalUnggah('Unggah gagal. Coba lagi.');
      return '$dasar/v0/b/$_wadah/o/${Uri.encodeComponent(jalur)}?alt=media&token=$token';
    } on GagalUnggah {
      rethrow;
    } catch (e) {
      debugPrint('unggah: ${e.runtimeType}');
      throw const GagalUnggah('Unggah gagal. Periksa internet lalu coba lagi.');
    } finally {
      h.close(force: true);
    }
  }

  /// Menghapus berkas yang datanya sudah dihapus. Gagal tidak mengganggu: berkasnya hanya tertinggal.
  static Future<void> hapus(String alamat) async {
    if (uji != null || !alamat.startsWith('$dasar/v0/b/$_wadah/o/')) return;
    final h = HttpClient()..connectionTimeout = const Duration(seconds: 20);
    try {
      final t = await (tokenUji ?? () async => FirebaseAuth.instance.currentUser?.getIdToken())();
      if (t == null) return;
      final r = await h.deleteUrl(Uri.parse(alamat.split('?').first));
      r.headers.set('Authorization', 'Firebase $t');
      await (await r.close().timeout(const Duration(seconds: 30))).drain<void>();
    } catch (e) {
      debugPrint('hapus berkas: ${e.runtimeType}');
    } finally {
      h.close(force: true);
    }
  }

  /// Mengosongkan berkas beralamat tetap (adzan/…). Gagal dilaporkan, karena berkasnya masih terpakai.
  static Future<void> hapusJalur(String jalur) async {
    if (uji != null) {
      await uji!(jalur, '', const {});
      return;
    }
    final h = HttpClient()..connectionTimeout = const Duration(seconds: 20);
    try {
      final t = await (tokenUji ?? () async => FirebaseAuth.instance.currentUser?.getIdToken())();
      if (t == null) throw const GagalUnggah('Sesi akun sudah habis. Keluar lalu masuk lagi.');
      final r = await h.deleteUrl(alamat(jalur));
      r.headers.set('Authorization', 'Firebase $t');
      final j = await r.close().timeout(const Duration(seconds: 30));
      await j.drain<void>();
      if (j.statusCode == 401 || j.statusCode == 403) throw const GagalUnggah('Akun ini tidak berhak mengosongkannya.');
      if (j.statusCode >= 300 && j.statusCode != 404) throw GagalUnggah('Belum terhapus (${j.statusCode}). Coba lagi.');
    } on GagalUnggah {
      rethrow;
    } catch (e) {
      debugPrint('hapus berkas: ${e.runtimeType}');
      throw const GagalUnggah('Belum terhapus. Periksa internet lalu coba lagi.');
    } finally {
      h.close(force: true);
    }
  }
}
