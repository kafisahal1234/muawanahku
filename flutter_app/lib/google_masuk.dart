// Masuk dengan akun Google (src/google_akun.js, functions/src/google.mjs). Selalu pilihan, tidak pernah wajib: username dan kata sandi pondok
// tetap berlaku. Akun Google ditautkan dulu dari akun pondok yang sedang masuk; token diperiksa server, HP ini tidak memutuskan apa pun.
import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';

import 'data.dart';
import 'hp.dart';
import 'pendaftaran.dart';
import 'tahfidz.dart' show idBaru;

typedef AkunGoogle = ({String token, String email});

class GagalGoogle implements Exception {
  GagalGoogle(this.pesan, [this.kode = '']);
  final String pesan, kode;
  @override
  String toString() => pesan;
}

/// Pengguna menutup pilihan akun Google: bukan kesalahan, tidak perlu pesan.
class BatalGoogle implements Exception {}

abstract final class Google {
  static bool get ada => Pendaftaran.google;
  static const _pesan = {
    'sandi': 'Kata sandi akun ini sudah diganti. Masuk sekali dengan kata sandi yang baru, lalu tautkan lagi akun Google-nya di menu Akun.',
    'asing': 'Akun Google ini belum tersambung ke akun pondok.',
    'rusak': 'Akun Google belum bisa dikenali. Coba sekali lagi, atau masuk dengan kata sandi.',
    'basi': 'Waktunya habis. Pilih akun Google sekali lagi.',
    'akun': 'Akun ini sudah tidak aktif. Hubungi Admin pondok.',
    'sesi': 'Sesi berakhir. Masuk lagi dengan kata sandi, lalu coba lagi.',
  };
  static const _lama = 'Server belum menjawab. Coba lagi, atau pakai kata sandi.';

  @visibleForTesting
  static Future<AkunGoogle> Function()? pilihUji;
  @visibleForTesting
  static Future<Dok> Function(Dok permintaan)? serverUji;

  static Future<void>? _siap;

  /// Lembar akun Google milik HP dibuka, lalu ditukar menjadi token Firebase. Sesi pondok di HP ini tidak tersentuh.
  static Future<AkunGoogle> pilih() async {
    if (pilihUji != null) return pilihUji!();
    return _aman(() async {
      final a = await _akun(), utama = Firebase.app();
      final app = Firebase.apps.where((x) => x.name == 'google').firstOrNull ?? await Firebase.initializeApp(name: 'google', options: utama.options);
      final auth = FirebaseAuth.instanceFor(app: app);
      final u = (await auth.signInWithCredential(GoogleAuthProvider.credential(idToken: a.authentication.idToken))).user!;
      final hasil = (token: (await u.getIdToken())!, email: u.email ?? a.email);
      await auth.signOut();
      return hasil;
    });
  }

  @visibleForTesting
  static Future<String> Function()? buktiUji;
  static String? _bukti;

  /// Bukti dari Google untuk akun tamu (bukan akun pondok). [terakhir] = akun yang baru saja dipilih, tanpa membuka pilihannya lagi.
  static Future<String> bukti({bool terakhir = false}) async {
    if (buktiUji != null) return buktiUji!();
    if (terakhir && _bukti != null) return _bukti!;
    return _aman(() async => (await _akun()).authentication.idToken!);
  }

  static Future<GoogleSignInAccount> _akun() async {
    final g = GoogleSignIn.instance;
    await (_siap ??= g.initialize(clientId: defaultTargetPlatform == TargetPlatform.iOS ? Pendaftaran.kini.googleIos : null, serverClientId: Pendaftaran.kini.googleServer));
    await g.signOut(); // supaya selalu bisa memilih akun
    final a = await g.authenticate();
    _bukti = a.authentication.idToken;
    return a;
  }

  static Future<T> _aman<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled || e.code == GoogleSignInExceptionCode.interrupted) throw BatalGoogle();
      debugPrint('google: $e');
      _siap = null;
      throw GagalGoogle('Belum berhasil dengan Google. Coba lagi, atau masuk dengan kata sandi.');
    } on FirebaseAuthException catch (e) {
      debugPrint('google: ${e.code}');
      throw GagalGoogle(e.code == 'network-request-failed' ? 'Internet terputus. Periksa lalu coba lagi.' : e.code == 'operation-not-allowed' ? 'Masuk dengan Google belum dibuka oleh Admin pondok.' : 'Belum berhasil dengan Google. Coba lagi.');
    }
  }

  static Future<Dok> _minta(String aksi, [Dok isi = const {}]) async {
    final d = <String, dynamic>{'aksi': aksi, 'ts': DateTime.now().millisecondsSinceEpoch, ...isi};
    final Dok hasil;
    try {
      hasil = await (serverUji ?? _server)(d);
    } on TimeoutException {
      throw GagalGoogle(_lama, 'lama');
    } on FirebaseException catch (e) {
      throw GagalGoogle(e.code == 'permission-denied' ? 'Fitur ini belum dibuka oleh Admin pondok. Pakai kata sandi dulu.' : 'Internet lambat. Coba lagi sebentar.');
    }
    if (hasil['ok'] == true) return hasil;
    throw GagalGoogle(_pesan[hasil['kode']] ?? 'Server sedang bermasalah. Masuk dengan kata sandi dulu.', '${hasil['kode']}');
  }

  static Future<Dok> _server(Dok d) => Data.mintaServer('googleMinta', idBaru('g'), d);

  /// null = sudah masuk (sesi ditulis server); selain itu daftar akun pondok yang harus dipilih salah satu.
  static Future<List<({String pemilik, String nama})>?> masuk(AkunGoogle g, {String? pemilik}) async {
    final h = await _minta('masuk', {'token': g.token, if (pemilik != null) 'pemilik': pemilik});
    if (h['pilih'] case final List l) return [for (final x in l) (pemilik: '${(x as Map)['pemilik']}', nama: '${x['nama']}')];
    return null;
  }

  static const _ikat = 'mk_google_ikat', _batasTunda = Duration(minutes: 10);
  static String get _pelaku => Data.aktif?.id ?? '';
  static Future<void> _catat() async => Data.tandaSandi.isEmpty ? null : await Hp.tulis(_ikat, {...Hp.peta(_ikat), _pelaku: Data.tandaSandi});

  static Future<void> tautkan(AkunGoogle g) async {
    await _minta('tautkan', {'token': g.token});
    await _catat();
  }

  static Future<void> lepas() => Data.tulisLangsung('google', _pelaku, null);

  /// Akun Google yang dipilih sebelum masuk dengan kata sandi: ditautkan sendiri begitu masuk. Hanya di memori, paling lama 10 menit.
  static ({AkunGoogle g, DateTime ts})? _tunda;
  static AkunGoogle? get tunda => _tunda == null || DateTime.now().difference(_tunda!.ts) > _batasTunda ? null : _tunda!.g;
  static set tunda(AkunGoogle? g) => _tunda = g == null ? null : (g: g, ts: DateTime.now());

  /// Sesudah masuk: tautan yang tertunda diselesaikan, dan tautan lama disambungkan ke kata sandi yang baru diganti. Hasil: kalimat untuk ditampilkan.
  static Future<String?> sesudahMasuk() async {
    if (!ada) return null;
    final g = tunda;
    tunda = null;
    try {
      if (g != null) {
        await tautkan(g);
        return 'Akun Google sudah tertaut';
      }
      final lama = Hp.peta(_ikat)[_pelaku], kini = Data.tandaSandi;
      if (lama != null && kini.isNotEmpty && lama != kini) {
        await _minta('ikat');
        await _catat();
      }
    } catch (e) {
      debugPrint('google: $e');
      if (g != null) return 'Akun Google belum tertaut. Coba lagi dari menu Akun.';
    }
    return null;
  }
}
