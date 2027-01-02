// Aturan masuk yang harus persis sama dengan aplikasi web (src/logic.js).
import 'dart:convert';

import 'package:crypto/crypto.dart';

String sidik(String teks) => sha256.convert(utf8.encode(teks)).toString();

/// Yang tersimpan di mk_akun. Akun Server ([kuat]): sidik dari sidiknya, supaya Admin yang membaca daftar akun tidak bisa memakainya untuk masuk.
String sidikCocok(String h, bool kuat) => kuat ? sidik(h) : h;

String nisBersih(String n) => n.replaceAll(RegExp(r'[^0-9]'), '');

String kodeBersih(String k) => k.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]'), '');

/// Sandi wali: huruf kecil tanpa spasi/tanda; tahun 4 angka (DDMMYYYY) diterima sebagai DDMMYY.
String normSandi(String p) {
  final k = kodeBersih(p);
  final m = RegExp(r'^(.*[a-z])(\d{2})(\d{2})(\d{4})$').firstMatch(k);
  if (m == null) return k;
  return '${m[1]}${m[2]}${m[3]}${m[4]!.substring(2)}';
}

enum Jenis { kosong, nis, kode, staf }

Jenis jenisMasuk(String username, String sandi) {
  final x = username.trim();
  if (x.isEmpty) return Jenis.kosong;
  if (RegExp(r'^\d+$').hasMatch(x)) return Jenis.nis;
  if (sandi.isEmpty && RegExp(r'[a-z]\d{6}', caseSensitive: false).hasMatch(x)) return Jenis.kode;
  return Jenis.staf;
}
