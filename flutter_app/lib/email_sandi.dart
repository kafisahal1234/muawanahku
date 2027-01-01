// Email pemulihan kata sandi (Firebase Authentication), terpisah dari sesi masuk aplikasi. Sama dengan fbDaftar dkk. di src/cloud.js.
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

import 'data.dart';

abstract final class EmailSandi {
  static FirebaseAuth? _a;

  static Future<FirebaseAuth> _auth() async {
    if (_a case final a?) return a;
    final a = FirebaseAuth.instanceFor(app: await Firebase.initializeApp(name: 'sandi', options: Firebase.app().options));
    if (Data.uji) await a.useAuthEmulator(alamatEmulator, 9099);
    await a.setLanguageCode('id');
    return _a = a;
  }

  /// True bila akun email itu sudah ada dengan sandi lain, jadi tautan atur sandi dikirim ke emailnya.
  static Future<bool> pasang(String email, String sandi) async {
    final a = await _auth();
    try {
      final c = await a.createUserWithEmailAndPassword(email: email, password: sandi);
      await c.user?.sendEmailVerification().catchError((Object e) => debugPrint('verifikasi: $e'));
    } on FirebaseAuthException catch (e) {
      if (e.code != 'email-already-in-use') rethrow;
      try {
        final c = await a.signInWithEmailAndPassword(email: email, password: sandi);
        // email yang sama dipasang lagi: email verifikasinya dikirim ulang bila belum dibuka
        if (c.user?.emailVerified == false) await c.user!.sendEmailVerification().catchError((Object e) => debugPrint('verifikasi: $e'));
      } on FirebaseAuthException catch (e) {
        if (!sandiSalah(e)) rethrow;
        await a.sendPasswordResetEmail(email: email);
        return true;
      }
    } finally {
      await _keluar(a);
    }
    return false;
  }

  /// Token Firebase sesudah masuk dengan email dan sandi yang dibuat lewat tautan: bukti untuk server (lupa_sandi.dart).
  static Future<String> bukti(String email, String sandi) async {
    final a = await _auth();
    try {
      final c = await a.signInWithEmailAndPassword(email: email, password: sandi);
      return (await c.user!.getIdToken(true))!;
    } finally {
      await _keluar(a);
    }
  }

  static Future<void> _keluar(FirebaseAuth a) async {
    try {
      await a.signOut();
    } catch (e) {
      debugPrint('sandi: $e');
    }
  }

  static bool sandiSalah(Object e) => e is FirebaseAuthException && RegExp('invalid-credential|wrong-password|invalid-login|user-not-found|user-disabled').hasMatch(e.code);

  static String pesan(Object e) {
    final c = e is FirebaseAuthException ? e.code : '$e';
    bool ada(String p) => RegExp(p).hasMatch(c);
    return sandiSalah(e)
        ? 'Kata sandi salah.'
        : ada('email-already-in-use')
            ? 'Email ini sudah dipakai.'
            : ada('invalid-email')
                ? 'Format email tidak benar.'
                : ada('weak-password')
                    ? 'Kata sandi terlalu lemah (minimal 8 karakter, huruf dan angka).'
                    : ada('too-many-requests')
                        ? 'Terlalu banyak percobaan. Tunggu beberapa menit.'
                        : ada('network|offline')
                            ? 'Butuh koneksi internet.'
                            : 'Belum berhasil. Coba lagi sebentar lagi.';
  }
}
